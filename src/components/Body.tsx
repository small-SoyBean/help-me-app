// components/Body.tsx
import { useState } from "react";
import { ClipboardList } from "lucide-react";
import { GodotViewer } from "./GodotViewer.tsx";
import InjurySelector from "./InjurySelector.tsx";
import {
    type BodyPartId,
    type InjuryType,
    getInjuriesForBodyPart,
    getSubpartsForBodyPart,
    normalizeBodyPartId,
} from "../lib/firstAidReference.ts";
import {
    generateMedicalGuide,
    type MedicalGuideResult,
} from "../lib/firebase.ts";

interface BodyProps {
    onGuideGenerated?: (result: MedicalGuideResult) => void;
    onOpenInstructions?: () => void;
}

export default function Body({
                                 onGuideGenerated,
                                 onOpenInstructions,
                             }: BodyProps) {
    const [selectedPart, setSelectedPart] = useState<BodyPartId | null>(null);
    const [selectedInjury, setSelectedInjury] = useState<InjuryType | null>(null);
    const [latestResult, setLatestResult] = useState<MedicalGuideResult | null>(
        null
    );
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [errorMessage, setErrorMessage] = useState<string | null>(null);

    const handleSelectPartId = (partId: BodyPartId) => {
        setSelectedPart(partId);
        setSelectedInjury(null);
        setLatestResult(null);
        setErrorMessage(null);
    };

    const handlePartSelected = (rawPart: string) => {
        const normalized = normalizeBodyPartId(rawPart);
        if (normalized) {
            handleSelectPartId(normalized);
        } else {
            console.warn(`Unknown body part from Godot: "${rawPart}"`);
        }
    };

    const availableInjuries = selectedPart
        ? getInjuriesForBodyPart(selectedPart)
        : [];
    const subparts = selectedPart ? getSubpartsForBodyPart(selectedPart) : [];

    const handleSelectInjury = async (injury: InjuryType) => {
        if (!selectedPart || isLoading) return;

        setSelectedInjury(injury);
        setIsLoading(true);
        setLatestResult(null);
        setErrorMessage(null);

        try {
            const result = await generateMedicalGuide({
                bodyPart: selectedPart,
                injuryType: injury,
            });
            setLatestResult(result);
            onGuideGenerated?.(result);
        } catch (error) {
            console.error("Error generating medical guide:", error);
            setErrorMessage(
                "Unable to generate instructions right now. Tap Instructions at the top for offline first-aid references."
            );
        } finally {
            setIsLoading(false);
        }
    };

    const steps = latestResult?.guide?.steps ?? [];

    return (
        <div className="flex flex-col w-full h-full overflow-y-auto px-5 py-4 gap-5 bg-white">
            {/* Top Section: Interactive Body Map */}
            <div className="w-full max-w-md mx-auto flex flex-col items-center">
                <span className="text-xs font-semibold uppercase tracking-widest text-slate-400 mb-1">
                    Interactive Body Map
                </span>
                <GodotViewer onSelectPart={handlePartSelected} />
            </div>

            {/* Subtle Divider + Bottom Controls */}
            <div className="w-full max-w-md mx-auto pt-4 border-t border-slate-100 flex flex-col gap-4 pb-6">
                <InjurySelector
                    selectedPart={selectedPart}
                    subparts={subparts}
                    onSelectPart={handleSelectPartId}
                    availableInjuries={availableInjuries}
                    selectedInjury={selectedInjury}
                    onSelect={handleSelectInjury}
                />

                {isLoading && (
                    <p className="text-sm text-slate-500 animate-pulse">
                        Generating simple first-aid instructions...
                    </p>
                )}

                {errorMessage && (
                    <p
                        role="alert"
                        className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900"
                    >
                        {errorMessage}
                    </p>
                )}

                {latestResult && (
                    <div className="flex flex-col gap-3 rounded-xl border border-blue-200 bg-blue-50 p-3.5">
                        <div className="flex items-center justify-between gap-3">
                            <div className="text-sm text-blue-950">
                                <p className="font-bold">Simple instructions ready</p>
                                <p className="text-xs text-blue-800">
                                    {steps.length} step(s) prepared
                                    {latestResult.source !== "online"
                                        ? " (offline fallback)"
                                        : ""}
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

                        {/* Inline step preview so instructions are immediately visible */}
                        {steps.length > 0 && (
                            <ol className="list-decimal list-inside space-y-1.5 pt-2 border-t border-blue-200/70 text-xs text-blue-950">
                                {steps.map((step, index) => (
                                    <li key={index} className="leading-relaxed">
                                        {typeof step === "string"
                                            ? step
                                            : (step as { instruction?: string; text?: string })
                                                .instruction ??
                                            (step as { text?: string }).text ??
                                            JSON.stringify(step)}
                                    </li>
                                ))}
                            </ol>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}