import json
import re
import httpx
import asyncio
import time
from config import QWEN_API_BASE, QWEN_API_KEY, QWEN_MODEL_NAME, GEMINI_API_KEY, GEMINI_RPM_LIMIT

# Rate limiter to avoid exceeding Gemini API per-minute limits
class GeminiRateLimiter:
    def __init__(self, rpm: int):
        self.delay = 60.0 / max(rpm, 1)
        self.last_request_time = 0.0
        self.lock = asyncio.Lock()

    async def wait(self):
        async with self.lock:
            now = time.time()
            elapsed = now - self.last_request_time
            if elapsed < self.delay:
                sleep_time = self.delay - elapsed
                await asyncio.sleep(sleep_time)
            self.last_request_time = time.time()

_gemini_rate_limiter = None

def _get_gemini_rate_limiter():
    global _gemini_rate_limiter
    if _gemini_rate_limiter is None:
        _gemini_rate_limiter = GeminiRateLimiter(GEMINI_RPM_LIMIT)
    return _gemini_rate_limiter

# Semaphore to serialize requests to local Ollama/LLM to prevent timeout/overload
_llm_semaphore = None

def _get_llm_semaphore():
    global _llm_semaphore
    if _llm_semaphore is None:
        _llm_semaphore = asyncio.Semaphore(1)
    return _llm_semaphore

def clean_json_response(raw_text: str) -> str:
    """Strip markdown code fences and other non-JSON text from the response."""
    # Find JSON block if it's wrapped in ```json ... ```
    match = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", raw_text, re.DOTALL)
    if match:
        return match.group(1).strip()
    
    # Fallback: find the first '{' and last '}'
    start = raw_text.find("{")
    end = raw_text.rfind("}")
    if start != -1 and end != -1 and end > start:
        return raw_text[start:end+1].strip()
        
    return raw_text.strip()

async def call_qwen_json(prompt: str, system_prompt: str = "") -> dict:
    """
    Call Qwen 3 8B model via OpenAI-compatible API and enforce/parse JSON return.
    """
    async with _get_llm_semaphore():
        return await _call_qwen_json_internal(prompt, system_prompt)

async def _call_qwen_json_internal(prompt: str, system_prompt: str = "") -> dict:
    base_url = QWEN_API_BASE.rstrip('/')
    if base_url.endswith('/v1'):
        url = f"{base_url}/chat/completions"
    else:
        url = f"{base_url}/v1/chat/completions"
    
    headers = {
        "Content-Type": "application/json"
    }
    if QWEN_API_KEY:
        headers["Authorization"] = f"Bearer {QWEN_API_KEY}"

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    payload = {
        "model": QWEN_MODEL_NAME,
        "messages": messages,
        "temperature": 0.1,  # Low temperature for deterministic legal outputs
    }

    # If it is vLLM or Ollama, we can try to request JSON mode
    # Some runners support response_format
    if "ollama" in QWEN_API_BASE.lower() or "11434" in QWEN_API_BASE or "together" in QWEN_API_BASE.lower() or "openrouter" in QWEN_API_BASE.lower():
        payload["response_format"] = {"type": "json_object"}

    print(f"Calling Qwen ({QWEN_MODEL_NAME}) at {url}...")
    
    async with httpx.AsyncClient(timeout=300.0) as client:
        try:
            response = await client.post(url, headers=headers, json=payload)
            response.raise_for_status()
            response_json = response.json()
            
            raw_content = response_json["choices"][0]["message"]["content"]
            cleaned_content = clean_json_response(raw_content)
            
            try:
                parsed_data = json.loads(cleaned_content)
                return parsed_data
            except json.JSONDecodeError as je:
                print(f"Failed to parse cleaned JSON content: {cleaned_content}")
                raise ValueError(f"LLM did not return valid JSON: {str(je)}")
                
        except httpx.HTTPStatusError as he:
            print(f"HTTP Error from Qwen: {he.response.text}")
            raise ValueError(f"Qwen API returned status {he.response.status_code}")
        except Exception as e:
            print(f"Connection error to Qwen: {str(e)}")
            raise ValueError(f"Failed to communicate with Qwen: {str(e)}")

