import uuid
from qdrant_client.models import Distance, VectorParams, PointStruct
from services.qdrant_service import get_qdrant_client
from services.embedding_service import get_embedding, get_embedding_model

JUDGMENTS_COLLECTION = "legal_judgments"

def get_stable_uuid(string_id: str) -> str:
    """Generate a stable, unique UUID v5 from a string key."""
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, string_id))

_judgments_collection_initialized = False

def initialize_judgments_collection():
    """Ensure the legal_judgments collection exists in Qdrant with the active embedding model's dimension."""
    global _judgments_collection_initialized
    if _judgments_collection_initialized:
        return
        
    client = get_qdrant_client()
    
    # Get active embedding model dimension dynamically
    _, _, dimension = get_embedding_model()
    
    # Check existing collections
    collections_response = client.get_collections()
    collections = [c.name for c in collections_response.collections]
    
    if JUDGMENTS_COLLECTION not in collections:
        print(f"Creating Qdrant collection '{JUDGMENTS_COLLECTION}' with dimension {dimension}...")
        client.recreate_collection(
            collection_name=JUDGMENTS_COLLECTION,
            vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
        )
    else:
        # Check if the existing collection's dimension matches the active model's dimension
        coll_info = client.get_collection(collection_name=JUDGMENTS_COLLECTION)
        existing_dim = coll_info.config.params.vectors.size
        if existing_dim != dimension:
            print(f"Dimension mismatch for collection '{JUDGMENTS_COLLECTION}' (existing: {existing_dim}, active: {dimension}). Recreating...")
            client.recreate_collection(
                collection_name=JUDGMENTS_COLLECTION,
                vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
            )
        else:
            print(f"Qdrant collection '{JUDGMENTS_COLLECTION}' already exists with correct dimension {dimension}.")
            
    _judgments_collection_initialized = True

def index_judgment_in_qdrant(
    j_id: str,
    case_name: str,
    court: str,
    date: str,
    summary: str,
    ratio_decidendi: str,
    acts: list,
    sections: list,
    articles: list
):
    """Embed and index a judgment in Qdrant."""
    client = get_qdrant_client()
    
    # Ensure collection exists
    initialize_judgments_collection()
    
    # Format the text to embed
    text_to_embed = f"Case Name: {case_name}\nCourt: {court}\nDate: {date}\nSummary: {summary}"
    if ratio_decidendi:
        text_to_embed += f"\nRatio Decidendi: {ratio_decidendi}"
        
    # Get embedding vector (always matching dimensions)
    vector = get_embedding(text_to_embed)
    
    # Generate stable UUID
    point_id = get_stable_uuid(f"judgment_{j_id}")
    
    payload = {
        "judgment_id": j_id,
        "case_name": case_name,
        "court": court,
        "date": date,
        "acts": acts or [],
        "sections": sections or [],
        "articles": articles or [],
        "anchor_text": text_to_embed[:1000]  # Preview text
    }
    
    client.upsert(
        collection_name=JUDGMENTS_COLLECTION,
        points=[
            PointStruct(
                id=point_id,
                vector=vector,
                payload=payload
            )
        ]
    )
    print(f"Indexed judgment '{j_id}' in Qdrant collection '{JUDGMENTS_COLLECTION}'.")

def search_semantic_judgments(query_text: str, limit: int = 10) -> list:
    """Semantic search across all law judgments using Qdrant."""
    client = get_qdrant_client()
    
    # Ensure collection exists
    initialize_judgments_collection()
    
    vector = get_embedding(query_text)
    
    results = client.query_points(
        collection_name=JUDGMENTS_COLLECTION,
        query=vector,
        limit=limit
    )
    
    matches = []
    if results and results.points:
        for point in results.points:
            p_payload = point.payload
            matches.append({
                "judgment_id": p_payload.get("judgment_id"),
                "case_name": p_payload.get("case_name"),
                "court": p_payload.get("court"),
                "date": p_payload.get("date"),
                "score": point.score
            })
            
    return matches
