import React from 'react';
import { BookmarkSquareIcon, BrainCircuitIcon, CpuChipIcon, DocumentScannerIcon, GoogleIcon, ImageIcon, MicrophoneIcon, PencilSquareIcon, ShieldCheckIcon, SpeakerWaveIcon, UserIcon } from './icons';

interface AgentCardProps {
    icon: React.ReactNode;
    title: string;
    model?: string;
    inputs: string[];
    outputs: string[];
    isOptional?: boolean;
}

const AgentCard: React.FC<AgentCardProps> = ({ icon, title, model, inputs, outputs, isOptional }) => (
    <div className={`bg-slate-800/50 border border-slate-700 rounded-lg p-4 w-64 flex-shrink-0 relative shadow-md ${isOptional ? 'border-dashed border-slate-600' : ''}`}>
        {isOptional && <span className="absolute top-2 right-2 text-xs bg-slate-600 px-2 py-0.5 rounded-full text-slate-300">Optional</span>}
        <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-slate-700 rounded-lg flex items-center justify-center">{icon}</div>
            <div>
                <h3 className="font-bold text-white">{title}</h3>
                {model && <p className="text-xs text-indigo-400 font-mono flex items-center gap-1"><CpuChipIcon className="w-3 h-3"/> {model}</p>}
            </div>
        </div>
        <div>
            <h4 className="text-xs font-semibold text-slate-400 uppercase mb-1 tracking-wider">Inputs</h4>
            <ul className="text-sm text-slate-300 list-disc list-inside space-y-1">
                {inputs.map((input, i) => <li key={i}>{input}</li>)}
            </ul>
        </div>
        <div className="mt-3">
            <h4 className="text-xs font-semibold text-slate-400 uppercase mb-1 tracking-wider">Outputs</h4>
            <ul className="text-sm text-slate-300 list-disc list-inside space-y-1">
                {outputs.map((output, i) => <li key={i}>{output}</li>)}
            </ul>
        </div>
    </div>
);

const FlowArrow: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`flex items-center justify-center flex-shrink-0 w-16 text-slate-500 ${className}`}>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H3" />
        </svg>
    </div>
);


export const AgentFlow: React.FC = () => {
    return (
        <div className="w-full animate-fade-in space-y-16">
            {/* Smart Research Flow */}
            <div>
                <h2 className="text-3xl font-bold text-indigo-400 mb-8 text-center">Smart Research Communication Flow</h2>
                <div className="flex flex-col xl:flex-row items-center justify-center gap-4 overflow-x-auto pb-4">
                    {/* Input Column */}
                    <div className="flex flex-col items-center gap-4">
                        <AgentCard 
                            icon={<UserIcon className="w-6 h-6 text-indigo-400" />}
                            title="User Input"
                            inputs={['Research Query']}
                            outputs={['Text or Voice']}
                        />
                        <FlowArrow className="rotate-90" />
                         <AgentCard 
                            icon={<MicrophoneIcon className="w-6 h-6 text-purple-400" />}
                            title="Transcription Agent"
                            model="gemini-2.5-flash-native-audio-preview-09-2025"
                            inputs={['Audio Stream']}
                            outputs={['Transcribed Text']}
                            isOptional
                        />
                         <FlowArrow className="rotate-90" />
                         <AgentCard 
                            icon={<BookmarkSquareIcon className="w-6 h-6 text-teal-400" />}
                            title="Memory Agent (Retrieval)"
                            model="gemini-2.5-flash"
                            inputs={['User Query', 'Past Memories']}
                            outputs={['Relevant Context']}
                            isOptional
                        />
                    </div>
                    <FlowArrow className="rotate-90 xl:rotate-0" />

                    {/* Core Loop */}
                    <div className="border-2 border-dashed border-slate-600 rounded-lg p-4 bg-slate-800/20">
                        <h3 className="text-center text-slate-400 font-semibold mb-4 text-sm uppercase tracking-wider">Core Research Loop</h3>
                        <div className="flex flex-col md:flex-row items-center justify-center gap-4">
                            <AgentCard 
                                icon={<GoogleIcon className="w-6 h-6" />}
                                title="Search Agent"
                                model="gemini-2.5-flash"
                                inputs={['User Query']}
                                outputs={['Web Sources']}
                            />
                            <FlowArrow className="rotate-90 md:rotate-0" />
                            <AgentCard 
                                icon={<BrainCircuitIcon className="w-6 h-6 text-yellow-400" />}
                                title="Summarizer Agent"
                                model="gemini-2.5-pro/flash"
                                inputs={['Query', 'Sources', 'Memory Context']}
                                outputs={['Draft Summary']}
                            />
                            <FlowArrow className="rotate-90 md:rotate-0" />
                             <AgentCard 
                                icon={<ShieldCheckIcon className="w-6 h-6 text-green-400" />}
                                title="Teacher (Verifier) Agent"
                                model="gemini-2.5-flash"
                                inputs={['Draft Summary', 'Sources']}
                                outputs={['Verification Report']}
                            />
                            <FlowArrow className="rotate-90 md:rotate-0" />
                            <AgentCard 
                                icon={<PencilSquareIcon className="w-6 h-6 text-orange-400" />}
                                title="Refinement Agent"
                                model="gemini-2.5-flash"
                                inputs={['Draft Summary', 'Report']}
                                outputs={['Refined Summary']}
                                isOptional
                            />
                        </div>
                    </div>

                     <FlowArrow className="rotate-90 xl:rotate-0" />

                    {/* Output Column */}
                    <div className="flex flex-col items-center gap-4">
                        <AgentCard 
                            icon={<BookmarkSquareIcon className="w-6 h-6 text-teal-400" />}
                            title="Memory Storage"
                            inputs={['Final Summary', 'Sources']}
                            outputs={['Saved to LocalStorage']}
                            isOptional
                        />
                        <FlowArrow className="rotate-90" />
                        <AgentCard 
                            icon={<SpeakerWaveIcon className="w-6 h-6 text-green-400" />}
                            title="TTS Agent"
                            model="gemini-2.5-flash-preview-tts"
                            inputs={['Final Summary Text']}
                            outputs={['Audio Playback']}
                            isOptional
                        />
                    </div>
                </div>
            </div>

             {/* Image Analyst Flow */}
             <div>
                <h2 className="text-3xl font-bold text-indigo-400 mb-8 text-center">Image Analyst Communication Flow</h2>
                <div className="flex flex-col lg:flex-row items-center justify-center gap-4 overflow-x-auto pb-4">
                    <AgentCard 
                        icon={<UserIcon className="w-6 h-6 text-indigo-400" />}
                        title="User Input"
                        inputs={['Image File', 'Text Prompt']}
                        outputs={['Image Data', 'Prompt']}
                    />
                    <FlowArrow className="rotate-90 lg:rotate-0" />
                    <AgentCard 
                        icon={<ImageIcon className="w-6 h-6 text-cyan-400" />}
                        title="Image Analysis Agent"
                        model="gemini-2.5-flash"
                        inputs={['Image Data', 'Text Prompt']}
                        outputs={['Text Analysis']}
                    />
                     <FlowArrow className="rotate-90 lg:rotate-0" />
                     <AgentCard 
                        icon={<DocumentScannerIcon className="w-6 h-6 text-green-400" />}
                        title="UI Display"
                        inputs={['Text Analysis']}
                        outputs={['Formatted Result']}
                    />
                </div>
            </div>
        </div>
    );
};