async def classify_document_llm(document_text: str) -> dict:
    """Phase 1: Classify document based on first 8000 characters."""
    truncated_text = document_text[:8000]
    
    prompt = f"""You are an expert Indian legal document classifier. Your task is to classify the uploaded document into EXACTLY ONE of the following categories:

PROPERTY:
* Rent Agreement
* Leave and License Agreement
* Sale Deed
* Property Registration Document
* Encumbrance Certificate
* Property Tax Document

EMPLOYMENT:
* Employment Contract
* Offer Letter
* Appointment Letter
* Resignation Letter
* Experience Letter

CORPORATE:
* NDA
* Service Agreement
* Freelancer Agreement
* Vendor Agreement
* Consulting Agreement
* Partnership Agreement

CONSUMER:
* Consumer Complaint
* E-Commerce Complaint
* Invoice
* Warranty Document

GOVERNMENT:
* RTI Application
* RTI First Appeal
* Public Grievance

LEGAL:
* Legal Notice
* Court Order
* Court Judgment
* Affidavit
* Power of Attorney

OTHER:
* Other

Instructions:
1. Use document title if available.
2. If title is absent, infer from content.
3. Return ONLY valid JSON.
4. Do not provide explanations outside JSON.
5. Confidence must be between 0 and 1.
6. Identify up to 3 key indicators used for classification.

Output Format:
{{
  "documentType": "",
  "confidence": 0.00,
  "keyIndicators": [
    "",
    "",
    ""
  ]
}}

DOCUMENT:
{truncated_text}"""

    return await call_qwen_json(prompt)

async def extract_clauses_llm(chunk_text: str) -> dict:
    """Phase 2: Extract clauses from a specific document chunk."""
    prompt = f"""You are an expert Indian legal document parser.

Extract all legal clauses from the document.

Rules:
1. Identify clause title.
2. Extract the complete clause text.
3. If no heading exists, infer a suitable clause title.
4. Do NOT summarize.
5. Return ONLY JSON.

Output Format:

{{
  "clauses": [
    {{
      "title": "",
      "text": ""
    }}
  ]
}}

DOCUMENT:
{chunk_text}"""

    return await call_qwen_json(prompt)

async def analyze_clause_risk_llm(clause_text: str) -> dict:
    """Phase 3, Step 2: Risk analysis of a single clause text."""
    prompt = f"""You are a senior Indian contract lawyer.

Analyze this clause.

Return JSON:

{{
  "riskLevel": "",
  "issue": "",
  "reason": "",
  "recommendation": ""
}}

CLAUSE TEXT:
{clause_text}"""

    return await call_qwen_json(prompt)

async def analyze_clauses_risk_llm_batch(clauses: list[dict]) -> dict:
    """
    Phase 3, Step 2: Risk analysis of multiple clauses in a single LLM request.
    
    Each clause in the input list has:
      - "original_index": int (to map the result back)
      - "clauseType": str
      - "title": str
      - "text": str
      
    Returns a dict mapping original_index to their risk analysis dictionary.
    """
    clauses_formatted = []
    for c in clauses:
        clauses_formatted.append(
            f"--- CLAUSE INDEX {c['original_index']} ---\n"
            f"Type: {c.get('clauseType', 'Unknown')}\n"
            f"Title: {c.get('title', 'Unknown')}\n"
            f"Text: {c.get('text', '')}"
        )
    
    clauses_input = "\n\n".join(clauses_formatted)
    
    prompt = f"""You are a senior Indian contract lawyer.
Analyze the following legal clauses for compliance and risks under Indian law.

For each clause, evaluate:
1. riskLevel: Must be EXACTLY ONE of "Low", "Medium", or "High"
2. issue: Any potential loopholes, unfair terms, or compliance issues. If none, write "None".
3. reason: A clear explanation of why it is a risk or why it is acceptable.
4. recommendation: Actionable advice (e.g. "Amend to include...", "Delete this...", "Accept as drafted").

You must return a JSON object containing an array of analyses under the "analyses" key, where each item's "index" matches the "CLAUSE INDEX" from the input.

Output Format:
{{
  "analyses": [
    {{
      "index": 0,
      "riskLevel": "Low/Medium/High",
      "issue": "...",
      "reason": "...",
      "recommendation": "..."
    }}
  ]
}}

CLAUSES TO ANALYZE:
{clauses_input}"""

    response_data = await call_qwen_json(prompt)
    
    result_map = {}
    analyses = response_data.get("analyses", [])
    if isinstance(analyses, list):
        for item in analyses:
            idx = item.get("index")
            if idx is not None:
                result_map[int(idx)] = {
                    "riskLevel": item.get("riskLevel", "Low"),
                    "issue": item.get("issue", "None"),
                    "reason": item.get("reason", "Standard provisions."),
                    "recommendation": item.get("recommendation", "Accept as drafted.")
                }
                
    return result_map


