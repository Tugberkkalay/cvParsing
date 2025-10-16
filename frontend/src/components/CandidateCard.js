import React from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { MapPin, Briefcase, Languages, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

// ---------- helpers ----------
const asArray = (v) => (Array.isArray(v) ? v : (v == null ? [] : [v]));
const langToText = (l) =>
  typeof l === 'string' ? l : [l?.code, l?.level].filter(Boolean).join(' ');

const safeScore = (c) =>
  c?.overallScore ??
  c?.score ??
  (typeof c?.score_detail?.score === 'number' ? c.score_detail.score : 0);

const safeSkills = (c) => asArray(c?.skills).map(String);
const safeLangs = (c) => asArray(c?.languages).map(langToText);

// strengths/gaps backend’ten gelmiyorsa score_detail.matches’tan türet
const safeStrengths = (c) => {
  const s1 = asArray(c?.strengths);
  if (s1.length) return s1;
  const must = asArray(c?.score_detail?.matches?.must_have);
  const nice = asArray(c?.score_detail?.matches?.nice_to_have);
  return [...must, ...nice].map(String);
};
const safeGaps = (c) => {
  const g1 = asArray(c?.gaps);
  if (g1.length) return g1;
  const missing = asArray(c?.score_detail?.matches?.missing || c?.score_detail?.missing);
  return missing.map(String);
};

const getScoreColor = (score) => {
  if (score >= 90) return 'text-[#0F4D0F]'; // aynı
  if (score >= 75) return 'text-[#008000]'; // mavi yerine yeşil
  if (score >= 60) return 'text-[#ff9500]';
  return 'text-[#ff3b30]';
};

const getScoreBgColor = (score) => {
  if (score >= 90) return 'bg-[#0F4D0F]';  // aynı
  if (score >= 75) return 'bg-[#008000]';  // mavi yerine yeşil
  if (score >= 60) return 'bg-[#ff9500]';
  return 'bg-[#ff3b30]';
};

const CandidateCard = ({ candidate, onClick }) => {
  const { t } = useApp();
  if (!candidate) return null;

  const name = candidate.name || 'Aday';
  const title = candidate.title || '';
  const score = safeScore(candidate);
  const skills = safeSkills(candidate);
  const languages = safeLangs(candidate);
  const strengths = safeStrengths(candidate);
  const gaps = safeGaps(candidate);
  const years =
    candidate.experience ??
    candidate.experience_years ??
    (typeof candidate.years === 'number' ? candidate.years : undefined);
  const location = candidate.location || '';

  return (
    <Card
      className="group border-[#d2d2d7] dark:border-[#424245] hover:shadow-lg hover:border-[#86868b] dark:hover:border-[#a1a1a6] transition-all duration-300 cursor-pointer overflow-hidden bg-white dark:bg-[#2c2c2e]"
      onClick={onClick}
    >
      {/* Score Header */}
      <div className={`h-2 ${getScoreBgColor(score)}`} />

      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] transition-colors">
              {name}
            </h3>
            {title ? (
              <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6] mt-1">{title}</p>
            ) : null}
          </div>
          <div className="text-right">
            <div className={`text-3xl font-semibold ${getScoreColor(score)}`}>
              {typeof score === 'number' ? Math.round(score) : '-'}
            </div>
            <p className="text-xs text-[#86868b] dark:text-[#a1a1a6] mt-1">
              {t('overallMatch')}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <Progress value={Number(score) || 0} className="h-2" />
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
            <Briefcase className="w-4 h-4 flex-shrink-0" />
            <span>
              {typeof years === 'number' ? years : '-'} {t('yearsExperience')}
            </span>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{location || '-'}</span>
          </div>
        </div>

        {/* Skills */}
        {skills.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {skills.slice(0, 4).map((skill, index) => (
              <Badge
                key={index}
                variant="secondary"
                className="bg-[#f5f5f7] dark:bg-[#424245] text-[#1d1d1f] dark:text-[#f5f5f7] border-0"
              >
                {skill}
              </Badge>
            ))}
            {skills.length > 4 && (
              <Badge variant="outline" className="border-[#d2d2d7] dark:border-[#424245]">
                +{skills.length - 4}
              </Badge>
            )}
          </div>
        )}

        {/* Languages */}
        {languages.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-[#86868b] dark:text-[#a1a1a6]">
            <Languages className="w-4 h-4" />
            <span className="truncate">{languages.join(', ')}</span>
          </div>
        )}

        {/* Strengths */}
        {strengths.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-[#d2d2d7] dark:border-[#424245]">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#34c759]">
              <CheckCircle2 className="w-4 h-4" />
              {t('strengths')}
            </div>
            <ul className="space-y-1">
              {strengths.slice(0, 2).map((strength, index) => (
                <li key={index} className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] pl-6 relative">
                  <span className="absolute left-2 top-1.5 w-1 h-1 bg-[#34c759] rounded-full" />
                  {String(strength)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Gaps */}
        {gaps.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#ff9500]">
              <AlertTriangle className="w-4 h-4" />
              {t('gaps')}
            </div>
            <ul className="space-y-1">
              {gaps.slice(0, 1).map((gap, index) => (
                <li key={index} className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] pl-6 relative">
                  <span className="absolute left-2 top-1.5 w-1 h-1 bg-[#ff9500] rounded-full" />
                  {String(gap)}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* View Details Button */}
        <Button
          variant="ghost"
          className="w-full hover:bg-[#f5f5f7] dark:hover:bg-[#424245] transition-all"
        >
          {t('viewDetails')}
          <ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </Button>
      </CardContent>
    </Card>
  );
};

export default CandidateCard;