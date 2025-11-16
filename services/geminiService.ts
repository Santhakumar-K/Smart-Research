


import { GoogleGenAI, Modality, Type } from "@google/genai";
import type { Source, VerificationReport, GroundingChunk } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const SUMMARIZER_PROMPT_TEMPLATE = `
SYSTEM:
You are the Summarizer Agent of SmartResearch+.
You create short, clear, evidence-based educational summaries.
Every factual claim must use inline citations like [src:1], [src:3], referencing the numbered sources provided.

{{memory_context_section}}

USER REQUEST:
{{user_query}}

SOURCES (Numbered):
{{numbered_sources}}

GUIDELINES:
- Use only the provided sources. If relevant past research is provided, you may use it for context but prioritize the new numbered sources for direct claims.
- If a claim is unsupported, do not include it.
- Maintain absolute factual accuracy.
- For citations, use the source number like [src:1], [src:2] etc. at the end of the sentence.

OUTPUT FORMAT (MANDATORY):
Provide the response as a single block of text. Do not use markdown code blocks.

TL;DR:
<1–2 sentence overview>

Key Findings:
- (1) <fact 1> [src:X]
- (2) <fact 2> [src:Y]
- ...
(Each fact must have citation.)

Example:
<Simple example that demonstrates the concept>

Glossary:
- term: definition
- term: definition
- term: definition
`;

const VERIFIER_PROMPT_TEMPLATE = `
SYSTEM:
You are the Teacher (Verifier) Agent. Your job is to evaluate the factual accuracy of a given summary by checking it against a set of provided source snippets.

You must operate in a step-by-step manner:
1. Break the summary into individual factual claims or sentences.
2. For each sentence, check if it is "supported", "partially supported", or "unsupported" by the provided source snippets.
3. A sentence is "supported" ONLY if its claim can be directly verified from the source text.
4. A sentence is "partially supported" if it is related to the source text but makes a broader claim or includes details not present.
5. A sentence is "unsupported" if the information is not present in the sources.
6. For each sentence, provide the single most relevant source snippet as evidence if it is supported or partially supported. If unsupported, the evidence should be null.
7. Provide a brief, one-sentence overall assessment of the summary's quality.

SUMMARY TO VERIFY:
---
{{summary_text}}
---

SOURCE SNIPPETS:
---
{{source_snippets}}
---

Your output MUST be a valid JSON object matching the provided schema. Do not include any other text or markdown formatting.
`;

const REFINEMENT_PROMPT_TEMPLATE = `
SYSTEM:
You are the Refinement Agent. Your job is to improve a summary based on a verification report that flags unsupported claims.

INPUT:
- The original summary.
- A verification report detailing which sentences are "unsupported" or "partially supported".
- The original source snippets the summary was based on.

TASK:
- Rewrite the summary to fix the issues identified in the verification report.
- Ensure every claim in the new summary is directly supported by the provided source snippets.
- Do NOT remove citations.
- If a claim cannot be supported, remove or rephrase it to be accurate.
- Maintain the original structure (TL;DR, Key Findings, etc.).

ORIGINAL SUMMARY:
---
{{original_summary}}
---

VERIFICATION REPORT:
---
{{verification_report}}
---

SOURCE SNIPPETS:
---
{{source_snippets}}
---

Your output MUST be ONLY the refined summary, adhering to the original format. Do not add any extra commentary.
`;


