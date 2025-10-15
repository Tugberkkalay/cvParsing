import React from 'react';
import { useApp } from '../context/AppContext';
import { Moon, Sun, Globe } from 'lucide-react';
import { Button } from './ui/button';

const Layout = ({ children }) => {
  const { theme, language, toggleTheme, toggleLanguage, t } = useApp();

  return (
    <div className="min-h-screen bg-[#f5f5f7] dark:bg-[#1d1d1f] transition-colors duration-300">
      {/* Header */}
      <header className="sticky top-0 z-50 backdrop-blur-lg bg-white/90 dark:bg-[#1d1d1f]/90 border-b border-[#d2d2d7] dark:border-[#424245] shadow-sm">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#1d1d1f] dark:bg-white flex items-center justify-center">
                <svg className="w-6 h-6 text-white dark:text-[#1d1d1f]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h1 className="text-2xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                {t('appTitle')}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              {/* Language Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleLanguage}
                className="rounded-full hover:bg-[#e8e8ed] dark:hover:bg-[#424245] transition-all"
                title={t('language')}
              >
                <Globe className="h-5 w-5 text-[#6e6e73] dark:text-[#a1a1a6]" />
                <span className="ml-2 text-sm font-medium text-[#6e6e73] dark:text-[#a1a1a6]">
                  {language.toUpperCase()}
                </span>
              </Button>

              {/* Theme Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="rounded-full hover:bg-[#e8e8ed] dark:hover:bg-[#424245] transition-all"
                title={t('theme')}
              >
                {theme === 'light' ? (
                  <Moon className="h-5 w-5 text-[#6e6e73] dark:text-[#a1a1a6]" />
                ) : (
                  <Sun className="h-5 w-5 text-[#6e6e73] dark:text-[#a1a1a6]" />
                )}
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-8">
        {children}
      </main>
    </div>
  );
};

export default Layout;
