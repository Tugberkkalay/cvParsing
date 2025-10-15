import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Loader2, CheckCircle2 } from 'lucide-react';

const ProcessingPanel = () => {
  const { processingProgress, uploadedFiles, isProcessing, t } = useApp();

  const completedCount = uploadedFiles.filter(f => f.status === 'completed').length;
  const totalCount = uploadedFiles.length;

  return (
    <div className="max-w-2xl mx-auto">
      <Card className="border-[#d2d2d7] dark:border-[#424245] shadow-sm bg-white dark:bg-[#2c2c2e]">
        <CardHeader>
          <CardTitle className="flex items-center gap-3 text-[#1d1d1f] dark:text-[#f5f5f7]">
            {isProcessing ? (
              <Loader2 className="w-6 h-6 text-[#0071e3] animate-spin" />
            ) : (
              <CheckCircle2 className="w-6 h-6 text-[#34c759]" />
            )}
            {t('processingTitle')}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Overall Progress */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                {t('parsingProgress')}
              </span>
              <span className="text-sm font-semibold text-[#0071e3]">
                {completedCount} / {totalCount} {t('filesProcessed')}
              </span>
            </div>
            <Progress value={processingProgress} className="h-3" />
          </div>

          {/* File Status List */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {uploadedFiles.map((file) => (
              <div
                key={file.id}
                className="flex items-center justify-between p-3 bg-[#f5f5f7] dark:bg-[#1d1d1f] rounded-lg border border-[#d2d2d7] dark:border-[#424245] transition-all"
              >
                <span className="text-sm text-[#1d1d1f] dark:text-[#f5f5f7] truncate flex-1">
                  {file.name}
                </span>
                <div className="flex items-center gap-2">
                  {file.status === 'parsing' && (
                    <Loader2 className="w-4 h-4 text-[#0071e3] animate-spin" />
                  )}
                  {file.status === 'completed' && (
                    <CheckCircle2 className="w-4 h-4 text-[#34c759]" />
                  )}
                  <span className="text-xs font-medium text-[#6e6e73] dark:text-[#a1a1a6] capitalize">
                    {t(file.status)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {!isProcessing && processingProgress === 100 && (
            <div className="text-center p-6 bg-[#d1f4e0] dark:bg-[#34c759]/10 rounded-xl border border-[#34c759]/30">
              <CheckCircle2 className="w-12 h-12 text-[#34c759] mx-auto mb-3" />
              <p className="text-[#34c759] font-medium">
                {totalCount} {t('parsingCompleted')}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProcessingPanel;
