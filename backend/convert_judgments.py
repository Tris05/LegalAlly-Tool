import csv
import json
import re
import sys
from pathlib import Path

# Increase CSV field size limit for large judgment texts
csv.field_size_limit(100000000)

# Create a mock pd class if pandas is not installed
try:
    import pandas as pd
except ImportError:
    class MockPD:
        @staticmethod
        def isna(val):
            return val is None or val != val
    pd = MockPD()

def extract_appeal_no(text):
    if pd.isna(text):
        return None

    match = re.search(
        r'Appeal\s+No\.?\s*([A-Za-z0-9\-\/ ]+of\s+\d{4})',
        text,
        re.IGNORECASE
    )

    return match.group(0) if match else None


def extract_case_name(text):
    if pd.isna(text):
        return None

    match = re.search(
        r'([A-Z][A-Za-z .,&()\'-]+?\s+v(?:s\.?|\.?)\s+[A-Z][A-Za-z .,&()\'-]+)',
        text
    )

    return match.group(1).strip() if match else None


def extract_date(text):
    if pd.isna(text):
        return None

    match = re.search(
        r'(\d{1,2}(?:st|nd|rd|th)?\s+'
        r'(January|February|March|April|May|June|July|August|September|October|November|December)'
        r'\s+\d{4})',
        text,
        re.IGNORECASE
    )

    if match:
        return match.group(1)

    match = re.search(
        r'(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2}',
        text,
        re.IGNORECASE
    )

    return match.group(0) if match else None


def extract_sections(text):
    if pd.isna(text):
        return []

    sections = []

    # Matches: Section 66 of the Indian Income Tax Act
    pattern1 = re.finditer(
        r'Sections?\s+([0-9]+(?:\([^)]+\))*[A-Za-z]?)'
        r'\s+of\s+the\s+([A-Z][A-Za-z,&\- ]+?(?:Act|Code|Constitution))'
        r'(?:\s+\d{4})?',
        text,
        re.IGNORECASE,
    )

    for m in pattern1:
        sections.append({
            "section": m.group(1),
            "act": m.group(2).strip()
        })

    # Matches standalone: Section 302 IPC, Section 3A
    pattern2 = re.finditer(
        r'Sections?\s+([0-9]+(?:\([^)]+\))*[A-Za-z]?)',
        text,
        re.IGNORECASE,
    )

    existing = {x["section"] for x in sections}

    for m in pattern2:
        sec = m.group(1)

        if sec not in existing:
            sections.append({
                "section": sec,
                "act": None
            })

    return sections


def extract_articles(text):
    if pd.isna(text):
        return []

    articles = re.findall(
        r'Article[s]?\s+\d+[A-Za-z()]*',
        text,
        re.IGNORECASE
    )

    return list(set(articles))


def extract_acts(text):
    if pd.isna(text):
        return []

    pattern = re.compile(
        r'([A-Z][A-Za-z,&\- ]+?(?:Act|Code|Constitution))'
        r'(?:\s+\d{4})?',
        re.MULTILINE
    )

    acts = [a.strip() for a in pattern.findall(text)]

    return sorted(set(acts))


def extract_judges(text):
    if pd.isna(text):
        return []

    header = "\n".join(text.splitlines()[:15])

    pattern = re.compile(
        r'([A-Z][A-Z .]{2,}?)(?:\s+C\.J\.|\s+J\.|\s+JJ\.)',
        re.MULTILINE
    )

    judges = []

    for m in pattern.finditer(header):
        judges.append(m.group(1).strip().title())

    judges = list(dict.fromkeys(judges))

    return judges


def extract_court(text):
    first_chunk = re.sub(r'\s+', ' ', text[:2000]).strip()
    court = "Unknown Court"
    court_match = re.search(
        r'(Supreme Court of India|High Court of judicature\s+[A-Za-z]+|High Court of Judicature at\s+[A-Za-z]+|High Court of\s+[A-Za-z]+|Supreme Court|High Court)',
        first_chunk, re.IGNORECASE
    )
    if court_match:
        court = court_match.group(1).strip()
    return court


