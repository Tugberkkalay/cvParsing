from __future__ import annotations
import os, re
from dataclasses import dataclass
from typing import Optional, Union
from io import BytesIO

from pdfminer.high_level import extract_text as pdf_extract_text
from docx import Document
import chardet

import pytesseract
from pdf2image import convert_from_path, convert_from_bytes
from PIL import Image, ImageOps, ImageFilter

# Ortamına göre bu path'leri güncelle
pytesseract.pytesseract.tesseract_cmd = "/opt/homebrew/bin/tesseract"
_POPPLER_PATH = "/opt/homebrew/opt/poppler/bin"

@dataclass
class Extract:
    text: str
    source: str
    path: Optional[str] = None
    ocr_used: bool = False
    pages_ocr: int = 0

def _clean(t: str) -> str:
    t = t.replace("\x00", " ")
    t = re.sub(r"[ \t]+\n", "\n", t)
    t = re.sub(r"\n{3,}", "\n\n", t)
    return t.strip()

def _density(txt: str) -> float:
    if not txt: return 0.0
    letters = sum(c.isalnum() for c in txt)
    return letters / max(1, len(txt))

def _shrink_if_huge(im, max_pixels=80_000_000):
    cur = im.width * im.height
    if cur <= max_pixels:
        return im
    ratio = (max_pixels / float(cur)) ** 0.5
    new_size = (max(1, int(im.width * ratio)), max(1, int(im.height * ratio)))
    return im.resize(new_size)

def _ocr_image(im: Image.Image, lang: str = "eng+tur") -> str:
    im = im.convert("L")
    im = ImageOps.autocontrast(im)
    im = im.filter(ImageFilter.SHARPEN)
    return pytesseract.image_to_string(im, lang=lang)

# ---------------- path tabanlı okuyucular ----------------

def read_pdf(path: str, try_ocr=True, lang="eng+tur", dpi=300, max_pages=60) -> Extract:
    raw = (pdf_extract_text(path) or "").strip()
    if raw:
        if try_ocr and _density(raw) < 0.2:
            try:
                pages = convert_from_path(path, dpi=dpi, poppler_path=_POPPLER_PATH)
                chunks = []
                for im in pages[:max_pages]:
                    im = _shrink_if_huge(im)
                    chunks.append(_ocr_image(im, lang=lang))
                ocr_txt = _clean("\n".join(chunks))
                if len(ocr_txt) > len(raw) * 1.2:
                    return Extract(text=ocr_txt, source="ocr-pdf", path=path, ocr_used=True, pages_ocr=min(len(pages), max_pages))
            except Exception:
                pass
        return Extract(text=_clean(raw), source="pdf", path=path, ocr_used=False)
    # no text layer
    if try_ocr:
        pages = convert_from_path(path, dpi=dpi, poppler_path=_POPPLER_PATH)
        chunks = []
        for im in pages[:max_pages]:
            im = _shrink_if_huge(im)
            chunks.append(_ocr_image(im, lang=lang))
        return Extract(text=_clean("\n".join(chunks)), source="ocr-pdf", path=path, ocr_used=True, pages_ocr=min(len(pages), max_pages))
    return Extract(text="", source="pdf", path=path)

def read_docx(path: str) -> Extract:
    doc = Document(path)
    parts = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text for cell in row.cells))
    return Extract(text=_clean("\n".join(parts)), source="docx", path=path)

def read_txt(path: str) -> Extract:
    raw = open(path, "rb").read()
    det = chardet.detect(raw) or {}
    enc = det.get("encoding") or "utf-8"
    try:
        txt = raw.decode(enc, errors="ignore")
    except Exception:
        txt = raw.decode("utf-8", errors="ignore")
    return Extract(text=_clean(txt), source="txt", path=path)

def read_any(path: str) -> Extract:
    ext = os.path.splitext(path)[1].lower()
    if ext == ".pdf":
        return read_pdf(path)
    if ext == ".docx":
        return read_docx(path)
    if ext in (".txt", ".md"):
        return read_txt(path)
    try:
        return read_txt(path)
    except Exception:
        return Extract(text="", source="unknown", path=path)

# ---------------- bytes tabanlı okuyucular ----------------

def read_pdf_bytes(data: Union[bytes, bytearray, memoryview], try_ocr=True, lang="eng+tur", dpi=300, max_pages=60) -> Extract:
    """
    UploadFile gibi bellek içindeki PDF verisini okur (OCR fallback'li).
    """
    if not data:
        return Extract(text="", source="pdf-bytes")

    # 1) metin katmanı dene (pdfminer fileobj destekler)
    try:
        raw = (pdf_extract_text(BytesIO(data)) or "").strip()
    except Exception:
        raw = ""
    if raw:
        if try_ocr and _density(raw) < 0.2:
            try:
                pages = convert_from_bytes(data, dpi=dpi, poppler_path=_POPPLER_PATH)
                chunks = []
                for im in pages[:max_pages]:
                    im = _shrink_if_huge(im)
                    chunks.append(_ocr_image(im, lang=lang))
                ocr_txt = _clean("\n".join(chunks))
                if len(ocr_txt) > len(raw) * 1.2:
                    return Extract(text=ocr_txt, source="ocr-pdf-bytes", ocr_used=True, pages_ocr=min(len(pages), max_pages))
            except Exception:
                pass
        return Extract(text=_clean(raw), source="pdf-bytes", ocr_used=False)

    # 2) OCR fallback
    if try_ocr:
        pages = convert_from_bytes(data, dpi=dpi, poppler_path=_POPPLER_PATH)
        chunks = []
        for im in pages[:max_pages]:
            im = _shrink_if_huge(im)
            chunks.append(_ocr_image(im, lang=lang))
        return Extract(text=_clean("\n".join(chunks)), source="ocr-pdf-bytes", ocr_used=True, pages_ocr=min(len(pages), max_pages))

    return Extract(text="", source="pdf-bytes")

def read_txt_bytes(data: Union[bytes, bytearray, memoryview]) -> Extract:
    if not data:
        return Extract(text="", source="txt-bytes")
    det = chardet.detect(bytes(data)) or {}
    enc = det.get("encoding") or "utf-8"
    try:
        txt = bytes(data).decode(enc, errors="ignore")
    except Exception:
        txt = bytes(data).decode("utf-8", errors="ignore")
    return Extract(text=_clean(txt), source="txt-bytes")

def read_any_bytes(data: Union[bytes, bytearray, memoryview], filename: Optional[str] = None) -> Extract:
    """
    İçeriği ve varsa dosya uzantısını (filename) kullanarak uygun okuyucuyu seçer.
    """
    ext = (os.path.splitext(filename or "")[1] or "").lower()
    if ext == ".pdf":
        return read_pdf_bytes(data)
    if ext == ".docx":
        # docx zip yapısı; bytes'tan güvenli açmak için geçici dosya gerekir.
        # İstersen burada temp dosyaya yazıp read_docx çağırabilirsin; şimdilik düz txt dene:
        return read_txt_bytes(data)
    if ext in (".txt", ".md"):
        return read_txt_bytes(data)
    # uzantı yoksa PDF denemesi (çok karşılaşılıyor)
    try:
        return read_pdf_bytes(data)
    except Exception:
        return read_txt_bytes(data)
