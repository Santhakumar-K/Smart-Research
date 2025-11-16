import React from 'react';
import { SparklesIcon } from './icons';

export const Header: React.FC = () => {
  return (
    <header className="text-center mb-10">
      <div className="flex items-center justify-center gap-3">
        <SparklesIcon className="w-10 h-10 text-indigo-400" />
        <h1 className="text-4xl sm:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
          SmartResearch+
        </h1>
      </div>
      <p className="mt-3 text-lg text-slate-400">
        Your AI-powered multi-agent research assistant.
      </p>
    </header>
  );
};