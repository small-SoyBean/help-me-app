import { useState } from "react";
import { ClipboardList } from "lucide-react";
import {
    generateMedicalGuide,
    type MedicalGuideResult,
    stopTalkToMe,
    talkToMe,
} from "../lib/firebase.ts";
import { speakText } from "../lib/tts.ts";

interface PromptTestProps {
    onGuideGenerated?: (result: MedicalGuideResult) => void;
    onOpenInstructions?: () => void;
}

export default function PromptTest({
    onGuideGenerated,
    onOpenInstructions,
}: PromptTestProps) {
    const [prompt, setPrompt] = useState("");
    const [latestResult, setLatestResult] = useState<MedicalGuideResult | null>(
        null
    );
    const [loading, setLoading] = useState(false);
    const [liveActive, setLiveActive] = useState(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleTest = async () => {
        if (!prompt.trim()) return;
        setLoading(true);
        setErrorMessage(null);

        try {
            const result = await generateMedicalGuide(prompt);
            setLatestResult(result);
            onGuideGenerated?.(result);
        } catch (error) {
            console.error(error);
            setErrorMessage(
                "Error generating instructions. Tap Instructions at the top for offline first-aid references."
            );
        } finally {
            setLoading(false);
        }
    };

    const handleSpeak = async () => {
        if (!latestResult) return;
        const spokenSummary = [
            latestResult.guide.emergencyBanner,
            latestResult.guide.calmingReassurance,
            ...latestResult.guide.steps.map(
                (step) =>
                    `Step ${step.stepNumber}: ${step.spokenText || step.instruction}`
            ),
        ]
            .filter(Boolean)
            .join(" ");

        try {
            await speakText(spokenSummary);
        } catch (error) {
            console.error(error);
            setErrorMessage("Unable to play audio instructions.");
        }
    };

    const handleToggleLiveVoice = async () => {
        setErrorMessage(null);
        try {
            if (liveActive) {
                await stopTalkToMe();
                setLiveActive(false);
            } else {
                await talkToMe();
                setLiveActive(true);
            }
        } catch (error) {
            console.error(error);
            setLiveActive(false);
            setErrorMessage(
                "Live voice requires an active internet connection and microphone permission."
            );
        }
    };

    return (
        <div className="flex flex-col gap-4 p-6 m-4 bg-white rounded-lg shadow-md justify-center w-full max-w-md">
            <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe symptoms or injury (e.g., kitchen burn, nosebleed, sprained ankle)..."
                className="w-full p-3 border border-gray-300 rounded-md min-h-25"
            />
            <button
                type="button"
                onClick={handleTest}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700 disabled:opacity-60"
            >
                {loading ? "Generating..." : "Get Simple Instructions"}
            </button>

            <button
                type="button"
                onClick={handleSpeak}
                disabled={loading || !latestResult}
                className="px-4 py-2 bg-blue-600 text-white rounded font-semibold hover:bg-blue-700 disabled:opacity-50"
            >
                Speak Instructions
            </button>

            <button
                type="button"
                onClick={handleToggleLiveVoice}
                disabled={loading}
                className={`px-4 py-2 text-white rounded font-semibold ${
                    liveActive
                        ? "bg-red-600 hover:bg-red-700"
                        : "bg-blue-600 hover:bg-blue-700"
                }`}
            >
                {liveActive
                    ? "Stop Live Voice"
                    : "Talk To Me (Live voice)"}
            </button>

            {errorMessage && (
                <p
                    role="alert"
                    className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-900"
                >
                    {errorMessage}
                </p>
            )}

            {latestResult && (
                <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-md flex flex-col gap-2">
                    <p className="text-sm font-semibold text-blue-950">
                        {latestResult.guide.calmingReassurance}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-blue-800">
                            {latestResult.guide.steps.length} step(s)
                            {latestResult.source !== "online"
                                ? " (offline fallback)"
                                : ""}
                        </span>
                        <button
                            type="button"
                            onClick={onOpenInstructions}
                            className="inline-flex items-center gap-1.5 rounded bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                        >
                            <ClipboardList className="h-3.5 w-3.5" />
                            View Instructions
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
