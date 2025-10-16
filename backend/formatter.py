from typing import Dict, Any, List
from schemas import JobSpec, CVSpec

LINE = "-"*100

# ---------- Job ----------

def pretty_job(job: JobSpec) -> str:
    W = job.category_weights or {}
    lines: List[str] = []
    lines += ["= "*50, "İLAN ÖZETİ".center(100), "= "*50]
    lines.append(f"Title: {job.title}")
    lines.append(f"Min Experience (yıl): {job.min_experience_years if job.min_experience_years is not None else '-'}")
    if W:
        lines.append("Kategori Ağırlıkları: " + ", ".join(f"{k}={W.get(k,0):.2f}" for k in ["experience_years","languages","skills","experiences","certificates","hobbies","overall_sim"]))
    lines.append(LINE)

    if job.languages:
        lines.append("LANGUAGES (must/nice):")
        for l in job.languages:
            lines.append(f"  • {l.name} min {l.min_level or '-'}  [{l.category}]  (w={l.weight:.2f})")
    if job.skills_must:
        lines.append("SKILLS — MUST:")
        for s in job.skills_must:
            lines.append(f"  • {s.name} (w={s.weight:.2f})")
    if job.skills_nice:
        lines.append("SKILLS — NICE:")
        for s in job.skills_nice:
            lines.append(f"  • {s.name} (w={s.weight:.2f})")
    if job.expected_experiences:
        lines.append("EXPECTED EXPERIENCES:")
        for e in job.expected_experiences:
            base = f"{e.title or ''} @ {e.company or ''}".strip()
            lines.append(f"  • {base or '-'}  years={e.years or '-'}  [{e.category}] (w={e.weight:.2f})")
    if job.certificates:
        lines.append("CERTIFICATES:")
        for c in job.certificates:
            lines.append(f"  • {c.name} [{c.category}] (w={c.weight:.2f})")
    if job.hobbies:
        lines.append("HOBBIES:")
        lines.append("  • " + ", ".join(job.hobbies))

    lines.append(LINE)
    return "\n".join(lines)

# ---------- CV ----------

def pretty_cv(cv: CVSpec) -> str:
    lines: List[str] = []
    lines += ["= "*50, "PARSE EDİLMİŞ CV".center(100), "= "*50]
    lines.append(f"Ad: {cv.full_name or '-'}")
    lines.append(f"Email: {', '.join(cv.emails) if cv.emails else '-'} | Telefon: {', '.join(cv.phones) if cv.phones else '-'}")
    lines.append(f"Toplam Deneyim (yıl): {cv.experience_years if cv.experience_years is not None else '-'}")
    lines.append(LINE)

    if cv.languages:
        lines.append("Diller:")
        for l in cv.languages:
            lines.append(f"  • {l.name} {f'({l.level})' if l.level else ''}")
    if cv.skills:
        lines.append("Skills:")
        lines.append("  • " + ", ".join(cv.skills))
    if cv.experiences:
        lines.append("Deneyimler:")
        for e in cv.experiences:
            when = " - ".join([x for x in [e.start, e.end] if x])
            loc = f" | {e.location}" if e.location else ""
            lines.append(f"  • {e.title} @ {e.company}{loc} {('('+when+')') if when else ''}")
            for b in (e.bullets or [])[:5]:
                lines.append(f"     - {b}")
    if cv.projects:
        lines.append("Projeler:")
        for p in cv.projects[:10]:
            lines.append(f"  • {p}")
    if cv.certificates:
        lines.append("Sertifikalar:")
        for c in cv.certificates[:10]:
            lines.append(f"  • {c}")
    if cv.hobbies:
        lines.append("Hobiler:")
        for h in cv.hobbies[:10]:
            lines.append(f"  • {h}")

    lines.append(LINE)
    return "\n".join(lines)

# ---------- Score ----------

def pretty_score(result: Dict[str, Any]) -> str:
    lines: List[str] = []
    lines += ["= "*50, "SKOR SONUCU".center(100), "= "*50]
    lines.append(f"Score: {result.get('score',0):.1f}")

    br = result.get("breakdown", {})
    parts = br.get("parts", {})
    if parts:
        lines.append("Parça skorları:" )
        lines.append("  " + ", ".join(f"{k}={parts[k]:.2f}" for k in parts))
    if br.get("weights"):
        W = br["weights"]
        lines.append("Ağırlıklar: " + ", ".join(f"{k}={W[k]:.2f}" for k in W))

    matches = result.get("matches", {})
    def _list_matches(key:str, title:str):
        arr = matches.get(key, []) or []
        if arr:
            lines.append(title)
            for m in arr[:30]:
                name = m.get("name") or m.get("title") or "-"
                ok = "✓" if m.get("matched") else "✗"
                conf = m.get("confidence", 0)
                ev = m.get("evidence", "")
                extra = ""
                if key=="languages":
                    extra = f" (req={m.get('required','-')}, found={m.get('found','-')})"
                lines.append(f"  • {ok} {name}{extra}  [{conf:.2f}]  {ev[:120]}")
    _list_matches("languages", "Languages match:")
    _list_matches("skills_must", "Skills MUST match:")
    _list_matches("skills_nice", "Skills NICE match:")
    _list_matches("expected_experiences", "Expected experiences match:")
    _list_matches("certificates", "Certificates match:")
    _list_matches("hobbies", "Hobbies match:")

    if result.get("explain"):
        lines.append(LINE)
        lines.append("Explain: " + result["explain"])

    lines.append(LINE)
    return "\n".join(lines)