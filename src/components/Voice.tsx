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
        <div className="w-full h-full bg-white">
            <TestComponent
                onGuideGenerated={onGuideGenerated}
                onOpenInstructions={onOpenInstructions}
            />
        </div>
    );
}