async def explain_audit_report_llm(
    document_type: str, 
    clauses_found: list[str], 
    missing_clauses: list[str], 
    risks: list[str],
    applicable_laws: list[str]
) -> dict:
    """Phase 3, Step 8: Generate plain English explanation of the audit."""
    
    prompt = f"""You are a legal assistant.

Explain this audit report to a non-lawyer.

Document Type:
{document_type}

Clauses Found:
{", ".join(clauses_found)}

Missing Clauses:
{", ".join(missing_clauses) if missing_clauses else "None"}

Risks:
{", ".join(risks) if risks else "None"}

Applicable Laws:
{", ".join(applicable_laws) if applicable_laws else "None"}

Write:
1. Short Summary
2. Key Risks
3. What the user should do

Use simple English.

Return JSON with exactly these fields:
{{
  "overview": "Short Summary / Overview of the agreement structure",
  "auditFindings": "Brief summary of key missing clauses and risk elements",
  "plainExplanation": "A conversational plain-English explanation for a non-lawyer explaining the clauses found, missing items, risks, and recommendations."
}}"""
    
    return await call_qwen_json(prompt)


async def call_gemini_json_by_model(model_name: str, prompt: str, system_prompt: str = "", response_schema: dict = None, max_retries: int = 3) -> dict:
    """
    Call a specific Gemini model directly via HTTP API and enforce/parse JSON return.
    Uses rate-limiting to avoid exceeding RPM limits and includes exponential backoff for transient errors.
    """
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not set in environment or .env.local")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
    
    headers = {
        "Content-Type": "application/json"
    }

    contents = [{
        "role": "user",
        "parts": [{"text": prompt}]
    }]

    default_schema = {
        "type": "OBJECT",
        "properties": {
            "explanation": {"type": "STRING"},
            "example": {"type": "STRING"},
            "businessImpact": {"type": "STRING"},
            "keyTakeaways": {
                "type": "ARRAY",
                "items": {"type": "STRING"}
            },
            "importantTerms": {
                "type": "ARRAY",
                "items": {
                    "type": "OBJECT",
                    "properties": {
                        "term": {"type": "STRING"},
                        "meaning": {"type": "STRING"}
                    },
                    "required": ["term", "meaning"]
                }
            }
        },
        "required": ["explanation", "example", "businessImpact", "keyTakeaways", "importantTerms"]
    }

    payload = {
        "contents": contents,
        "generationConfig": {
            "responseMimeType": "application/json",
            "responseSchema": response_schema if response_schema is not None else default_schema
        }
    }

    if system_prompt:
        payload["systemInstruction"] = {
            "parts": [{"text": system_prompt}]
        }

    initial_delay = 2.0  # seconds
    backoff_factor = 2.0

    for attempt in range(max_retries):
        try:
            # Wait for rate limiter space
            await _get_gemini_rate_limiter().wait()

            print(f"Calling Gemini API ({model_name})...")
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, headers=headers, json=payload)
                
                # Check for transient status codes
                if response.status_code in [429, 503]:
                    if attempt < max_retries - 1:
                        delay = initial_delay * (backoff_factor ** attempt)
                        print(f"Gemini API ({model_name}) returned transient status {response.status_code}. Retrying in {delay:.1f} seconds (Attempt {attempt + 1}/{max_retries})...")
                        await asyncio.sleep(delay)
                        continue
                
                response.raise_for_status()
                response_json = response.json()
                
                raw_content = response_json["candidates"][0]["content"]["parts"][0]["text"]
                cleaned_content = clean_json_response(raw_content)
                
                try:
                    parsed_data = json.loads(cleaned_content)
                    return parsed_data
                except json.JSONDecodeError as je:
                    print(f"Failed to parse cleaned Gemini ({model_name}) JSON content: {cleaned_content}")
                    raise ValueError(f"Gemini ({model_name}) did not return valid JSON: {str(je)}")
                    
        except (httpx.HTTPStatusError, httpx.RequestError) as exc:
            is_transient = isinstance(exc, httpx.RequestError) or (
                isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code in [429, 500, 502, 503, 504]
            )
            
            if is_transient and attempt < max_retries - 1:
                delay = initial_delay * (backoff_factor ** attempt)
                print(f"Transient Gemini API ({model_name}) error ({exc}). Retrying in {delay:.1f} seconds (Attempt {attempt + 1}/{max_retries})...")
                await asyncio.sleep(delay)
                continue
            else:
                print(f"Fatal error or max retries reached for Gemini ({model_name}): {exc}")
                raise exc
        except Exception as e:
            raise e

    raise ValueError(f"Gemini API ({model_name}) call failed after max retries.")


