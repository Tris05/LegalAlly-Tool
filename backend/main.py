# Main API Entrypoint for Legal Ally Precedents
import os
import traceback
import json
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import asyncio

from services.pdf_parser import extract_text, chunk_text
from services.llm_service import classify_document_llm, extract_clauses_llm, enrich_section_llm
from services.qdrant_service import initialize_database
from services.risk_analyzer import run_full_analysis
from services.embedding_service import get_embedding_model
from services.law_service import initialize_sections_collection, index_section, search_related_sections, search_semantic_sections
from services.watcher import watch_enrichment_file
from pydantic import BaseModel
from typing import List, Optional

app = FastAPI(
    title="Legal Ally AI Document & Risk Analyzer API",
    description="FastAPI Backend for automated legal document classification, clause extraction, vector classification, and risk scoring.",
    version="1.0.0"
)

# Configure CORS to allow frontend connections
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

from config import firebase_db as db_client, USE_LOCAL_DB

# Global judgments cache
JUDGMENTS_FILE_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data", "judgments.json")
_judgments_data = []
_judgments_lookup = {}

def load_judgments():
    global _judgments_data, _judgments_lookup
    
    loaded_from_db = False
    
    if not USE_LOCAL_DB and db_client is not None:
        try:
            print("Trying to load judgments from Firestore database...")
            docs = db_client.collection("judgments").stream()
            db_judgments = []
            for doc in docs:
                db_judgments.append(doc.to_dict())
            
            if db_judgments:
                _judgments_data = db_judgments
                _judgments_lookup = {j["id"]: j for j in _judgments_data}
                print(f"Successfully loaded {len(_judgments_data)} judgments from Firestore.")
                loaded_from_db = True
            else:
                print("Firestore 'judgments' collection is empty.")
        except Exception as e:
            print(f"Warning: Firestore judgments retrieval failed. Falling back to local JSON database: {e}")
            
    if not loaded_from_db:
        if os.path.exists(JUDGMENTS_FILE_PATH):
            try:
                print(f"Loading judgments from local fallback file {JUDGMENTS_FILE_PATH}...")
                with open(JUDGMENTS_FILE_PATH, "r", encoding="utf-8") as f:
                    _judgments_data = json.load(f)
                _judgments_lookup = {j["id"]: j for j in _judgments_data}
                print(f"Successfully loaded {len(_judgments_data)} judgments from local fallback file.")
            except Exception as e:
                print(f"Error loading local judgments file: {e}")
        else:
            print(f"Warning: {JUDGMENTS_FILE_PATH} does not exist yet.")

