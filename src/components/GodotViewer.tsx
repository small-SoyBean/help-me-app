import { useEffect, useRef } from 'react';

interface GodotMessage {
    type: string;
    payload?: { part?: string };
}

interface GodotViewerProps {
    onSelectPart?: (part: string) => void;
}

export function GodotViewer({ onSelectPart } : GodotViewerProps) {
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Receive messages FROM Godot
    useEffect(() => {
        const handleMessage = (event: MessageEvent<GodotMessage>) => {
            if (event.origin !== window.location.origin) return;
            const { type, payload } = event.data || {};

            if (type === 'GODOT_READY') {
                console.log('Godot is ready!');
            } else if (type === 'BODY_PART_SELECTED' && payload?.part) {
                console.log('User clicked in Godot:', payload);
                onSelectPart?.(payload.part);
            }
        };

        window.addEventListener('message', handleMessage);
        return () => window.removeEventListener('message', handleMessage);
    }, [onSelectPart]);

    const handleIframeLoad = () => {
        const iframeWin = iframeRef.current?.contentWindow as
            | (Window & { console: Console })
            | null;
        if (!iframeWin) return;

        const originalIframeLog = iframeWin.console.log;
        iframeWin.console.log = (...args: unknown[]) => {
            originalIframeLog.apply(iframeWin.console, args);

            const joined = args.map(String).join(' ');
            if (joined.startsWith('clicked;')) {
                const partName = joined.replace(/^clicked;\s*/, '').trim();
                if (partName) {
                    onSelectPart?.(partName);
                }
            }
        };
    };

    // Send messages TO Godot (Was used in test messages but not being used right now
    //const sendToGodot = (data: GodotMessage) => {
        //const iframeWindow = iframeRef.current?.contentWindow as
            //| (Window & { receiveFromReact?: (json: string) => void })
            //| null;

        //if (iframeWindow?.receiveFromReact) {
            //iframeWindow.receiveFromReact(JSON.stringify(data));
        //}
    //};

    return (
        <div className="w-full bg-white flex justify-center items-center overflow-hidden">
            <iframe
                ref={iframeRef}
                src="/godot/help_me.html"
                title="Godot Interactive View"
                onLoad={handleIframeLoad}
                className="w-full h-100 border-0 block brightness-110 contrast-125"
            />
        </div>
    );
}