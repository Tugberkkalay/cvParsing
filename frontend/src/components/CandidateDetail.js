import React from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardHeader } from './ui/card';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { ArrowLeft, Briefcase, Languages, AlertTriangle, CheckCircle2, MapPin } from 'lucide-react';
import { Button } from './ui/button';

const toArr = (v) => (Array.isArray(v) ? v : []);

// matches → strengths/gaps (fallback)
function deriveFromMatches(matches = {}) {
  const pick = (xs) =>
    toArr(xs).filter(Boolean).map((x) => (typeof x === 'object' ? x : { name: String(x) }));

  const buckets = {
    skills_must: pick(matches.skills_must),
    skills_nice: pick(matches.skills_nice),
    languages: pick(matches.languages),
    expected_experiences: pick(matches.expected_experiences),
    certificates: pick(matches.certificates),
    hobbies: pick(matches.hobbies),
    missing: pick(matches.missing),
  };

  const strengths = [];
  const gaps = [];

  Object.keys(buckets).forEach((k) => {
    if (k === 'missing') return;
    for (const it of buckets[k]) {
      if (it?.matched === true && it?.name) strengths.push(String(it.name));
      if (it?.matched === false && it?.name) gaps.push(String(it.name));
    }
  });

  for (const it of buckets.missing) {
    if (it?.name) gaps.push(String(it.name));
  }

  // uniq
  const seenS = new Set();
  const seenG = new Set();
  const uniqS = strengths.filter((s) => {
    const k = s.trim().toLowerCase();
    if (!k || seenS.has(k)) return false;
    seenS.add(k);
    return true;
  });
  const uniqG = gaps.filter((s) => {
    const k = s.trim().toLowerCase();
    if (!k || seenG.has(k)) return false;
    seenG.add(k);
    return true;
  });

  return { strengths: uniqS, gaps: uniqG };
}

