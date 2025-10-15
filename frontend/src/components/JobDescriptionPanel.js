import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { FileText, ArrowRight } from 'lucide-react';
import { toast } from '../hooks/use-toast';

const JobDescriptionPanel = () => {
  const { jobDescription, saveJobDescription, t } = useApp();
  const [text, setText] = useState(jobDescription);

  const handleSave = () => {
    if (text.trim().length < 50) {
      toast({
        title: t('error'),
        description: 'Job description too short (minimum 50 characters)',
        variant: 'destructive'
      });
      return;
    }
    saveJobDescription(text);
    toast({
      title: t('success'),
      description: t('jobDescriptionSaved')
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Main Input */}
      <Card className="lg:col-span-2 border-[#d2d2d7] dark:border-[#424245] shadow-sm hover:shadow-md transition-shadow duration-300 bg-white dark:bg-[#2c2c2e]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#1d1d1f] dark:text-[#f5f5f7]">
            <FileText className="w-5 h-5 text-[#1d1d1f] dark:text-[#f5f5f7]" />
            {t('jobDescriptionTitle')}
          </CardTitle>
          <CardDescription className="text-[#6e6e73] dark:text-[#a1a1a6]">
            {t('jobDescriptionPlaceholder').split('\n')[0]}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('jobDescriptionPlaceholder')}
            className="min-h-[400px] font-mono text-sm resize-none focus:ring-2 focus:ring-[#1d1d1f] dark:focus:ring-[#f5f5f7] dark:bg-[#1d1d1f] dark:text-[#f5f5f7] dark:border-[#424245] transition-all"
          />
          <div className="flex items-center justify-between">
            <span className="text-sm text-[#86868b] dark:text-[#a1a1a6]">
              {text.length} {t('characterCount')}
            </span>
            <Button
              onClick={handleSave}
              disabled={text.trim().length < 50}
              className="bg-[#0071e3] hover:bg-[#0077ed] text-white transition-all duration-200"
            >
              {t('saveAndContinue')}
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Preview Panel */}
      <Card className="border-[#d2d2d7] dark:border-[#424245] shadow-sm bg-white dark:bg-[#2c2c2e]">
        <CardHeader>
          <CardTitle className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t('jobDescriptionPreview')}</CardTitle>
        </CardHeader>
        <CardContent>
          {text ? (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <pre className="whitespace-pre-wrap text-sm text-[#1d1d1f] dark:text-[#f5f5f7] bg-[#f5f5f7] dark:bg-[#1d1d1f] p-4 rounded-lg border border-[#d2d2d7] dark:border-[#424245] max-h-[400px] overflow-y-auto">
                {text}
              </pre>
            </div>
          ) : (
            <div className="text-center py-12 text-[#86868b] dark:text-[#a1a1a6]">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">{t('noJobDescription')}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default JobDescriptionPanel;
