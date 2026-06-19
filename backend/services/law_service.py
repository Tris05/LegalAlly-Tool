import uuid
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
from config import SECTIONS_COLLECTION
from services.qdrant_service import get_qdrant_client
from services.embedding_service import get_embedding

def get_stable_uuid(string_id: str) -> str:
    """Generate a stable, unique UUID v5 from a string key."""
    # Use namespace DNS to make it reproducible
    return str(uuid.uuid5(uuid.NAMESPACE_DNS, string_id))

def initialize_sections_collection():
    """Ensure the legal_sections collection exists in Qdrant with dimension 1024."""
    client = get_qdrant_client()
    
    # Check existing collections
    collections_response = client.get_collections()
    collections = [c.name for c in collections_response.collections]
    
    if SECTIONS_COLLECTION not in collections:
        dimension = 1024 # BAAI/bge-m3 outputs 1024 dimension vectors
        print(f"Creating Qdrant collection '{SECTIONS_COLLECTION}' with dimension {dimension}...")
        client.recreate_collection(
            collection_name=SECTIONS_COLLECTION,
            vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
        )
    else:
        print(f"Qdrant collection '{SECTIONS_COLLECTION}' already exists.")

def index_section(section_id: str, act_id: str, section_number: str, section_title: str, act_title: str, explanation: str, section_text: str):
    """Embed and index a section in Qdrant."""
    client = get_qdrant_client()
    
    # Format the text to embed
    text_to_embed = f"Act: {act_title}\nSection: {section_number} - {section_title}\nText: {section_text}\nExplanation: {explanation}"
    
    # Get embedding vector (always 1024 dimensions)
    vector = get_embedding(text_to_embed)
    
    # Generate stable UUID
    point_id = get_stable_uuid(section_id)
    
    payload = {
        "section_id": section_id,
        "act_id": act_id,
        "section_number": section_number,
        "section_title": section_title,
        "act_title": act_title,
        "anchor_text": text_to_embed[:1000] # Safe preview text
    }
    
    client.upsert(
        collection_name=SECTIONS_COLLECTION,
        points=[
            PointStruct(
                id=point_id,
                vector=vector,
                payload=payload
            )
        ]
    )
    print(f"Indexed section '{section_id}' in Qdrant collection '{SECTIONS_COLLECTION}'.")

def search_related_sections(section_id: str, section_number: str, section_title: str, act_title: str, explanation: str, section_text: str, limit: int = 3) -> list:
    """Find the nearest neighbor sections in Qdrant, excluding the source section itself."""
    client = get_qdrant_client()
    
    text_to_embed = f"Act: {act_title}\nSection: {section_number} - {section_title}\nText: {section_text}\nExplanation: {explanation}"
    vector = get_embedding(text_to_embed)
    
    # We query limit + 1 to account for the possibility of returning the queried section itself
    results = client.query_points(
        collection_name=SECTIONS_COLLECTION,
        query=vector,
        limit=limit + 1
    )
    
    related = []
    if results and results.points:
        for point in results.points:
            p_payload = point.payload
            p_score = point.score
            
            # Exclude the query section itself
            if p_payload.get("section_id") == section_id:
                continue
                
            related.append({
                "section_id": p_payload.get("section_id"),
                "act_id": p_payload.get("act_id"),
                "section_number": p_payload.get("section_number"),
                "section_title": p_payload.get("section_title"),
                "act_title": p_payload.get("act_title"),
                "score": p_score
            })
            
    # Return up to requested limit
    return related[:limit]

def search_semantic_sections(query_text: str, limit: int = 10) -> list:
    """Semantic search across all law sections using the search query."""
    client = get_qdrant_client()
    
    vector = get_embedding(query_text)
    
    results = client.query_points(
        collection_name=SECTIONS_COLLECTION,
        query=vector,
        limit=limit
    )
    
    matches = []
    if results and results.points:
        for point in results.points:
            p_payload = point.payload
            p_score = point.score
            
            matches.append({
                "section_id": p_payload.get("section_id"),
                "act_id": p_payload.get("act_id"),
                "section_number": p_payload.get("section_number"),
                "section_title": p_payload.get("section_title"),
                "act_title": p_payload.get("act_title"),
                "score": p_score
            })
            
    return matches