// ---- Tarih yardımcıları ----
const parseYM = (s) => {
  // "YYYY" veya "YYYY-MM" -> {y, m}
  if (!s) return null;
  const str = String(s).trim();
  const m = str.match(/^(\d{4})(?:[-/.](\d{1,2}))?$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mm = m[2] ? Number(m[2]) : 1;
  return { y, m: Math.min(Math.max(mm, 1), 12) };
};
const sortable = (s, isEnd=false) => {
  // end yoksa en yeni gibi davransın
  const p = parseYM(s);
  if (!p) return isEnd ? 999912 : -1; // start bilinmiyorsa çok eski, end bilinmiyorsa çok yeni
  return p.y * 100 + p.m;
};
const formatYM = (s) => {
  if (!s) return 'Güncel';
  const p = parseYM(s);
  if (!p) return s;
  const mm = String(p.m).padStart(2, '0');
  return `${p.y}-${mm}`;
};

const CandidateDetail = ({ candidate, onBack }) => {
  const { t } = useApp();
  if (!candidate) return null;

  // Skills ile aynı görünüm için tek sınıf
  const pillCls =
    'bg-[#f5f5f7] dark:bg-[#424245] text-[#1d1d1f] dark:text-[#f5f5f7] border-0';

  // normalize alanlar
  let strengths = toArr(candidate.strengths);
  let gaps = toArr(candidate.gaps);

  // fallback: matches'ten türet
  if ((!strengths.length && !gaps.length) && candidate.score_detail?.matches) {
    const alt = deriveFromMatches(candidate.score_detail.matches);
    strengths = alt.strengths;
    gaps = alt.gaps;
  }

  const skills = toArr(candidate.skills)
    .map((s) => (typeof s === 'object' ? (s.name ?? '') : s))
    .filter(Boolean);

  const langs = toArr(candidate.languages).map((x) =>
    typeof x === 'object' ? (x.name ?? '') : x
  );

  const experiencesRaw = toArr(candidate.experiences); // [{title, company, start, end, location, bullets[]}]
  // yeni → eski
  const experiences = [...experiencesRaw].sort((a, b) => {
    const sa = sortable(a?.end, true);
    const sb = sortable(b?.end, true);
    if (sa !== sb) return sb - sa; // end’e göre
    // end eşitse start’a göre
    return sortable(b?.start, false) - sortable(a?.start, false);
  });

  const overall = Number(candidate.overallScore ?? candidate.score ?? 0) || 0;
  const expYears = candidate.experience_years ?? candidate.experience ?? null;

  return (
    <div className="space-y-6">
      <Button variant="ghost" onClick={onBack} className="gap-2">
        <ArrowLeft className="w-4 h-4" /> back
      </Button>

      <Card className="border-[#d2d2d7] dark:border-[#424245] bg-white dark:bg-[#2c2c2e]">
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-2xl font-semibold">{candidate.name}</h2>
              <div className="mt-2 flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4" />
                  {expYears ? `${expYears} ${t('yearsExperience')}` : `0 ${t('yearsExperience')}`}
                </span>
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {candidate.location || '-'}
                </span>
                <span className="flex items-center gap-2">
                  <Languages className="w-4 h-4" />
                  {langs.length ? langs.join(', ') : '-'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold">{overall}</div>
              <div className="text-xs text-muted-foreground">{t('overallMatch')}</div>
              <div className="mt-2 w-48">
                <Progress value={overall} />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Yetenekler */}
          <section>
            <h4 className="mb-3 font-medium">{t('skills')}</h4>
            <div className="flex flex-wrap gap-2">
              {skills.length
                ? skills.map((s, i) => (
                    <Badge key={i} variant="secondary" className={pillCls}>
                      {s}
                    </Badge>
                  ))
                : <span className="text-sm text-muted-foreground">-</span>}
            </div>
          </section>

          {/* Deneyim — yeni → eski */}
          <section>
            <div className="flex items-center gap-2 mb-3 text-[#1d1d1f] dark:text-[#f5f5f7]">
              <Briefcase className="w-4 h-4" />
              <h4 className="font-medium">{t('experience') || 'Deneyim'}</h4>
            </div>

            {experiences.length ? (
              <div className="space-y-3">
                {experiences.map((exp, i) => {
                  const title = exp?.title || '';
                  const company = exp?.company || '';
                  const loc = exp?.location || '';
                  const start = formatYM(exp?.start);
                  const end = exp?.end ? formatYM(exp?.end) : 'Güncel';
                  const bullets = toArr(exp?.bullets);

                  return (
                    <div
                      key={i}
                      className="rounded-xl border border-[#d2d2d7] dark:border-[#424245] p-4 bg-[#fafafa] dark:bg-[#1f1f22]"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm">
                          <div className="font-semibold">
                            {title || '-'}{company ? ` • ${company}` : ''}
                          </div>
                          {loc && (
                            <div className="text-xs text-muted-foreground flex items-center gap-1">
                              <MapPin className="w-3 h-3" /> {loc}
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {start} — {end}
                        </div>
                      </div>

                      {bullets.length > 0 && (
                        <ul className="mt-2 list-disc list-inside text-sm text-muted-foreground space-y-1">
                          {bullets.map((b, j) => (
                            <li key={j}>{b}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">-</div>
            )}
          </section>

          {/* Güçlü Yönler (skills ile aynı pill) */}
          <section>
            <div className="flex items-center gap-2 mb-2 text-green-500 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              {t('strengths')}
            </div>
            {strengths.length ? (
              <div className="flex flex-wrap gap-2">
                {strengths.map((s, i) => (
                  <Badge key={i} variant="secondary" className={pillCls}>
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">noData</div>
            )}
          </section>

          {/* Eksikler (skills ile aynı pill) */}
          <section>
            <div className="flex items-center gap-2 mb-2 text-amber-500 font-semibold">
              <AlertTriangle className="w-4 h-4" />
              {t('gaps')}
            </div>
            {gaps.length ? (
              <div className="flex flex-wrap gap-2">
                {gaps.map((s, i) => (
                  <Badge key={i} variant="secondary" className={pillCls}>
                    {s}
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">noData</div>
            )}
          </section>

          {/* Değerlendirme */}
          {candidate.score_detail?.explain ? (
            <section>
              <h4 className="mb-2 font-medium">Değerlendirme</h4>
              <p className="text-sm text-muted-foreground">
                {candidate.score_detail.explain}
              </p>
            </section>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
};

export default CandidateDetail;
