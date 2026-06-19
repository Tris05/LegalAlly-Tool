import os
import sys
import json
import uuid
from pathlib import Path

# Add backend directory to path to allow importing local modules
sys.path.append(str(Path(__file__).resolve().parent))

from services.qdrant_service import get_qdrant_client
from services.embedding_service import get_embedding_model, get_embeddings
from qdrant_client.models import Distance, VectorParams, PointStruct

COLLECTION_NAME = "case_qna"
JSON_FILE_NAME = "Case QnA.json"

def get_stable_uuid(string_id: str) -> str:
    """Generate a stable, unique UUID v5 from a string key."""
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, string_id))

def main():
    import argparse
    parser = argparse.ArgumentParser(description="Embed Case QnA pairs and index in Qdrant")
    parser.add_argument("--force", action="store_true", help="Force recreate collection and re-index all QnA pairs")
    args = parser.parse_args()

    print("Starting Case QnA One-Time Embedding Script...")
    
    # 1. Connect to Qdrant
    try:
        client = get_qdrant_client()
        print("Connected to Qdrant client successfully.")
    except Exception as e:
        print(f"Error connecting to Qdrant: {e}")
        sys.exit(1)

    # 2. Check if collection already exists and has points
    try:
        collections_response = client.get_collections()
        collections = [c.name for c in collections_response.collections]
        
        if COLLECTION_NAME in collections and not args.force:
            info = client.get_collection(collection_name=COLLECTION_NAME)
            if info.points_count > 0:
                print(f"Collection '{COLLECTION_NAME}' already exists and contains {info.points_count} points. Resuming indexing of remaining items...")
            else:
                print(f"Collection '{COLLECTION_NAME}' exists but is empty. Proceeding to embed.")
        else:
            if args.force and COLLECTION_NAME in collections:
                print(f"Collection '{COLLECTION_NAME}' recreate forced. All existing QnA vectors will be overwritten.")
            else:
                print(f"Collection '{COLLECTION_NAME}' does not exist. It will be created.")
    except Exception as e:
        print(f"Error checking collections in Qdrant: {e}")
        sys.exit(1)

    # 3. Resolve JSON File Path
    # The file should be in the root data directory
    root_dir = Path(__file__).resolve().parent.parent
    json_path = root_dir / "data" / JSON_FILE_NAME
    if not json_path.exists():
        # Fallback: check in workspace root
        json_path = root_dir / JSON_FILE_NAME
        if not json_path.exists():
            print(f"CRITICAL ERROR: Source file '{JSON_FILE_NAME}' not found.")
            sys.exit(1)

    print(f"Found source file at: {json_path.absolute()}")

    # 4. Load JSON file
    try:
        print("Loading JSON data...")
        with open(json_path, "r", encoding="utf-8") as f:
            qna_data = json.load(f)
        print(f"Successfully loaded {len(qna_data)} Q&A pairs.")
    except Exception as e:
        print(f"Error reading JSON file: {e}")
        sys.exit(1)

    # 5. Initialize/Recreate collection with correct active model dimensions
    try:
        _, _, dimension = get_embedding_model()
        print(f"Active embedding model dimension: {dimension}")
        if args.force or COLLECTION_NAME not in collections:
            print(f"Recreating collection '{COLLECTION_NAME}'...")
            client.recreate_collection(
                collection_name=COLLECTION_NAME,
                vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
            )
        else:
            print(f"Collection '{COLLECTION_NAME}' already exists. Reusing existing collection for incremental index.")
    except Exception as e:
        print(f"Error creating Qdrant collection: {e}")
        sys.exit(1)

    # 6. Embed and Index in Batches
    batch_size = 64
    total_items = len(qna_data)
    points_to_upsert = []
    
    print(f"Starting batch processing (batch size = {batch_size})...")
    
    skipped_count = 0
    indexed_count = 0
    
    for i in range(0, total_items, batch_size):
        batch = qna_data[i : i + batch_size]
        
        # Prepare payloads and stable UUIDs for checking existence
        batch_info = []
        for idx, item in enumerate(batch):
            case_name = item.get("case_name", "Unknown Case")
            date = item.get("judgement_date", "Unknown Date")
            question = item.get("question", "")
            answer = item.get("answer", "")
            text_to_embed = f"Case: {case_name}\nDate: {date}\nQuestion: {question}\nAnswer: {answer}"
            
            q_id = f"qna_{i + idx}_{question[:30]}"
            point_id = get_stable_uuid(q_id)
            
            payload = {
                "case_name": case_name,
                "judgement_date": date,
                "question": question,
                "answer": answer,
                "anchor_text": text_to_embed[:1000]
            }
            batch_info.append({
                "point_id": point_id,
                "text": text_to_embed,
                "payload": payload
            })
            
        # Check if points already exist in Qdrant if we are not forcing recreate
        to_process = []
        if not args.force:
            try:
                point_ids = [bi["point_id"] for bi in batch_info]
                existing = client.retrieve(
                    collection_name=COLLECTION_NAME,
                    ids=point_ids,
                    with_payload=False,
                    with_vectors=False
                )
                existing_ids = {point.id for point in existing}
                
                for bi in batch_info:
                    if bi["point_id"] not in existing_ids:
                        to_process.append(bi)
                    else:
                        skipped_count += 1
            except Exception as e:
                print(f"Error checking existing points at batch {i}: {e}. Falling back to index all in this batch.")
                to_process = batch_info
        else:
            to_process = batch_info
            
        if not to_process:
            # All items in this batch already exist
            continue
            
        # Generate embeddings in batch for new items only
        batch_texts = [bi["text"] for bi in to_process]
        try:
            embeddings = get_embeddings(batch_texts)
            for idx, vector in enumerate(embeddings):
                bi = to_process[idx]
                points_to_upsert.append(
                    PointStruct(
                        id=bi["point_id"],
                        vector=vector,
                        payload=bi["payload"]
                    )
                )
        except Exception as e:
            print(f"Error generating embeddings for batch starting at {i}: {e}")
            sys.exit(1)
            
        # Periodically upsert to Qdrant (every 512 points or at the end of loop)
        if len(points_to_upsert) >= 512 or (i + batch_size) >= total_items:
            try:
                client.upsert(collection_name=COLLECTION_NAME, points=points_to_upsert)
                indexed_count += len(points_to_upsert)
                print(f"Progress: Processed {i + len(batch)} / {total_items} items (Indexed {indexed_count} new, skipped {skipped_count})...")
                points_to_upsert = [] # Clear upsert buffer
            except Exception as e:
                print(f"Error upserting points to Qdrant: {e}")
                sys.exit(1)
                
    # Final upsert in case some points were left in buffer
    if points_to_upsert:
        try:
            client.upsert(collection_name=COLLECTION_NAME, points=points_to_upsert)
            indexed_count += len(points_to_upsert)
        except Exception as e:
            print(f"Error upserting final points to Qdrant: {e}")
            sys.exit(1)
            
    print(f"SUCCESS: Completed indexing! Total new items indexed: {indexed_count}, items already existing (skipped): {skipped_count}")

if __name__ == "__main__":
    main()
