import React, { useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Upload, FileText, Trash2, Play, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { toast } from '../hooks/use-toast';

const CVUploadPanel = () => {
  const { uploadedFiles, addFiles, clearFiles, startParsing, t } = useApp();

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(file => file.type === 'application/pdf');
    if (files.length === 0) {
      toast({
        title: t('error'),
        description: 'Please upload PDF files only',
        variant: 'destructive'
      });
      return;
    }
    addFiles(files);
    toast({
      title: t('success'),
      description: `${files.length} ${t('filesUploaded')}`
    });
  }, [addFiles, t]);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
  }, []);

  const handleFileSelect = (e) => {
    const files = Array.from(e.target.files).filter(file => file.type === 'application/pdf');
    if (files.length > 0) {
      addFiles(files);
      toast({
        title: t('success'),
        description: `${files.length} ${t('filesUploaded')}`
      });
    }
    e.target.value = '';
  };

  const formatFileSize = (bytes) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <div className="w-2 h-2 rounded-full bg-slate-400" />;
      case 'parsing':
        return <Loader2 className="w-4 h-4 text-blue-600 animate-spin" />;
      case 'completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-red-500" />;
      default:
        return null;
    }
  };

  const handleStartParsing = () => {
    startParsing();
    toast({
      title: t('success'),
      description: t('parsingStarted')
    });
  };

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <Card className="border-[#d2d2d7] dark:border-[#424245] shadow-sm bg-white dark:bg-[#2c2c2e]">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-[#1d1d1f] dark:text-[#f5f5f7]">
            <Upload className="w-5 h-5 text-[#1d1d1f] dark:text-[#f5f5f7]" />
            {t('uploadTitle')}
          </CardTitle>
          <CardDescription className="text-[#6e6e73] dark:text-[#a1a1a6]">
            {t('uploadSubtitle')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            className="border-2 border-dashed border-[#d2d2d7] dark:border-[#424245] rounded-xl p-12 text-center hover:border-[#86868b] dark:hover:border-[#a1a1a6] hover:bg-[#f5f5f7] dark:hover:bg-[#424245] transition-all duration-300 cursor-pointer group"
          >
            <Upload className="w-16 h-16 mx-auto mb-4 text-[#86868b] group-hover:text-[#1d1d1f] dark:group-hover:text-[#f5f5f7] transition-colors" />
            <p className="text-lg font-medium text-[#1d1d1f] dark:text-[#f5f5f7] mb-2">
              {t('dragDropText')}
            </p>
            <p className="text-sm text-[#6e6e73] dark:text-[#a1a1a6] mb-4">
              {t('supportedFormats')}
            </p>
            <input
              type="file"
              accept=".pdf"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              id="file-upload"
            />
            <label htmlFor="file-upload">
              <Button variant="outline" asChild className="cursor-pointer hover:bg-[#f5f5f7] dark:hover:bg-[#424245] transition-colors border-[#d2d2d7] dark:border-[#424245]">
                <span>{t('selectFiles')}</span>
              </Button>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* File List */}
      {uploadedFiles.length > 0 && (
        <Card className="border-[#d2d2d7] dark:border-[#424245] shadow-sm bg-white dark:bg-[#2c2c2e]">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-[#1d1d1f] dark:text-[#f5f5f7]">{t('uploadedFiles')}</CardTitle>
                <CardDescription className="text-[#6e6e73] dark:text-[#a1a1a6]">
                  {t('totalFiles')}: {uploadedFiles.length}
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFiles}
                  className="hover:bg-[#f5f5f7] dark:hover:bg-[#424245] hover:text-[#ff3b30] transition-colors border-[#d2d2d7] dark:border-[#424245]"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  {t('clearAll')}
                </Button>
                <Button
                  onClick={handleStartParsing}
                  disabled={uploadedFiles.some(f => f.status !== 'pending')}
                  className="bg-[#0071e3] hover:bg-[#0077ed] text-white transition-all duration-200"
                >
                  <Play className="w-4 h-4 mr-2" />
                  {t('startParsing')}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-[400px] overflow-y-auto">
              {uploadedFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-4 bg-[#f5f5f7] dark:bg-[#1d1d1f] rounded-lg border border-[#d2d2d7] dark:border-[#424245] hover:border-[#86868b] dark:hover:border-[#a1a1a6] transition-all"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <FileText className="w-5 h-5 text-[#0071e3]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7] truncate">
                        {file.name}
                      </p>
                      <p className="text-xs text-[#86868b] dark:text-[#a1a1a6]">
                        {formatFileSize(file.size)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(file.status)}
                      <span className="text-xs font-medium text-[#6e6e73] dark:text-[#a1a1a6] capitalize">
                        {t(file.status)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {uploadedFiles.length === 0 && (
        <Card className="border-[#d2d2d7] dark:border-[#424245] bg-white dark:bg-[#2c2c2e]">
          <CardContent className="py-12">
            <div className="text-center text-[#86868b] dark:text-[#a1a1a6]">
              <FileText className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-sm">{t('noFilesUploaded')}</p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CVUploadPanel;