async def call_gemini_json(prompt: str, system_prompt: str = "", response_schema: dict = None, max_retries: int = 5) -> dict:
    """
    Call Gemini with dynamic model tier switching (gemini-3.5-flash -> gemini-2.5-flash).
    """
    try:
        print("Tier 1: Attempting to call Gemini 3.5 Flash...")
        # Try 3.5 Flash with 1 retry (fast failover)
        return await call_gemini_json_by_model(
            model_name="gemini-3.5-flash",
            prompt=prompt,
            system_prompt=system_prompt,
            response_schema=response_schema,
            max_retries=1
        )
    except Exception as e:
        print(f"Tier 1 (gemini-3.5-flash) failed: {str(e)}. Switching to Tier 2 (gemini-2.5-flash)...")
        # Try 2.5 Flash with secondary backoffs
        return await call_gemini_json_by_model(
            model_name="gemini-2.5-flash",
            prompt=prompt,
            system_prompt=system_prompt,
            response_schema=response_schema,
            max_retries=3
        )


async def enrich_section_llm(section_title: str, section_text: str) -> dict:
    """
    Enrich an Indian law section with explanation, daily-life example,
    business impact, key takeaways, and key legal terms in a single call.
    """
    prompt = f"""You are a senior Indian legal expert and legal educator.
Analyze the following Indian statutory provision.

Section Title: {section_title}
Section Text:
{section_text}

Perform the following tasks:
1. EXPLANATION: Explain this section in simple Indian English. Keep the legal meaning intact. Target audience: common citizen and law student.
2. EXAMPLE: Generate one realistic example showing how this section applies in daily life (e.g., food delivery app, school, bank, employer, landlord, or retail transaction).
3. BUSINESS IMPACT: Explain how this section affects businesses. Address startups, SMEs, and corporates.
4. KEY TAKEAWAYS: Extract 3-5 actionable, high-level points.
5. IMPORTANT TERMS: Extract 1-3 key legal terms from this section. For each term, provide its definition and its plain English meaning.

You must return ONLY a valid JSON object matching the following structure:
{{
  "explanation": "...",
  "example": "...",
  "businessImpact": "...",
  "keyTakeaways": [
    "Takeaway 1",
    "Takeaway 2"
  ],
  "importantTerms": [
    {{
      "term": "Term Name",
      "meaning": "Plain English meaning of the term."
    }}
  ]
}}
"""
    if GEMINI_API_KEY:
        try:
            print("Attempting to enrich section using Gemini...")
            return await call_gemini_json(prompt, max_retries=1)
        except Exception as e:
            print(f"Gemini enrichment failed: {str(e)}. Falling back to Qwen...")
            return await call_qwen_json(prompt)
    else:
        print("GEMINI_API_KEY is not set. Using Qwen...")
        return await call_qwen_json(prompt)


