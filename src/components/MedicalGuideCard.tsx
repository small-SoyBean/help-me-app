import { useEffect, useState } from "react";
import { AlertTriangle, PhoneCall, ShieldAlert, Square, Volume2 } from "lucide-react";
import type { InferenceSource } from "../lib/firebase.ts";
import type { MedicalGuideResponse, UrgencyLevel } from "../lib/promptGenerator.ts";
import { speakText, stopSpeaking } from "../lib/tts.ts";

interface MedicalGuideCardProps {
    guide: MedicalGuideResponse;
    source?: InferenceSource;
    diagnosisMode?: string;
}

const URGENCY_STYLES: Record<
    UrgencyLevel,
    { label: string; badgeClass: string }
> = {
    emergency: {
        label: "EMERGENCY — Act Now",
        badgeClass: "bg-red-700 text-white border-red-900",
    },
    urgent: {
        label: "Urgent Medical Care",
        badgeClass: "bg-amber-600 text-white border-amber-800",
    },
    self_care: {
        label: "First-Aid / Self-Care",
        badgeClass: "bg-emerald-700 text-white border-emerald-900",
    },
    uncertain: {
        label: "Uncertain — Use Caution",
        badgeClass: "bg-slate-700 text-white border-slate-900",
    },
};

const SOURCE_LABELS: Record<InferenceSource, string> = {
    online: "Online AI",
    offline_ai: "Offline On-Device AI",
    local_db: "Offline Local Injury DB",
};

