import React, { useState, useCallback } from 'react';
import { analyzeImage } from '../services/geminiService';
import { ExclamationTriangleIcon, PhotoIcon, SparklesIcon } from './icons';

export const ImageAgent: React.FC = () => {
    const [prompt, setPrompt] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageBase64, setImageBase64] = useState<string | null>(null);
    const [result, setResult] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImageBase64(reader.result as string);
            };
            reader.readAsDataURL(file);
            setResult(null);
            setError(null);
        }
    };
    
    const clearImage = () => {
        setImageFile(null);
        setImageBase64(null);
        setResult(null);
        setError(null);
    };

    const handleSubmit = async () => {
        if (!prompt.trim() || !imageBase64) {
            setError('Please provide an image and a prompt.');
            return;
        }
        setError(null);
        setResult(null);
        setIsLoading(true);

        try {
            const base64Data = imageBase64.split(',')[1];
            const mimeType = imageFile?.type;
            if(!mimeType) throw new Error("Could not determine image mime type");

            const analysisResult = await analyzeImage(base64Data, mimeType, prompt);
            setResult(analysisResult);
        } catch (err) {
            console.error(err);
            setError(err instanceof Error ? err.message : 'An unknown error occurred during analysis.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="w-full max-w-4xl mx-auto animate-fade-in">
            <div className="bg-slate-800/50 p-4 sm:p-6 rounded-xl border border-slate-700 shadow-2xl shadow-slate-900/50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-slate-600 rounded-lg text-center bg-slate-800/60 transition-colors hover:border-indigo-500">
                        {imageBase64 ? (
                            <div className="relative w-full h-56 group">
                                <img src={imageBase64} alt="Upload preview" className="w-full h-full object-contain rounded-md" />
                                <button onClick={clearImage} className="absolute -top-2 -right-2 p-1.5 bg-red-600 rounded-full text-white hover:bg-red-700 transition opacity-0 group-hover:opacity-100">
                                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" /></svg>
                                </button>
                            </div>
                        ) : (
                            <>
                                <PhotoIcon className="w-12 h-12 text-slate-500 mb-3" />
                                <label htmlFor="file-upload" className="relative cursor-pointer bg-indigo-600 text-white font-semibold rounded-md px-4 py-2 hover:bg-indigo-700 transition shadow-md">
                                    <span>Upload Image</span>
                                    <input id="file-upload" name="file-upload" type="file" className="sr-only" accept="image/*" onChange={handleFileChange} />
                                </label>
                                <p className="mt-2 text-xs text-slate-500">PNG, JPG, GIF up to 10MB</p>
                            </>
                        )}
                    </div>

                    <div className="flex flex-col">
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }}}
                            placeholder="What do you want to know about this image?"
                            className="flex-grow w-full bg-slate-700/50 border-2 border-slate-600 rounded-lg p-3 text-white placeholder-slate-400 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition resize-none"
                            rows={5}
                            disabled={isLoading}
                        />
                        <button
                            onClick={handleSubmit}
                            disabled={isLoading || !imageBase64 || !prompt}
                            className="mt-4 w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-lg hover:from-indigo-500 hover:to-purple-500 transition-all duration-200 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed disabled:text-slate-400 shadow-lg hover:shadow-indigo-500/50"
                        >
                            {isLoading ? (
                                <>
                                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                                    Analyzing...
                                </>
                            ) : (
                                <>
                                    <SparklesIcon className="w-5 h-5" />
                                    Analyze Image
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {error && (
                <div className="mt-6 flex items-center gap-3 p-4 bg-red-900/50 border border-red-700 rounded-lg animate-fade-in">
                    <ExclamationTriangleIcon className="w-6 h-6 text-red-400 flex-shrink-0" />
                    <div>
                        <h3 className="font-bold text-red-300">Analysis Failed</h3>
                        <p className="text-red-400 text-sm">{error}</p>
                    </div>
                </div>
            )}

            {result && (
                 <div className="mt-8 bg-slate-800/50 rounded-xl p-6 border border-slate-700 animate-fade-in shadow-lg">
                    <h2 className="text-2xl font-bold text-indigo-400 mb-4">Analysis Result</h2>
                    <p className="text-slate-300 whitespace-pre-wrap leading-relaxed">{result}</p>
                 </div>
            )}
        </div>
    );
};