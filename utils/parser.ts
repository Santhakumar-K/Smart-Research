
import type { ResearchResult, Source } from '../types';

export function parseSummary(summaryText: string, sources: Source[]): ResearchResult {
    const result: ResearchResult = {
        tldr: 'No summary available.',
        keyFindings: [],
        example: 'No example provided.',
        glossary: [],
        sources: sources,
    };

    if (!summaryText) return result;

    const lines = summaryText.split('\n');
    let currentSection: 'tldr' | 'keyFindings' | 'example' | 'glossary' | null = null;

    for (const line of lines) {
        const trimmedLine = line.trim();
        if (trimmedLine.length === 0) continue;

        if (trimmedLine.toLowerCase().startsWith('tl;dr:')) {
            currentSection = 'tldr';
            result.tldr = trimmedLine.substring(6).trim();
            continue;
        } else if (trimmedLine.toLowerCase() === 'key findings:') {
            currentSection = 'keyFindings';
            continue;
        } else if (trimmedLine.toLowerCase() === 'example:') {
            currentSection = 'example';
            result.example = ''; // Reset example
            continue;
        } else if (trimmedLine.toLowerCase() === 'glossary:') {
            currentSection = 'glossary';
            continue;
        }

        switch (currentSection) {
            case 'tldr':
                // Handles multi-line TL;DR
                if (!result.tldr) result.tldr = trimmedLine;
                else result.tldr += ` ${trimmedLine}`;
                break;
            case 'keyFindings':
                if (trimmedLine.startsWith('-')) {
                    result.keyFindings.push(trimmedLine.substring(1).trim());
                }
                break;
            case 'example':
                 // Handles multi-line example
                if (result.example === '') result.example = trimmedLine;
                else result.example += `\n${trimmedLine}`;
                break;
            case 'glossary':
                if (trimmedLine.startsWith('-')) {
                    const parts = trimmedLine.substring(1).split(':');
                    if (parts.length >= 2) {
                        result.glossary.push({
                            term: parts[0].trim(),
                            definition: parts.slice(1).join(':').trim(),
                        });
                    }
                }
                break;
        }
    }
    
    // Fallback if sections weren't parsed correctly
    if(result.keyFindings.length === 0 && result.tldr === 'No summary available.') {
        result.tldr = summaryText.split('\n')[0] || "Could not parse summary.";
    }

    return result;
}
