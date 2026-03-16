import os
import re
import pytesseract
from PIL import Image
import fitz  # PyMuPDF


def allowed_file(filename, allowed_extensions):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in allowed_extensions


def extract_text_from_file(file_path: str) -> str:
    """Extract text from image or PDF using Tesseract OCR."""
    ext = file_path.rsplit('.', 1)[-1].lower()
    text = ''

    try:
        if ext == 'pdf':
            doc = fitz.open(file_path)
            for page in doc:
                # Try to get embedded text first
                page_text = page.get_text()
                if page_text.strip():
                    text += page_text + '\n'
                else:
                    # Render page as image and OCR
                    pix = page.get_pixmap(dpi=200)
                    img_path = file_path + f'_page_{page.number}.png'
                    pix.save(img_path)
                    page_text = pytesseract.image_to_string(Image.open(img_path))
                    text += page_text + '\n'
                    os.remove(img_path)
            doc.close()
        else:
            img = Image.open(file_path)
            # Improve OCR accuracy
            img = img.convert('RGB')
            text = pytesseract.image_to_string(img, config='--psm 6')
    except Exception as e:
        print(f'OCR error for {file_path}: {e}')
        text = ''

    return text.strip()


def classify_document(filename: str, extracted_text: str) -> str:
    """Classify document based on filename and OCR text."""
    name_lower = filename.lower()
    text_lower = extracted_text.lower()
    combined = name_lower + ' ' + text_lower

    if any(k in combined for k in ['aadhaar', 'aadhar', 'uid', 'uidai', 'unique identification']):
        return 'aadhaar'
    if any(k in combined for k in ['pan card', 'permanent account', 'income tax dept']):
        return 'pan'
    if any(k in combined for k in ['driving licence', 'driving license', 'dl-', 'motor vehicle']):
        return 'driving_license'
    if any(k in combined for k in ['income tax return', 'itr', 'assessment year', 'form 16']):
        return 'income_tax'

    # Filename-based fallback
    if 'aadhaar' in name_lower or 'aadhar' in name_lower:
        return 'aadhaar'
    if 'pan' in name_lower:
        return 'pan'
    if 'driv' in name_lower or 'license' in name_lower:
        return 'driving_license'
    if 'tax' in name_lower or 'itr' in name_lower:
        return 'income_tax'

    return 'others'


def extract_metadata(doc_type: str, text: str) -> dict:
    """Extract structured metadata from OCR text based on document type."""
    meta = {}

    # Generic name extraction
    name_patterns = [
        r'(?:Name|NAME)\s*[:\-]?\s*([A-Z][a-zA-Z ]{2,40})',
        r'(?:नाम)\s*[:\-]?\s*([A-Z][a-zA-Z ]{2,40})',
    ]
    for p in name_patterns:
        m = re.search(p, text)
        if m:
            meta['name'] = m.group(1).strip()
            break

    if doc_type == 'aadhaar':
        # DOB
        dob_match = re.search(r'(?:DOB|Date of Birth|जन्म)\s*[:\-/]?\s*(\d{2}[/\-]\d{2}[/\-]\d{4}|\d{4}[/\-]\d{2}[/\-]\d{2})', text)
        if dob_match:
            meta['dob'] = dob_match.group(1)

        # Gender
        if re.search(r'\bMale\b', text, re.IGNORECASE):
            meta['gender'] = 'Male'
        elif re.search(r'\bFemale\b', text, re.IGNORECASE):
            meta['gender'] = 'Female'

        # Aadhaar number
        aadhar_match = re.search(r'\b(\d{4}\s\d{4}\s\d{4})\b', text)
        if aadhar_match:
            meta['aadhaar_number'] = aadhar_match.group(1)

    elif doc_type == 'pan':
        pan_match = re.search(r'\b([A-Z]{5}[0-9]{4}[A-Z])\b', text)
        if pan_match:
            meta['pan_number'] = pan_match.group(1)

    elif doc_type == 'driving_license':
        dob_match = re.search(r'(?:DOB|Date of Birth)\s*[:\-]?\s*(\d{2}[/\-]\d{2}[/\-]\d{4})', text)
        if dob_match:
            meta['dob'] = dob_match.group(1)

    elif doc_type == 'income_tax':
        pan_match = re.search(r'\b([A-Z]{5}[0-9]{4}[A-Z])\b', text)
        if pan_match:
            meta['pan_number'] = pan_match.group(1)

    return meta
