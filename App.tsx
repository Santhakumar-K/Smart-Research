import React, { useState } from 'react';
import { Header } from './components/Header';
import { SearchAgent } from './components/SearchAgent';
import { ImageAgent } from './components/ImageAgent';
import { AppMode } from './types';
import { BrainCircuitIcon, ImageIcon, SitemapIcon } from './components/icons';
import { AgentFlow } from './components/AgentFlow';

const App: React.FC = () => {
  const [mode, setMode] = useState<AppMode>('research');

  return (
    <div className="min-h-screen text-slate-100 flex flex-col items-center p-4 sm:p-6 md:p-8">
      <div className="w-full max-w-5xl mx-auto">
        <Header />
        
        <div className="mb-8 p-1 flex justify-center space-x-1 bg-slate-800/60 rounded-xl shadow-md">
          <TabButton
            icon={<BrainCircuitIcon className="w-5 h-5 mr-2" />}
            label="Smart Research"
            isActive={mode === 'research'}
            onClick={() => setMode('research')}
          />
          <TabButton
            icon={<ImageIcon className="w-5 h-5 mr-2" />}
            label="Image Analyst"
            isActive={mode === 'image'}
            onClick={() => setMode('image')}
          />
           <TabButton
            icon={<SitemapIcon className="w-5 h-5 mr-2" />}
            label="Agent Flow"
            isActive={mode === 'flow'}
            onClick={() => setMode('flow')}
          />
        </div>

        <main className="w-full">
          {mode === 'research' && <SearchAgent />}
          {mode === 'image' && <ImageAgent />}
          {mode === 'flow' && <AgentFlow />}
        </main>
      </div>
    </div>
  );
};

interface TabButtonProps {
  icon: React.ReactNode;
  label: string;
  isActive: boolean;
  onClick: () => void;
}

const TabButton: React.FC<TabButtonProps> = ({ icon, label, isActive, onClick }) => {
  const baseClasses = "flex items-center justify-center w-full sm:w-auto px-4 py-2.5 font-semibold text-sm transition-all duration-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-indigo-500";
  const activeClasses = "bg-slate-700 text-white shadow-sm";
  const inactiveClasses = "text-slate-400 hover:text-white hover:bg-slate-700/50";

  return (
    <button
      onClick={onClick}
      className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}
      aria-pressed={isActive}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};


export default App;