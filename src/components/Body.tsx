// components/Body.tsx
import { useState } from "react";
import { GodotViewer } from "./GodotViewer.tsx";
import InjurySelector from "./InjurySelector.tsx";
import {
    type BodyPartId,
    type InjuryType,
    isValidBodyPart,
    getInjuriesForBodyPart,
} from "../lib/firstAidReference.ts";
import { generateMedicalGuide } from "../lib/firebase.ts";
import { type MedicalGuideResponse } from "../lib/promptGenerator.ts";

export default function Body() {
    const [selectedPart, setSelectedPart] = useState<BodyPartId | null>(null);
    const [selectedInjury, setSelectedInjury] = useState<InjuryType | null>(null);
    const [llmOutput, setLlmOutput] = useState<MedicalGuideResponse | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);

    const handlePartSelected = (rawPart: string) => {
        const normalized = rawPart
            .toLowerCase()
            .trim()
            .replace(/\s+/g, "_")
            .replace(/_crop$/, "");

        if (isValidBodyPart(normalized)) {
            setSelectedPart(normalized);
            setSelectedInjury(null);
            setLlmOutput(null);
        } else {
            console.warn(`Unknown body part from Godot: "${rawPart}"`);
        }
    };

    const availableInjuries = selectedPart ? getInjuriesForBodyPart(selectedPart) : [];

    const handleSelectInjury = async (injury: InjuryType) => {
        if (!selectedPart) return;

        setSelectedInjury(injury);
        setIsLoading(true);
        setLlmOutput(null);

        try {
            const response = await generateMedicalGuide({
                bodyPart: selectedPart,
                injuryType: injury,
            });
            console.log("LLM MedicalGuideResponse:", response);
            setLlmOutput(response);
        } catch (error) {
            console.error("Error calling Firebase LLM:", error);
        } finally {
            setIsLoading(false);
        }
    };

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
                    availableInjuries={availableInjuries}
                    selectedInjury={selectedInjury}
                    onSelect={handleSelectInjury}
                />

                {isLoading && (
                    <p className="text-sm text-slate-500 animate-pulse">
                        Generating first-aid steps...
                    </p>
                )}

                {llmOutput && (
                    <pre className="p-3 bg-slate-50 rounded-xl text-xs overflow-auto max-h-96 whitespace-pre-wrap">
          {JSON.stringify(llmOutput, null, 2)}
        </pre>
                )}
            </div>
        </div>
    );
}