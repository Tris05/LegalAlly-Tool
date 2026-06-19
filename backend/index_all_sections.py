import os
import json
from qdrant_client.models import PointStruct
from services.law_service import get_stable_uuid, get_qdrant_client
from services.embedding_service import get_embeddings
from config import SECTIONS_COLLECTION

def main():
    sections_file = os.path.join("..", "data", "all_sections.json")
    enrichment_file = os.path.join("..", "data", "sections_enrichment.json")
    
    if not os.path.exists(sections_file):
        print("data/all_sections.json not found!")
        return
        
    print("Loading sections from data/all_sections.json...")
    with open(sections_file, "r", encoding="utf-8") as f:
        sections = json.load(f)
        
    print(f"Loaded {len(sections)} sections.")
    
    # Load existing enrichments to get explanation if present
    enrichments = {}
    if os.path.exists(enrichment_file):
        print("Loading existing enrichments...")
        try:
            with open(enrichment_file, "r", encoding="utf-8") as f:
                enrichments = json.load(f)
        except Exception as e:
            print(f"Failed to load enrichments: {e}")
            
    client = get_qdrant_client()
    
    # Check existing IDs in Qdrant to avoid re-embedding
    print("Scrolling Qdrant to find already indexed sections...")
    existing_ids = set()
    next_page_offset = None
    while True:
        try:
            records, next_page_offset = client.scroll(
                collection_name=SECTIONS_COLLECTION,
                limit=1000,
                with_payload=True,
                with_vectors=False,
                offset=next_page_offset
            )
            for r in records:
                if r.payload and "section_id" in r.payload:
                    existing_ids.add(r.payload["section_id"])
            if next_page_offset is None:
                break
        except Exception as e:
            print(f"Error scrolling Qdrant: {e}")
            break
            
    print(f"Found {len(existing_ids)} sections already indexed in Qdrant.")
    
    # Filter out already indexed sections
    to_index = [sec for sec in sections if (sec.get("_id") or sec.get("section_id")) not in existing_ids]
    print(f"{len(to_index)} sections need to be indexed.")
    
    if not to_index:
        print("All sections are already indexed!")
        return
        
    # Bulk index in batches
    batch_size = 128
    for idx in range(0, len(to_index), batch_size):
        batch = to_index[idx : idx + batch_size]
        texts_to_embed = []
        payloads = []
        point_ids = []
        
        for sec in batch:
            sec_id = sec.get("_id") or sec.get("section_id")
            act_id = sec.get("act_id", "unknown_act")
            sec_num = sec.get("section_number", "0")
            sec_title = sec.get("section_title", "Untitled Section")
            act_title = sec.get("act_title", "Unknown Act")
            sec_text = sec.get("original_text", "")
            
            # Use explanation from enrichment file if available
            enrich_data = enrichments.get(sec_id, {})
            explanation = enrich_data.get("explanation", "")
            
            text_to_embed = f"Act: {act_title}\nSection: {sec_num} - {sec_title}\nText: {sec_text}\nExplanation: {explanation}"
            texts_to_embed.append(text_to_embed)
            
            payloads.append({
                "section_id": sec_id,
                "act_id": act_id,
                "section_number": sec_num,
                "section_title": sec_title,
                "act_title": act_title,
                "anchor_text": text_to_embed[:1000]
            })
            point_ids.append(get_stable_uuid(sec_id))
            
        print(f"Embedding and upserting batch {idx//batch_size + 1}/{(len(to_index) - 1)//batch_size + 1} ({len(batch)} items)...")
        try:
            embeddings = get_embeddings(texts_to_embed)
            points = [
                PointStruct(id=pid, vector=emb, payload=pay)
                for pid, emb, pay in zip(point_ids, embeddings, payloads)
            ]
            client.upsert(
                collection_name=SECTIONS_COLLECTION,
                points=points
            )
        except Exception as e:
            print(f"Error indexing batch starting at index {idx}: {e}")
            
    print("All sections successfully embedded and indexed!")

if __name__ == "__main__":
    main()
