import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Layout from './components/Layout';
import StepIndicator from './components/StepIndicator';
import JobDescriptionPanel from './components/JobDescriptionPanel';
import CVUploadPanel from './components/CVUploadPanel';
import ProcessingPanel from './components/ProcessingPanel';
import CandidateList from './components/CandidateList';
import { Toaster } from './components/ui/toaster';
import { Button } from './components/ui/button';
import { Lightbulb } from 'lucide-react';
import './App.css';

const AppContent = () => {
  const { currentStep, candidates, loadMockData, t } = useApp();

  return (
    <Layout>
      <div className="space-y-8">
        {/* Demo Button */}
        {candidates.length === 0 && currentStep === 1 && (
          <div className="flex justify-end">
            <Button
              onClick={loadMockData}
              variant="outline"
              className="border-[#d2d2d7] dark:border-[#424245] hover:bg-[#f5f5f7] dark:hover:bg-[#424245] transition-all"
            >
              <Lightbulb className="w-4 h-4 mr-2" />
              Load Demo Data
            </Button>
          </div>
        )}

        {/* Step Indicator */}
        <StepIndicator />

        {/* Content based on current step */}
        <div className="animate-in fade-in duration-500">
          {currentStep === 1 && <JobDescriptionPanel />}
          {currentStep === 2 && <CVUploadPanel />}
          {currentStep === 3 && <ProcessingPanel />}
          {currentStep === 4 && <CandidateList />}
        </div>
      </div>
    </Layout>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppContent />
        <Toaster />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;
