import os
import sys
import json
import time

# Ensure backend directory is in python path
sys.path.append(os.path.dirname(__file__))

from config import firebase_db as db, USE_LOCAL_DB
from services.qdrant_service import get_qdrant_client
from services.embedding_service import get_embedding_model, get_embeddings
from services.law_service import SECTIONS_COLLECTION, get_stable_uuid as get_sec_uuid
from services.judgment_service import JUDGMENTS_COLLECTION, get_stable_uuid as get_judg_uuid
from qdrant_client.models import VectorParams, Distance, PointStruct

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")

def get_db():
    # We reference the database from config or local module-level cache
    global db
    
    # Try to use already initialized db if present
    if db is not None:
        return db
        
    print("Firestore is currently disabled in config.py (USE_LOCAL_DB=true).")
    print("Attempting direct initialization of Firebase Admin SDK for administrative task...")
    
    try:
        import firebase_admin
        from firebase_admin import credentials, firestore
        
        try:
            firebase_admin.get_app()
        except ValueError:
            proj_id = os.getenv("FIREBASE_PROJECT_ID") or os.getenv("NEXT_PUBLIC_FIREBASE_PROJECT_ID")
            client_email = os.getenv("FIREBASE_CLIENT_EMAIL")
            private_key = os.getenv("FIREBASE_PRIVATE_KEY")
            
            if client_email and private_key:
                private_key = private_key.replace("\\n", "\n")
                cred = credentials.Certificate({
                    "type": "service_account",
                    "project_id": proj_id,
                    "client_email": client_email,
                    "private_key": private_key,
                    "token_uri": "https://oauth2.googleapis.com/token"
                })
                firebase_admin.initialize_app(cred)
            else:
                firebase_admin.initialize_app(options={"projectId": proj_id or "mock-project-id"})
        
        db = firestore.client()
        print("Firebase Admin successfully initialized directly in manage_db.py script.")
        return db
    except Exception as e:
        print(f"ERROR: Failed to initialize Firebase Admin: {e}")
        print("This script requires a working Firebase Firestore connection or correct credentials.")
        sys.exit(1)

def chunk_list(lst, size):
    for i in range(0, len(lst), size):
        yield lst[i:i + size]

def delete_firestore_collection(collection_name, batch_size=200):
    client = get_db()
    coll_ref = client.collection(collection_name)
    docs = list(coll_ref.limit(batch_size).stream())
    deleted = 0
    
    while len(docs) > 0:
        batch = client.batch()
        for doc in docs:
            batch.delete(doc.reference)
        batch.commit()
        deleted += len(docs)
        print(f"  Deleted {deleted} documents from '{collection_name}'...")
        docs = list(coll_ref.limit(batch_size).stream())
        
    print(f"Finished clearing collection '{collection_name}'.")

def cmd_clear_laws():
    print("Clearing 'acts' and 'sections' from Firestore...")
    delete_firestore_collection("acts")
    delete_firestore_collection("sections")
    print("Firestore clear completed successfully.")

