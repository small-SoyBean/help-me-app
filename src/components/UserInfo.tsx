import { useState, type FormEvent } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
    addUserInfoCondition,
    getUserInfoAge,
    getUserInfoCondition,
    getUserInfoHeight,
    getUserInfoName,
    getUserInfoSex,
    getUserInfoWeight,
    removeUserInfoCondition,
    setUserInfoAge,
    setUserInfoHeight,
    setUserInfoName,
    setUserInfoSex,
    setUserInfoWeight,
} from "../lib/promptGenerator.ts";

const COMMON_CONDITIONS = [
    "Blood thinners",
    "Diabetes",
    "Asthma",
    "Severe allergies",
];

export function UserInfo() {
    const [name, setName] = useState(() => getUserInfoName());
    const [age, setAge] = useState(() => {
        const val = getUserInfoAge();
        return val > 0 ? String(val) : "";
    });
    const [sexMale, setSexMale] = useState(() => getUserInfoSex());
    const [weight, setWeight] = useState(() => {
        const val = getUserInfoWeight();
        return val > 0 ? String(val) : "";
    });
    const [height, setHeight] = useState(() => {
        const val = getUserInfoHeight();
        return val > 0 ? String(val) : "";
    });
    const [conditions, setConditions] = useState<string[]>(() => [
        ...getUserInfoCondition(),
    ]);
    const [conditionInput, setConditionInput] = useState("");
    const [savedNotice, setSavedNotice] = useState("");

    const handleSave = (e: FormEvent) => {
        e.preventDefault();
        setUserInfoName(name);
        setUserInfoAge(age ? Math.max(0, Number(age) || 0) : 0);
        setUserInfoSex(sexMale);
        setUserInfoWeight(weight ? Math.max(0, Number(weight) || 0) : 0);
        setUserInfoHeight(height ? Math.max(0, Number(height) || 0) : 0);
        setName(getUserInfoName());
        setSavedNotice("Saved");
    };

    const handleAddCondition = (value: string) => {
        if (!value.trim()) return;
        addUserInfoCondition(value);
        setConditions([...getUserInfoCondition()]);
        setConditionInput("");
        setSavedNotice("");
    };

    const handleRemoveCondition = (value: string) => {
        removeUserInfoCondition(value);
        setConditions([...getUserInfoCondition()]);
        setSavedNotice("");
    };

    const handleClear = () => {
        setUserInfoName("");
        setUserInfoAge(0);
        setUserInfoSex(true);
        setUserInfoWeight(0);
        setUserInfoHeight(0);
        for (const item of [...getUserInfoCondition()]) {
            removeUserInfoCondition(item);
        }
        setName("");
        setAge("");
        setSexMale(true);
        setWeight("");
        setHeight("");
        setConditions([]);
        setConditionInput("");
        setSavedNotice("Cleared");
    };

    return (
        <div className="w-full h-full overflow-y-auto bg-slate-100 p-4">
            <form
                onSubmit={handleSave}
                className="mx-auto flex w-full max-w-md flex-col gap-4 rounded-xl border border-slate-300 bg-white p-5 shadow-sm text-slate-900"
            >
                <div>
                    <h1 className="text-lg font-bold">Medical Profile</h1>
                    <p className="mt-0.5 text-xs text-slate-600">
                        Stored on this device only to tailor first-aid safety cautions.
                    </p>
                </div>

                <label className="flex flex-col gap-1 text-sm font-medium">
                    <span>Name</span>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => {
                            setName(e.target.value);
                            setSavedNotice("");
                        }}
                        maxLength={80}
                        placeholder="Optional"
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                </label>

                <div className="grid grid-cols-2 gap-3">
                    <label className="flex flex-col gap-1 text-sm font-medium">
                        <span>Age (years)</span>
                        <input
                            type="number"
                            min={0}
                            max={130}
                            value={age}
                            onChange={(e) => {
                                setAge(e.target.value);
                                setSavedNotice("");
                            }}
                            placeholder="e.g. 25"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                    </label>

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        <span>Biological Sex</span>
                        <select
                            value={sexMale ? "male" : "female"}
                            onChange={(e) => {
                                setSexMale(e.target.value === "male");
                                setSavedNotice("");
                            }}
                            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                            <option value="male">Male</option>
                            <option value="female">Female</option>
                        </select>
                    </label>

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        <span>Weight (kg)</span>
                        <input
                            type="number"
                            min={0}
                            max={500}
                            value={weight}
                            onChange={(e) => {
                                setWeight(e.target.value);
                                setSavedNotice("");
                            }}
                            placeholder="e.g. 70"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                    </label>

                    <label className="flex flex-col gap-1 text-sm font-medium">
                        <span>Height (cm)</span>
                        <input
                            type="number"
                            min={0}
                            max={300}
                            value={height}
                            onChange={(e) => {
                                setHeight(e.target.value);
                                setSavedNotice("");
                            }}
                            placeholder="e.g. 175"
                            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                    </label>
                </div>

                <div className="flex flex-col gap-2 border-t border-slate-200 pt-3">
                    <span className="text-sm font-medium">
                        Conditions &amp; Allergies
                    </span>

                    <div className="flex flex-wrap gap-1.5">
                        {COMMON_CONDITIONS.map((item) => (
                            <button
                                key={item}
                                type="button"
                                onClick={() => handleAddCondition(item)}
                                className="rounded-full border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:bg-slate-100"
                            >
                                + {item}
                            </button>
                        ))}
                    </div>

                    <div className="flex gap-2">
                        <input
                            type="text"
                            value={conditionInput}
                            onChange={(e) => setConditionInput(e.target.value)}
                            maxLength={100}
                            placeholder="Add condition or allergy"
                            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                        <button
                            type="button"
                            onClick={() => handleAddCondition(conditionInput)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-200"
                        >
                            <Plus className="h-4 w-4" />
                            Add
                        </button>
                    </div>

                    {conditions.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {conditions.map((item) => (
                                <span
                                    key={item}
                                    className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-950"
                                >
                                    {item}
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveCondition(item)}
                                        aria-label={`Remove ${item}`}
                                        className="rounded-full p-0.5 hover:bg-blue-200"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                {savedNotice && (
                    <p
                        role="status"
                        className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900"
                    >
                        {savedNotice}
                    </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                        type="button"
                        onClick={handleClear}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm font-semibold text-red-900 hover:bg-red-100"
                    >
                        <Trash2 className="h-4 w-4" />
                        Clear
                    </button>

                    <button
                        type="submit"
                        className="rounded-lg border-2 border-blue-950 bg-blue-700 px-5 py-2 text-sm font-bold text-white hover:bg-blue-800"
                    >
                        Save Profile
                    </button>
                </div>
            </form>
        </div>
    );
}
