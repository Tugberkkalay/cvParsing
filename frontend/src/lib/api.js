// src/lib/api.js
import axios from "axios";

const API = process.env.REACT_APP_BACKEND_URL || "http://localhost:8000";

export const http = axios.create({
  baseURL: API,
  timeout: 60_000,
});

// ---- Emergent akışına uygun backend çağrıları ----
export async function postJobDescription(jobText) {
  const { data } = await http.post("/api/job-description", { job_text: jobText });
  return data; // { ok, job }
}

export async function uploadCvs(files) {
  const fd = new FormData();
  // files: File[]  veya {file: File}[] ise her iki durumu da destekle
  files.forEach(f => fd.append("files", f instanceof File ? f : f.file));
  const { data } = await http.post("/api/cv/upload", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data; // { ok, files: [{filename, path}] }
}

export async function parseCvs(files, jobTextOptional) {
  const fd = new FormData();
  files.forEach(f => fd.append("files", f instanceof File ? f : f.file));
  if (jobTextOptional) fd.append("job_text", jobTextOptional);

  const { data } = await http.post("/api/cv/parse", fd, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data; // { ok, job, candidates: [...] }
}

export async function getCandidates() {
  const { data } = await http.get("/api/candidates");
  return data; // { ok, candidates, count }
}