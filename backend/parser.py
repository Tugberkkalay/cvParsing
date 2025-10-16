# parsers.py
from backend.ai_client import AIClient
from backend.schemas import JobSpec, CVSpec, validate_job_spec, validate_cv_spec
import backend.prompts as prompts

_DEF_W = {"experience_years":0.2,"languages":0.15,"skills":0.4,"experiences":0.15,"certificates":0.07,"hobbies":0.03,"overall_sim":0.0}

def parse_job(job_text: str, ai: AIClient) -> JobSpec:
    sys_p = prompts.JOB_PARSE_SYSTEM
    usr_p = prompts.JOB_PARSE_USER.replace("{{JOB_TEXT}}", job_text)
    raw = ai.complete_json(system_prompt=sys_p, user_prompt=usr_p)
    job = validate_job_spec(raw)
    if not job.category_weights or sum(job.category_weights.values()) <= 0:
        job.category_weights = _DEF_W.copy()
    else:
        s = sum(max(0.0, float(v)) for v in job.category_weights.values()) or 1.0
        job.category_weights = {k: max(0.0, float(v))/s for k, v in job.category_weights.items()}
    return job

def parse_cv(cv_text: str, ai: AIClient) -> CVSpec:
    sys_p = prompts.CV_PARSE_SYSTEM
    usr_p = prompts.CV_PARSE_USER.replace("{{CV_TEXT}}", cv_text)
    raw = ai.complete_json(system_prompt=sys_p, user_prompt=usr_p)
    cv = validate_cv_spec(raw)
    return cv
