# backend/llm_scorer.py
from __future__ import annotations
import json
from typing import Dict, Any
from backend.ai_client import AIClient
from backend.prompts import SCORE_SYSTEM, SCORE_USER

def _safe_json(s: str) -> Dict[str, Any]:
    s = (s or "").strip()
    try:
        return json.loads(s)
    except Exception:
        # ```json ... ``` gelirse
        if s.startswith("```"):
            s2 = s.strip("`")
            if s2.lstrip().lower().startswith("json"):
                try:
                    return json.loads(s2.split("\n", 1)[1])
                except Exception:
                    pass
        # son kez dene (hata fırlatırsa üst katman yakalar)
        return json.loads(s)

def llm_score_candidate(job: Dict[str, Any], cv: Dict[str, Any], ai: AIClient) -> Dict[str, Any]:
    """
    LLM ile skor hesapla. Mümkünse {score, breakdown, matches, explain} döndürür.
    Dönüşte alanlardan biri eksikse, üst katman fallback ile tamamlayabilir.
    """
    # dataclass/pydantic olabilir -> düzleştir
    try:
        from backend.to_plain import to_plain
        job = to_plain(job)
        cv  = to_plain(cv)
    except Exception:
        pass

    # user prompt içini doldur
    user = SCORE_USER.replace("{{JOB_SPEC_JSON}}", json.dumps(job, ensure_ascii=False)) \
                     .replace("{{CV_SPEC_JSON}}",  json.dumps(cv,  ensure_ascii=False))

    # LLM çağrısı (json_object bekleniyor)
    resp = ai.complete_json(system_prompt=SCORE_SYSTEM, user_prompt=user)

    # resp dict/str gelebilir
    if isinstance(resp, dict):
        data = resp
    elif isinstance(resp, str):
        data = _safe_json(resp)
    else:
        data = {}

    score = data.get("score")
    if not isinstance(score, (int, float)):
        score = 0
    score = int(max(0, min(100, round(score))))

    return {
        "score": score,
        "breakdown": data.get("breakdown") or {},
        "matches":   data.get("matches")   or {},
        "explain":   data.get("explain")   or "",
    }
