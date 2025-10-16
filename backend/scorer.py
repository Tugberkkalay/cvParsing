# backend/scorer.py
from __future__ import annotations
from typing import Dict, Any, List, Set, Tuple
from backend.llm_scorer import llm_score_candidate
from backend.to_plain import to_plain

# ---------- küçük yardımcılar ----------
def _norm(s) -> str:
    return str(s or "").strip().lower()

def _aset(xs) -> Set[str]:
    return set(_norm(x) for x in (xs or []) if str(x or "").strip())

def _names_list(maybe_list) -> List[str]:
    """
    Liste elemanları dict ise 'name'/'title' al, değilse string olarak ekle.
    """
    out: List[str] = []
    for x in (maybe_list or []):
        if isinstance(x, dict):
            n = x.get("name") or x.get("title")
            if n:
                out.append(str(n))
        else:
            out.append(str(x))
    return out

# ---------- basit (rules-based) fallback ----------
def _fallback_score(job: Dict[str, Any], cv: Dict[str, Any]) -> Dict[str, Any]:
    job = to_plain(job)
    cv  = to_plain(cv)

    js_must = _aset(_names_list(job.get("skills_must")))
    js_nice = _aset(_names_list(job.get("skills_nice")))
    jl      = _aset(_names_list(job.get("languages")))

    cs      = _aset(cv.get("skills"))
    # cv.languages hem string hem dict olabilir
    cl      = _aset(_names_list(cv.get("languages")))

    must_hit = sorted(x for x in js_must if x in cs)
    nice_hit = sorted(x for x in js_nice if x in cs)
    lang_hit = sorted(x for x in jl      if x in cl)
    missing  = sorted(x for x in js_must if x not in cs)

    # deneyim oranı (varsa minimum)
    exp_required = job.get("min_experience_years") or job.get("min_experience")
    try:
        exp = float(cv.get("experience_years") or 0)
    except Exception:
        exp = 0.0

    exp_ok = 1.0
    if isinstance(exp_required, (int, float)):
        req = float(exp_required) if float(exp_required) > 0 else 1.0
        exp_ok = 1.0 if exp >= req else max(0.0, exp / req)

    # basit ağırlıklandırma
    skills_ratio = (len(must_hit) + 0.5 * len(nice_hit)) / max(1.0, (len(js_must) + 0.5 * len(js_nice)))
    lang_ratio   =  len(lang_hit) / max(1.0, len(jl))
    skills_ratio = max(0.0, min(1.0, skills_ratio))
    lang_ratio   = max(0.0, min(1.0, lang_ratio))

    parts = {
        "experience_years": exp_ok,
        "languages": lang_ratio,
        "skills": skills_ratio,
        "experiences": 0.0,
        "certificates": 0.0,
        "hobbies": 0.0,
        "overall_sim": 0.0,
    }
    score = int(round(100 * (0.6 * skills_ratio + 0.2 * lang_ratio + 0.2 * exp_ok)))

    return {
        "score": score,
        "breakdown": {"parts": parts, "weights": {}},
        "matches": {
            # aday-özel matched:true/false
            "skills_must": [{"name": m, "matched": True,  "confidence": 0.8, "evidence": ""} for m in must_hit] +
                           [{"name": m, "matched": False, "confidence": 0.0, "evidence": ""} for m in missing],
            "skills_nice": [{"name": n, "matched": True,  "confidence": 0.6, "evidence": ""} for n in nice_hit],
            "languages":   [{"name": l, "matched": True,  "confidence": 0.8, "evidence": ""} for l in lang_hit],
            "expected_experiences": [],
            "certificates": [],
            "hobbies": [],
            # ayrıca explicit missing alanı
            "missing": [{"name": m, "matched": False, "confidence": 0.0, "evidence": ""} for m in missing],
        },
        "explain": "Kurala dayalı yaklaşık eşleşme. LLM yanıtı alınamadığı için basit oranlarla hesaplandı.",
    }

# ---------- ana giriş ----------
def score_candidate(job: Dict[str, Any], cv: Dict[str, Any], ai=None) -> Dict[str, Any]:
    """
    Tercihen LLM ile skorlar; başarısız/eksik durumda fallback ile aday-özel matches üretir.
    """
    job = to_plain(job)
    cv  = to_plain(cv)

    if ai is not None:
        try:
            data = llm_score_candidate(job, cv, ai)
            # LLM bazı alanları boş bırakırsa fallback ile birleştir
            if not data or not isinstance(data, dict):
                return _fallback_score(job, cv)

            # matches hiç yoksa veya 'matched' bayrakları tutarsızsa fallback ile üret
            m = data.get("matches") or {}
            has_must = isinstance(m.get("skills_must"), list) and len(m.get("skills_must")) > 0
            if not has_must:
                return _fallback_score(job, cv)
            # en azından ilk elemanda matched anahtarı var mı?
            sample = m["skills_must"][0]
            if not isinstance(sample, dict) or "matched" not in sample:
                return _fallback_score(job, cv)

            return data
        except Exception as e:
            print("llm_score_candidate failed:", e)

    return _fallback_score(job, cv)

# ---------- FE için güçlü/eksik listeleri ----------
def build_strengths_gaps(score_detail: Dict[str, Any], job: Dict[str, Any]) -> Tuple[List[str], List[str]]:
    """
    strengths: matches.* içinde matched==True olan isimler
    gaps:      matches.missing + matched==False olanlar + ilan MUST olup hiç görünmeyenler
    """
    strengths: List[str] = []
    gaps: List[str] = []

    m = (score_detail or {}).get("matches") or {}

    # pozitifler
    for key in ["skills_must", "skills_nice", "languages", "expected_experiences", "certificates", "hobbies"]:
        for item in m.get(key, []) or []:
            if isinstance(item, dict):
                if item.get("matched") is True and item.get("name"):
                    strengths.append(str(item["name"]))
            else:
                # dict değilse matched varsayılan True kabul etmeyelim (belirsiz)
                pass

    # explicit missing
    for item in m.get("missing", []) or []:
        if isinstance(item, dict):
            nm = item.get("name")
            if nm:
                gaps.append(str(nm))
        elif item:
            gaps.append(str(item))

    # matched==False olanlar
    for key in ["skills_must", "skills_nice", "languages", "expected_experiences", "certificates", "hobbies"]:
        for item in m.get(key, []) or []:
            if isinstance(item, dict) and item.get("matched") is False:
                nm = item.get("name")
                if nm:
                    gaps.append(str(nm))

    # job MUST olup hiç görünmeyenler (emniyet)
    job_must = _names_list(job.get("skills_must"))
    known = set(_norm(x) for x in (strengths + gaps))
    for nm in job_must:
        if _norm(nm) not in known:
            gaps.append(str(nm))

    # uniq + boşları temizle
    def _uniq(xs: List[str]) -> List[str]:
        seen: Set[str] = set()
        out: List[str] = []
        for x in xs:
            k = str(x).strip()
            if not k:
                continue
            lk = k.lower()
            if lk in seen:
                continue
            seen.add(lk)
            out.append(k)
        return out

    return _uniq(strengths), _uniq(gaps)
