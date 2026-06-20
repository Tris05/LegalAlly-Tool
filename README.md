# Legal Ally - AI-Powered Legal Assistant

Legal Ally is an advanced AI assistant designed to streamline legal workflows, analyze statutory compliance, perform document risk assessments, search case laws, and assist in legal drafting. It features a hybrid AI architecture utilizing cloud-based **Gemini API** and local **Ollama (Qwen3:8b)** models, supported by **Qdrant Vector Database** for semantic search.

---

## 🚀 Key Features

1. **AI Legal Chatbot**
   - Hybrid LLM execution (Gemini + local Qwen fallback).
   - Context-grounded response generation to prevent hallucination.
   - Persistent prompt-and-response caching (SHA-256) for speed and efficiency.
   - Ready-made prompt templates for common legal scenarios.

2. **Case Law Navigator**
   - High-performance semantic vector search over **10,000 legal Q&As** and historical judgments.
   - Structured analysis extraction (issues, holdings, ratio decidendi) using regular expressions and LLMs.
   - Incremental embedding indexing script (`embed_case_qna.py`) using `BAAI/bge-m3`.

3. **Compliance & Procedure Navigator**
   - Fast, step-by-step guide for standard Indian legal procedures.
   - Instant local JSON fallbacks if Firestore quotas or limits are exhausted.

4. **Drafting & Document Risk Assessment**
   - Automatic contract risk analysis and clause scoring.
   - Templates and interactive drafting assistance fetching related legal data in real time.

5. **Knowledge Hub & Sync Services**
   - Local database monitoring watcher that automatically indexes edits/enrichments from JSON files into Qdrant.
   - Easy control panel for seeding acts and sections.

---

## 🛠️ Technical Architecture & Implementation

Legal Ally is structured into two main components:

### 1. Frontend: Next.js (TypeScript)
- Built with React 19 and Next.js App Router.
- Uses **Firebase/Firestore** for storing master acts, sections, and sync progress.
- Implements automated offline fallback systems that switch to local JSON data under folder `/data` when Firestore API rates are exhausted, ensuring high availability.
- Implements frontend caching for chat history and prompts.

### 2. Backend: FastAPI (Python)
- Serves endpoints for document analysis, section enrichment, and Qdrant ingestion.
- Embeds textual sections using `BAAI/bge-m3` running on local CPU/GPU.
- Runs background file watchers that monitor `data/sections_enrichment.json` and `data/judgments.json` to push updates dynamically to Qdrant.
- Connects to a local **Ollama** server running **Qwen3 (8B)** for offline model generation.

---

## 💻 Local Setup & Startup Steps

Ensure you have **Python 3.10+**, **Node.js 18+**, and **Docker Desktop** installed.

### Step 1: Clone and Set Up Environment Variables
Create a `.env.local` file in the root directory and add the following:
```env
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
FIREBASE_CLIENT_EMAIL=your-service-account-email
FIREBASE_PRIVATE_KEY="your-private-key"
USE_LOCAL_DB=true
```

Create a `.env` file in the `backend/` directory and configure your keys:
```env
GEMINI_API_KEY=your-gemini-key
QWEN_API_BASE=http://localhost:11434
QWEN_MODEL_NAME=qwen3:8b
QDRANT_MODE=Server
```

### Step 2: Start the Backend (Automated Script)
We have provided a fully automated batch script to verify all local databases, services, and models before launching the FastAPI application.

1. Navigate to the `backend/` directory:
   ```cmd
   cd backend
   ```
2. Run the automated script:
   ```cmd
   run_backend.bat
   ```
   *This script will:*
   - Check if the **Qdrant** Docker container exists and launch/create it.
   - Ensure the **Ollama** service is running (starts it if stopped).
   - Pre-load/verify the **Qwen3:8b** model.
   - Activate the Conda environment `ml`.
   - Install dependencies in `requirements.txt`.
   - Run the FastAPI backend at `http://localhost:8000`.

### Step 3: Run the Frontend
1. In the project root, install packages:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## 📁 Data Directory Structure

All local JSON database fallback files are located under `/data`:
- `Case QnA.json` - Q&A pairs for Case Law vector search.
- `all_acts.json` - Fallback database of all Indian Acts.
- `all_sections.json` - Fallback database of all Act Sections.
- `judgments.json` - Fallback judgments list. ( Not pushed to repo due to memory size limits)
- `sections_enrichment.json` - Local AI enrichments file.
- `laws_sync_status.json` - Local status log for sync services.