def cmd_seed_laws():
    client = get_db()
    acts_file = os.path.join(DATA_DIR, "all_acts.json")
    sections_file = os.path.join(DATA_DIR, "all_sections.json")
    enrichment_file = os.path.join(DATA_DIR, "sections_enrichment.json")
    
    if not os.path.exists(acts_file) or not os.path.exists(sections_file):
        print("ERROR: Source JSON files not found in data/ directory.")
        return
        
    # 1. Seed Acts
    print("Loading acts from JSON...")
    with open(acts_file, "r", encoding="utf-8") as f:
        acts = json.load(f)
    print(f"Loaded {len(acts)} acts.")
    
    # Check existing acts to skip already seeded ones
    try:
        print("Checking existing acts in Firestore...")
        existing_acts = {doc.id for doc in client.collection("acts").select([]).stream()}
        print(f"Found {len(existing_acts)} existing acts in Firestore.")
        acts_to_seed = [act for act in acts if (act.get("_id") or act.get("act_id")) not in existing_acts]
    except Exception as e:
        print(f"Warning: Failed to fetch existing acts: {e}. Seeding all acts...")
        acts_to_seed = acts
        
    if acts_to_seed:
        print(f"Seeding Firestore 'acts' collection with {len(acts_to_seed)} new acts...")
        act_count = 0
        for chunk in chunk_list(acts_to_seed, 500):
            batch = client.batch()
            for act in chunk:
                act_id = act.get("_id") or act.get("act_id")
                doc_ref = client.collection("acts").document(act_id)
                desc = act.get("description")
                if not isinstance(desc, str):
                    desc = json.dumps(desc) if desc else ""
                batch.set(doc_ref, {
                    "act_id": act_id,
                    "title": act.get("title", "Untitled Act"),
                    "act_id_original": act.get("act_id_original", ""),
                    "enactment_date": act.get("enactment_date", ""),
                    "description": desc
                }, merge=True)
            batch.commit()
            act_count += len(chunk)
            print(f"  Seeded {act_count} / {len(acts_to_seed)} acts...")
    else:
        print("All acts already exist in Firestore. Skipping acts seeding.")
        
    # 2. Seed Sections
    print("Loading sections from JSON...")
    with open(sections_file, "r", encoding="utf-8") as f:
        sections = json.load(f)
    print(f"Loaded {len(sections)} sections.")
    
    # Load manual enrichments if any exist
    enrichments = {}
    if os.path.exists(enrichment_file):
        try:
            with open(enrichment_file, "r", encoding="utf-8") as f:
                enrichments = json.load(f)
            print(f"Loaded {len(enrichments)} manual enrichments to merge with sections.")
        except Exception as e:
            print(f"Warning: Failed to load enrichments: {e}")
            
    # Check existing sections to skip already seeded ones
    try:
        print("Checking existing sections in Firestore...")
        existing_sections = {doc.id for doc in client.collection("sections").select([]).stream()}
        print(f"Found {len(existing_sections)} existing sections in Firestore.")
        sections_to_seed = [sec for sec in sections if (sec.get("_id") or sec.get("section_id")) not in existing_sections]
    except Exception as e:
        print(f"Warning: Failed to fetch existing sections: {e}. Seeding all sections...")
        sections_to_seed = sections

    if sections_to_seed:
        print(f"Seeding Firestore 'sections' collection with {len(sections_to_seed)} new sections...")
        sec_count = 0
        for chunk in chunk_list(sections_to_seed, 500):
            batch = client.batch()
            for sec in chunk:
                sec_id = sec.get("_id") or sec.get("section_id")
                doc_ref = client.collection("sections").document(sec_id)
                
                # Check if this section has enrichment data
                enrich = enrichments.get(sec_id, {})
                is_enriched = enrich.get("isEnriched", False)
                
                doc_data = {
                    "section_id": sec_id,
                    "act_id": sec.get("act_id", "unknown_act"),
                    "act_title": sec.get("act_title", "Unknown Act"),
                    "container_type": sec.get("container_type", "none"),
                    "container_id": sec.get("container_id", "ROOT"),
                    "container_title": sec.get("container_title", ""),
                    "section_number": sec.get("section_number", "0"),
                    "section_title": sec.get("section_title", "Untitled Section"),
                    "original_text": sec.get("original_text", ""),
                    "isEnriched": is_enriched
                }
                # Append enrichment details if present
                if is_enriched:
                    doc_data.update({
                        "explanation": enrich.get("explanation", ""),
                        "example": enrich.get("example", ""),
                        "businessImpact": enrich.get("businessImpact", ""),
                        "keyTakeaways": enrich.get("keyTakeaways", []),
                        "importantTerms": enrich.get("importantTerms", []),
                        "enrichedAt": enrich.get("enrichedAt", "")
                    })
                    
                batch.set(doc_ref, doc_data, merge=True)
            batch.commit()
            sec_count += len(chunk)
            print(f"  Seeded {sec_count} / {len(sections_to_seed)} sections...")
    else:
        print("All sections already exist in Firestore. Skipping sections seeding.")
        
    print("Database seeding completed successfully.")

