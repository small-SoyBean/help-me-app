import {
    type BodyPartId,
    type InjuryType,
    INJURY_LABELS,
    getBodyPartLabel,
} from "../lib/firstAidReference.ts";

interface Props {
    selectedPart: BodyPartId | null;
    subparts?: BodyPartId[];
    onSelectPart?: (part: BodyPartId) => void;
    availableInjuries: InjuryType[];
    selectedInjury: InjuryType | null;
    onSelect: (injury: InjuryType) => void;
}

export default function InjurySelector({
    selectedPart,
    subparts = [],
    onSelectPart,
    availableInjuries,
    selectedInjury,
    onSelect,
}: Props) {
    if (!selectedPart) {
        return (
            <p className="text-sm font-medium text-slate-400 text-center py-4">
                Tap a body part on the model above to select an injury type
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-slate-800">
                    Select Injury Type
                </h2>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-red-500 text-white">
                    {getBodyPartLabel(selectedPart)}
                </span>
            </div>

            {subparts.length > 0 && onSelectPart && (
                <div className="flex flex-wrap gap-1.5">
                    {subparts.map((part) => {
                        const isActivePart = selectedPart === part;
                        return (
                            <button
                                key={part}
                                type="button"
                                onClick={() => onSelectPart(part)}
                                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                                    isActivePart
                                        ? "bg-blue-600 text-white"
                                        : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                                }`}
                            >
                                {getBodyPartLabel(part)}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
                {availableInjuries.map((injury) => {
                    const isSelected = selectedInjury === injury;
                    return (
                        <button
                            key={injury}
                            type="button"
                            onClick={() => onSelect(injury)}
                            className={`px-3.5 py-3 rounded-2xl text-sm font-medium text-center transition cursor-pointer ${
                                isSelected
                                    ? "bg-red-500 text-white"
                                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/70"
                            }`}
                        >
                            {INJURY_LABELS[injury]}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
