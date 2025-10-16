# schemas.py
import re
from dataclasses import dataclass, field
from typing import List, Optional, Dict, Any

# ---------------- JOB SPEC ----------------
@dataclass
class JobLanguageReq:
    name: str
    min_level: Optional[str] = None   # A1..C2 / Beginner.. / Native
    category: str = "must"            # must | nice
    weight: float = 0.5               # 0..1
    reason: Optional[str] = None

@dataclass
class JobSkillReq:
    name: str
    category: str = "must"
    weight: float = 0.5
    reason: Optional[str] = None

@dataclass
class JobExperienceReq:
    title: Optional[str] = None
    company: Optional[str] = None
    years: Optional[float] = None
    category: str = "nice"
    weight: float = 0.4
    reason: Optional[str] = None

@dataclass
class JobSpec:
    title: str
    min_experience_years: Optional[float] = None
    languages: List[JobLanguageReq] = field(default_factory=list)
    skills_must: List[JobSkillReq] = field(default_factory=list)
    skills_nice: List[JobSkillReq] = field(default_factory=list)
    expected_experiences: List[JobExperienceReq] = field(default_factory=list)
    certificates: List[JobSkillReq] = field(default_factory=list)
    hobbies: List[str] = field(default_factory=list)
    # kategori ağırlıkları (0..1, toplam ≈1)
    category_weights: Dict[str, float] = field(default_factory=dict)

# ---------------- CV SPEC ----------------
@dataclass
class CVLanguage:
    name: str
    level: Optional[str] = None

@dataclass
class CVExperience:
    title: str
    company: str
    start: Optional[str] = None  # YYYY or YYYY-MM
    end: Optional[str] = None
    location: Optional[str] = None
    bullets: List[str] = field(default_factory=list)

@dataclass
class CVSpec:
    full_name: Optional[str] = None
    emails: List[str] = field(default_factory=list)
    phones: List[str] = field(default_factory=list)
    links: List[str] = field(default_factory=list)

    experience_years: Optional[float] = None
    languages: List[CVLanguage] = field(default_factory=list)
    skills: List[str] = field(default_factory=list)
    experiences: List[CVExperience] = field(default_factory=list)
    projects: List[str] = field(default_factory=list)
    certificates: List[str] = field(default_factory=list)
    hobbies: List[str] = field(default_factory=list)

# ---------------- Validators ----------------
_CEFR_RE = re.compile(r"\b(A1|A2|B1|B2|C1|C2)\b", re.I)

def _list_str(x):
    return [str(i).strip() for i in (x or []) if str(i).strip()]

def validate_job_spec(d: Dict[str, Any]) -> JobSpec:
    langs = []
    for x in (d.get("languages") or []):
        if not isinstance(x, dict):
            continue
        langs.append(JobLanguageReq(
            name=str(x.get("name", "")),
            min_level=(x.get("min_level") or None),
            category=(x.get("category") or "must"),
            weight=float(x.get("weight", 0.5)),
            reason=x.get("reason")
        ))

    def _skills(key: str) -> List[JobSkillReq]:
        out: List[JobSkillReq] = []
        for x in (d.get(key) or []):
            if not isinstance(x, dict):
                continue
            out.append(JobSkillReq(
                name=str(x.get("name", "")),
                category=str(x.get("category", "must")),
                weight=float(x.get("weight", 0.5)),
                reason=x.get("reason")
            ))
        return out

    exps = []
    for x in (d.get("expected_experiences") or []):
        if not isinstance(x, dict):
            continue
        exps.append(JobExperienceReq(
            title=x.get("title"),
            company=x.get("company"),
            years=(float(x.get("years")) if x.get("years") is not None else None),
            category=(x.get("category") or "nice"),
            weight=float(x.get("weight", 0.4)),
            reason=x.get("reason")
        ))

    certs = _skills("certificates")

    catw = {k: float(v) for k, v in (d.get("category_weights") or {}).items()}

    return JobSpec(
        title=str(d.get("title", "")),
        min_experience_years=(float(d.get("min_experience_years")) if d.get("min_experience_years") is not None else None),
        languages=langs,
        skills_must=_skills("skills_must"),
        skills_nice=_skills("skills_nice"),
        expected_experiences=exps,
        certificates=certs,
        hobbies=_list_str(d.get("hobbies", [])),
        category_weights=catw,
    )

def _parse_lang_entry(x) -> (str, Optional[str]):
    """languages elemanını (dict|string|None) -> (name, level) çevir."""
    if x is None:
        return "", None
    if isinstance(x, dict):
        name = str(x.get("name", "")).strip()
        level = x.get("level")
        if isinstance(level, str):
            m = _CEFR_RE.search(level)
            level = m.group(1).upper() if m else level.strip() or None
        else:
            level = None
        return name, level
    # string ise: "English (B2)" gibi
    s = str(x)
    m = _CEFR_RE.search(s)
    level = m.group(1).upper() if m else None
    name = _CEFR_RE.sub("", s)
    name = re.sub(r"[\(\)\[\]\-–,]|(level|seviyesi)[: ]*", " ", name, flags=re.I)
    name = re.sub(r"\s+", " ", name).strip()
    return name, level

def validate_cv_spec(d: Dict[str, Any]) -> CVSpec:
    # languages
    langs: List[CVLanguage] = []
    for x in (d.get("languages") or []):
        name, level = _parse_lang_entry(x)
        if name:
            langs.append(CVLanguage(name=name, level=level))

    # experiences
    exps: List[CVExperience] = []
    for e in (d.get("experiences") or []):
        if not e:
            continue
        if not isinstance(e, dict):
            exps.append(CVExperience(title=str(e), company=""))
            continue
        exps.append(CVExperience(
            title=str(e.get("title", "")),
            company=str(e.get("company", "")),
            start=(e.get("start") or None),
            end=(e.get("end") or None),
            location=(e.get("location") or None),
            bullets=_list_str(e.get("bullets", []))
        ))

    # skills (string/dict karışık gelebilir)
    skills: List[str] = []
    for s in (d.get("skills") or []):
        if isinstance(s, dict):
            s = s.get("name", "")
        s = str(s).strip()
        if s:
            skills.append(s)
    # uniq
    seen, clean = set(), []
    for s in skills:
        k = s.casefold()
        if k not in seen:
            seen.add(k); clean.append(s)

    return CVSpec(
        full_name=(d.get("full_name") or None),
        emails=_list_str(d.get("emails", [])),
        phones=_list_str(d.get("phones", [])),
        links=_list_str(d.get("links", [])),
        experience_years=(float(d.get("experience_years")) if d.get("experience_years") is not None else None),
        languages=langs,
        skills=clean,
        experiences=exps,
        projects=_list_str(d.get("projects", [])),
        certificates=_list_str(d.get("certificates", [])),
        hobbies=_list_str(d.get("hobbies", [])),
    )
