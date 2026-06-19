import json
import asyncio
from pathlib import Path
from services.qdrant_service import classify_clause
from services.llm_service import analyze_clause_risk_llm, analyze_clauses_risk_llm_batch, explain_audit_report_llm

# Load clause library configuration
LIBRARY_PATH = Path(__file__).resolve().parent.parent / "clause_library.json"
with open(LIBRARY_PATH, "r", encoding="utf-8") as f:
    LIBRARY_DATA = json.load(f)

CLAUSE_LIBRARY = LIBRARY_DATA.get("clauseLibrary", [])

# Standard Statute Mapping for Indian Jurisprudence
STATUTE_MAPPING = {
    "Parties": ["Indian Contract Act, 1872"],
    "Definitions": ["Indian Contract Act, 1872"],
    "Purpose / Recitals": ["Indian Contract Act, 1872"],
    "Effective Date": ["Indian Contract Act, 1872"],
    "Term / Duration": ["Indian Contract Act, 1872"],
    "Scope of Services": ["Indian Contract Act, 1872"],
    "Deliverables": ["Indian Contract Act, 1872"],
    "Performance Obligations": ["Indian Contract Act, 1872"],
    "Milestones": ["Indian Contract Act, 1872"],
    "Acceptance Criteria": ["Indian Contract Act, 1872"],
    "Payment Terms": ["Indian Contract Act, 1872"],
    "Pricing / Fees": ["Indian Contract Act, 1872"],
    "Invoicing": ["Central Goods and Services Tax (CGST) Act, 2017"],
    "Taxes": ["Income Tax Act, 1961", "Central Goods and Services Tax (CGST) Act, 2017"],
    "Refunds": ["Indian Contract Act, 1872"],
    "Late Payment Charges": ["Interest Act, 1978", "Micro, Small and Medium Enterprises Development (MSMED) Act, 2006"],
    "Security Deposit": ["Transfer of Property Act, 1882"],
    "Property Description": ["Transfer of Property Act, 1882", "Registration Act, 1908"],
    "Rent": ["Transfer of Property Act, 1882"],
    "Maintenance": ["Transfer of Property Act, 1882"],
    "Utilities": ["Transfer of Property Act, 1882"],
    "Possession": ["Transfer of Property Act, 1882", "Registration Act, 1908"],
    "Lock-in Period": ["Indian Contract Act, 1872"],
    "Property Use Restrictions": ["Transfer of Property Act, 1882"],
    "Job Role / Designation": ["Shops and Establishments Act"],
    "Compensation": ["Payment of Wages Act, 1936", "Minimum Wages Act, 1948"],
    "Working Hours": ["Factories Act, 1948", "Shops and Establishments Act"],
    "Leave & Benefits": ["Maternity Benefit Act, 1961", "Factories Act, 1948"],
    "Confidentiality": ["Indian Contract Act, 1872", "Digital Personal Data Protection (DPDP) Act, 2023"],
    "Termination": ["Indian Contract Act, 1872"],
    "Liability": ["Indian Contract Act, 1872"],
    "Indemnity": ["Indian Contract Act, 1872 (Section 124, 125)"],
    "Arbitration": ["Arbitration and Conciliation Act, 1996"],
    "Governing Law": ["Indian Contract Act, 1872"],
    "Jurisdiction": ["Code of Civil Procedure, 1908"],
    "Force Majeure": ["Indian Contract Act, 1872 (Section 56 - Doctrine of Frustration)"],
    "Intellectual Property": ["Copyright Act, 1957", "Patents Act, 1970", "Trademarks Act, 1999"],
    "Notice": ["Indian Contract Act, 1872"],
    "Findings": ["Code of Civil Procedure, 1908"],
    "Court Directions / Orders": ["Code of Civil Procedure, 1908"],
    "Authority Details": ["Right to Information Act, 2005"],
    "Information Requested": ["Right to Information Act, 2005"],
    "Relief Sought": ["Code of Civil Procedure, 1908"]
}

def normalize_doc_type(val: str) -> str:
    """Normalize document type strings for exact / fuzzy matching."""
    if not val:
        return ""
    norm = val.lower().strip()
    norm = norm.replace("and", "&")
    norm = norm.replace("  ", " ")
    norm = norm.replace("/", " ")
    norm = norm.replace("-", " ")
    return "".join(c for c in norm if c.isalnum() or c in ["&", " "]).strip()