def cmd_seed_judgments():
    client = get_db()
    judgments_file = os.path.join(DATA_DIR, "judgments.json")
    
    if not os.path.exists(judgments_file):
        print(f"ERROR: judgments file not found at {judgments_file}")
        return
        
    print("Loading judgments from JSON...")
    with open(judgments_file, "r", encoding="utf-8") as f:
        judgments = json.load(f)
    print(f"Loaded {len(judgments)} judgments. Seeding Firestore 'judgments' collection...")
    
    count = 0
    for chunk in chunk_list(judgments, 10):
        batch = client.batch()
        for j in chunk:
            j_id = j.get("id")
            doc_ref = client.collection("judgments").document(j_id)
            batch.set(doc_ref, j, merge=True)
        try:
            batch.commit()
            count += len(chunk)
            if count % 100 == 0 or count == len(judgments):
                print(f"  Seeded {count} / {len(judgments)} judgments...")
        except Exception as e:
            print(f"ERROR: Failed to commit batch ending at index {count + len(chunk)}: {e}")
            # Try to upload one by one if batch fails (resilient mode)
            for j in chunk:
                try:
                    j_id = j.get("id")
                    client.collection("judgments").document(j_id).set(j, merge=True)
                except Exception as doc_err:
                    print(f"  CRITICAL: Document ID {j.get('id')} failed to seed: {doc_err}")
            count += len(chunk)
        
    print("Judgments seeding completed successfully.")

def cmd_clean_enrichments():
    sections_file = os.path.join(DATA_DIR, "all_sections.json")
    enrichment_file = os.path.join(DATA_DIR, "sections_enrichment.json")
    
    if not os.path.exists(sections_file):
        print("ERROR: all_sections.json not found.")
        return
    if not os.path.exists(enrichment_file):
        print("No enrichment file found. Nothing to clean.")
        return
        
    print("Loading sections to extract active IDs...")
    with open(sections_file, "r", encoding="utf-8") as f:
        sections = json.load(f)
    active_ids = {sec.get("_id") or sec.get("section_id") for sec in sections if sec.get("_id") or sec.get("section_id")}
    
    print("Loading sections_enrichment.json...")
    with open(enrichment_file, "r", encoding="utf-8") as f:
        enrichments = json.load(f)
        
    original_count = len(enrichments)
    cleaned = {k: v for k, v in enrichments.items() if k in active_ids}
    removed_count = original_count - len(cleaned)
    
    print(f"Original enrichment count: {original_count}")
    print(f"Retained active count: {len(cleaned)} (removed {removed_count} obsolete enrichments)")
    
    with open(enrichment_file, "w", encoding="utf-8") as f:
        json.dump(cleaned, f, indent=2, ensure_ascii=False)
    print("Successfully cleaned sections_enrichment.json.")

