import {
    type BodyPartId,
    type InjuryType,
    INJURY_LABELS,
} from "../lib/firstAidReference";

interface Props {
    selectedPart: BodyPartId | null;
    availableInjuries: InjuryType[];
    selectedInjury: InjuryType | null;
    onSelect: (injury: InjuryType) => void;
}

export default function InjurySelector({
                                           selectedPart,
                                           availableInjuries,
                                           selectedInjury,
                                           onSelect,
                                       }: Props) {
    if (!selectedPart) {
        return (
            <div className="p-6 bg-blue-700 rounded-lg border border-blue-950">
                <p className="text-white">
                    Click a body part on the model to select an injury type.
                </p>
            </div>
        );
    }

    return (
        <div className="p-6 bg-blue-700 rounded-lg border border-blue-950">
            <h2 className="text-xl font-bold mb-1 text-white">Select Injury Type</h2>
            <p className="text-sm text-blue-200 mb-4 capitalize">
                Area: {selectedPart.replace("_", " ")}
            </p>

            <div className="flex flex-wrap gap-2">
                {availableInjuries.map((injury) => (
                    <button
                        key={injury}
                        onClick={() => onSelect(injury)}
                        className={`px-4 py-2 rounded-lg border border-blue-950 text-white cursor-pointer ${
                            selectedInjury === injury ? "bg-blue-500 font-bold" : "bg-blue-600 hover:bg-blue-500/80"
                        }`}
                    >
                        {INJURY_LABELS[injury]}
                    </button>
                ))}
            </div>
        </div>
    );
}