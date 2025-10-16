import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { translations } from '../i18n/translations';

// .env (CRA) → REACT_APP_BACKEND_URL
const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8000';

const AppContext = createContext();
export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

// ---------- Backend → UI aday normalizasyonu ----------
function normalizeCandidate(c) {
  if (!c) return null;

  const emailUser =
    typeof c?.email === 'string' && c.email.includes('@')
      ? c.email.split('@')[0].replace(/\./g, ' ')
      : '';
  const fileBase =
    typeof c?.source === 'string'
      ? c.source.split('/').pop().replace(/\.[a-zA-Z0-9]+$/, '')
      : '';

  const score =
    c?.score ??
    (c?.score_detail && typeof c.score_detail.score === 'number'
      ? c.score_detail.score
      : undefined);

  return {
    id:
      c?.id ||
      c?.email ||
      (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Math.random())),
    name: c?.name || emailUser || fileBase || 'Aday',
    title: c?.title || '',
    email: c?.email || '',
    phone: c?.phone || '',
    location: c?.location || '',
    skills: Array.isArray(c?.skills) ? c.skills : [],
    experience_years: c?.experience_years ?? c?.experience ?? null,
    languages: Array.isArray(c?.languages) ? c.languages : [],
    score,
    score_detail: c?.score_detail || null,
    overallScore: typeof score === 'number' ? score : 0,
    experiences: Array.isArray(c?.experiences) ? c.experiences : [],
    source: c?.source || null,
    lastUpdate: c?.lastUpdate || c?.updated_at || c?.updatedAt || null,
  };
}

export const AppProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');
  const [language, setLanguage] = useState('tr');
  const [currentStep, setCurrentStep] = useState(1);
  const [jobDescription, setJobDescription] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);   // [{id,name,size,status,score,score_detail,file}]
  const [candidates, setCandidates] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);

  // SSE bağlantısını yaşam döngüsüyle yönetmek için
  const sseRef = useRef(null);

  // ----------------- Theme & i18n -----------------
  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
  }, []);
  useEffect(() => {
    const root = document.documentElement;
    theme === 'dark' ? root.classList.add('dark') : root.classList.remove('dark');
  }, [theme]);

  // unmount’ta EventSource’u kapat
  useEffect(() => {
    return () => {
      if (sseRef.current) {
        try { sseRef.current.close(); } catch (_) {}
        sseRef.current = null;
      }
    };
  }, []);

  const toggleTheme = () => setTheme(p => (p === 'light' ? 'dark' : 'light'));
  const toggleLanguage = () => setLanguage(p => (p === 'tr' ? 'en' : 'tr'));
  const t = key => translations[language][key] || key;

  // ----------------- Actions -----------------
  const saveJobDescription = async (description) => {
    setJobDescription(description);
    try {
      const res = await fetch(`${BACKEND_URL}/api/job-description`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_text: description }),
      });
      if (!res.ok) throw new Error(`job-description failed: ${res.status}`);
    } catch (err) {
      console.error(err);
    }
    setCurrentStep(2);
  };

  const addFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      status: 'pending',      // ilk statü
      score: null,
      score_detail: null,
      file
    }));
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const clearFiles = () => setUploadedFiles([]);

  const startParsing = async () => {
    if (!uploadedFiles.length) return;

    // Step 3’e geç, state’leri hazırla
    setIsProcessing(true);
    setCurrentStep(3);

    // Tüm dosyaları queued’a çek, skorları temizle
    setUploadedFiles(prev =>
      prev.map(f => ({ ...f, status: 'queued', score: null, score_detail: null }))
    );
    setProcessingProgress(0);

    try {
      // ---- 1) Backend’e gönder
      const fd = new FormData();
      uploadedFiles.forEach(f => fd.append('files', f.file));
      if (jobDescription) fd.append('job_text', jobDescription);

      const res = await fetch(`${BACKEND_URL}/api/cv/parse`, { method: 'POST', body: fd });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(`cv/parse failed ${res.status}: ${text}`);
      }
      const { job_id, total } = await res.json();

      // ---- 2) SSE’yi aç
      if (sseRef.current) {
        try { sseRef.current.close(); } catch (_) {}
        sseRef.current = null;
      }
      const es = new EventSource(`${BACKEND_URL}/api/stream/${job_id}`);
      sseRef.current = es;

      // progress hesap
      const recalcProgress = (files) => {
        const done = files.filter(f => f.status === 'completed').length;
        const tot = files.length || total || 1;
        return Math.round((done / tot) * 100);
      };

      es.onopen = () => {
        // console.log('[SSE] open', es.url);
      };

      es.addEventListener('update', (evt) => {
        try {
          const data = JSON.parse(evt.data);

          if (data.type === 'init') {
            // toplam data.total istersen saklayabilirsin
            return;
          }

          if (data.type === 'status') {
            const { file, status } = data;
            setUploadedFiles(prev => {
              const next = prev.map(f =>
                f.name === file ? { ...f, status } : f
              );
              setProcessingProgress(recalcProgress(next));
              return next;
            });
            return;
          }

          if (data.type === 'parsed') {
            const { file, status, score, candidate } = data;
            // dosya satırını güncelle (status/score)
            setUploadedFiles(prev => {
              const next = prev.map(f =>
                f.name === file
                  ? {
                      ...f,
                      status: status || 'completed',
                      score: typeof score === 'number' ? score : null,
                      score_detail: candidate?.score_detail || null
                    }
                  : f
              );
              setProcessingProgress(recalcProgress(next));
              return next;
            });
            return;
          }
        } catch (e) {
          console.error('[SSE] parse error', e);
        }
      });

      es.addEventListener('done', async () => {
        // akış bitti → adayları çek
        try {
          const r = await fetch(`${BACKEND_URL}/api/candidates?job_id=${job_id}`);
          const payload = await r.json();
          const rawList = payload?.candidates || [];

          const list = rawList.map(normalizeCandidate).filter(Boolean);
          setCandidates(list);
        } catch (e) {
          console.error('fetch candidates failed', e);
        } finally {
          setIsProcessing(false);
          setProcessingProgress(100);
          setCurrentStep(4);
          try { es.close(); } catch (_) {}
          sseRef.current = null;
        }
      });

      es.onerror = (e) => {
        console.error('[SSE] error', e);
        try { es.close(); } catch (_) {}
        sseRef.current = null;
        setIsProcessing(false);
        // istersen burada step 3’te hata mesajı gösterebilirsin
      };
    } catch (err) {
      console.error(err);
      setIsProcessing(false);
      // hata durumunda dosyaları failed yap
      setUploadedFiles(prev => prev.map(f => ({ ...f, status: 'failed' })));
    }
  };

  const refreshCandidates = async () => {
    try {
      const res = await fetch(`${BACKEND_URL}/api/candidates`);
      if (!res.ok) throw new Error(`get candidates failed: ${res.status}`);
      const data = await res.json();
      const list = (data?.candidates || []).map(normalizeCandidate).filter(Boolean);
      setCandidates(list);
    } catch (e) {
      console.error(e);
    }
  };

  const value = {
    // state
    theme, language, currentStep, jobDescription,
    uploadedFiles, candidates, isProcessing, processingProgress,
    // helpers
    toggleTheme, toggleLanguage, t,
    // actions
    saveJobDescription, addFiles, clearFiles, startParsing, setCurrentStep,
    refreshCandidates,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