export function MedicalGuideCard({
    guide,
    source,
    diagnosisMode,
}: MedicalGuideCardProps) {
    const [speakingKey, setSpeakingKey] = useState<string | null>(null);
    const [ttsError, setTtsError] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            stopSpeaking();
        };
    }, []);

    const handleSpeak = async (key: string, text: string) => {
        if (speakingKey === key) {
            stopSpeaking();
            setSpeakingKey(null);
            return;
        }
        setTtsError(null);
        setSpeakingKey(key);
        try {
            await speakText(text);
        } catch (err) {
            setTtsError(
                err instanceof Error ? err.message : "Unable to play audio."
            );
        } finally {
            setSpeakingKey((prev) => (prev === key ? null : prev));
        }
    };

    const fullSpokenSummary = [
        guide.emergencyBanner,
        guide.calmingReassurance,
        ...guide.steps.map(
            (step) =>
                `Step ${step.stepNumber}: ${step.title}. ${step.spokenText || step.instruction}`
        ),
    ]
        .filter(Boolean)
        .join(" ");

    const urgencyStyle = URGENCY_STYLES[guide.urgencyLevel];
    const showCrisis988 = guide.emergencyBanner.includes("988");

    return (
        <section
            aria-label="First-aid guidance"
            className="flex flex-col gap-4 rounded-xl border border-slate-300 bg-white p-4 shadow-sm text-slate-900"
        >
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${urgencyStyle.badgeClass}`}
                    >
                        {urgencyStyle.label}
                    </span>
                    {diagnosisMode && (
                        <span className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
                            {diagnosisMode}
                        </span>
                    )}
                    {source && (
                        <span className="inline-flex items-center rounded-full border border-blue-300 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-900">
                            {SOURCE_LABELS[source]}
                        </span>
                    )}
                </div>

                <button
                    type="button"
                    onClick={() => handleSpeak("all", fullSpokenSummary)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-800 bg-blue-700 px-3 py-1.5 text-sm font-semibold text-white hover:bg-blue-800"
                >
                    {speakingKey === "all" ? (
                        <>
                            <Square className="h-4 w-4" />
                            Stop Audio
                        </>
                    ) : (
                        <>
                            <Volume2 className="h-4 w-4" />
                            Read Aloud
                        </>
                    )}
                </button>
            </div>

            {ttsError && (
                <p className="text-xs text-red-700" role="alert">
                    {ttsError}
                </p>
            )}

            {(guide.callEmergencyServices || guide.emergencyBanner) && (
                <div
                    role="alert"
                    className="flex flex-col gap-3 rounded-lg border-2 border-red-800 bg-red-50 p-4 text-red-950"
                >
                    <div className="flex items-start gap-2.5">
                        <ShieldAlert className="h-6 w-6 shrink-0 text-red-700" />
                        <p className="text-sm font-bold leading-snug">
                            {guide.emergencyBanner ||
                                "Call 911 or local emergency services immediately."}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <a
                            href="tel:911"
                            className="inline-flex items-center gap-2 rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
                        >
                            <PhoneCall className="h-4 w-4" />
                            Call 911 Now
                        </a>
                        {showCrisis988 && (
                            <a
                                href="tel:988"
                                className="inline-flex items-center gap-2 rounded-lg border border-red-800 bg-white px-4 py-2 text-sm font-bold text-red-900 hover:bg-red-100"
                            >
                                <PhoneCall className="h-4 w-4" />
                                Call or Text 988
                            </a>
                        )}
                    </div>
                </div>
            )}

            <div className="rounded-lg border border-teal-200 bg-teal-50 p-3.5 text-teal-950">
                <p className="text-sm font-medium leading-relaxed">
                    {guide.calmingReassurance}
                </p>
            </div>

            <div className="flex flex-col gap-3">
                <h3 className="text-base font-bold text-slate-900">
                    Simple Step-by-Step Instructions
                </h3>
                {guide.steps.map((step) => {
                    const stepKey = `step-${step.stepNumber}`;
                    const isSpeakingStep = speakingKey === stepKey;
                    return (
                        <div
                            key={stepKey}
                            className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <h4 className="text-sm font-bold text-slate-900">
                                    {step.stepNumber}. {step.title}
                                </h4>
                                <button
                                    type="button"
                                    onClick={() =>
                                        handleSpeak(
                                            stepKey,
                                            step.spokenText || step.instruction
                                        )
                                    }
                                    aria-label={`Listen to step ${step.stepNumber}`}
                                    className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                                >
                                    {isSpeakingStep ? (
                                        <>
                                            <Square className="h-3.5 w-3.5" />
                                            Stop
                                        </>
                                    ) : (
                                        <>
                                            <Volume2 className="h-3.5 w-3.5" />
                                            Listen
                                        </>
                                    )}
                                </button>
                            </div>
                            <p className="text-sm leading-relaxed text-slate-800">
                                {step.instruction}
                            </p>
                            {step.caution && (
                                <p className="flex items-start gap-1.5 rounded border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-medium text-amber-950">
                                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                                    <span>{step.caution}</span>
                                </p>
                            )}
                        </div>
                    );
                })}
            </div>

            {guide.doNotDo.length > 0 && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3.5">
                    <h4 className="mb-1.5 text-sm font-bold text-rose-950">
                        What NOT to Do
                    </h4>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-rose-900">
                        {guide.doNotDo.map((item, idx) => (
                            <li key={idx}>{item}</li>
                        ))}
                    </ul>
                </div>
            )}

            {guide.whenToSeekCare.length > 0 && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5">
                    <h4 className="mb-1.5 text-sm font-bold text-amber-950">
                        When to Seek Immediate Medical Care
                    </h4>
                    <ul className="list-disc space-y-1 pl-5 text-sm text-amber-950">
                        {guide.whenToSeekCare.map((item, idx) => (
                            <li key={idx}>{item}</li>
                        ))}
                    </ul>
                </div>
            )}

            <footer className="border-t border-slate-200 pt-3 text-xs text-slate-600 space-y-1">
                <p>
                    <span className="font-semibold text-slate-700">Basis:</span>{" "}
                    {guide.sourceBasis}
                </p>
                <p>{guide.disclaimer}</p>
            </footer>
        </section>
    );
}
