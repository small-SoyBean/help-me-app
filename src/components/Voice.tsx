import type { MedicalGuideResult } from "../lib/firebase.ts";
import TestComponent from "./TestComponent.tsx";

interface VoiceProps {
    onGuideGenerated?: (result: MedicalGuideResult) => void;
    onOpenInstructions?: () => void;
}

export default function Voice({
    onGuideGenerated,
    onOpenInstructions,
}: VoiceProps) {
    return (
        <div className="flex flex-row w-full h-full justify-center items-center overflow-y-auto bg-gray-200">
            <TestComponent
                onGuideGenerated={onGuideGenerated}
                onOpenInstructions={onOpenInstructions}
            />
        </div>
    );
}