export async function performResearch(
    query: string,
    isDeepResearch: boolean,
    onStageChange: (stage: 'summarizing') => void,
    memoryContext?: string
): Promise<{ summaryText: string, sources: Source[], groundingChunks: GroundingChunk[] }> {
    // Step 1: Search with Google Search grounding
    const searchResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: query,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const groundingChunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [];

    if (groundingChunks.length === 0) {
        // If no sources, return the direct answer from the model.
        return { summaryText: `TL;DR:\n${searchResponse.text}`, sources: [], groundingChunks: [] };
    }

    const sources: Source[] = groundingChunks
        .map(chunk => ({
            uri: chunk.web?.uri ?? '',
            title: chunk.web?.title ?? 'Untitled',
        }))
        .filter(source => source.uri);

    // Remove duplicate sources
    const uniqueSources = Array.from(new Map(sources.map(item => [item.uri, item])).values());
    
    onStageChange('summarizing');

    // Step 2: Summarize using the search results
    const numberedSourcesText = uniqueSources
        .map((source, index) => `[${index + 1}] URL: ${source.uri}\nTitle: ${source.title}`)
        .join('\n\n');

    const memoryContextSection = memoryContext && memoryContext.trim() !== 'NONE'
        ? `RELEVANT PAST RESEARCH (for context only):\n---\n${memoryContext}\n---\n`
        : '';

    const summarizerPrompt = SUMMARIZER_PROMPT_TEMPLATE
        .replace('{{memory_context_section}}', memoryContextSection)
        .replace('{{user_query}}', query)
        .replace('{{numbered_sources}}', numberedSourcesText);

    const summarizerModel = isDeepResearch ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
    const summarizerConfig = isDeepResearch ? { thinkingConfig: { thinkingBudget: 32768 } } : {};

    const summaryResponse = await ai.models.generateContent({
        model: summarizerModel,
        contents: summarizerPrompt,
        config: summarizerConfig
    });

    return { summaryText: summaryResponse.text, sources: uniqueSources, groundingChunks };
}

export async function verifySummary(summaryText: string, groundingChunks: GroundingChunk[]): Promise<VerificationReport> {
    // Fix: The `GroundingChunkWeb` object does not have a `snippet` property. 
    // Using the `title` property as a substitute to provide context for verification.
    const sourceSnippets = groundingChunks
        .map((chunk, index) => `[Snippet ${index + 1}]:\n${chunk.web?.title}`)
        .join('\n\n');
    
    const verifierPrompt = VERIFIER_PROMPT_TEMPLATE
        .replace('{{summary_text}}', summaryText)
        .replace('{{source_snippets}}', sourceSnippets);

    const responseSchema = {
        type: Type.OBJECT,
        properties: {
            overallAssessment: { type: Type.STRING },
            sentences: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        sentence: { type: Type.STRING },
                        status: { type: Type.STRING, enum: ['supported', 'unsupported', 'partially supported'] },
                        evidence: { type: Type.STRING, nullable: true },
                    },
                    required: ['sentence', 'status', 'evidence'],
                },
            },
        },
        required: ['overallAssessment', 'sentences'],
    };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: verifierPrompt,
        config: {
            responseMimeType: 'application/json',
            responseSchema,
        }
    });

    const jsonText = response.text.trim();
    return JSON.parse(jsonText) as VerificationReport;
}

export async function refineSummary(originalSummary: string, verificationReport: VerificationReport, groundingChunks: GroundingChunk[]): Promise<string> {
    const sourceSnippets = groundingChunks
        .map((chunk, index) => `[Snippet ${index + 1}]:\n${chunk.web?.title}`)
        .join('\n\n');
    
    const refinementPrompt = REFINEMENT_PROMPT_TEMPLATE
        .replace('{{original_summary}}', originalSummary)
        .replace('{{verification_report}}', JSON.stringify(verificationReport, null, 2))
        .replace('{{source_snippets}}', sourceSnippets);

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: refinementPrompt,
    });
    
    return response.text;
}


export async function analyzeImage(base64Data: string, mimeType: string, prompt: string): Promise<string> {
    const imagePart = {
        inlineData: {
            mimeType,
            data: base64Data,
        },
    };
    const textPart = { text: prompt };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [imagePart, textPart] }
    });
    
    return response.text;
}


export async function generateSpeech(text: string): Promise<string | undefined> {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
            // Fix: Replaced string 'AUDIO' with Modality.AUDIO enum as per API guidelines.
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: {
                    prebuiltVoiceConfig: { voiceName: 'Kore' },
                },
            },
        },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio;
}