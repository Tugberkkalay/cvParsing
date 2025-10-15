import React, { createContext, useContext, useState, useEffect } from 'react';
import { translations } from '../i18n/translations';
import { mockCandidates, mockJobDescription } from '../mock/mockData';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [theme, setTheme] = useState('light');
  const [language, setLanguage] = useState('tr');
  const [currentStep, setCurrentStep] = useState(1);
  const [jobDescription, setJobDescription] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);

  // Initialize theme from system preference
  useEffect(() => {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    setTheme(prefersDark ? 'dark' : 'light');
  }, []);

  // Apply theme to document
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const toggleLanguage = () => {
    setLanguage(prev => prev === 'tr' ? 'en' : 'tr');
  };

  const t = (key) => {
    return translations[language][key] || key;
  };

  const saveJobDescription = (description) => {
    setJobDescription(description);
    setCurrentStep(2);
  };

  const addFiles = (files) => {
    const newFiles = files.map(file => ({
      id: Date.now() + Math.random(),
      name: file.name,
      size: file.size,
      status: 'pending',
      file: file
    }));
    setUploadedFiles(prev => [...prev, ...newFiles]);
  };

  const clearFiles = () => {
    setUploadedFiles([]);
  };

  const startParsing = async () => {
    setIsProcessing(true);
    setCurrentStep(3);
    setProcessingProgress(0);

    // Simulate parsing process
    for (let i = 0; i < uploadedFiles.length; i++) {
      setUploadedFiles(prev => prev.map((file, index) => 
        index === i ? { ...file, status: 'parsing' } : file
      ));

      await new Promise(resolve => setTimeout(resolve, 800));

      setUploadedFiles(prev => prev.map((file, index) => 
        index === i ? { ...file, status: 'completed' } : file
      ));

      setProcessingProgress(((i + 1) / uploadedFiles.length) * 100);
    }

    // Set mock candidates after processing
    await new Promise(resolve => setTimeout(resolve, 500));
    setCandidates(mockCandidates);
    setIsProcessing(false);
    setCurrentStep(4);
  };

  const loadMockData = () => {
    setJobDescription(mockJobDescription);
    setCandidates(mockCandidates);
    setCurrentStep(4);
  };

  const value = {
    theme,
    language,
    currentStep,
    jobDescription,
    uploadedFiles,
    candidates,
    isProcessing,
    processingProgress,
    toggleTheme,
    toggleLanguage,
    t,
    saveJobDescription,
    addFiles,
    clearFiles,
    startParsing,
    setCurrentStep,
    loadMockData
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
