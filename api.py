# api.py
import asyncio, uuid, json, os
from typing import Dict, Any, List
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.middleware.cors import CORSMiddleware

from backend.readers import read_any
from backend.parser import parse_job, parse_cv
from backend.scorer import score_candidate
from backend.to_plain import to_plain
from backend.ai_client import AIClient

app = FastAPI()

# CORS: test için açık bırak (gerekirse domain kısıtla)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---- State ----
JOBS: Dict[str, Dict[str, Any]] = {}  # job_id -> {"q": Queue, "candidates": [], "total": int, "done": bool}
CURRENT_JOB_SPEC: Dict[str, Any] | None = None

def _file_basename(name: str) -> str:
    return os.path.basename(name or "").strip()

# --------- SSE helper (heartbeat'li) ----------
async def sse_event_gen(job_id: str):
    q: asyncio.Queue = JOBS[job_id]["q"]

    # İlk mesaj: total
    init_payload = {"type": "init", "total": JOBS[job_id]["total"]}
    yield f"event: update\ndata: {json.dumps(init_payload, ensure_ascii=False)}\n\n"

    try:
        # Kuyruktan beklerken boşta kalırsa heartbeat gönder
        while True:
            try:
                ev = await asyncio.wait_for(q.get(), timeout=12)
            except asyncio.TimeoutError:
                # Heartbeat (yorum satırı + boş satır)
                yield ": keep-alive\n\n"
                continue

            if ev.get("type") == "done":
                yield "event: done\ndata: {\"ok\": true}\n\n"
                break

            yield f"event: update\ndata: {json.dumps(ev, ensure_ascii=False)}\n\n"
    except asyncio.CancelledError:
        # Client ayrıldı
        pass

@app.get("/")
def root():
    return {"ok": True}

@app.post("/api/job-description")
def api_job_description(payload: Dict[str, Any]):
    global CURRENT_JOB_SPEC
    ai = AIClient()
    job = parse_job(payload.get("job_text", ""), ai)
    CURRENT_JOB_SPEC = to_plain(job)
    return {"ok": True, "job": CURRENT_JOB_SPEC}

@app.post("/api/cv/parse")
async def api_cv_parse(files: List[UploadFile] = File(...), job_text: str | None = Form(None)):
    """
    İstek alınır alınmaz background'ta işleme başlatılır ve job_id dönülür.
    Frontend, /api/stream/{job_id} SSE ile dinler.
    """
    global CURRENT_JOB_SPEC
    ai = AIClient()

    if job_text:
        CURRENT_JOB_SPEC = to_plain(parse_job(job_text, ai))

    if CURRENT_JOB_SPEC is None:
        return JSONResponse({"ok": False, "error": "job_spec_missing"}, status_code=400)

    job_id = uuid.uuid4().hex[:10]
    JOBS[job_id] = {
        "q": asyncio.Queue(),
        "candidates": [],
        "total": len(files),
        "done": False
    }

    # Dosyaları RAM'e al
    file_blobs: List[tuple[str, bytes]] = []
    for uf in files:
        blob = await uf.read()
        file_blobs.append((uf.filename, blob))

    # Background worker
    asyncio.create_task(worker_process(job_id, file_blobs, CURRENT_JOB_SPEC, ai))

    return {"job_id": job_id, "total": len(files)}

@app.get("/api/stream/{job_id}")
async def api_stream(job_id: str):
    if job_id not in JOBS:
        return JSONResponse({"ok": False, "error": "unknown_job"}, status_code=404)

    # SSE için gerekli başlıklar
    headers = {
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",  # nginx/traefik buffering kapat
    }
    return StreamingResponse(
        sse_event_gen(job_id),
        media_type="text/event-stream",
        headers=headers
    )

@app.get("/api/candidates")
def api_candidates(job_id: str | None = None):
    if job_id and job_id in JOBS:
        return {"ok": True, "candidates": JOBS[job_id]["candidates"]}

    # En son job'ın sonuçları (opsiyonel)
    last = next(reversed(JOBS)) if JOBS else None
    return {"ok": True, "candidates": JOBS.get(last, {}).get("candidates", [])}

# -------- Worker ----------
async def worker_process(job_id: str, file_blobs: List[tuple[str, bytes]], job_spec: Dict[str, Any], ai: AIClient):
    q: asyncio.Queue = JOBS[job_id]["q"]
    total = len(file_blobs)

    for idx, (filename, blob) in enumerate(file_blobs, start=1):
        base = _file_basename(filename)

        # 1) queued
        await q.put({"type": "status", "file": base, "index": idx, "total": total, "status": "queued"})

        # 2) processing
        await q.put({"type": "status", "file": base, "index": idx, "total": total, "status": "processing"})

        tmp_path = None
        try:
            # Dosyayı temp'e yaz ve oku
            tmp_path = f"/tmp/{uuid.uuid4().hex}_{base}"
            with open(tmp_path, "wb") as f:
                f.write(blob)

            ext = read_any(tmp_path)
            cv_spec = to_plain(parse_cv(ext.text,ai))

            # Skor
            sdetail = score_candidate(job_spec, cv_spec, ai)
            score_val = int(sdetail.get("score", 0)) if isinstance(sdetail, dict) else 0

            candidate = {
                "id": cv_spec.get("email") or cv_spec.get("full_name") or base,
                "name": cv_spec.get("full_name") or cv_spec.get("name") or base,
                "email": (cv_spec.get("emails") or [None])[0],
                "phone": (cv_spec.get("phones") or [None])[0],
                "skills": cv_spec.get("skills") or [],
                "languages": cv_spec.get("languages") or [],
                "experience_years": cv_spec.get("experience_years") or 0,
                "experiences": cv_spec.get("experiences") or [],
                "source": base,
                "score": score_val,
                "score_detail": sdetail,
            }
            JOBS[job_id]["candidates"].append(candidate)

            await q.put({
                "type": "parsed",
                "file": base,
                "index": idx,
                "total": total,
                "status": "completed",
                "score": score_val,
                "candidate": candidate,
            })

        except Exception as e:
            await q.put({
                "type": "error",
                "file": base,
                "index": idx,
                "total": total,
                "status": "failed",
                "message": str(e),
            })
        finally:
            if tmp_path:
                try: os.remove(tmp_path)
                except Exception: pass

    JOBS[job_id]["done"] = True
    await q.put({"type": "done"})