def extract_metadata(text):
    first_chunk = text[:2000]
    
    # 1. Appeal Number
    appeal_no = extract_appeal_no(first_chunk)
    
    # 2. Case Name
    case_name = extract_case_name(first_chunk)
    
    if case_name:
        if appeal_no:
            if len(case_name) < 120:
                case_name = f"{appeal_no} ({case_name})"
            else:
                case_name = appeal_no
        else:
            if len(case_name) > 120:
                case_name = case_name[:117] + "..."
    elif appeal_no:
        case_name = appeal_no
    else:
        # Fallback to the first line
        first_line = re.sub(r'\s+', ' ', text[:60]).strip()
        case_name = first_line if first_line else "Unknown Case"
        
    # 3. Court
    court = extract_court(text)
    
    # 4. Date
    date_val = extract_date(first_chunk) or "Unknown Date"
    
    # 5. Judges
    judges_list = extract_judges(text)
    
    # 6. Sections, Articles, Acts
    sections_list = [x["section"] for x in extract_sections(first_chunk)]
    articles_list = extract_articles(first_chunk)
    acts_list = extract_acts(first_chunk)
    
    return {
        "case_name": case_name,
        "court": court,
        "date": date_val,
        "judges": ", ".join(judges_list) if judges_list else "Not Mentioned",
        "sections": sorted(list(set(sections_list)))[:5],
        "articles": sorted(list(set(articles_list)))[:5],
        "acts": sorted(list(set(acts_list)))[:3]
    }


def main():
    root_dir = Path(__file__).resolve().parent.parent
    csv_path = root_dir / "judgments.csv"
    json_path = root_dir / "data" / "judgments.json"
    
    # Load existing enrichments to preserve them
    existing_enrichments = {}
    if json_path.exists():
        print(f"Found existing JSON database at {json_path}. Loading existing enrichments to preserve them...")
        try:
            with open(json_path, "r", encoding="utf-8") as f:
                old_data = json.load(f)
            for item in old_data:
                if item.get("isEnriched") and item.get("enrichment"):
                    existing_enrichments[item["id"]] = {
                        "enrichment": item["enrichment"],
                        "isEnriched": True,
                        "case_name": item.get("case_name"),
                        "court": item.get("court"),
                        "date": item.get("date"),
                        "judges": item.get("judges"),
                        "sections": item.get("sections"),
                        "articles": item.get("articles"),
                        "acts": item.get("acts")
                    }
            print(f"Loaded {len(existing_enrichments)} enriched records to preserve.")
        except Exception as e:
            print(f"Error loading existing JSON for preservation: {e}. Proceeding without preservation.")

    print(f"Reading from {csv_path}...")
    judgments_list = []
    
    with open(csv_path, mode="r", encoding="utf-8") as f:
        reader = csv.reader(f)
        header = next(reader)  # ID, Judgment, Summary
        
        for idx, row in enumerate(reader):
            if not row or len(row) < 3:
                continue
            
            id_val = row[0].strip()
            judgment_text = row[1]
            summary_val = row[2].strip()
            
            # Apply regex
            meta = extract_metadata(judgment_text)
            
            # Check if this ID has an existing enrichment to preserve
            if id_val in existing_enrichments:
                old_meta = existing_enrichments[id_val]
                judgments_list.append({
                    "id": id_val,
                    "judgment": judgment_text,
                    "summary": summary_val,
                    "case_name": old_meta.get("case_name", meta["case_name"]),
                    "court": old_meta.get("court", meta["court"]),
                    "date": old_meta.get("date", meta["date"]),
                    "judges": old_meta.get("judges", meta["judges"]),
                    "sections": old_meta.get("sections", meta["sections"]),
                    "articles": old_meta.get("articles", meta["articles"]),
                    "acts": old_meta.get("acts", meta["acts"]),
                    "enrichment": old_meta["enrichment"],
                    "isEnriched": True
                })
            else:
                judgments_list.append({
                    "id": id_val,
                    "judgment": judgment_text,
                    "summary": summary_val,
                    "case_name": meta["case_name"],
                    "court": meta["court"],
                    "date": meta["date"],
                    "judges": meta["judges"],
                    "sections": meta["sections"],
                    "articles": meta["articles"],
                    "acts": meta["acts"],
                    "enrichment": None,
                    "isEnriched": False
                })
            
            if (idx + 1) % 1000 == 0:
                print(f"Processed {idx + 1} judgments...")
                
    print(f"Writing {len(judgments_list)} judgments to {json_path}...")
    with open(json_path, mode="w", encoding="utf-8") as f:
        json.dump(judgments_list, f, indent=2, ensure_ascii=False)
    print("Conversion and metadata enhancement completed successfully!")

if __name__ == "__main__":
    main()