async def process_clause_audit(clause: dict) -> dict:
    """
    Classify a clause via Qdrant semantic search, and if it's not 'Other',
    perform an LLM risk analysis. Returns the enriched clause object.
    """
    title = clause.get("title", "")
    text = clause.get("text", "")
    
    # 1. Similarity search in Qdrant
    clause_type = classify_clause(text)
    
    # 2. Risk analysis of clause if not classified as 'Other'
    risk_info = {
        "riskLevel": "Low",
        "issue": "None",
        "reason": "Standard provisions.",
        "recommendation": "Accept as drafted."
    }
    
    # We analyze it anyway if it is a matched clause to identify risks
    if clause_type != "Other":
        try:
            risk_info = await analyze_clause_risk_llm(text)
        except Exception as e:
            print(f"Error analyzing risk for clause '{title}': {str(e)}")
            risk_info = {
                "riskLevel": "Medium",
                "issue": "Analysis Failed",
                "reason": f"Failed to perform AI analysis: {str(e)}",
                "recommendation": "Review manually."
            }

    return {
        "title": title,
        "text": text,
        "clauseType": clause_type,
        "riskLevel": risk_info.get("riskLevel", "Low"),
        "issue": risk_info.get("issue", ""),
        "reason": risk_info.get("reason", ""),
        "recommendation": risk_info.get("recommendation", "")
    }