async def enrich_judgment_llm(judgment_text: str, summary: str, regex_meta: dict) -> dict:
    """
    Enrich a judgment with verified metadata and legal analysis fields:
    legal_issues, holding, ratio_decidendi, and legal_principles.
    Uses Gemini with fallback to Qwen.
    """
    # Truncate text to avoid token limits (e.g. 10000 characters)
    truncated_text = judgment_text[:12000]
    
    prompt = f"""You are a senior Indian legal researcher and constitutional lawyer.
Analyze the following Indian judicial precedent.

Metadata extracted via regex (verify and correct these):
- Case Name Reference: {regex_meta.get('case_name', 'Unknown Case')}
- Judges Reference: {regex_meta.get('judges', 'Not Mentioned')}
- Date Reference: {regex_meta.get('date', 'Unknown Date')}
- Court Reference: {regex_meta.get('court', 'Unknown Court')}
- Sections Reference: {', '.join(regex_meta.get('sections', [])) if regex_meta.get('sections') else 'None'}
- Articles Reference: {', '.join(regex_meta.get('articles', [])) if regex_meta.get('articles') else 'None'}
- Acts Reference: {', '.join(regex_meta.get('acts', [])) if regex_meta.get('acts') else 'None'}

Original Case Summary (pre-compiled):
{summary}

Original Judgment Text (first 12,000 characters):
{truncated_text}

Perform the following tasks:
1. VERIFY METADATA: Correct and refine the Case Name, Judges, Date, Court, Sections, Articles, and Acts. Rely on the actual judgment text. Ensure they are accurate. If a field is not found in the text, use the regex reference.
2. LEGAL ISSUES: Extract the core legal questions or disputes decided by the court (as an array of strings).
3. HOLDING: State the final ruling, order, or decision of the court.
4. RATIO DECIDENDI: Explain the core legal reasoning on which the decision rests. IMPORTANT: Write it as a general legal precedent/rule that could guide future courts in similar matters, rather than merely summarizing the facts of this specific case.
5. LEGAL PRINCIPLES: Extract short, independent propositions of law established by this case that can be indexed for legal search (as an array of strings).

Ensure there is NO hallucination. All extracted information must be derived directly from the provided judgment text and summary.

You must return ONLY a valid JSON object matching the following structure:
{{
  "case_name": "Verified Case Name",
  "judges": "Verified Judges / Bench",
  "date": "Verified Date of Judgment",
  "court": "Verified Court Name",
  "sections": ["sec1", "sec2"],
  "articles": ["art1", "art2"],
  "acts": ["act1", "act2"],
  "legal_issues": [
    "Issue 1",
    "Issue 2"
  ],
  "holding": "The official holding of the case.",
  "ratio_decidendi": "The legal ratio formulated as a precedent to guide future courts.",
  "legal_principles": [
    "Short principle 1",
    "Short principle 2"
  ]
}}
"""
    schema = {
        "type": "OBJECT",
        "properties": {
            "case_name": {"type": "STRING"},
            "judges": {"type": "STRING"},
            "date": {"type": "STRING"},
            "court": {"type": "STRING"},
            "sections": {"type": "ARRAY", "items": {"type": "STRING"}},
            "articles": {"type": "ARRAY", "items": {"type": "STRING"}},
            "acts": {"type": "ARRAY", "items": {"type": "STRING"}},
            "legal_issues": {"type": "ARRAY", "items": {"type": "STRING"}},
            "holding": {"type": "STRING"},
            "ratio_decidendi": {"type": "STRING"},
            "legal_principles": {"type": "ARRAY", "items": {"type": "STRING"}}
        },
        "required": [
            "case_name", "judges", "date", "court", 
            "sections", "articles", "acts", 
            "legal_issues", "holding", "ratio_decidendi", "legal_principles"
        ]
    }

    if GEMINI_API_KEY:
        try:
            print("Attempting to enrich judgment using Gemini...")
            return await call_gemini_json(prompt, response_schema=schema, max_retries=1)
        except Exception as e:
            print(f"Gemini judgment enrichment failed: {str(e)}. Falling back to Qwen...")
            return await call_qwen_json(prompt)
    else:
        print("GEMINI_API_KEY is not set. Using Qwen...")
        return await call_qwen_json(prompt)


