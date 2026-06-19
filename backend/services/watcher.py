import os
import json
import asyncio
from qdrant_client.models import PointStruct
from services.law_service import index_section, get_stable_uuid, get_qdrant_client
from config import SECTIONS_COLLECTION
from services.judgment_service import index_judgment_in_qdrant


async def watch_enrichment_file():
    """Background task that monitors sections_enrichment.json and pushes new or modified enrichments to Qdrant."""
    enrichment_file = os.path.join("..", "data", "sections_enrichment.json")
    sections_file = os.path.join("..", "data", "all_sections.json")
    
    # Wait for files to exist
    while not os.path.exists(enrichment_file) or not os.path.exists(sections_file):
        await asyncio.sleep(5)
        
    last_mtime = os.path.getmtime(enrichment_file)
    print(f"[Watcher] Started monitoring {enrichment_file} for manual additions...")
    
    while True:
        await asyncio.sleep(2)  # Check every 2 seconds
        try:
            if os.path.exists(enrichment_file):
                current_mtime = os.path.getmtime(enrichment_file)
                if current_mtime > last_mtime:
                    print(f"[Watcher] Change detected in {enrichment_file}. Running incremental indexer...")
                    last_mtime = current_mtime
                    await run_incremental_index(enrichment_file, sections_file)
        except Exception as e:
            print(f"[Watcher Error] Error monitoring file: {e}")

async def run_incremental_index(enrichment_file: str, sections_file: str):
    def index_sync():
        with open(sections_file, "r", encoding="utf-8") as f:
            sections_list = json.load(f)
            
        metadata = {}
        for sec in sections_list:
            sec_id = sec.get("_id") or sec.get("section_id")
            if sec_id:
                metadata[sec_id] = sec
                
        with open(enrichment_file, "r", encoding="utf-8") as f:
            enrichments = json.load(f)
            
        client = get_qdrant_client()
        
        # Filter sections with actual enrichments
        enriched_ids = [
            sid for sid, data in enrichments.items() 
            if data.get("isEnriched") and data.get("explanation")
        ]
        
        to_index = []
        batch_size = 100
        for i in range(0, len(enriched_ids), batch_size):
            batch_ids = enriched_ids[i:i+batch_size]
            uuid_map = {get_stable_uuid(sid): sid for sid in batch_ids}
            
            try:
                existing = client.retrieve(
                    collection_name=SECTIONS_COLLECTION,
                    ids=list(uuid_map.keys()),
                    with_payload=True,
                    with_vectors=False
                )
                existing_uuids = {point.id: point.payload for point in existing}
                
                for point_uuid, sid in uuid_map.items():
                    if point_uuid not in existing_uuids:
                        to_index.append(sid)
                    else:
                        payload = existing_uuids[point_uuid]
                        enrich_data = enrichments.get(sid, {})
                        explanation = enrich_data.get("explanation", "")
                        anchor_text = payload.get("anchor_text", "") if payload else ""
                        if explanation and explanation not in anchor_text:
                            to_index.append(sid)
            except Exception as e:
                print(f"[Watcher Error] Error checking batch: {e}")
                for sid in batch_ids:
                    to_index.append(sid)
                    
        if not to_index:
            print("[Watcher] No new or updated enrichments found to index.")
            return
            
        print(f"[Watcher] Indexing {len(to_index)} manual enrichments...")
        for i, sid in enumerate(to_index):
            sec_meta = metadata.get(sid)
            enrich_data = enrichments.get(sid)
            if not sec_meta or not enrich_data:
                continue
            try:
                index_section(
                    section_id=sid,
                    act_id=sec_meta.get("act_id", "unknown_act"),
                    section_number=sec_meta.get("section_number", "0"),
                    section_title=sec_meta.get("section_title", "Untitled Section"),
                    act_title=sec_meta.get("act_title", "Unknown Act"),
                    explanation=enrich_data.get("explanation", ""),
                    section_text=sec_meta.get("original_text", "")
                )
                print(f"[Watcher] Successfully indexed section {sid}")
            except Exception as e:
                print(f"[Watcher Error] Failed to index {sid}: {e}")

    await asyncio.to_thread(index_sync)


def load_judgments_json_sync(filepath: str):
    """Synchronous helper to load judgments.json in a background thread."""
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception as e:
        print(f"[Watcher] Error reading {filepath}: {e}")
        return []


async def watch_judgments_file():
    """Background task that monitors judgments.json and pushes new or modified judgments to Qdrant."""
    judgments_file = os.path.join("..", "data", "judgments.json")
    
    # Wait for file to exist
    while not os.path.exists(judgments_file):
        await asyncio.sleep(5)
        
    # Initialize cache state in a background thread
    last_state = {}
    try:
        data = await asyncio.to_thread(load_judgments_json_sync, judgments_file)
        for item in data:
            j_id = item.get("id")
            if j_id:
                enrich = item.get("enrichment") or {}
                ratio = enrich.get("ratio_decidendi", "")
                last_state[j_id] = (
                    item.get("isEnriched", False),
                    item.get("case_name", ""),
                    item.get("summary", ""),
                    ratio
                )
    except Exception as e:
        print(f"[Watcher] Error initializing judgments state cache: {e}")
        
    last_mtime = os.path.getmtime(judgments_file)
    print(f"[Watcher] Started monitoring {judgments_file} for judgment modifications...")
    
    while True:
        await asyncio.sleep(3)  # Check every 3 seconds
        try:
            if os.path.exists(judgments_file):
                current_mtime = os.path.getmtime(judgments_file)
                if current_mtime > last_mtime:
                    print(f"[Watcher] Change detected in {judgments_file}. Running incremental judgment indexer...")
                    last_mtime = current_mtime
                    
                    data = await asyncio.to_thread(load_judgments_json_sync, judgments_file)
                    
                    changed_count = 0
                    for item in data:
                        j_id = item.get("id")
                        if not j_id:
                            continue
                        
                        enrich = item.get("enrichment") or {}
                        ratio = enrich.get("ratio_decidendi", "")
                        current_state = (
                            item.get("isEnriched", False),
                            item.get("case_name", ""),
                            item.get("summary", ""),
                            ratio
                        )
                        
                        # If not in cache or state changed
                        if j_id not in last_state or last_state[j_id] != current_state:
                            # Re-index in Qdrant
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
                            last_state[j_id] = current_state
                            changed_count += 1
                            
                    if changed_count > 0:
                        print(f"[Watcher] Incrementally re-indexed {changed_count} modified judgments in Qdrant.")
        except Exception as e:
            print(f"[Watcher Error] Error monitoring judgments file: {e}")
