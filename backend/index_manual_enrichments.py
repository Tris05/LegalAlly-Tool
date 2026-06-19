import os
import json
from qdrant_client import QdrantClient
from config import SECTIONS_COLLECTION
from services.law_service import index_section, get_stable_uuid, get_qdrant_client

def main():
    # Load all_sections.json
    sections_file = os.path.join("..", "data", "all_sections.json")
    enrichment_file = os.path.join("..", "data", "sections_enrichment.json")
    
    if not os.path.exists(sections_file) or not os.path.exists(enrichment_file):
        print("Required files not found in data/!")
        return
        
    print("Loading sections metadata...")
    with open(sections_file, "r", encoding="utf-8") as f:
        sections_list = json.load(f)
        
    # Build metadata lookup map
    metadata = {}
    for sec in sections_list:
        sec_id = sec.get("_id") or sec.get("section_id")
        if sec_id:
            metadata[sec_id] = sec
            
    print("Loading enrichments...")
    with open(enrichment_file, "r", encoding="utf-8") as f:
        enrichments = json.load(f)
        
    client = get_qdrant_client()
    
    # Filter only enriched sections
    enriched_ids = [
        sid for sid, data in enrichments.items() 
        if data.get("isEnriched") and data.get("explanation")
    ]
    
    print(f"Found {len(enriched_ids)} enriched sections in JSON file.")
    
    # We will check Qdrant in batches to see if they are already indexed
    to_index = []
    batch_size = 100
    for i in range(0, len(enriched_ids), batch_size):
        batch_ids = enriched_ids[i:i+batch_size]
        uuid_map = {get_stable_uuid(sid): sid for sid in batch_ids}
        
        try:
            # Query Qdrant for existing IDs with payload
            existing = client.retrieve(
                collection_name=SECTIONS_COLLECTION,
                ids=list(uuid_map.keys()),
                with_payload=True,
                with_vectors=False
            )
            existing_uuids = {}
            for point in existing:
                existing_uuids[point.id] = point.payload
            
            for point_uuid, sid in uuid_map.items():
                if point_uuid not in existing_uuids:
                    to_index.append(sid)
                else:
                    payload = existing_uuids[point_uuid]
                    enrich_data = enrichments.get(sid, {})
                    explanation = enrich_data.get("explanation", "")
                    anchor_text = payload.get("anchor_text", "") if payload else ""
                    # Check if the explanation from JSON is in the anchor_text
                    if explanation and explanation not in anchor_text:
                        print(f"Section {sid} has updated explanation in JSON. Re-indexing...")
                        to_index.append(sid)
        except Exception as e:
            print(f"Error querying Qdrant for batch {i}: {e}")
            # If query fails, fall back to checking/indexing all of them
            for sid in batch_ids:
                to_index.append(sid)
                
    print(f"Found {len(to_index)} sections that need indexing/updating in Qdrant.")
    
    # Index missing sections
    for i, sid in enumerate(to_index):
        sec_meta = metadata.get(sid)
        enrich_data = enrichments.get(sid)
        
        if not sec_meta or not enrich_data:
            print(f"Skipping {sid} due to missing metadata or enrichment data.")
            continue
            
        print(f"[{i+1}/{len(to_index)}] Indexing section {sid}...")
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
        except Exception as e:
            print(f"Failed to index {sid}: {e}")
            
    print("Done!")

if __name__ == "__main__":
    main()