async def call_gemini_text_by_model(model_name: str, prompt: str, system_prompt: str = "", history: list = None, max_retries: int = 3) -> str:
    """
    Call a specific Gemini model directly via HTTP API for text generation.
    """
    if not GEMINI_API_KEY:
        raise ValueError("GEMINI_API_KEY is not set in environment or .env.local")

    url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={GEMINI_API_KEY}"
    
    headers = {
        "Content-Type": "application/json"
    }

    contents = []
    if history:
        for item in history:
            role = "user" if item.get("role") == "user" else "model"
            parts_content = item.get("parts", "")
            if isinstance(parts_content, list):
                text_val = parts_content[0].get("text", "") if parts_content else ""
            else:
                text_val = str(parts_content)
                
            contents.append({
                "role": role,
                "parts": [{"text": text_val}]
            })

    contents.append({
        "role": "user",
        "parts": [{"text": prompt}]
    })

    payload = {
        "contents": contents
    }

    if system_prompt:
        payload["systemInstruction"] = {
            "parts": [{"text": system_prompt}]
        }

    initial_delay = 2.0
    backoff_factor = 2.0

    for attempt in range(max_retries):
        try:
            await _get_gemini_rate_limiter().wait()
            print(f"Calling Gemini API Text ({model_name})...")
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, headers=headers, json=payload)
                
                if response.status_code in [429, 503]:
                    if attempt < max_retries - 1:
                        delay = initial_delay * (backoff_factor ** attempt)
                        print(f"Gemini API Text ({model_name}) returned transient status {response.status_code}. Retrying in {delay:.1f} seconds...")
                        await asyncio.sleep(delay)
                        continue
                
                response.raise_for_status()
                response_json = response.json()
                
                reply_text = response_json["candidates"][0]["content"]["parts"][0]["text"]
                return reply_text
                
        except Exception as e:
            if attempt < max_retries - 1:
                delay = initial_delay * (backoff_factor ** attempt)
                print(f"Error calling Gemini API Text ({model_name}): {e}. Retrying in {delay:.1f} seconds...")
                await asyncio.sleep(delay)
            else:
                raise e

    raise ValueError(f"Gemini API Text ({model_name}) call failed after max retries.")


async def call_qwen_text(prompt: str, system_prompt: str = "", history: list = None) -> str:
    """
    Call Qwen text model via local Ollama API compatibility.
    """
    base_url = QWEN_API_BASE.rstrip('/')
    if base_url.endswith('/v1'):
        url = f"{base_url}/chat/completions"
    else:
        url = f"{base_url}/v1/chat/completions"
    
    headers = {
        "Content-Type": "application/json"
    }
    if QWEN_API_KEY:
        headers["Authorization"] = f"Bearer {QWEN_API_KEY}"

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})

    if history:
        for item in history:
            role = "user" if item.get("role") == "user" else "assistant"
            parts_content = item.get("parts", "")
            if isinstance(parts_content, list):
                text_val = parts_content[0].get("text", "") if parts_content else ""
            else:
                text_val = str(parts_content)
            messages.append({"role": role, "content": text_val})

    messages.append({"role": "user", "content": prompt})

    payload = {
        "model": QWEN_MODEL_NAME,
        "messages": messages,
        "temperature": 0.3,
    }

    print(f"Calling Qwen Text ({QWEN_MODEL_NAME}) at {url}...")
    async with _get_llm_semaphore():
        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()
                response_json = response.json()
                return response_json["choices"][0]["message"]["content"]
            except Exception as e:
                print(f"Failed to communicate with Qwen text: {str(e)}")
                raise e


async def call_llm_chat(prompt: str, system_prompt: str = "", history: list = None) -> str:
    """
    RAG Chatbot Tier Switching wrapper: gemini-3.5-flash -> gemini-2.5-flash -> qwen fallback
    """
    if GEMINI_API_KEY:
        try:
            print("Tier 1: Attempting to call Gemini 3.5 Flash text chat...")
            return await call_gemini_text_by_model(
                model_name="gemini-3.5-flash",
                prompt=prompt,
                system_prompt=system_prompt,
                history=history,
                max_retries=1
            )
        except Exception as e:
            print(f"Tier 1 (gemini-3.5-flash) text chat failed: {str(e)}. Switching to Tier 2 (gemini-2.5-flash)...")
            try:
                return await call_gemini_text_by_model(
                    model_name="gemini-2.5-flash",
                    prompt=prompt,
                    system_prompt=system_prompt,
                    history=history,
                    max_retries=3
                )
            except Exception as e2:
                print(f"Tier 2 (gemini-2.5-flash) text chat failed: {str(e2)}. Falling back to Qwen...")
                return await call_qwen_text(prompt, system_prompt=system_prompt, history=history)
    else:
        print("GEMINI_API_KEY is not set. Using Qwen for chat directly...")
        return await call_qwen_text(prompt, system_prompt=system_prompt, history=history)


