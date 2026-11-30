import { useState, useEffect, type FormEvent } from 'react';
import {
    generateMedicalGuide,
    talkToMe,
    stopTalkToMe,
    type MedicalGuideResult,
} from '../lib/firebase';
import { speakText } from '../lib/tts.ts';
import {
    Radio,
    Square,
    Volume2,
    Send,
    Loader2,
    ClipboardList,
} from 'lucide-react';

interface PromptTestProps {
    onGuideGenerated?: (result: MedicalGuideResult) => void;
    onOpenInstructions?: () => void;
}

export default function PromptTest({
                                       onGuideGenerated,
                                       onOpenInstructions,
                                   }: PromptTestProps) {
    const [prompt, setPrompt] = useState('');
    const [latestResult, setLatestResult] = useState<MedicalGuideResult | null>(
        null
    );
    const [errorMessage, setErrorMessage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const [isLive, setIsLive] = useState(false);
    const [isConnectingLive, setIsConnectingLive] = useState(false);

    useEffect(() => {
        return () => {
            stopTalkToMe().catch(console.error);
        };
    }, []);

    const handleTest = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        if (!prompt.trim() || loading) return;

        const currentPrompt = prompt;
        setPrompt('');
        setLoading(true);
        setLatestResult(null);
        setErrorMessage(null);

        try {
            const result = await generateMedicalGuide(currentPrompt);
            setLatestResult(result);
            onGuideGenerated?.(result);
            onOpenInstructions?.();
        } catch (error) {
            console.error(error);
            setErrorMessage(
                'Unable to generate instructions right now. Please try again.'
            );
        } finally {
            setLoading(false);
        }
    };

    const handleToggleLiveVoice = async () => {
        if (isConnectingLive || loading) return;

        if (isLive) {
            setIsConnectingLive(true);
            try {
                await stopTalkToMe();
            } finally {
                setIsLive(false);
                setIsConnectingLive(false);
            }
            return;
        }

        setIsConnectingLive(true);
        try {
            await talkToMe();
            setIsLive(true);
        } catch (error) {
            console.error('Failed to start live voice:', error);
            setIsLive(false);
        } finally {
            setIsConnectingLive(false);
        }
    };

    const handleSpeakGuide = () => {
        const steps = latestResult?.guide?.steps ?? [];
        if (!steps.length) return;
        const readableText = steps
            .map((step, i) => {
                const text =
                    typeof step === 'string'
                        ? step
                        : (step as { instruction?: string; text?: string })
                            .instruction ??
                        (step as { text?: string }).text ??
                        '';
                return `Step ${i + 1}: ${text}`;
            })
            .join('. ');
        speakText(readableText);
    };

    const steps = latestResult?.guide?.steps ?? [];

    return (
        <div className="flex flex-col h-full bg-white text-slate-900 px-4 pt-4 pb-3">
            <div className="text-center mb-3">
                <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
                    First Aid Assistant
                </span>
            </div>

            <div className="flex-1 overflow-y-auto flex flex-col justify-center">
                {isLive ? (
                    <div className="my-auto flex flex-col items-center text-center gap-3 px-6">
                        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center animate-pulse">
                            <Radio className="w-8 h-8 text-red-500" />
                        </div>
                        <span className="px-3 py-1 rounded-full bg-red-500 text-white text-xs font-semibold">
                            Live Voice Active
                        </span>
                        <p className="text-sm text-slate-500">
                            Listening... Tap "End Live Voice" below when
                            finished.
                        </p>
                    </div>
                ) : loading ? (
                    <div className="my-auto p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm text-slate-500 flex items-center justify-center gap-2">
                        <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                        <span>Generating simple first-aid instructions...</span>
                    </div>
                ) : errorMessage ? (
                    <p
                        role="alert"
                        className="my-auto rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900"
                    >
                        {errorMessage}
                    </p>
                ) : latestResult ? (
                    <div className="my-auto flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4">
                        <div className="flex items-center justify-between gap-3">
                            <div className="text-sm text-blue-950">
                                <p className="font-bold">
                                    Simple instructions ready
                                </p>
                                <p className="text-xs text-blue-800">
                                    {steps.length} step(s) prepared
                                    {latestResult.source !== 'online'
                                        ? ' (offline fallback)'
                                        : ''}
                                </p>
                            </div>
                            {onOpenInstructions && (
                                <button
                                    type="button"
                                    onClick={onOpenInstructions}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-sm font-bold text-white hover:bg-blue-800 cursor-pointer"
                                >
                                    <ClipboardList className="h-4 w-4" />
                                    View Instructions
                                </button>
                            )}
                        </div>

                        {steps.length > 0 && (
                            <div className="pt-2 border-t border-blue-200/70 flex justify-end">
                                <button
                                    type="button"
                                    onClick={handleSpeakGuide}
                                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white hover:bg-blue-100 active:scale-95 text-blue-900 text-xs font-medium transition"
                                >
                                    <Volume2 className="w-3.5 h-3.5 text-blue-700" />
                                    <span>Speak Response</span>
                                </button>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="text-center px-6">
                        <p className="text-sm text-slate-400">
                            Start a live voice session for hands-free first aid
                            steps, or type your question below.
                        </p>
                    </div>
                )}
            </div>

            <div className="flex justify-center my-4">
                <button
                    type="button"
                    onClick={handleToggleLiveVoice}
                    disabled={loading || isConnectingLive}
                    className={`flex items-center gap-2.5 px-6 py-3.5 rounded-2xl font-medium text-sm shadow-sm transition active:scale-95 disabled:opacity-50 ${
                        isLive
                            ? 'bg-red-500 hover:bg-red-600 text-white'
                            : 'bg-blue-700 hover:bg-blue-800 text-white'
                    }`}
                >
                    {isConnectingLive ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>
                                {isLive ? 'Stopping...' : 'Connecting...'}
                            </span>
                        </>
                    ) : isLive ? (
                        <>
                            <Square className="w-4 h-4 fill-current" />
                            <span>End Live Voice</span>
                        </>
                    ) : (
                        <>
                            <Radio className="w-4 h-4" />
                            <span>Talk To Me (Live Voice)</span>
                        </>
                    )}
                </button>
            </div>

            <form
                onSubmit={handleTest}
                className="flex items-center gap-2 pt-2 border-t border-slate-100"
            >
                <input
                    type="text"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Ask a first aid question..."
                    disabled={loading || isLive}
                    className="flex-1 bg-slate-100 text-slate-800 placeholder-slate-400 text-sm rounded-full px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-700 disabled:opacity-60"
                />
                <button
                    type="submit"
                    disabled={loading || isLive || !prompt.trim()}
                    aria-label="Send Prompt"
                    className="p-3 rounded-full bg-blue-700 hover:bg-blue-800 active:scale-95 text-white disabled:bg-slate-200 disabled:text-slate-400 transition"
                >
                    <Send className="w-4 h-4" />
                </button>
            </form>
        </div>
    );
}