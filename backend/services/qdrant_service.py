import os
import json
from pathlib import Path
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from config import QDRANT_URL, QDRANT_API_KEY, QDRANT_PATH
from services.embedding_service import get_embedding_model, get_embeddings, get_embedding

COLLECTION_NAME = "clause_library"
_client = None

def get_qdrant_client() -> QdrantClient:
    """Initialize and return Qdrant Client based on config."""
    global _client
    if _client is not None:
        return _client

    # Connect to Qdrant server (defaulting to Docker container on localhost:6333)
    if QDRANT_URL:
        if "localhost" in QDRANT_URL or "127.0.0.1" in QDRANT_URL:
            print("Connecting to Qdrant Docker container (host='localhost', port=6333)...")
            _client = QdrantClient(host="localhost", port=6333, check_compatibility=False)
        else:
            print(f"Connecting to Qdrant server at {QDRANT_URL}...")
            _client = QdrantClient(url=QDRANT_URL, api_key=QDRANT_API_KEY, check_compatibility=False)
    else:
        # If QDRANT_URL is not set, we run in Local Mode on Disk
        print(f"Initializing local in-process Qdrant database at {QDRANT_PATH}...")
        _client = QdrantClient(path=QDRANT_PATH)
        
    return _client

def initialize_database():
    """Ensure the Qdrant collection exists and is seeded with the clause library."""
    client = get_qdrant_client()
    
    # Check if collection exists
    collections_response = client.get_collections()
    collections = [c.name for c in collections_response.collections]
    
    if COLLECTION_NAME in collections:
        # Check if it has points
        info = client.get_collection(collection_name=COLLECTION_NAME)
        if info.points_count > 0:
            print(f"Qdrant collection '{COLLECTION_NAME}' already contains {info.points_count} points. Skipping seeding.")
            return

    # If collection doesn't exist or is empty, recreate and seed
    _, _, dimension = get_embedding_model()
    print(f"Recreating Qdrant collection '{COLLECTION_NAME}' with dimension {dimension}...")
    
    client.recreate_collection(
        collection_name=COLLECTION_NAME,
        vectors_config=VectorParams(size=dimension, distance=Distance.COSINE),
    )
    
    # Load library file
    library_path = Path(__file__).resolve().parent.parent / "clause_library.json"
    if not library_path.exists():
        print(f"ERROR: Clause library file not found at {library_path}. Cannot seed Qdrant.")
        return

    with open(library_path, "r", encoding="utf-8") as f:
        library_data = json.load(f)

    clauses_to_seed = library_data.get("clauseLibrary", [])
    points = []
    point_id = 1

    # For each clause, we embed its description, purpose, and examples separately
    # so we have multiple references to capture different phrasing of that clause
    for clause in clauses_to_seed:
        clause_type = clause["clauseType"]
        description = clause["description"]
        purpose = clause.get("purpose", "")
        examples = clause.get("examplePhrases", [])

        # Add description, purpose, and examples to the list of texts to embed
        texts_to_embed = [description]
        if purpose:
            texts_to_embed.append(purpose)
            texts_to_embed.append(f"{description} Purpose: {purpose}")
        texts_to_embed.extend(examples)
        
        print(f"Generating embeddings for clause type '{clause_type}' ({len(texts_to_embed)} samples)...")
        embeddings = get_embeddings(texts_to_embed)

        for text, vector in zip(texts_to_embed, embeddings):
            points.append(
                PointStruct(
                    id=point_id,
                    vector=vector,
                    payload={"clause_type": clause_type, "anchor_text": text[:500]},
                )
            )
            point_id += 1

    if points:
        client.upsert(collection_name=COLLECTION_NAME, points=points)
        print(f"Successfully seeded Qdrant with {len(points)} anchor points for clause classification.")

def classify_clause(clause_text: str, score_threshold: float = 0.35) -> str:
    """
    Classify an extracted clause by embedding its text and performing 
    a similarity search in Qdrant using the Query API. Returns the clause type 
    (e.g. 'Liability') or 'Other' if similarity score is below the threshold.
    """
    client = get_qdrant_client()
    vector = get_embedding(clause_text)

    try:
        # Perform similarity search using query_points
        results = client.query_points(
            collection_name=COLLECTION_NAME,
            query=vector,
            limit=1,
        )

        if results and results.points:
            top_match = results.points[0]
            score = top_match.score
            clause_type = top_match.payload.get("clause_type", "Other")
            print(f"Classified clause (Score: {score:.4f}) -> '{clause_type}'")
            if score >= score_threshold:
                return clause_type
    except Exception as e:
        print(f"Error during clause classification search: {str(e)}")
            
    return "Other"
