import sys
import traceback
from config import EMBEDDING_MODEL

# Global variables to hold model instance and info
_model = None
_dimension = None
_active_model_name = ""

def get_embedding_model():
    """Lazy load embedding model and return model instance, active model name, and dimensions."""
    global _model, _dimension, _active_model_name
    
    if _model is not None:
        return _model, _active_model_name, _dimension

    from sentence_transformers import SentenceTransformer
    import torch
    
    # Attempt to load the configured model (usually BAAI/bge-m3)
    target_model = EMBEDDING_MODEL or "BAAI/bge-m3"
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Loading embedding model '{target_model}' on device '{device}'...")
    
    try:
        _model = SentenceTransformer(target_model, device=device)
        if device == "cuda":
            _model = _model.half()
        _active_model_name = target_model
        # Get dimensions by encoding a small test string
        test_emb = _model.encode(["test"])
        _dimension = test_emb.shape[1]
        print(f"Successfully loaded '{target_model}' (half precision). Embedding dimension: {_dimension}")
    except Exception as e:
        print("\n" + "="*80, file=sys.stderr)
        print("WARNING: RESOURCE CONSTRAINT OR LOADING ERROR DETECTED", file=sys.stderr)
        print(f"Failed to load configured embedding model '{target_model}' due to:", file=sys.stderr)
        print(f"Error: {str(e)}", file=sys.stderr)
        print("\nFALLING BACK TO LIGHTWEIGHT MODEL 'all-MiniLM-L6-v2' (~90MB)...", file=sys.stderr)
        print("="*80 + "\n", file=sys.stderr)
        traceback.print_exc()

        try:
            fallback_model = "all-MiniLM-L6-v2"
            _model = SentenceTransformer(fallback_model, device=device)
            _active_model_name = fallback_model
            test_emb = _model.encode(["test"])
            _dimension = test_emb.shape[1]
            print(f"Successfully loaded fallback model '{fallback_model}'. Embedding dimension: {_dimension}")
        except Exception as fe:
            print(f"CRITICAL ERROR: Failed to load fallback model: {str(fe)}", file=sys.stderr)
            raise fe

    return _model, _active_model_name, _dimension

def get_embeddings(texts: list[str]) -> list[list[float]]:
    """Generate list of embeddings (vectors) for a list of texts."""
    model, _, _ = get_embedding_model()
    # Normalize embeddings for cosine similarity
    embeddings = model.encode(texts, normalize_embeddings=True)
    return embeddings.tolist()

def get_embedding(text: str) -> list[float]:
    """Generate embedding for a single string."""
    return get_embeddings([text])[0]