def cmd_rebuild_qdrant_sections():
    sections_file = os.path.join(DATA_DIR, "all_sections.json")
    enrichment_file = os.path.join(DATA_DIR, "sections_enrichment.json")
    
    if not os.path.exists(sections_file):
        print("ERROR: all_sections.json not found.")
        return
        
    print("Loading sections from JSON...")
    with open(sections_file, "r", encoding="utf-8") as f:
        sections = json.load(f)
        
    enrichments = {}
    if os.path.exists(enrichment_file):
        with open(enrichment_file, "r", encoding="utf-8") as f:
            enrichments = json.load(f)
            
    client = get_qdrant_client()
    _, _, dimension = get_embedding_model()
    
    print(f"Recreating Qdrant collection '{SECTIONS_COLLECTION}' with dimension {dimension}...")
    client.recreate_collection(
        collection_name=SECTIONS_COLLECTION,
        vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
    )
    
    # Bulk index in batches
    batch_size = 32
    total_indexed = 0
    print(f"Starting vector indexing of {len(sections)} sections...")
    
    for idx in range(0, len(sections), batch_size):
        batch = sections[idx : idx + batch_size]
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
            
            enrich_data = enrichments.get(sec_id, {})
            explanation = enrich_data.get("explanation", "")
            
            text_to_embed = f"Act: {act_title}\nSection: {sec_num} - {sec_title}\nText: {sec_text}\nExplanation: {explanation}"
            text_to_embed = text_to_embed[:8000]
            texts_to_embed.append(text_to_embed)
            
            payloads.append({
                "section_id": sec_id,
                "act_id": act_id,
                "section_number": sec_num,
                "section_title": sec_title,
                "act_title": act_title,
                "anchor_text": text_to_embed[:1000]
            })
            point_ids.append(get_sec_uuid(sec_id))
            
        try:
            embeddings = get_embeddings(texts_to_embed)
            points = [
                PointStruct(id=pid, vector=emb, payload=pay)
                for pid, emb, pay in zip(point_ids, embeddings, payloads)
            ]
            client.upsert(collection_name=SECTIONS_COLLECTION, points=points)
            total_indexed += len(batch)
            print(f"  Indexed {total_indexed} / {len(sections)} sections in Qdrant...")
        except Exception as e:
            print(f"ERROR indexing batch starting at index {idx}: {e}")
            
    print(f"Successfully rebuilt Qdrant collection '{SECTIONS_COLLECTION}'.")

def cmd_rebuild_qdrant_judgments():
    judgments_file = os.path.join(DATA_DIR, "judgments.json")

    if not os.path.exists(judgments_file):
        print("ERROR: judgments.json not found.")
        return

    print("Loading judgments from JSON...")
    with open(judgments_file, "r", encoding="utf-8") as f:
        judgments = json.load(f)

    client = get_qdrant_client()
    _, _, dimension = get_embedding_model()

    # ==========================================================
    # CREATE COLLECTION IF IT DOES NOT EXIST
    # ==========================================================

    try:
        collection_info = client.get_collection(
            JUDGMENTS_COLLECTION
        )

        already_indexed = client.count(
            collection_name=JUDGMENTS_COLLECTION,
            exact=True
        ).count

        print(
            f"Collection '{JUDGMENTS_COLLECTION}' already exists."
        )

        print(
            f"Found {already_indexed} indexed judgments."
        )

    except Exception:

        print(
            f"Collection '{JUDGMENTS_COLLECTION}' not found."
        )

        print(
            f"Creating collection with dimension {dimension}..."
        )

        client.create_collection(
            collection_name=JUDGMENTS_COLLECTION,
            vectors_config=VectorParams(
                size=dimension,
                distance=Distance.COSINE,
            ),
        )

        already_indexed = 0

    # ==========================================================
    # RESUME FROM LAST INDEXED POSITION
    # ==========================================================

    if already_indexed >= len(judgments):
        print(
            "All judgments already indexed."
        )
        return

    print(
        f"Resuming from judgment "
        f"{already_indexed + 1} of {len(judgments)}"
    )

    judgments_to_index = judgments[
        already_indexed:
    ]

    batch_size = 32

    total_indexed = already_indexed

    print(
        f"Starting indexing of "
        f"{len(judgments_to_index)} remaining judgments..."
    )

    # ==========================================================
    # INDEX
    # ==========================================================

    for idx in range(
        0,
        len(judgments_to_index),
        batch_size
    ):

        batch = judgments_to_index[
            idx : idx + batch_size
        ]

        texts_to_embed = []
        payloads = []
        point_ids = []

        for j in batch:

            j_id = j.get("id")

            case_name = j.get(
                "case_name",
                "Unknown Case"
            )

            court = j.get(
                "court",
                "Unknown Court"
            )

            date = j.get(
                "date",
                "Unknown Date"
            )

            summary = j.get(
                "summary",
                ""
            )

            enrich = (
                j.get("enrichment")
                or {}
            )

            ratio = enrich.get(
                "ratio_decidendi",
                ""
            )

            text_to_embed = (
                f"Case Name: {case_name}\n"
                f"Court: {court}\n"
                f"Date: {date}\n"
                f"Summary: {summary}"
            )

            if ratio:

                text_to_embed += (
                    f"\nRatio Decidendi: "
                    f"{ratio}"
                )

            text_to_embed = text_to_embed[:8000]

            texts_to_embed.append(
                text_to_embed
            )

            payloads.append({
                "judgment_id": j_id,
                "case_name": case_name,
                "court": court,
                "date": date,
                "acts": j.get("acts") or [],
                "sections": j.get("sections") or [],
                "articles": j.get("articles") or [],
                "anchor_text":
                    text_to_embed[:1000]
            })

            point_ids.append(
                get_judg_uuid(
                    f"judgment_{j_id}"
                )
            )

        try:

            embeddings = get_embeddings(
                texts_to_embed
            )

            points = [
                PointStruct(
                    id=pid,
                    vector=emb,
                    payload=pay
                )
                for pid, emb, pay
                in zip(
                    point_ids,
                    embeddings,
                    payloads
                )
            ]

            client.upsert(
                collection_name=JUDGMENTS_COLLECTION,
                points=points
            )

            total_indexed += len(batch)

            print(
                f"Indexed "
                f"{total_indexed:,} / "
                f"{len(judgments):,}"
            )

        except Exception as e:

            print(
                f"ERROR indexing batch "
                f"starting at {idx}: {e}"
            )

    print(
        f"\nSuccessfully indexed "
        f"{total_indexed:,} judgments."
    )