async def run_full_analysis(document_type: str, raw_clauses: list[dict]) -> dict:
    """
    Analyze all clauses, check for missing requirements, calculate risk score,
    perform statute mapping, and generate summaries.
    """
    # 1. Run Qdrant classification for all clauses in parallel (using asyncio.to_thread since classify_clause is synchronous)
    async def classify_and_enrich(clause: dict):
        text = clause.get("text", "")
        clause_type = await asyncio.to_thread(classify_clause, text)
        return {
            "title": clause.get("title", ""),
            "text": text,
            "clauseType": clause_type,
            "riskLevel": "Low",
            "issue": "None",
            "reason": "Standard provisions.",
            "recommendation": "Accept as drafted."
        }

    classified_tasks = [classify_and_enrich(c) for c in raw_clauses]
    audited_clauses = await asyncio.gather(*classified_tasks)

    # 2. Batch and perform LLM Risk Analysis for clauses that are not classified as "Other"
    clauses_to_analyze = []
    for idx, c in enumerate(audited_clauses):
        if c["clauseType"] != "Other":
            clauses_to_analyze.append({
                "original_index": idx,
                "clauseType": c["clauseType"],
                "title": c["title"],
                "text": c["text"]
            })

    BATCH_SIZE = 5
    if clauses_to_analyze:
        # Split into batches of size BATCH_SIZE
        batches = [clauses_to_analyze[i:i + BATCH_SIZE] for i in range(0, len(clauses_to_analyze), BATCH_SIZE)]
        
        async def process_batch(batch):
            try:
                results = await analyze_clauses_risk_llm_batch(batch)
                
                # Check if all items in the batch are present in results. If not, trigger fallback.
                missing_any = any(item["original_index"] not in results for item in batch)
                if missing_any:
                    print("Some clauses were missing from the batch LLM response. Triggering fallback.")
                    raise ValueError("Incomplete batch response")
                    
                return results
            except Exception as e:
                print(f"Error processing batch: {str(e)}. Falling back to individual analysis for this batch.")
                fallback_results = {}
                for item in batch:
                    try:
                        risk_info = await analyze_clause_risk_llm(item["text"])
                        fallback_results[item["original_index"]] = risk_info
                    except Exception as ie:
                        print(f"Individual fallback failed for clause '{item['title']}': {str(ie)}")
                        fallback_results[item["original_index"]] = {
                            "riskLevel": "Medium",
                            "issue": "Analysis Failed",
                            "reason": f"Failed to perform AI analysis: {str(ie)}",
                            "recommendation": "Review manually."
                        }
                return fallback_results

        # Process all batches in parallel (they serialize internally via the LLM semaphore)
        batch_tasks = [process_batch(b) for b in batches]
        batch_results = await asyncio.gather(*batch_tasks)
        
        # Merge results back into audited_clauses
        for res in batch_results:
            for orig_idx, risk_info in res.items():
                audited_clauses[orig_idx].update({
                    "riskLevel": risk_info.get("riskLevel", "Low"),
                    "issue": risk_info.get("issue", ""),
                    "reason": risk_info.get("reason", ""),
                    "recommendation": risk_info.get("recommendation", "")
                })

    # 3. Extract found clause types (excluding duplicates and "Other")
    found_types = list(set([c["clauseType"] for c in audited_clauses if c["clauseType"] != "Other"]))
    
    # 3. Retrieve document checklist based on applicableDocuments
    normalized_doc = normalize_doc_type(document_type)
    
    # Identify which clauses in the library list this document type
    required_clauses = []
    for clause in CLAUSE_LIBRARY:
        applicable_docs = [normalize_doc_type(doc) for doc in clause.get("applicableDocuments", [])]
        if normalized_doc in applicable_docs:
            required_clauses.append({
                "type": clause["clauseType"],
                "riskIfMissing": clause.get("riskIfMissing", "Medium")
            })
            
    # Default to NDA requirements if no matching required clauses found
    if not required_clauses and normalized_doc != "other":
        for clause in CLAUSE_LIBRARY:
            applicable_docs = [normalize_doc_type(doc) for doc in clause.get("applicableDocuments", [])]
            if "nda" in applicable_docs:
                required_clauses.append({
                    "type": clause["clauseType"],
                    "riskIfMissing": clause.get("riskIfMissing", "Medium")
                })
    
    missing_clauses = []
    score_deductions = 0
    detailed_missing_records = []
    
    # Check for missing required clauses
    for req in required_clauses:
        req_type = req["type"]
        risk_if_missing = req["riskIfMissing"]
        
        if req_type not in found_types:
            missing_clauses.append(req_type)
            if risk_if_missing == "High":
                score_deductions += 15
                detailed_missing_records.append({"title": req_type, "importance": "Critical", "penalty": -15})
            elif risk_if_missing == "Medium":
                score_deductions += 10
                detailed_missing_records.append({"title": req_type, "importance": "Important", "penalty": -10})
            else:
                score_deductions += 5
                detailed_missing_records.append({"title": req_type, "importance": "Minor", "penalty": -5})

    # 4. Process found clauses and deduct risk scores
    high_risk_findings = []
    findings_list = []
    
    for c in audited_clauses:
        c_type = c["clauseType"]
        c_title = c["title"]
        risk_level = c["riskLevel"].strip().capitalize()
        
        if c_type == "Other":
            continue
            
        # Deduct score based on risk level
        if risk_level == "High":
            score_deductions += 20
            high_risk_findings.append({
                "clause": c_type,
                "title": c_title,
                "risk": "High",
                "issue": c["issue"],
                "reason": c["reason"],
                "recommendation": c["recommendation"]
            })
        elif risk_level == "Medium":
            score_deductions += 10
        elif risk_level == "Low":
            score_deductions += 5
            
        findings_list.append(c)

    # 5. Calculate final Risk Score (starts at 100, capped at 0)
    risk_score = max(0, 100 - score_deductions)
    
    # Risk Level mapping
    if risk_score >= 80:
        risk_level = "Low"
    elif risk_score >= 50:
        risk_level = "Medium"
    else:
        risk_level = "High"

    # 6. Statute Mapping (RAG mapping)
    applicable_laws = set()
    for c_type in found_types:
        acts = STATUTE_MAPPING.get(c_type, ["Indian Contract Act, 1872"])
        for act in acts:
            applicable_laws.add(act)
    # Add laws for missing clauses
    for req_type in missing_clauses:
        acts = STATUTE_MAPPING.get(req_type, ["Indian Contract Act, 1872"])
        for act in acts:
            applicable_laws.add(act)
            
    applicable_laws_list = sorted(list(applicable_laws))

    # 7. Generate Recommendations
    recommendations = []
    # Add recommendations for missing clauses
    for req_type in missing_clauses:
        recommendations.append(f"Add a {req_type} clause to cover legal obligations.")
    # Add recommendations for high/medium risks
    for c in audited_clauses:
        if c["riskLevel"].strip().capitalize() in ["High", "Medium"] and c["recommendation"]:
            recommendations.append(c["recommendation"])
            
    # De-duplicate recommendations
    recommendations = list(dict.fromkeys(recommendations))

    # 8. Plain English Explanation
    found_titles = [c["title"] for c in audited_clauses if c["clauseType"] != "Other"]
    if not found_titles:
        found_titles = ["None detected"]
        
    risks_summary = [f"{f['clause']}: {f['issue']}" for f in high_risk_findings]
    if not risks_summary:
        risks_summary = ["No high risk clauses found"]

    try:
        explanation = await explain_audit_report_llm(
            document_type=document_type,
            clauses_found=found_titles,
            missing_clauses=missing_clauses,
            risks=risks_summary,
            applicable_laws=applicable_laws_list
        )
    except Exception as e:
        print(f"Error generating plain English summary: {str(e)}")
        explanation = {
            "overview": f"This agreement has been classified as a {document_type}.",
            "auditFindings": "An audit has been conducted but AI explanation generation failed.",
            "plainExplanation": "Please review the checklist, missing clauses, and individual risk items on the details panel."
        }

    return {
        "documentType": document_type,
        "riskScore": risk_score,
        "riskLevel": risk_level,
        "clausesFound": audited_clauses,
        "missingClauses": detailed_missing_records,
        "highRiskFindings": high_risk_findings,
        "applicableLaws": applicable_laws_list,
        "explanation": explanation,
        "recommendations": recommendations[:5]  # Limit to top 5 recommendations
    }
