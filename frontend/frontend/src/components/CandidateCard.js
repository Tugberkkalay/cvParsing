import React from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardHeader } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { MapPin, Briefcase, Languages, Award, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';

const CandidateCard = ({ candidate, onClick }) => {
  const { t } = useApp();

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-[#34c759]';
    if (score >= 75) return 'text-[#0071e3]';
    if (score >= 60) return 'text-[#ff9500]';
    return 'text-[#ff3b30]';
  };

  const getScoreBgColor = (score) => {
    if (score >= 90) return 'bg-[#34c759]';
    if (score >= 75) return 'bg-[#0071e3]';
    if (score >= 60) return 'bg-[#ff9500]';
    return 'bg-[#ff3b30]';
  };

  return (
    <Card className="group border-[#d2d2d7] dark:border-[#424245] hover:shadow-lg hover:border-[#86868b] dark:hover:border-[#a1a1a6] transition-all duration-300 cursor-pointer overflow-hidden bg-white dark:bg-[#2c2c2e]"
      onClick={onClick}
    >
      {/* Score Header */}
      <div className={`h-2 ${getScoreBgColor(candidate.overallScore)}`} />
      
      <CardHeader className="space-y-3">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] transition-colors">
              {candidate.name}
            </h3>
            <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6] mt-1">
              {candidate.title}
            </p>
          </div>
          <div className="text-right">
            <div className={`text-3xl font-semibold ${getScoreColor(candidate.overallScore)}`}>
              {candidate.overallScore}
            </div>
            <p className="text-xs text-[#86868b] dark:text-[#a1a1a6] mt-1">
              {t('overallMatch')}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <Progress value={candidate.overallScore} className="h-2" />
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
            <Briefcase className="w-4 h-4 flex-shrink-0" />
            <span>{candidate.experience} {t('yearsExperience')}</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-[#6e6e73] dark:text-[#a1a1a6]">
            <MapPin className="w-4 h-4 flex-shrink-0" />
            <span className="truncate">{candidate.location}</span>
          </div>
        </div>

        {/* Skills */}
        <div className="flex flex-wrap gap-2">
          {candidate.skills.slice(0, 4).map((skill, index) => (
            <Badge 
              key={index} 
              variant="secondary" 
              className="bg-[#f5f5f7] dark:bg-[#424245] text-[#1d1d1f] dark:text-[#f5f5f7] border-0"
            >
              {skill}
            </Badge>
          ))}
          {candidate.skills.length > 4 && (
            <Badge variant="outline" className="border-[#d2d2d7] dark:border-[#424245]">
              +{candidate.skills.length - 4}
            </Badge>
          )}
        </div>

        {/* Languages */}
        <div className="flex items-center gap-2 text-xs text-[#86868b] dark:text-[#a1a1a6]">
          <Languages className="w-4 h-4" />
          <span className="truncate">{candidate.languages.join(', ')}</span>
        </div>

        {/* Strengths */}
        <div className="space-y-2 pt-2 border-t border-[#d2d2d7] dark:border-[#424245]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#34c759]">
            <CheckCircle2 className="w-4 h-4" />
            {t('strengths')}
          </div>
          <ul className="space-y-1">
            {candidate.strengths.slice(0, 2).map((strength, index) => (
              <li key={index} className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] pl-6 relative">
                <span className="absolute left-2 top-1.5 w-1 h-1 bg-[#34c759] rounded-full" />
                {strength}
              </li>
            ))}
          </ul>
        </div>

        {/* Gaps */}
        {candidate.gaps.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#ff9500]">
              <AlertTriangle className="w-4 h-4" />
              {t('gaps')}
            </div>
            <ul className="space-y-1">
              {candidate.gaps.slice(0, 1).map((gap, index) => (
                <li key={index} className="text-xs text-[#6e6e73] dark:text-[#a1a1a6] pl-6 relative">
                  <span className="absolute left-2 top-1.5 w-1 h-1 bg-[#ff9500] rounded-full" />
                  {gap}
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