def cmd_all_laws_refresh():
    print("=== STARTING FULL STATUTORY LAWS REFRESH PIPELINE ===")
    cmd_clear_laws()
    cmd_seed_laws()
    cmd_clean_enrichments()
    cmd_rebuild_qdrant_sections()
    print("=== FULL STATUTORY LAWS REFRESH PIPELINE COMPLETED SUCCESSFULLY ===")

def main():
    if len(sys.argv) < 2:
        print("Legal Ally Database Maintenance Tool")
        print("Usage: python backend/manage_db.py <command>")
        print("\nCommands:")
        print("  seed-judgments          Bulk seed judgments.json to Firestore")
        print("  clear-laws              Delete all documents in Firestore 'acts' & 'sections'")
        print("  seed-laws               Seed acts and sections to Firestore (merging enrichments)")
        print("  clean-enrichments       Remove obsolete IDs from sections_enrichment.json")
        print("  rebuild-qdrant-sections Rebuild Qdrant vector collection for statutory sections")
        print("  rebuild-qdrant-judgments Rebuild Qdrant vector collection for case judgments")
        print("  all-laws-refresh        Full pipeline: clear laws -> seed laws -> clean -> Qdrant sections rebuild")
        sys.exit(1)
        
    command = sys.argv[1]
    
    start_time = time.time()
    if command == "seed-judgments":
        cmd_seed_judgments()
    elif command == "clear-laws":
        cmd_clear_laws()
    elif command == "seed-laws":
        cmd_seed_laws()
    elif command == "clean-enrichments":
        cmd_clean_enrichments()
    elif command == "rebuild-qdrant-sections":
        cmd_rebuild_qdrant_sections()
    elif command == "rebuild-qdrant-judgments":
        cmd_rebuild_qdrant_judgments()
    elif command == "all-laws-refresh":
        cmd_all_laws_refresh()
    else:
        print(f"ERROR: Unknown command '{command}'")
        sys.exit(1)
        
    print(f"\nExecution finished in {time.time() - start_time:.2f} seconds.")

if __name__ == "__main__":
    main()
