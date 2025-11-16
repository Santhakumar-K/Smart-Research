import React, { useState, useEffect, useCallback, useRef } from 'react';
import { performResearch, generateSpeech, verifySummary, refineSummary } from '../services/geminiService';
import { getMemories, retrieveRelevantMemories, storeMemory } from '../services/memoryService';
import { ResearchResult, ResearchStage, VerificationReport, VerifiedSentence } from '../types';
import { useAudioTranscription } from '../hooks/useAudioTranscription';
import { parseSummary } from '../utils/parser';
import { BoltIcon, BookmarkSquareIcon, BrainCircuitIcon, CheckCircleIcon, DocumentScannerIcon, ExclamationCircleIcon, ExclamationTriangleIcon, GoogleIcon, MicrophoneIcon, PencilSquareIcon, SearchIcon, ShieldCheckIcon, SpeakerWaveIcon, StopCircleIcon, XMarkIcon } from './icons';
import { decode, decodeAudioData } from '../utils/audioUtils';

const VerificationStatusIcon: React.FC<{ status: VerifiedSentence['status'] }> = ({ status }) => {
    const statusMap = {
        supported: {
            icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />,
            tooltip: "Supported"
        },
        'partially supported': {
            icon: <ExclamationCircleIcon className="w-5 h-5 text-yellow-400" />,
            tooltip: "Partially Supported"
        },
        unsupported: {
            icon: <XMarkIcon className="w-5 h-5 text-red-400" />,
            tooltip: "Unsupported"
        },
    };
    const { icon, tooltip } = statusMap[status] || { icon: null, tooltip: "Unknown" };
    return <span title={tooltip}>{icon}</span>;
};

const ResultCard: React.FC<{ title: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ title, icon, children, className }) => (
    <section className={`bg-slate-800/50 rounded-lg border border-slate-700 shadow-md ${className}`}>
        <div className="flex items-center gap-3 p-4 border-b border-slate-700">
            {icon}
            <h3 className="font-semibold text-lg text-slate-200">{title}</h3>
        </div>
        <div className="p-4 md:p-6 text-slate-300">{children}</div>
    </section>
);