def save_judgment(judgment):
    global _judgments_data, _judgments_lookup
    j_id = judgment.get("id")
    
    # 1. Update in-memory state
    if j_id in _judgments_lookup:
        _judgments_lookup[j_id].update(judgment)
    else:
        _judgments_data.append(judgment)
        _judgments_lookup[j_id] = judgment
        
    # 2. Save to Firestore if database mode is active
    if not USE_LOCAL_DB and db_client is not None:
        try:
            print(f"Saving judgment ID {j_id} to Firestore...")
            db_client.collection("judgments").document(j_id).set(judgment, merge=True)
            print(f"Successfully saved judgment ID {j_id} to Firestore.")
        except Exception as e:
            print(f"Warning: Failed to save judgment ID {j_id} to Firestore: {e}")
            
    # 3. Always save to local fallback file backup (triggers watcher / updates backup)
    try:
        with open(JUDGMENTS_FILE_PATH, "w", encoding="utf-8") as f:
            json.dump(_judgments_data, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Error saving local judgments backup: {e}")

# Eagerly load judgments on module import
load_judgments()


# Global chat cache
CHAT_CACHE_FILE = os.path.join(os.path.dirname(__file__), "chat_cache.json")
_chat_cache = {"_metadata": {"total_items": 0}, "entries": {}}

def load_chat_cache():
    global _chat_cache
    if os.path.exists(CHAT_CACHE_FILE):
        try:
            print(f"Loading chat cache from {CHAT_CACHE_FILE}...")
            with open(CHAT_CACHE_FILE, "r", encoding="utf-8") as f:
                _chat_cache = json.load(f)
            if "entries" not in _chat_cache:
                _chat_cache["entries"] = {}
            if "_metadata" not in _chat_cache:
                _chat_cache["_metadata"] = {"total_items": len(_chat_cache["entries"])}
            print(f"Successfully loaded {len(_chat_cache['entries'])} cached chat entries.")
        except Exception as e:
            print(f"Error loading chat cache: {e}")
            _chat_cache = {"_metadata": {"total_items": 0}, "entries": {}}
    else:
        print(f"Chat cache file {CHAT_CACHE_FILE} does not exist yet. It will be created on new chat entries.")
        _chat_cache = {"_metadata": {"total_items": 0}, "entries": {}}

def save_chat_cache():
    try:
        if "entries" in _chat_cache:
            _chat_cache["_metadata"]["total_items"] = len(_chat_cache["entries"])
        with open(CHAT_CACHE_FILE, "w", encoding="utf-8") as f:
            json.dump(_chat_cache, f, indent=2, ensure_ascii=False)
    except Exception as e:
        print(f"Error saving chat cache: {e}")

def get_chat_cache_key(message: str, history: list) -> str:
    import hashlib
    norm_msg = message.strip().lower()
    history_str = ""
    if history:
        history_str = json.dumps(history, sort_keys=True)
    raw_key = f"msg:{norm_msg}||hist:{history_str}"
    return hashlib.sha256(raw_key.encode("utf-8")).hexdigest()

# Eagerly load chat cache on module import
load_chat_cache()

@app.on_event("startup")
async def startup_event():
    """Run database setup and seed the clause library vectors on API launch."""
    print("Starting up Legal Ally API...")
    try:
        # Run local Qdrant check and seeding
        initialize_database()
        
        # Initialize sections collection in Qdrant
        initialize_sections_collection()
        
        # Initialize judgments collection in Qdrant
        from services.judgment_service import initialize_judgments_collection
        initialize_judgments_collection()
        
        # Eagerly load the embedding model to avoid first-request latency
        print("Eagerly loading embedding model...")
        get_embedding_model()
        
        # Load judgments database
        load_judgments()
        
        # Start background file watchers
        asyncio.create_task(watch_enrichment_file())
        from services.watcher import watch_judgments_file
        asyncio.create_task(watch_judgments_file())
        
        print("Startup database setup completed successfully.")
    except Exception as e:
        print(f"CRITICAL ERROR during startup database initialization: {str(e)}")
        traceback.print_exc()

@app.get("/health")
def health_check():
    """Verify backend and API status."""
    return {"status": "healthy", "service": "legal-analyzer-backend"}

@app.post("/analyze")
async def analyze_document(file: UploadFile = File(...)):
    """
    Main API endpoint:
    1. Parse and extract text from uploaded PDF/Word/TXT.
    2. Classify document using first 8000 characters.
    3. Extract legal clauses (in chunks if document is large).
    4. Match clauses to library types via Qdrant and assess compliance risks.
    5. Return full audit report.
    """
    print(f"Received file upload: {file.filename}")
    
    async def event_generator():
        try:
            yield f"{json.dumps({'status': 'progress', 'message': 'Processing file upload and extracting text...'})}\n"
            
            # 1. Read file bytes and extract text
            try:
                file_bytes = await file.read()
                document_text = extract_text(file_bytes, file.filename)
            except Exception as e:
                print(f"Error parsing uploaded file: {str(e)}")
                yield f"{json.dumps({'status': 'error', 'message': f'Failed to parse document: {str(e)}'})}\n"
                return

            if not document_text.strip():
                yield f"{json.dumps({'status': 'error', 'message': 'Document text extraction resulted in an empty string.'})}\n"
                return

            yield f"{json.dumps({'status': 'progress', 'message': f'Extracted text ({len(document_text)} characters). Auditing structure and content...'})}\n"

            # Run Document Classification and Clause Extraction in parallel
            chunks = chunk_text(document_text)
            
            async def run_classification():
                try:
                    res = await classify_document_llm(document_text)
                    print(f"Document classified as: '{res.get('documentType', 'Other')}' (Confidence: {res.get('confidence', 0.0):.2f})")
                    return res
                except Exception as e:
                    print(f"Classification failed: {str(e)}")
                    return {
                        "documentType": "Other",
                        "confidence": 0.0,
                        "keyIndicators": ["AI Classification Failed"]
                    }

            async def run_clause_extraction():
                async def safe_extract(chunk, idx):
                    try:
                        res = await extract_clauses_llm(chunk)
                        return res.get("clauses", [])
                    except Exception as chunk_err:
                        print(f"Clause extraction failed for chunk {idx}: {str(chunk_err)}")
                        return []
                
                try:
                    chunk_tasks = [safe_extract(chunk, idx) for idx, chunk in enumerate(chunks)]
                    chunk_results = await asyncio.gather(*chunk_tasks)
                    clauses = []
                    for res in chunk_results:
                        clauses.extend(res)
                    print(f"Extracted a total of {len(clauses)} clauses from all chunks.")
                    return clauses
                except Exception as e:
                    print(f"Clause extraction failed: {str(e)}")
                    traceback.print_exc()
                    raise e

            try:
                classification_res, all_clauses = await asyncio.gather(
                    run_classification(),
                    run_clause_extraction()
                )
                
                document_type = classification_res.get("documentType", "Other")
                confidence = classification_res.get("confidence", 0.0)
                key_indicators = classification_res.get("keyIndicators", [])
            except Exception as e:
                yield f"{json.dumps({'status': 'error', 'message': f'Failed to extract clauses: {str(e)}'})}\n"
                return

            if not all_clauses:
                all_clauses = [{"title": "General Document Text", "text": document_text[:2000]}]

            yield f"{json.dumps({'status': 'progress', 'message': f'Extracted {len(all_clauses)} clauses. Performing similarity matching & risk audits...'})}\n"

            # 4. Phase 3: Risk Assessment and Scoring
            try:
                analysis_report = await run_full_analysis(document_type, all_clauses)
            except Exception as e:
                print(f"Risk analysis failed: {str(e)}")
                traceback.print_exc()
                yield f"{json.dumps({'status': 'error', 'message': f'Failed to run risk analysis: {str(e)}'})}\n"
                return

            # Enrich report with classification meta
            analysis_report["classificationMeta"] = {
                "confidence": confidence,
                "keyIndicators": key_indicators
            }

            yield f"{json.dumps({'status': 'complete', 'data': analysis_report})}\n"
            
        except Exception as e:
            traceback.print_exc()
            yield f"{json.dumps({'status': 'error', 'message': f'Internal backend error: {str(e)}'})}\n"

    return StreamingResponse(event_generator(), media_type="application/x-ndjson")

class EnrichSectionRequest(BaseModel):
    section_title: str
    section_text: str

class IndexSectionRequest(BaseModel):
    section_id: str
    act_id: str
    section_number: str
    section_title: str
    act_title: str
    explanation: str
    section_text: str

class SearchRelatedRequest(BaseModel):
    section_id: str
    section_number: str
    section_title: str
    act_title: str
    explanation: str
    section_text: str
    limit: Optional[int] = 3

class SearchSemanticRequest(BaseModel):
    query: str
    limit: Optional[int] = 10

@app.post("/enrich-section")
async def api_enrich_section(req: EnrichSectionRequest):
    try:
        enriched_data = await enrich_section_llm(req.section_title, req.section_text)
        return {"success": True, "data": enriched_data}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/index-section")
def api_index_section(req: IndexSectionRequest):
    try:
        index_section(
            section_id=req.section_id,
            act_id=req.act_id,
            section_number=req.section_number,
            section_title=req.section_title,
            act_title=req.act_title,
            explanation=req.explanation,
            section_text=req.section_text
        )
        return {"success": True}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/search-related")
def api_search_related(req: SearchRelatedRequest):
    try:
        results = search_related_sections(
            section_id=req.section_id,
            section_number=req.section_number,
            section_title=req.section_title,
            act_title=req.act_title,
            explanation=req.explanation,
            section_text=req.section_text,
            limit=req.limit
        )
        return {"success": True, "results": results}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/search-semantic")
def api_search_semantic(req: SearchSemanticRequest):
    try:
        results = search_semantic_sections(
            query_text=req.query,
            limit=req.limit
        )
        return {"success": True, "results": results}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

class SearchJudgmentsRequest(BaseModel):
    query: str
    page: Optional[int] = 1
    page_size: Optional[int] = 10
    search_mode: Optional[str] = "keyword"

# Global state for judgment AI enrichment pipeline
_sync_state = {
    "status": "idle", # "idle", "running", "stopped", "completed", "failed"
    "progress": 0,
    "total": 0,
    "message": "Enrichment pipeline is idle."
}
_sync_stop_requested = False
_sync_task = None

async def run_enrichment_pipeline():
    global _sync_state, _sync_stop_requested
    _sync_state["status"] = "running"
    _sync_stop_requested = False
    
    try:
        from services.llm_service import enrich_judgment_llm
        
        total_cases = len(_judgments_data)
        _sync_state["total"] = total_cases
        
        print(f"[Pipeline] Starting AI enrichment pipeline for {total_cases} cases...")
        
        while not _sync_stop_requested:
            # Refresh progress count
            enriched_count = sum(1 for j in _judgments_data if j.get("isEnriched"))
            _sync_state["progress"] = enriched_count
            
            # Find next unenriched case (skip those that failed 3 times or more)
            next_case = None
            for j in _judgments_data:
                if not j.get("isEnriched") and j.get("failure_count", 0) < 3:
                    next_case = j
                    break
                    
            if not next_case:
                _sync_state["status"] = "completed"
                _sync_state["message"] = "Enrichment pipeline completed! All remaining eligible cases have been enriched."
                print("[Pipeline] Enrichment pipeline completed successfully!")
                break
                
            j_id = next_case["id"]
            _sync_state["message"] = f"Enriching Case ID {j_id}: '{next_case.get('case_name')}'..."
            print(f"[Pipeline] Processing Case ID {j_id}: '{next_case.get('case_name')}'...")
            
            regex_meta = {
                "case_name": next_case.get("case_name"),
                "court": next_case.get("court"),
                "date": next_case.get("date"),
                "judges": next_case.get("judges"),
                "sections": next_case.get("sections"),
                "articles": next_case.get("articles"),
                "acts": next_case.get("acts")
            }
            
            try:
                # Call LLM Service
                enriched_data = await enrich_judgment_llm(
                    judgment_text=next_case.get("judgment", ""),
                    summary=next_case.get("summary", ""),
                    regex_meta=regex_meta
                )
                
                # Update judgment record
                next_case["isEnriched"] = True
                next_case["enrichment"] = {
                    "legal_issues": enriched_data.get("legal_issues", []),
                    "holding": enriched_data.get("holding", ""),
                    "ratio_decidendi": enriched_data.get("ratio_decidendi", ""),
                    "legal_principles": enriched_data.get("legal_principles", [])
                }
                
                # Update verified metadata
                if enriched_data.get("case_name") and enriched_data["case_name"] != "Unknown Case":
                    next_case["case_name"] = enriched_data["case_name"]
                if enriched_data.get("court") and enriched_data["court"] != "Unknown Court":
                    next_case["court"] = enriched_data["court"]
                if enriched_data.get("date") and enriched_data["date"] != "Unknown Date":
                    next_case["date"] = enriched_data["date"]
                if enriched_data.get("judges") and enriched_data["judges"] != "Not Mentioned":
                    next_case["judges"] = enriched_data["judges"]
                if enriched_data.get("sections"):
                    next_case["sections"] = enriched_data["sections"]
                if enriched_data.get("articles"):
                    next_case["articles"] = enriched_data["articles"]
                if enriched_data.get("acts"):
                    next_case["acts"] = enriched_data["acts"]
                
                # Save judgment to Firestore and local backup
                save_judgment(next_case)
                    
                print(f"[Pipeline] Successfully enriched Case ID {j_id}.")
                
            except Exception as e:
                print(f"[Pipeline Error] Failed to enrich Case ID {j_id}: {str(e)}")
                next_case["failure_count"] = next_case.get("failure_count", 0) + 1
                if next_case["failure_count"] >= 3:
                    # Save judgment to Firestore and local backup
                    save_judgment(next_case)
            
            # Short wait between enrichments to be nice to API limits
            await asyncio.sleep(2.0)
            
        if _sync_stop_requested:
            _sync_state["status"] = "stopped"
            _sync_state["message"] = "Enrichment pipeline stopped by user."
            print("[Pipeline] Enrichment pipeline stopped by user.")
            
    except Exception as e:
        _sync_state["status"] = "failed"
        _sync_state["message"] = f"Pipeline aborted: {str(e)}"
        print(f"[Pipeline Critical Error] {str(e)}")
        traceback.print_exc()

# Global state for Qdrant rebuild index task
_index_rebuild_state = {
    "status": "idle", # "idle", "running", "completed", "failed"
    "progress": 0,
    "total": 0,
    "message": ""
}
_index_rebuild_stop = False

async def run_qdrant_index_rebuild():
    global _index_rebuild_state, _index_rebuild_stop
    _index_rebuild_state["status"] = "running"
    _index_rebuild_stop = False
    
    try:
        from services.judgment_service import index_judgment_in_qdrant
        
        # We index all cases (enriched and unenriched) in Qdrant
        total = len(_judgments_data)
        _index_rebuild_state["total"] = total
        _index_rebuild_state["progress"] = 0
        
        print(f"[Index Rebuild] Indexing {total} cases in Qdrant...")
        
        count = 0
        for item in _judgments_data:
            if _index_rebuild_stop:
                break
                
            j_id = item["id"]
            ratio = item.get("enrichment", {}).get("ratio_decidendi", "") if item.get("enrichment") else ""
            
            _index_rebuild_state["message"] = f"Indexing Case ID {j_id}: '{item.get('case_name')}'..."
            
            # Call synchronous indexer in thread pool
            await asyncio.to_thread(
                index_judgment_in_qdrant,
                j_id=j_id,
                case_name=item.get("case_name", "Unknown Case"),
                court=item.get("court", "Unknown Court"),
                date=item.get("date", "Unknown Date"),
                summary=item.get("summary", ""),
                ratio_decidendi=ratio,
                acts=item.get("acts", []),
                sections=item.get("sections", []),
                articles=item.get("articles", [])
            )
            
            count += 1
            _index_rebuild_state["progress"] = count
            
            # Small yield to not starve event loop
            await asyncio.sleep(0.01)
            
        if _index_rebuild_stop:
            _index_rebuild_state["status"] = "stopped"
            _index_rebuild_state["message"] = "Index rebuilding stopped by user."
        else:
            _index_rebuild_state["status"] = "completed"
            _index_rebuild_state["message"] = f"Successfully indexed {count} cases in Qdrant."
            print(f"[Index Rebuild] Completed successfully. Indexed {count} points.")
            
    except Exception as e:
        _index_rebuild_state["status"] = "failed"
        _index_rebuild_state["message"] = f"Index rebuild failed: {str(e)}"
        print(f"[Index Rebuild Error] {str(e)}")
        traceback.print_exc()


@app.post("/search-judgments")
def api_search_judgments(req: SearchJudgmentsRequest):
    try:
        query = req.query.lower().strip()
        search_mode = getattr(req, "search_mode", "keyword")
        matches = []
        
        # 1. Semantic Concept Search Mode
        if search_mode == "semantic" and query:
            from services.judgment_service import search_semantic_judgments
            print(f"Executing semantic search for query: '{req.query}'...")
            qdrant_results = search_semantic_judgments(req.query, limit=100)
            
            for item in qdrant_results:
                j_id = item.get("judgment_id")
                cached_j = _judgments_lookup.get(j_id)
                if cached_j:
                    res_item = cached_j.copy()
                    if "judgment" in res_item:
                        del res_item["judgment"]
                    # Attach score from Qdrant
                    res_item["score"] = item.get("score", 0)
                    matches.append(res_item)
            
            # Sort by similarity score descending
            matches.sort(key=lambda x: x.get("score", 0), reverse=True)
            
        # 2. Classic Keyword Match Mode
        else:
            for j in _judgments_data:
                if not query:
                    matches.append(j)
                    continue
                    
                in_case_name = query in j.get("case_name", "").lower()
                in_summary = query in j.get("summary", "").lower()
                in_court = query in j.get("court", "").lower()
                in_acts = any(query in act.lower() for act in j.get("acts", []))
                in_sections = any(query in sec.lower() for sec in j.get("sections", []))
                in_articles = any(query in art.lower() for art in j.get("articles", []))
                
                if in_case_name or in_summary or in_court or in_acts or in_sections or in_articles:
                    result_item = j.copy()
                    if "judgment" in result_item:
                        del result_item["judgment"]
                    matches.append(result_item)
                
        total = len(matches)
        start = (req.page - 1) * req.page_size
        end = start + req.page_size
        paginated_results = matches[start:end]
        
        if not query and search_mode != "semantic":
            for item in paginated_results:
                if "judgment" in item:
                    del item["judgment"]
                    
        return {
            "success": True,
            "total": total,
            "page": req.page,
            "page_size": req.page_size,
            "results": paginated_results
        }
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/judgments/{id}")
def api_get_judgment(id: str):
    judgment = _judgments_lookup.get(id)
    if not judgment:
        raise HTTPException(status_code=404, detail="Judgment not found")
    return {"success": True, "judgment": judgment}

@app.post("/judgments/{id}/enrich")
async def api_enrich_judgment(id: str):
    judgment = _judgments_lookup.get(id)
    if not judgment:
        raise HTTPException(status_code=404, detail="Judgment not found")
        
    if judgment.get("isEnriched") and judgment.get("enrichment"):
        return {"success": True, "judgment": judgment}
        
    try:
        from services.llm_service import enrich_judgment_llm
        
        regex_meta = {
            "case_name": judgment.get("case_name"),
            "court": judgment.get("court"),
            "date": judgment.get("date"),
            "judges": judgment.get("judges"),
            "sections": judgment.get("sections"),
            "articles": judgment.get("articles"),
            "acts": judgment.get("acts")
        }
        
        enriched_data = await enrich_judgment_llm(
            judgment_text=judgment.get("judgment", ""),
            summary=judgment.get("summary", ""),
            regex_meta=regex_meta
        )
        
        judgment["isEnriched"] = True
        judgment["enrichment"] = {
            "legal_issues": enriched_data.get("legal_issues", []),
            "holding": enriched_data.get("holding", ""),
            "ratio_decidendi": enriched_data.get("ratio_decidendi", ""),
            "legal_principles": enriched_data.get("legal_principles", [])
        }
        
        if enriched_data.get("case_name") and enriched_data["case_name"] != "Unknown Case":
            judgment["case_name"] = enriched_data["case_name"]
        if enriched_data.get("court") and enriched_data["court"] != "Unknown Court":
            judgment["court"] = enriched_data["court"]
        if enriched_data.get("date") and enriched_data["date"] != "Unknown Date":
            judgment["date"] = enriched_data["date"]
        if enriched_data.get("judges") and enriched_data["judges"] != "Not Mentioned":
            judgment["judges"] = enriched_data["judges"]
        if enriched_data.get("sections"):
            judgment["sections"] = enriched_data["sections"]
        if enriched_data.get("articles"):
            judgment["articles"] = enriched_data["articles"]
        if enriched_data.get("acts"):
            judgment["acts"] = enriched_data["acts"]
            
        save_judgment(judgment)
            
        return {"success": True, "judgment": judgment}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/judgments/sync/status")
def api_judgments_sync_status():
    total_cases = len(_judgments_data)
    enriched_count = sum(1 for j in _judgments_data if j.get("isEnriched"))
    
    return {
        "success": True,
        "enrichment": {
            **_sync_state,
            "total": total_cases,
            "progress": enriched_count,
            "remaining": max(0, total_cases - enriched_count)
        },
        "indexing": _index_rebuild_state
    }

@app.post("/judgments/sync/start")
async def api_judgments_sync_start():
    global _sync_task
    if _sync_state["status"] == "running":
        return {"success": True, "message": "Enrichment pipeline is already running."}
        
    _sync_task = asyncio.create_task(run_enrichment_pipeline())
    return {"success": True, "message": "Enrichment pipeline started in the background."}

@app.post("/judgments/sync/stop")
async def api_judgments_sync_stop():
    global _sync_stop_requested
    if _sync_state["status"] != "running":
        return {"success": True, "message": "Enrichment pipeline is not running."}
        
    _sync_stop_requested = True
    return {"success": True, "message": "Stop requested. Halting pipeline..."}

@app.post("/judgments/sync/rebuild-index")
async def api_judgments_rebuild_index():
    if _index_rebuild_state["status"] == "running":
        return {"success": True, "message": "Index rebuild is already running."}
        
    asyncio.create_task(run_qdrant_index_rebuild())
    return {"success": True, "message": "Index rebuilding started in background."}


class ChatRequest(BaseModel):
    message: str
    history: Optional[List[dict]] = []


def retrieve_rag_context(query: str, limit_qna: int = 3, limit_judgments: int = 2, limit_sections: int = 2) -> str:
    from services.qdrant_service import get_qdrant_client
    from services.embedding_service import get_embedding
    
    client = get_qdrant_client()
    try:
        vector = get_embedding(query)
    except Exception as e:
        print(f"Error generating query embedding: {e}")
        return "No relevant context was found in the database."
        
    context_parts = []
    
    try:
        collections = [c.name for c in client.get_collections().collections]
    except Exception as e:
        print(f"Error checking collections: {e}")
        return "No relevant context was found in the database."
    
    # 1. Search Case Q&A collection
    try:
        if "case_qna" in collections:
            results = client.query_points(
                collection_name="case_qna",
                query=vector,
                limit=limit_qna
            )
            if results and results.points:
                context_parts.append("--- RELATED CASE QUESTIONS & ANSWERS ---")
                for p in results.points:
                    payload = p.payload
                    context_parts.append(
                        f"Case: {payload.get('case_name')}\n"
                        f"Question: {payload.get('question')}\n"
                        f"Answer: {payload.get('answer')}"
                    )
    except Exception as e:
        print(f"Error searching case_qna: {e}")
        
    # 2. Search Legal Judgments collection
    try:
        if "legal_judgments" in collections:
            results = client.query_points(
                collection_name="legal_judgments",
                query=vector,
                limit=limit_judgments
            )
            if results and results.points:
                context_parts.append("--- RELATED CASE PRECEDENTS & SUMMARIES ---")
                for p in results.points:
                    payload = p.payload
                    context_parts.append(
                        f"Case: {payload.get('case_name')}\n"
                        f"Court: {payload.get('court')}\n"
                        f"Date: {payload.get('date')}\n"
                        f"Summary: {payload.get('anchor_text')}"
                    )
    except Exception as e:
        print(f"Error searching legal_judgments: {e}")
        
    # 3. Search Legal Sections collection
    try:
        if "legal_sections" in collections:
            results = client.query_points(
                collection_name="legal_sections",
                query=vector,
                limit=limit_sections
            )
            if results and results.points:
                context_parts.append("--- RELATED LEGISLATIVE ACT SECTIONS ---")
                for p in results.points:
                    payload = p.payload
                    context_parts.append(
                        f"Act: {payload.get('act_title')}\n"
                        f"Section: {payload.get('section_number')} - {payload.get('section_title')}\n"
                        f"Context: {payload.get('anchor_text')}"
                    )
    except Exception as e:
        print(f"Error searching legal_sections: {e}")
        
    if not context_parts:
        return "No relevant context was found in the database."
    return "\n\n".join(context_parts)


def clean_chatbot_response(text: str) -> str:
    import re
    # Remove asterisks completely
    text = text.replace("**", "").replace("*", "")
    
    # Replace markdown horizontal lines like --- or === with a blank line or empty spaces
    text = re.sub(r'(?m)^[ \t]*[-*_]{3,}[ \t]*$', '', text)
    
    # Replace starting dashes/asterisks on lines (e.g., "- item" or "* item") with a unicode bullet (•) or number
    text = re.sub(r'(?m)^(\s*)[-*]\s+', r'\1• ', text)
    
    # Also clean up any loose markdown line dividers
    text = re.sub(r'[-*_]{3,}', '', text)
    
    return text.strip()


@app.post("/chat")
async def chat_endpoint(request: ChatRequest):
    try:
        user_message = request.message
        history = request.history or []
        
        # Check cache
        cache_key = get_chat_cache_key(user_message, history)
        if "entries" in _chat_cache and cache_key in _chat_cache["entries"]:
            print(f"[Chat Cache] HIT for message: '{user_message[:50]}...'")
            cached_data = _chat_cache["entries"][cache_key]
            # Handle both string and dictionary formats for backwards/forwards compatibility
            if isinstance(cached_data, dict):
                reply_content = cached_data.get("reply", "")
            else:
                reply_content = str(cached_data)
            return {"success": True, "reply": reply_content, "cached": True}
            
        print(f"[Chat Cache] MISS for message: '{user_message[:50]}...'")
        
        from services.llm_service import call_llm_chat
        context = retrieve_rag_context(user_message)
        
        system_instruction = """You are LegalAlly Chatbot, an expert citizen legal assistance assistant grounded in the Constitution of India, legislative acts, and judicial precedents.
Your task is to answer the user's legal question accurately and helpfully using the provided context, which includes:
- Related Case Questions & Answers
- Related Case Precedents & Summaries
- Related Legislative Act Sections

Rules:
1. Always base your answers on the provided context. Do not hallucinate or make up laws or facts.
2. If the context is missing, does not contain relevant information, or explicitly says 'No relevant context was found in the database', you MUST state clearly at the very beginning of your response that this information was not available in the database to prevent hallucination, before providing any standard legal principles.
3. Be structured. Do NOT use any asterisks (*) or double asterisks (**) for bolding, emphasis, or lists. Do NOT use dashes (-) for bullet points or horizontal rules (---). Instead, format headers by using ALL CAPS or normal headings without markdown symbols, format lists using numbers (1., 2.) or unicode bullet points (•), and separate sections using blank lines.
4. Keep explanations clear, professional, and accessible to a citizen.
5. Provide citations to acts, sections, or cases if mentioned in the context.

Always end your response with this EXACT legal disclaimer block (as a separate paragraph without any asterisks):
Disclaimer: I am an AI legal assistant. The information provided does not constitute formal legal advice. Please consult a qualified advocate for specific legal issues."""

        rag_prompt = f"""[CONTEXT]
{context}

[USER QUESTION]
{user_message}

Using the context above, provide a comprehensive, structured briefing answering the user's question."""

        reply = await call_llm_chat(prompt=rag_prompt, system_prompt=system_instruction, history=request.history)
        
        # Clean response to ensure no asterisks or dashes are sent to the client
        cleaned_reply = clean_chatbot_response(reply)
        
        # Store in cache
        if "entries" not in _chat_cache:
            _chat_cache["entries"] = {}
        _chat_cache["entries"][cache_key] = {
            "message": user_message,
            "reply": cleaned_reply
        }
        save_chat_cache()
        
        return {"success": True, "reply": cleaned_reply, "cached": False}
    except Exception as e:
        traceback.print_exc()
        err_msg = str(e)
        if not err_msg:
            err_msg = repr(e)
        raise HTTPException(status_code=500, detail=err_msg)


@app.get("/chat/cache/questions")
def api_chat_cache_questions():
    try:
        questions = []
        if "entries" in _chat_cache:
            for entry in _chat_cache["entries"].values():
                if isinstance(entry, dict) and "message" in entry:
                    questions.append(entry["message"])
        unique_questions = list(dict.fromkeys(questions))
        return {"success": True, "questions": unique_questions[:10]}
    except Exception as e:
        err_msg = str(e)
        if not err_msg:
            err_msg = repr(e)
        raise HTTPException(status_code=500, detail=err_msg)


if __name__ == "__main__":
    import uvicorn
    # Read port/host from env if needed
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
