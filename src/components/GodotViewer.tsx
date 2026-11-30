import { useEffect, useRef } from "react";

interface GodotMessage {
    type: string;
    payload?: { part?: unknown };
}

interface GodotViewerProps {
    onSelectPart?: (part: string) => void;
}

const WRAPPED_CONSOLE_FLAG = "__helpmeConsoleWrapped";

type ConsoleWithFlag = Console & { [WRAPPED_CONSOLE_FLAG]?: boolean };

function attachConsoleListener(
    iframe: HTMLIFrameElement,
    onPartDetected: (part: string) => void
): void {
    const iframeWin = iframe.contentWindow as
        | (Window & { console: ConsoleWithFlag })
        | null;
    if (!iframeWin || iframeWin.console[WRAPPED_CONSOLE_FLAG]) return;

    const originalIframeLog = iframeWin.console.log;
    iframeWin.console.log = (...args: unknown[]) => {
        originalIframeLog.apply(iframeWin.console, args);

        const joined = args.map(String).join(" ").trim();
        const match = /^clicked[:;]\s*(.+)$/i.exec(joined);
        if (match?.[1]) {
            onPartDetected(match[1].trim());
        }
    };
    iframeWin.console[WRAPPED_CONSOLE_FLAG] = true;
}

export function GodotViewer({ onSelectPart }: GodotViewerProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const onSelectPartRef = useRef(onSelectPart);

    useEffect(() => {
        onSelectPartRef.current = onSelectPart;
    }, [onSelectPart]);

    // Receive messages FROM Godot
    useEffect(() => {
        const handleMessage = (event: MessageEvent<GodotMessage>) => {
            if (
                event.origin !== window.location.origin ||
                event.source !== iframeRef.current?.contentWindow
            ) {
                return;
            }
            const { type, payload } = event.data || {};

            if (type === "GODOT_READY") {
                console.log("Godot is ready!");
            } else if (
                type === "BODY_PART_SELECTED" &&
                typeof payload?.part === "string"
            ) {
                onSelectPartRef.current?.(payload.part);
            }
        };

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    return (
        <div className="w-full bg-white flex justify-center items-center overflow-hidden rounded-xl border border-slate-200">
            <iframe
                ref={iframeRef}
                src="/godot/help_me.html"
                title="Godot Interactive View"
                onLoad={(event) =>
                    attachConsoleListener(event.currentTarget, (part) =>
                        onSelectPartRef.current?.(part)
                    )
                }
                className="w-full h-100 border-0 block rounded-xl"
            />
        </div>
    );
}
