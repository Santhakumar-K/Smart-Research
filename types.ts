

import type { GroundingChunk } from '@google/genai';

export interface ResearchResult {
  tldr: string;
  keyFindings: string[];
  example: string;
  glossary: { term: string; definition: string }[];
  sources: { uri: string; title: string }[];
}

export type AppMode = 'research' | 'image' | 'flow';

export type ResearchStage = 'idle' | 'recalling' | 'searching' | 'summarizing' | 'verifying' | 'refining' | 'error' | 'success';

export interface Source {
  uri: string;
  title: string;
}

export interface VerifiedSentence {
  sentence: string;
  status: 'supported' | 'unsupported' | 'partially supported';
  evidence: string | null;
}

export interface VerificationReport {
  overallAssessment: string;
  sentences: VerifiedSentence[];
}

export interface MemoryItem {
    id: string;
    query: string;
    summaryText: string;
    sources: Source[];
    timestamp: number;
}


// Re-exporting GroundingChunk for use in other parts of the app
export type { GroundingChunk };