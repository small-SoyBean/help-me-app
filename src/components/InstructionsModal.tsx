import { useEffect, useState } from "react";
import { BookOpen, ClipboardList, Search, X } from "lucide-react";
import type { InferenceSource } from "../lib/firebase.ts";
import {
    COMMON_INJURY_DB,
    type CommonInjuryRecord,
} from "../lib/localInjuryDb.ts";
import type { MedicalGuideResponse } from "../lib/promptGenerator.ts";
import { stopSpeaking } from "../lib/tts.ts";
import { MedicalGuideCard } from "./MedicalGuideCard.tsx";

interface InstructionsModalProps {
    isOpen: boolean;
    onClose: () => void;
    guide: MedicalGuideResponse | null;
    source: InferenceSource | null;
    diagnosisMode: string | null;
    onSelectQuickInjury: (record: CommonInjuryRecord) => void;
}

export function InstructionsModal({
    isOpen,
    onClose,
    guide,
    source,
    diagnosisMode,
    onSelectQuickInjury,
}: InstructionsModalProps) {
    const [search, setSearch] = useState("");
    const [browsingCatalog, setBrowsingCatalog] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                stopSpeaking();
                onClose();
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) {
        return null;
    }

    const handleClose = () => {
        stopSpeaking();
        setBrowsingCatalog(false);
        onClose();
    };

    const query = search.trim().toLowerCase();
    const filteredInjuries = COMMON_INJURY_DB.filter((record) => {
        if (!query) return true;
        return (
            record.title.toLowerCase().includes(query) ||
            record.keywords.some((kw) => kw.toLowerCase().includes(query))
        );
    });

    const showCatalog = !guide || browsingCatalog;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="instructions-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-6"
            onClick={handleClose}
        >
            <div
                className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-300 bg-slate-100 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <header className="flex items-center justify-between gap-3 border-b border-slate-300 bg-white px-4 py-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <ClipboardList className="h-5 w-5 shrink-0 text-blue-700" />
                        <div className="min-w-0">
                            <h2
                                id="instructions-modal-title"
                                className="text-base sm:text-lg font-bold text-slate-900 truncate"
                            >
                                First-Aid Instructions
                            </h2>
                            <p className="text-xs text-slate-600 truncate">
                                {guide && !browsingCatalog
                                    ? "Formatted step-by-step guidance"
                                    : "Offline common injury quick-reference"}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {guide && (
                            <button
                                type="button"
                                onClick={() => setBrowsingCatalog((prev) => !prev)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-200"
                            >
                                <BookOpen className="h-3.5 w-3.5" />
                                {browsingCatalog
                                    ? "Back to Guide"
                                    : "Common Injuries"}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleClose}
                            aria-label="Close instructions popup"
                            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4">
                    {showCatalog ? (
                        <div className="flex flex-col gap-3">
                            {!guide && (
                                <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-sm text-blue-950">
                                    No diagnosis instructions have been generated yet. Run a check in{" "}
                                    <strong>Body</strong>, <strong>Talk</strong>, or{" "}
                                    <strong>Camera</strong>, or pick any common injury below for instant offline first-aid steps.
                                </div>
                            )}

                            <div className="relative">
                                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <input
                                    type="search"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Search common injuries (e.g., burn, nosebleed, choking, sprain)..."
                                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {filteredInjuries.map((record) => (
                                    <button
                                        key={record.id}
                                        type="button"
                                        onClick={() => {
                                            onSelectQuickInjury(record);
                                            setBrowsingCatalog(false);
                                        }}
                                        className="flex flex-col items-start gap-1 rounded-xl border border-slate-300 bg-white p-3 text-left hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
                                    >
                                        <div className="flex w-full items-center justify-between gap-2">
                                            <span className="text-sm font-bold text-slate-900">
                                                {record.title}
                                            </span>
                                            <span
                                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                                    record.urgencyLevel === "emergency"
                                                        ? "bg-red-100 text-red-900"
                                                        : record.urgencyLevel === "urgent"
                                                          ? "bg-amber-100 text-amber-900"
                                                          : "bg-emerald-100 text-emerald-900"
                                                }`}
                                            >
                                                {record.urgencyLevel.replace("_", " ")}
                                            </span>
                                        </div>
                                        <span className="text-xs text-slate-600 line-clamp-1">
                                            {record.steps[0]?.instruction}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <MedicalGuideCard
                            guide={guide}
                            source={source ?? undefined}
                            diagnosisMode={diagnosisMode ?? undefined}
                        />
                    )}
                </div>
            </div>
        </div>
    );
}