// Sub-component for displaying the results
const ResultDisplay: React.FC<{ 
    result: ResearchResult;
    verificationReport: VerificationReport | null;
    isLoadingAudio: boolean; 
    onPlayAudio: (text: string) => void; 
}> = ({ result, verificationReport, isLoadingAudio, onPlayAudio }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'verification'>('summary');
  
  const fullText = `TLDR: ${result.tldr}\n\nKey Findings:\n${result.keyFindings.join('\n')}\n\nExample:\n${result.example}\n\nGlossary:\n${result.glossary.map(g => `- ${g.term}: ${g.definition}`).join('\n')}`;
  
  return (
    <div className="mt-8 bg-slate-800/30 rounded-xl border border-slate-700 animate-fade-in shadow-lg">
        <div className="flex border-b border-slate-700 p-2">
            <button 
                onClick={() => setActiveTab('summary')}
                className={`flex-1 px-4 py-2.5 font-semibold text-sm rounded-md transition-colors ${activeTab === 'summary' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
            >
                Summary
            </button>
            <button 
                onClick={() => setActiveTab('verification')}
                className={`flex-1 px-4 py-2.5 font-semibold text-sm rounded-md transition-colors ${activeTab === 'verification' ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'}`}
            >
                Verification Report
            </button>
        </div>

        <div className="p-4 sm:p-6">
            {activeTab === 'summary' ? (
                <div className="space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 p-4 bg-slate-900/50 rounded-lg">
                        <h2 className="text-2xl font-bold text-indigo-400">Research Summary</h2>
                        <button
                            onClick={() => onPlayAudio(fullText)}
                            disabled={isLoadingAudio}
                            className="flex items-center justify-center px-4 py-2 text-sm bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-800 disabled:cursor-wait rounded-lg transition-colors flex-shrink-0 shadow-md"
                        >
                            {isLoadingAudio ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    Generating...
                                </>
                            ) : (
                                <>
                                    <SpeakerWaveIcon className="w-4 h-4 mr-2" />
                                    Read Aloud
                                </>
                            )}
                        </button>
                    </div>
                    <ResultCard title="TL;DR">
                        <p>{result.tldr}</p>
                    </ResultCard>
                    <ResultCard title="Key Findings">
                         <ul className="list-disc list-inside space-y-3">
                            {result.keyFindings.map((finding, i) => 
                                <li key={i} dangerouslySetInnerHTML={{ __html: finding.replace(/\[(src:\d+)\]/g, '<span class="inline-block bg-indigo-500/20 text-indigo-300 text-xs px-2 py-0.5 rounded-full ml-1 font-mono">[$1]</span>') }} />
                            )}
                        </ul>
                    </ResultCard>
                    <ResultCard title="Example">
                        <p className="italic bg-slate-700/50 p-4 rounded-md border border-slate-600">{result.example}</p>
                    </ResultCard>
                    <ResultCard title="Glossary">
                        <dl className="space-y-2">
                            {result.glossary.map((item, i) => (
                                <div key={i}>
                                    <dt className="font-semibold text-slate-100">{item.term}</dt>
                                    <dd className="pl-4 text-slate-400">{item.definition}</dd>
                                </div>
                            ))}
                        </dl>
                    </ResultCard>
                    <ResultCard title="Sources">
                        <ul className="space-y-3">
                            {result.sources.map((source, i) => (
                                <li key={i} className="flex items-start gap-3">
                                    <span className="text-indigo-400 text-sm font-mono pt-0.5">[{i + 1}]</span>
                                    <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-purple-400 hover:underline hover:text-purple-300 transition-colors break-all">
                                        {source.title}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </ResultCard>
                </div>
            ) : (
                 <div>
                     <h2 className="text-2xl font-bold text-indigo-400 mb-6 text-center">Verification Report</h2>
                     {verificationReport ? (
                        <div className="space-y-6">
                            <ResultCard title="Overall Assessment">
                                <p>{verificationReport.overallAssessment}</p>
                            </ResultCard>
                            <ResultCard title="Sentence-by-Sentence Verification">
                                <div className="space-y-4">
                                    {verificationReport.sentences.map((item, index) => {
                                        const statusBgColor = {
                                            supported: 'bg-green-500/10 border-green-500/30',
                                            'partially supported': 'bg-yellow-500/10 border-yellow-500/30',
                                            unsupported: 'bg-red-500/10 border-red-500/30',
                                        }[item.status];

                                        return (
                                            <div key={index} className={`p-4 rounded-lg border ${statusBgColor}`}>
                                                <div className="flex items-start gap-4">
                                                    <div className="flex-shrink-0 pt-1">
                                                        <VerificationStatusIcon status={item.status} />
                                                    </div>
                                                    <p className="flex-grow text-slate-200">{item.sentence}</p>
                                                </div>
                                                {item.evidence && (
                                                    <div className="mt-3 pl-9 border-l-2 border-slate-600 ml-[10px]">
                                                        <p className="text-sm text-slate-400 italic">
                                                            <strong className="font-semibold">Evidence:</strong> "{item.evidence}"
                                                        </p>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </ResultCard>
                        </div>
                     ) : (
                        <p className="text-slate-400 text-center py-8">Verification report is not available.</p>
                     )}
                </div>
            )}
        </div>
    </div>
  );
};

const LoadingIndicator: React.FC<{ stage: ResearchStage }> = ({ stage }) => {
    const stages = [
        { id: 'recalling', text: 'Recalling Memory', icon: <BookmarkSquareIcon className="w-5 h-5" /> },
        { id: 'searching', text: 'Searching Sources', icon: <GoogleIcon className="w-5 h-5" /> },
        { id: 'summarizing', text: 'Generating Summary', icon: <DocumentScannerIcon className="w-5 h-5" /> },
        { id: 'verifying', text: 'Verifying Claims', icon: <ShieldCheckIcon className="w-5 h-5" /> },
        { id: 'refining', text: 'Refining Content', icon: <PencilSquareIcon className="w-5 h-5" /> },
    ];

    const currentStageIndex = stages.findIndex(s => s.id === stage);
    
    let activeIndex = currentStageIndex;
    if (stage === 'refining') activeIndex = stages.findIndex(s => s.id === 'refining');
    else if (stage === 'verifying') activeIndex = stages.findIndex(s => s.id === 'verifying');

    if (activeIndex === -1) return null;

    const progressPercentage = ((activeIndex + 1) / stages.length) * 100;

    return (
        <div className="mt-8 w-full max-w-2xl mx-auto space-y-4 animate-fade-in bg-slate-800/50 border border-slate-700 rounded-lg p-6 shadow-lg">
            <h3 className="font-semibold text-lg text-center text-slate-300 mb-4">Research in Progress...</h3>
            
            <div className="w-full bg-slate-700 rounded-full h-2">
                <div 
                    className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all duration-500 ease-out" 
                    style={{ width: `${progressPercentage}%` }}
                ></div>
            </div>

            <div className="space-y-3 pt-4">
                {stages.map((s, index) => {
                    const isCompleted = activeIndex > index;
                    const isCurrent = activeIndex === index;
                    
                    return (
                        <div key={s.id} className="flex items-center gap-4 text-sm transition-opacity" style={{opacity: isCompleted || isCurrent ? 1 : 0.5}}>
                            <div className="flex-shrink-0 w-6 h-6 flex items-center justify-center">
                                {isCompleted ? (
                                    <CheckCircleIcon className="text-green-400" />
                                ) : isCurrent ? (
                                    <svg className="animate-spin text-indigo-400" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" width="24" height="24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                ) : (
                                    <div className="w-5 h-5 rounded-full border-2 border-slate-500"></div>
                                )}
                            </div>
                            <div className={`flex-grow ${isCurrent ? 'font-bold text-indigo-300' : 'text-slate-400'}`}>
                                {s.text}
                            </div>
                            <div className={`flex-shrink-0 h-6 w-6 text-slate-400 ${isCurrent ? 'text-indigo-300' : ''}`}>
                                {s.icon}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


export const SearchAgent: React.FC = () => {
    const [query, setQuery] = useState('');
    const [isDeepResearch, setIsDeepResearch] = useState(false);
    const [useMemory, setUseMemory] = useState(true);
    const [stage, setStage] = useState<ResearchStage>('idle');
    const [result, setResult] = useState<ResearchResult | null>(null);
    const [verificationReport, setVerificationReport] = useState<VerificationReport | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isLoadingAudio, setIsLoadingAudio] = useState(false);
    const audioContextRef = useRef<AudioContext | null>(null);

    const { transcribedText, isRecording, startTranscription, stopTranscription } = useAudioTranscription();

    useEffect(() => {
        if (transcribedText) {
            setQuery(q => q + transcribedText);
        }
    }, [transcribedText]);
    
    useEffect(() => {
        if (!audioContextRef.current) {
             audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({sampleRate: 24000});
        }
    }, []);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setError(null);
        setResult(null);
        setVerificationReport(null);
        
        try {
            // Step 0: Recall from memory if enabled
            let memoryContext = '';
            if (useMemory) {
                setStage('recalling');
                const memories = getMemories();
                if (memories.length > 0) {
                    memoryContext = await retrieveRelevantMemories(query, memories);
                }
            }

            // Step 1 & 2: Search and Summarize
            setStage('searching');
            let { summaryText, sources, groundingChunks } = await performResearch(query, isDeepResearch, () => setStage('summarizing'), memoryContext);
            
            let finalReport: VerificationReport | null = null;
            let finalSummaryText = summaryText;

            // Step 3: Verify, Refine, and Re-verify if needed
            if (groundingChunks.length > 0) {
                setStage('verifying');
                const initialReport = await verifySummary(summaryText, groundingChunks);
                
                const needsRefinement = initialReport.sentences.some(s => s.status === 'unsupported' || s.status === 'partially supported');

                if (needsRefinement) {
                    // Step 4: Refine
                    setStage('refining');
                    const refinedSummaryText = await refineSummary(summaryText, initialReport, groundingChunks);
                    finalSummaryText = refinedSummaryText; // Update summary text with the refined version

                    // Step 5: Re-verify the refined summary for the final report
                    setStage('verifying'); // Show verifying again as we re-validate
                    finalReport = await verifySummary(refinedSummaryText, groundingChunks);
                } else {
                    finalReport = initialReport;
                }
                setVerificationReport(finalReport);
            }
            
            // Final Step: Parse and display the final summary
            const parsedResult = parseSummary(finalSummaryText, sources);
            setResult(parsedResult);
            setStage('success');
            
            // Store successful research in memory
            if(useMemory) {
                storeMemory({ query, summaryText: finalSummaryText, sources });
            }

        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred.');
            setStage('error');
        }
    };
    
    const handlePlayAudio = useCallback(async (text: string) => {
        setIsLoadingAudio(true);
        try {
            const audioData = await generateSpeech(text);
            if (audioData && audioContextRef.current) {
                const audioBuffer = await decodeAudioData(decode(audioData), audioContextRef.current, 24000, 1);
                const source = audioContextRef.current.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(audioContextRef.current.destination);
                source.start();
            }
        } catch(err) {
            console.error("Error playing audio:", err);
            setError("Sorry, couldn't generate audio for this summary.");
        } finally {
            setIsLoadingAudio(false);
        }
    }, []);

    const toggleRecording = () => {
        if (isRecording) {
            stopTranscription();
        } else {
            startTranscription();
        }
    };

  return (
    <div className="w-full">
        <div className="bg-slate-800/50 p-6 rounded-xl border border-slate-700 shadow-2xl shadow-slate-900/50 ring-1 ring-white/5"
             style={{ background: 'radial-gradient(ellipse at top, var(--tw-color-slate-800), var(--tw-color-slate-900))' }}
        >
             <div className="relative">
                <textarea
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSearch(); }}}
                    placeholder="Ask a research question..."
                    className="w-full bg-slate-700/50 border-2 border-slate-600 rounded-lg p-4 pr-16 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none text-lg"
                    rows={3}
                    disabled={stage !== 'idle' && stage !== 'success'}
                />
                 <div className="absolute top-1/2 -translate-y-1/2 right-4">
                    <button onClick={toggleRecording} className={`p-3 rounded-full transition-all duration-200 ${isRecording ? 'bg-red-500 hover:bg-red-600 ring-4 ring-red-500/30' : 'bg-indigo-600 hover:bg-indigo-700'} disabled:bg-slate-600`} disabled={stage !== 'idle' && stage !== 'success'}>
                       {isRecording ? <StopCircleIcon className="w-6 h-6 text-white" /> : <MicrophoneIcon className="w-6 h-6 text-white" />}
                    </button>
                    {isRecording && <div className="absolute top-1/2 right-full mr-3 -translate-y-1/2 w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>}
                 </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between mt-4 gap-4">
                <div className="flex items-center gap-4 flex-wrap">
                     <ToggleSwitch
                        enabled={isDeepResearch}
                        setEnabled={setIsDeepResearch}
                        disabled={stage !== 'idle' && stage !== 'success'}
                        labelOn="Deep Research"
                        labelOff="Fast Research"
                        iconOn={<BrainCircuitIcon className="w-5 h-5 text-indigo-400"/>}
                        iconOff={<BoltIcon className="w-5 h-5 text-yellow-400"/>}
                     />
                     <ToggleSwitch
                        enabled={useMemory}
                        setEnabled={setUseMemory}
                        disabled={stage !== 'idle' && stage !== 'success'}
                        labelOn="Memory On"
                        labelOff="Memory Off"
                        iconOn={<BookmarkSquareIcon className="w-5 h-5 text-indigo-400"/>}
                        iconOff={<BookmarkSquareIcon className="w-5 h-5 text-slate-500"/>}
                     />
                </div>

                <button
                    onClick={handleSearch}
                    disabled={(stage !== 'idle' && stage !== 'success') || !query.trim()}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-lg hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed disabled:text-slate-400 shadow-lg hover:shadow-indigo-500/50"
                >
                    <SearchIcon className="w-5 h-5" />
                    <span>Research</span>
                </button>
            </div>
        </div>
        
        <LoadingIndicator stage={stage} />

        {stage === 'error' && error && (
            <div className="mt-6 flex items-center gap-3 p-4 bg-red-900/50 border border-red-700 rounded-lg animate-fade-in">
                <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0" />
                <div>
                    <h3 className="font-bold text-red-300">Research Failed</h3>
                    <p className="text-red-400 text-sm">{error}</p>
                </div>
            </div>
        )}
        
        {stage === 'success' && (
             <div className="mt-8 flex items-center gap-3 p-4 bg-green-900/50 border border-green-700 rounded-lg animate-fade-in">
                <CheckCircleIcon className="w-6 h-6 text-green-400 flex-shrink-0" />
                <div>
                    <h3 className="font-bold text-green-300">Research Complete</h3>
                    <p className="text-green-400 text-sm">The verified and refined summary is ready below.</p>
                </div>
            </div>
        )}

        {stage === 'success' && result && <ResultDisplay result={result} verificationReport={verificationReport} isLoadingAudio={isLoadingAudio} onPlayAudio={handlePlayAudio}/>}
    </div>
  );
};

const ToggleSwitch: React.FC<{
    enabled: boolean;
    setEnabled: (enabled: boolean) => void;
    disabled: boolean;
    labelOn: string;
    labelOff: string;
    iconOn: React.ReactNode;
    iconOff: React.ReactNode;
}> = ({ enabled, setEnabled, disabled, labelOn, labelOff, iconOn, iconOff }) => {
    return (
        <button
            onClick={() => { if(!disabled) setEnabled(!enabled)}}
            className={`flex items-center space-x-2 p-2 rounded-lg transition-colors ${!disabled ? 'cursor-pointer hover:bg-slate-700/50' : 'cursor-not-allowed opacity-60'}`}
        >
            <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors duration-300 ease-in-out ${enabled ? 'bg-indigo-600' : 'bg-slate-600'}`}>
                <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-300 ease-in-out ${enabled ? 'translate-x-5' : ''}`} />
            </div>
            <div className="flex items-center gap-1.5">
                {enabled ? iconOn : iconOff}
                <span className="font-medium text-sm">{enabled ? labelOn : labelOff}</span>
            </div>
        </button>
    );
};