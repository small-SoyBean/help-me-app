import {
    type BodyPartId,
    type InjuryType,
    INJURY_LABELS,
    getBodyPartLabel,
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
            <p className="text-sm font-medium text-slate-400 text-center py-4">
                Tap a body part on the model above to select an injury type
            </p>
        );
    }

    return (
        <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-800">Select Injury Type</h2>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-red-500 text-white">
                    {getBodyPartLabel(selectedPart)}
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                {availableInjuries.map((injury) => {
                    const isSelected = selectedInjury === injury;
                    return (
                        <button
                            key={injury}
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