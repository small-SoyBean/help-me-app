import { ClipboardList } from "lucide-react";
import { TopBarButtons } from "./TopBarButtons.tsx";
import type { Tabs } from "../App.tsx";

interface TopBarProps {
    activeTab: Tabs;
    onSelectTab: (tab: Tabs) => void;
    hasInstructions: boolean;
    onOpenInstructions: () => void;
}

export function TopBar({
    activeTab,
    onSelectTab,
    hasInstructions,
    onOpenInstructions,
}: TopBarProps) {
    return (
        <nav className="shrink-0 bg-slate-300 flex flex-wrap items-center justify-between gap-2 p-3 text-white">
            <div>
                <p className="flex font-bold text-red-500 justify-center text-center items-center text-3xl sm:text-4xl leading-none">
                    HelpMe
                </p>
                <p className="text-red-600 flex font-light items-end text-left text-xs sm:text-sm">
                    Medical Guide
                </p>
            </div>

            <div className="flex items-center gap-2">
                <button
                    type="button"
                    onClick={onOpenInstructions}
                    className="relative rounded-lg px-3 sm:px-4 py-2 flex items-center gap-2 border-2 text-base sm:text-lg bg-white active:bg-blue-300 text-slate-900 border-slate-400 font-medium hover:bg-slate-50 cursor-pointer"
                >
                    <ClipboardList className="h-5 w-5 text-blue-700 shrink-0" />
                    <span>instructions</span>
                    {hasInstructions && (
                        <span
                            aria-label="Instructions ready"
                            className="h-2.5 w-2.5 rounded-full bg-red-600"
                        />
                    )}
                </button>

                <TopBarButtons
                    activeTab={activeTab}
                    onSelectTab={onSelectTab}
                    thisTab="user"
                />
            </div>
        </nav>
    );
}
