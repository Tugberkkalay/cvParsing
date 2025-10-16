import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2 } from 'lucide-react';

const StepIndicator = () => {
  const { currentStep, t } = useApp();

  const steps = [
    { number: 1, label: t('jobDescription') },
    { number: 2, label: t('uploadCVs') },
    { number: 3, label: t('processing') },
    { number: 4, label: t('results') }
  ];

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between max-w-3xl mx-auto">
        {steps.map((step, index) => {
          const isDone = currentStep > step.number;
          const isActive = currentStep === step.number;

          return (
            <React.Fragment key={step.number}>
              <div className="flex flex-col items-center gap-2">
                <div
                  className={`w-12 h-12 rounded-full flex items-center justify-center font-semibold transition-all duration-300 ${
                    isDone
                      ? 'bg-[#008000] text-white'
                      : isActive
                      ? 'bg-[#0F4D0F] text-white ring-4 ring-[#e8e8ed] dark:ring-[#424245]'
                      : 'bg-[#e8e8ed] dark:bg-[#424245] text-[#86868b] dark:text-[#a1a1a6]'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-6 h-6" /> : step.number}
                </div>
                <span
                  className={`text-sm font-medium transition-colors ${
                    currentStep >= step.number
                      ? 'text-[#1d1d1f] dark:text-[#f5f5f7]'
                      : 'text-[#86868b] dark:text-[#a1a1a6]'
                  }`}
                >
                  {step.label}
                </span>
              </div>

              {index < steps.length - 1 && (
                <div
                  className={`flex-1 h-1 mx-4 rounded-full transition-all duration-300 ${
                    currentStep > step.number
                      ? 'bg-[#008000]'
                      : 'bg-[#e8e8ed] dark:bg-[#424245]'
                  }`}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

export default StepIndicator;
