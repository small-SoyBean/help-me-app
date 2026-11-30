import { useState } from "react";
import { BottomBar } from "./components/BottomBar.tsx";
import Body from "./components/Body.tsx";
import Voice from "./components/Voice.tsx";
import Camera from "./components/Camera.tsx";
import { TopBar } from "./components/TopBar.tsx";
import { UserInfo } from "./components/UserInfo.tsx";
import { InstructionsModal } from "./components/InstructionsModal.tsx";
import type { InferenceSource, MedicalGuideResult } from "./lib/firebase.ts";
import {
    type CommonInjuryRecord,
    buildLocalDbGuideResponse,
} from "./lib/localInjuryDb.ts";
import type { MedicalGuideResponse } from "./lib/promptGenerator.ts";

export type Tabs = "body" | "voice" | "camera" | "user";

export function App() {
    const [activeTab, setActiveTab] = useState<Tabs>("body");
    const [hasLoadedGodot, setHasLoadedGodot] = useState(activeTab === "body");
    const [hasLoadedTextAI, setHasLoadedTextAI] = useState(activeTab === "voice");

    const [latestGuide, setLatestGuide] = useState<MedicalGuideResponse | null>(
        null
    );
    const [guideSource, setGuideSource] = useState<InferenceSource | null>(null);
    const [guideMode, setGuideMode] = useState<string | null>(null);
    const [isInstructionsOpen, setIsInstructionsOpen] = useState(false);

    const handleSelectTab = (tab: Tabs) => {
        if (tab === "body") {
            setHasLoadedGodot(true);
        } else if (tab === "voice") {
            setHasLoadedTextAI(true);
        }
        setActiveTab(tab);
    };

    const handleGuideGenerated = (result: MedicalGuideResult, mode: string) => {
        setLatestGuide(result.guide);
        setGuideSource(result.source);
        setGuideMode(mode);
        setIsInstructionsOpen(true);
    };

    const handleSelectQuickInjury = (record: CommonInjuryRecord) => {
        const guide = buildLocalDbGuideResponse({ injuryType: record.id });
        setLatestGuide(guide);
        setGuideSource("local_db");
        setGuideMode("Offline Reference");
    };

    return (
        <div className="flex flex-col h-dvh overflow-hidden">
            <title>HelpMe - Medical Guide</title>
            <TopBar
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                hasInstructions={latestGuide !== null}
                onOpenInstructions={() => setIsInstructionsOpen(true)}
            />
            <main className="flex-1 overflow-hidden">
                {hasLoadedGodot && (
                    <div className={activeTab === "body" ? "h-full block" : "hidden"}>
                        <Body
                            onGuideGenerated={(res) =>
                                handleGuideGenerated(res, "Body Map")
                            }
                            onOpenInstructions={() =>
                                setIsInstructionsOpen(true)
                            }
                        />
                    </div>
                )}
                {hasLoadedTextAI && (
                    <div className={activeTab === "voice" ? "h-full block" : "hidden"}>
                        <Voice
                            onGuideGenerated={(res) =>
                                handleGuideGenerated(res, "Talk / Text")
                            }
                            onOpenInstructions={() =>
                                setIsInstructionsOpen(true)
                            }
                        />
                    </div>
                )}
                <div className={activeTab === "user" ? "h-full block" : "hidden"}>
                    <UserInfo />
                </div>
                {activeTab === "camera" && (
                    <div className="h-full overflow-y-auto">
                        <Camera
                            onGuideGenerated={(res) =>
                                handleGuideGenerated(res, "Camera")
                            }
                            onOpenInstructions={() =>
                                setIsInstructionsOpen(true)
                            }
                        />
                    </div>
                )}
            </main>
            <BottomBar activeTab={activeTab} onSelectTab={handleSelectTab} />
            <InstructionsModal
                isOpen={isInstructionsOpen}
                onClose={() => setIsInstructionsOpen(false)}
                guide={latestGuide}
                source={guideSource}
                diagnosisMode={guideMode}
                onSelectQuickInjury={handleSelectQuickInjury}
            />
        </div>
    );
}
