import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { Separator } from './ui/separator';
import { 
  ArrowLeft, 
  Mail, 
  Phone, 
  MapPin, 
  Briefcase, 
  GraduationCap,
  Languages,
  Award,
  FileText,
  Printer,
  Share2,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';

const CandidateDetail = ({ candidate, onBack }) => {
  const { t, jobDescription } = useApp();
  const [activeTab, setActiveTab] = useState('overview');

  const getScoreColor = (score) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 75) return 'text-blue-600';
    if (score >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  const highlightKeywords = (text) => {
    if (!jobDescription) return text;
    
    const keywords = jobDescription
      .toLowerCase()
      .match(/\b\w{4,}\b/g) || [];
    
    let highlightedText = text;
    const uniqueKeywords = [...new Set(keywords)].slice(0, 20);
    
    uniqueKeywords.forEach(keyword => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'gi');
      highlightedText = highlightedText.replace(
        regex, 
        '<mark class="bg-yellow-200 dark:bg-yellow-900 px-1 rounded">$1</mark>'
      );
    });
    
    return highlightedText;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
        <CardHeader>
          <div className="flex items-center justify-between">
            <Button
              variant="ghost"
              onClick={onBack}
              className="hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t('backToList')}
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" size="icon">
                <Printer className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon">
                <Share2 className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Candidate Overview */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div>
                  <CardTitle className="text-2xl text-slate-900 dark:text-slate-100">
                    {candidate.name}
                  </CardTitle>
                  <p className="text-slate-600 dark:text-slate-400 mt-1">
                    {candidate.title}
                  </p>
                </div>
                <div className="text-right">
                  <div className={`text-4xl font-bold ${getScoreColor(candidate.overallScore)}`}>
                    {candidate.overallScore}
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    {t('overallMatch')}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Contact Info */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="w-4 h-4 text-blue-600" />
                  <span className="text-slate-600 dark:text-slate-400">{candidate.email}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="w-4 h-4 text-blue-600" />
                  <span className="text-slate-600 dark:text-slate-400">{candidate.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  <span className="text-slate-600 dark:text-slate-400">{candidate.location}</span>
                </div>
              </div>

              <Separator />

              {/* Skills */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                  <Award className="w-4 h-4 text-blue-600" />
                  {t('skills')}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.skills.map((skill, index) => (
                    <Badge 
                      key={index}
                      className="bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-0"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Languages */}
              <div>
                <h4 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                  <Languages className="w-4 h-4 text-blue-600" />
                  {t('languages')}
                </h4>
                <div className="flex flex-wrap gap-2">
                  {candidate.languages.map((lang, index) => (
                    <Badge 
                      key={index}
                      variant="outline"
                      className="border-slate-300 dark:border-slate-600"
                    >
                      {lang}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Criteria Scores */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-slate-100">
                {t('criteriaScores')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {Object.entries(candidate.detailedScores).map(([key, value]) => (
                <div key={key} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize">
                      {t(key)}
                    </span>
                    <span className={`text-lg font-bold ${getScoreColor(value)}`}>
                      {value}%
                    </span>
                  </div>
                  <Progress value={value} className="h-2" />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Match Explanation */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-slate-100">
                {t('matchExplanation')}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Strengths */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-green-600 dark:text-green-400">
                  <CheckCircle2 className="w-5 h-5" />
                  {t('strengths')}
                </div>
                <ul className="space-y-2">
                  {candidate.strengths.map((strength, index) => (
                    <li key={index} className="text-sm text-slate-600 dark:text-slate-400 pl-7 relative">
                      <span className="absolute left-2 top-2 w-2 h-2 bg-green-500 rounded-full" />
                      {strength}
                    </li>
                  ))}
                </ul>
              </div>

              <Separator />

              {/* Gaps */}
              {candidate.gaps.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-amber-600 dark:text-amber-400">
                    <AlertTriangle className="w-5 h-5" />
                    {t('gaps')}
                  </div>
                  <ul className="space-y-2">
                    {candidate.gaps.map((gap, index) => (
                      <li key={index} className="text-sm text-slate-600 dark:text-slate-400 pl-7 relative">
                        <span className="absolute left-2 top-2 w-2 h-2 bg-amber-500 rounded-full" />
                        {gap}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          {/* CV Preview */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                <FileText className="w-5 h-5 text-blue-600" />
                {t('cvPreview')}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div 
                className="prose prose-sm dark:prose-invert max-w-none bg-slate-50 dark:bg-slate-900 p-6 rounded-lg border border-slate-200 dark:border-slate-700 max-h-[600px] overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: highlightKeywords(candidate.cvText) }}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats */}
          <Card className="border-slate-200 dark:border-slate-800 shadow-lg">
            <CardHeader>
              <CardTitle className="text-slate-900 dark:text-slate-100">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-blue-50 dark:bg-blue-950 rounded-lg">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-blue-600" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('experience')}
                  </span>
                </div>
                <span className="text-lg font-bold text-blue-600">
                  {candidate.experience}y
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950 rounded-lg">
                <div className="flex items-center gap-2">
                  <Award className="w-5 h-5 text-green-600" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('skills')}
                  </span>
                </div>
                <span className="text-lg font-bold text-green-600">
                  {candidate.skills.length}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-950 rounded-lg">
                <div className="flex items-center gap-2">
                  <Languages className="w-5 h-5 text-purple-600" />
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t('languages')}
                  </span>
                </div>
                <span className="text-lg font-bold text-purple-600">
                  {candidate.languages.length}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default CandidateDetail;
