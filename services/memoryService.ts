import { GoogleGenAI } from "@google/genai";
import type { MemoryItem, Source } from "../types";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

const MEMORY_BANK_KEY = 'smartresearch_memory_bank';

const MEMORY_RETRIEVAL_PROMPT_TEMPLATE = `
You are a Memory Retrieval Agent. Your task is to identify past research from a provided list that is relevant to the user's current query.

CURRENT QUERY:
"{{current_query}}"

PAST RESEARCH (numbered):
---
{{past_research_list}}
---

TASK:
- Review the list of past research items.
- Identify the items that are most relevant to the CURRENT QUERY.
- If you find relevant items, construct a concise summary of their key findings to provide as context. Mention the original query for context.
- If NO items are relevant, you MUST respond with the single word: "NONE".

Your response should be either the summarized context from relevant past research or the word "NONE".
`;

/**
 * Retrieves all stored memory items from localStorage.
 */
export function getMemories(): MemoryItem[] {
    try {
        const storedMemories = localStorage.getItem(MEMORY_BANK_KEY);
        return storedMemories ? JSON.parse(storedMemories) : [];
    } catch (error) {
        console.error("Failed to retrieve memories:", error);
        return [];
    }
}

/**
 * Stores a new research finding into the memory bank in localStorage.
 */
export function storeMemory(item: { query: string; summaryText: string; sources: Source[] }): void {
    try {
        const memories = getMemories();
        const newMemoryItem: MemoryItem = {
            id: new Date().toISOString() + Math.random().toString(36).substring(2, 9),
            ...item,
            timestamp: Date.now(),
        };
        
        // Keep the memory bank from growing too large, e.g., max 50 items
        const updatedMemories = [newMemoryItem, ...memories].slice(0, 50);

        localStorage.setItem(MEMORY_BANK_KEY, JSON.stringify(updatedMemories));
    } catch (error) {
        console.error("Failed to store memory:", error);
    }
}

/**
 * Uses a Gemini model to identify and summarize relevant memories for a new query.
 */
export async function retrieveRelevantMemories(currentQuery: string, memories: MemoryItem[]): Promise<string> {
    if (memories.length === 0) {
        return 'NONE';
    }

    const pastResearchList = memories.map((mem, index) =>
        `${index + 1}. Query: "${mem.query}"\n   Summary TL;DR: ${mem.summaryText.split('\n')[0]}`
    ).join('\n');

    const prompt = MEMORY_RETRIEVAL_PROMPT_TEMPLATE
        .replace('{{current_query}}', currentQuery)
        .replace('{{past_research_list}}', pastResearchList);
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt
        });

        return response.text;
    } catch (error) {
        console.error("Failed to retrieve relevant memories from AI:", error);
        // Fallback to NONE on error to avoid breaking the research flow
        return 'NONE';
    }
}
