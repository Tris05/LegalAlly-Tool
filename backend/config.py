import os
from pathlib import Path
from dotenv import load_dotenv

# Base Directory
BASE_DIR = Path(__file__).resolve().parent

# Load local backend .env first
backend_env = BASE_DIR / ".env"
if backend_env.exists():
    load_dotenv(backend_env)

# Load Next.js root .env.local if available
root_env = BASE_DIR.parent / ".env.local"
if root_env.exists():
    load_dotenv(root_env)

# Configuration Variables
QWEN_API_BASE = os.getenv("QWEN_API_BASE", "http://localhost:11434/v1")
QWEN_API_KEY = os.getenv("QWEN_API_KEY", "ollama")
QWEN_MODEL_NAME = os.getenv("QWEN_MODEL_NAME", "qwen3:8b")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_RPM_LIMIT = int(os.getenv("GEMINI_RPM_LIMIT", "15"))

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")

HF_TOKEN = os.getenv("HF_TOKEN", "")
if HF_TOKEN:
    os.environ["HF_TOKEN"] = HF_TOKEN
    os.environ["HUGGING_FACE_HUB_TOKEN"] = HF_TOKEN

QDRANT_URL = os.getenv("QDRANT_URL", "")
QDRANT_API_KEY = os.getenv("QDRANT_API_KEY", "")
QDRANT_PATH = os.getenv("QDRANT_PATH", str(BASE_DIR / "qdrant_db"))
SECTIONS_COLLECTION = "legal_sections"

# Print loaded config details for verification
print("--- BACKEND CONFIGURATION LOADED ---")
print(f"QWEN_API_BASE: {QWEN_API_BASE}")
print(f"QWEN_MODEL_NAME: {QWEN_MODEL_NAME}")
print(f"GEMINI_API_KEY: {'[SET]' if GEMINI_API_KEY else '[NOT SET]'}")
print(f"GEMINI_RPM_LIMIT: {GEMINI_RPM_LIMIT}")
print(f"EMBEDDING_MODEL: {EMBEDDING_MODEL}")
print(f"HF_TOKEN: {'[SET]' if HF_TOKEN else '[NOT SET]'}")
if QDRANT_URL:
    print(f"QDRANT_MODE: Server ({QDRANT_URL})")
else:
    print(f"QDRANT_MODE: Local Disk ({QDRANT_PATH})")

# Initialize Firebase Admin
firebase_db = None
USE_LOCAL_DB = os.getenv("USE_LOCAL_DB", "false").lower() == "true"

if not USE_LOCAL_DB:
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
        
        firebase_db = firestore.client()
        print("Firebase Admin successfully initialized in Python backend.")
    except Exception as e:
        print(f"Warning: Firebase Admin failed to initialize: {e}")
        firebase_db = None

print(f"USE_LOCAL_DB: {USE_LOCAL_DB}")
print(f"Firebase Firestore: {'Connected' if firebase_db else 'Disconnected'}")
print("-------------------------------------")

