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
        <div className="flex flex-row w-full h-full justify-center items-center gap-6 p-6 bg-gray-200">
            <GodotViewer onSelectPart={handlePartSelected} />

            <div className="flex flex-col gap-4 max-w-xl">
                <InjurySelector
                    selectedPart={selectedPart}
                    availableInjuries={availableInjuries}
                    selectedInjury={selectedInjury}
                    onSelect={handleSelectInjury}
                />

                {isLoading && <p className="text-gray-700">Sending to LLM...</p>}

                {llmOutput && (
                    <pre className="p-4 bg-white rounded-lg border border-gray-300 text-xs overflow-auto max-h-96 whitespace-pre-wrap">
            {JSON.stringify(llmOutput, null, 2)}
          </pre>
                )}
            </div>
        </div>
    );
}