from __future__ import annotations
import os, re
from typing import Optional
from dataclasses import dataclass

from pdfminer.high_level import extract_text as pdf_extract_text
from docx import Document
import chardet

import pytesseract
from pdf2image import convert_from_path
from PIL import Image, ImageOps, ImageFilter

# Windows'ta gerekiyorsa:
# if os.name == "nt":
#     pytesseract.pytesseract.tesseract_cmd = r"C:\\Program Files\\Tesseract-OCR\\tesseract.exe"

@dataclass
class ExtractResult:
    text: str
    source: str       # 'pdf', 'ocr-pdf', 'docx', 'txt', 'unknown'
    path: Optional[str] = None
    ocr_used: bool = False
    pages_ocr: int = 0

def _clean_text(t: str) -> str:
    t = t.replace("\x00", " ")
    t = re.sub(r"[ \t]+\n", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()

def _text_density(txt: str) -> float:
    if not txt: return 0.0
    letters = sum(c.isalnum() for c in txt)
    return letters / max(1, len(txt))

def _ocr_image(im: Image.Image, lang: str = "eng+tur") -> str:
    im = im.convert("L")
    im = ImageOps.autocontrast(im)
    im = im.filter(ImageFilter.SHARPEN)
    return pytesseract.image_to_string(im, lang=lang)


def read_text_from_pdf(
    path: str,
    try_ocr: bool = True,
    ocr_lang: str = "eng+tur",
    max_pages_ocr: int = 50,
    dpi: int = 300
) -> ExtractResult:
    raw = (pdf_extract_text(path) or "").strip()
    if raw:
        if try_ocr and _text_density(raw) < 0.2:
            try:
                pages = convert_from_path(path, dpi=dpi)
                chunks = []
                for im in pages[:max_pages_ocr]:
                    chunks.append(_ocr_image(im, lang=ocr_lang))
                ocr_txt = _clean_text("\n".join(chunks))
                if len(ocr_txt) > len(raw) * 1.2:
                    return ExtractResult(text=ocr_txt, source="ocr-pdf", path=path, ocr_used=True, pages_ocr=min(len(pages),max_pages_ocr))
            except Exception:
                pass
        return ExtractResult(text=_clean_text(raw), source="pdf", path=path, ocr_used=False, pages_ocr=0)

    if try_ocr:
        pages = convert_from_path(path, dpi=dpi)
        chunks = []
        for im in pages[:max_pages_ocr]:
            chunks.append(_ocr_image(im, lang=ocr_lang))
        ocr_txt = _clean_text("\n".join(chunks))
        return ExtractResult(text=ocr_txt, source="ocr-pdf", path=path, ocr_used=True, pages_ocr=min(len(pages),max_pages_ocr))

    return ExtractResult(text="", source="pdf", path=path, ocr_used=False, pages_ocr=0)


def read_text_from_docx(path: str) -> ExtractResult:
    doc = Document(path)
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))
    return ExtractResult(text=_clean_text("\n".join(parts)), source="docx", path=path)


def read_text_from_txt(path: str) -> ExtractResult:
    raw = open(path, "rb").read()
    det = chardet.detect(raw) or {}
    enc = det.get("encoding") or "utf-8"
    try:
        txt = raw.decode(enc, errors="ignore")
    except Exception:
        txt = raw.decode("utf-8", errors="ignore")
    return ExtractResult(text=_clean_text(txt), source="txt", path=path)


def read_cv_file(path: str) -> ExtractResult:
    ext = os.path.splitext(path)[1].lower()
    if ext == ".pdf":
        return read_text_from_pdf(path, try_ocr=True)
    elif ext == ".docx":
        return read_text_from_docx(path)
    elif ext in (".txt", ".md"):
        return read_text_from_txt(path)
    else:
        try:
            return read_text_from_txt(path)
        except Exception:
            return ExtractResult(text="", source="unknown", path=path)


def clean_text(t: str) -> str:
    return _clean_text(t)