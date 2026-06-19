import io
import fitz  # PyMuPDF
import docx

_ocr_reader = None

def get_ocr_reader():
    """Lazy load and cache EasyOCR Reader instance with automatic GPU/CUDA support."""
    global _ocr_reader
    if _ocr_reader is not None:
        return _ocr_reader

    try:
        import easyocr
        import torch
    except ImportError:
        print("WARNING: easyocr or torch is not installed. Scanned PDF cannot be OCR-ed.")
        raise ValueError(
            "The uploaded PDF contains no selectable text (scanned document). "
            "Please install the OCR package to analyze it: pip install easyocr torch"
        )

    gpu_available = torch.cuda.is_available()
    print(f"Initializing EasyOCR Engine (GPU Support: {gpu_available})...")
    _ocr_reader = easyocr.Reader(['en'], gpu=gpu_available)
    return _ocr_reader

def extract_text_from_pdf_ocr(file_bytes: bytes) -> str:
    """Fallback OCR method for scanned PDFs using cached easyocr Reader."""
    try:
        from PIL import Image
        import numpy as np
    except ImportError:
        raise ValueError("PIL or numpy is not installed. Please install pillow and numpy.")

    try:
        reader = get_ocr_reader()
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        text = ""
        
        for i, page in enumerate(doc):
            print(f"Running OCR on PDF page {i+1} of {len(doc)}...")
            pix = page.get_pixmap(dpi=150)
            img_png = pix.tobytes("png")
            
            img = Image.open(io.BytesIO(img_png))
            img_np = np.array(img)
            
            result = reader.readtext(img_np, detail=0)
            if result:
                page_text = " ".join(result)
                text += page_text + "\n"
                
        doc.close()
        return text
    except Exception as e:
        print(f"Error performing OCR extraction: {str(e)}")
        raise ValueError(f"OCR text extraction failed: {str(e)}")

def extract_text_from_pdf(file_bytes: bytes) -> str:
    """Extract text from PDF using PyMuPDF. Falls back to OCR page-by-page if a page's text layer is empty."""
    text_parts = []
    
    try:
        from PIL import Image
        import numpy as np
        has_ocr_deps = True
    except ImportError:
        has_ocr_deps = False

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
        for i, page in enumerate(doc):
            page_text = page.get_text()
            # If the page has almost no text, run OCR selectively for this page
            if not page_text or len(page_text.strip()) < 10:
                if has_ocr_deps:
                    print(f"Page {i+1} has empty or short text layer. Running selective OCR...")
                    try:
                        reader = get_ocr_reader()
                        pix = page.get_pixmap(dpi=150)
                        img_png = pix.tobytes("png")
                        
                        img = Image.open(io.BytesIO(img_png))
                        img_np = np.array(img)
                        
                        result = reader.readtext(img_np, detail=0)
                        if result:
                            ocr_text = " ".join(result)
                            text_parts.append(ocr_text + "\n")
                        else:
                            text_parts.append("")
                    except Exception as ocr_err:
                        print(f"OCR failed on page {i+1}: {str(ocr_err)}")
                        text_parts.append(page_text)
                else:
                    print(f"Page {i+1} is empty but EasyOCR dependencies are missing. Skipping OCR.")
                    text_parts.append(page_text)
            else:
                text_parts.append(page_text)
        doc.close()
    except Exception as e:
        raise ValueError(f"Failed to parse PDF text layer: {str(e)}")
        
    full_text = "\n".join(text_parts)
    return full_text

def extract_text_from_docx(file_bytes: bytes) -> str:
    """Extract text from Word document using python-docx."""
    try:
        doc = docx.Document(io.BytesIO(file_bytes))
        paragraphs = [p.text for p in doc.paragraphs]
        return "\n".join(paragraphs)
    except Exception as e:
        raise ValueError(f"Failed to parse DOCX: {str(e)}")

def extract_text_from_txt(file_bytes: bytes) -> str:
    """Extract text from TXT file."""
    try:
        return file_bytes.decode("utf-8", errors="ignore")
    except Exception as e:
        raise ValueError(f"Failed to parse TXT file: {str(e)}")

def extract_text(file_bytes: bytes, filename: str) -> str:
    """Detect file extension and extract text."""
    lower_name = filename.lower()
    if lower_name.endswith(".pdf"):
        return extract_text_from_pdf(file_bytes)
    elif lower_name.endswith(".docx") or lower_name.endswith(".doc"):
        return extract_text_from_docx(file_bytes)
    elif lower_name.endswith(".txt"):
        return extract_text_from_txt(file_bytes)
    else:
        raise ValueError(f"Unsupported file format. Please upload PDF, DOCX, or TXT.")

def chunk_text(text: str, chunk_size: int = 7000, overlap: int = 750) -> list[str]:
    """
    Split text into chunks of 6,000 - 8,000 characters with 500 - 1,000 character overlap.
    If the document has fewer than 28,000 characters (~20 pages), return the entire text as a single chunk.
    """
    cleaned_text = text.strip()
    if len(cleaned_text) < 28000:
        return [cleaned_text]

    chunks = []
    text_len = len(cleaned_text)
    start = 0

    while start < text_len:
        # Define end boundary
        end = start + chunk_size
        if end >= text_len:
            chunks.append(cleaned_text[start:])
            break

        # Avoid cutting in the middle of a word or sentence within the overlap range
        # Look for a newline or space within the last 100 characters of the window
        search_window = cleaned_text[max(start, end - 150):end]
        split_idx = search_window.rfind("\n")
        if split_idx == -1:
            split_idx = search_window.rfind(" ")

        if split_idx != -1:
            actual_end = max(start, end - 150) + split_idx
        else:
            actual_end = end

        chunks.append(cleaned_text[start:actual_end].strip())
        
        # Advance the start point, maintaining overlap
        start = actual_end - overlap

    return chunks
