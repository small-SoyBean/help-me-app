import { useState, useEffect, useRef } from "react";
import { ClipboardList } from "lucide-react";
import {
    checkIsOnline,
    generateMedicalGuideFromImage,
    type MedicalGuideResult,
} from "../lib/firebase.ts";

interface CameraProps {
    onGuideGenerated?: (result: MedicalGuideResult) => void;
    onOpenInstructions?: () => void;
}

// Camera controller: streams video feed from device camera and assesses injuries
export default function Camera({
    onGuideGenerated,
    onOpenInstructions,
}: CameraProps) {
    const [isOnline, setIsOnline] = useState(checkIsOnline);
    const [latestResult, setLatestResult] = useState<MedicalGuideResult | null>(
        null
    );
    const [statusMessage, setStatusMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

    // Refs for the live camera feed and invisible capture canvas
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

    // Track network status
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener("online", handleOnline);
        window.addEventListener("offline", handleOffline);

        return () => {
            window.removeEventListener("online", handleOnline);
            window.removeEventListener("offline", handleOffline);
        };
    }, []);

    // Starts/stops the camera only when online
    useEffect(() => {
        let cancelled = false;

        const stopCamera = () => {
            streamRef.current?.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
            if (videoRef.current) videoRef.current.srcObject = null;
        };

        if (!isOnline) {
            stopCamera();
            return;
        }

        // Retry a few times on NotReadableError, since the camera
        // is sometimes still being released by the previous stream
        const openStream = async (
            constraints: MediaStreamConstraints
        ): Promise<MediaStream> => {
            const maxAttempts = 3;
            for (let attempt = 1; ; attempt++) {
                try {
                    return await navigator.mediaDevices.getUserMedia(
                        constraints
                    );
                } catch (err) {
                    const name = err instanceof DOMException ? err.name : "";
                    if (
                        name === "NotReadableError" &&
                        attempt < maxAttempts &&
                        !cancelled
                    ) {
                        await new Promise((resolve) =>
                            setTimeout(resolve, 300 * attempt)
                        );
                        if (cancelled) throw err;
                        continue;
                    }
                    throw err;
                }
            }
        };

        const startCamera = async () => {
            try {
                const constraints: MediaStreamConstraints = activeDeviceId
                    ? { video: { deviceId: { exact: activeDeviceId } } }
                    : { video: { facingMode: "environment" } };

                const stream = await openStream(constraints);

                // Effect was cleaned up while waiting: release and bail
                if (cancelled) {
                    stream.getTracks().forEach((track) => track.stop());
                    return;
                }

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(() => {}); // ignore AbortError
                }

                setStatusMessage("");
                setIsPaused(false);

                const devices = await navigator.mediaDevices.enumerateDevices();
                if (!cancelled) {
                    setVideoDevices(
                        devices.filter((d) => d.kind === "videoinput")
                    );
                }
            } catch (error) {
                if (cancelled) return;
                const err = error as { name?: string; message?: string };
                const name = err?.name ?? "Unknown";
                console.error("Error accessing camera:", name, err?.message, error);

                if (name === "NotReadableError") {
                    setStatusMessage(
                        "The camera is in use by another app or tab. Close anything else using it and try again."
                    );
                } else if (name === "NotAllowedError") {
                    setStatusMessage(
                        "Camera permission was denied. Please allow access in your browser settings."
                    );
                } else if (
                    name === "NotFoundError" ||
                    name === "OverconstrainedError"
                ) {
                    setStatusMessage("No matching camera was found.");
                } else {
                    setStatusMessage(
                        `Error accessing the camera (${name}: ${err?.message ?? "no details"}).`
                    );
                }
            }
        };

        void startCamera();

        return () => {
            cancelled = true;
            stopCamera();
        };
    }, [isOnline, activeDeviceId]);

    const handleTakeAndSendPhoto = async () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");

        if (!context) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        video.pause();
        setIsPaused(true);

        // Convert the canvas drawing into a JPEG Blob
        canvas.toBlob(
            async (blob) => {
                if (!blob) {
                    setStatusMessage("Failed to capture image.");
                    return;
                }

                setLoading(true);
                setStatusMessage("");
                setLatestResult(null);

                try {
                    const result = await generateMedicalGuideFromImage(blob);
                    setLatestResult(result);
                    onGuideGenerated?.(result);
                } catch (error) {
                    console.error("Error analyzing image:", error);
                    setStatusMessage(
                        "Error generating response. Tap Instructions at the top for offline first-aid references."
                    );
                } finally {
                    setLoading(false);
                }
            },
            "image/jpeg",
            0.8
        );
    };

    const handleSwapCamera = () => {
        if (videoDevices.length < 2) return;

        let currentId = activeDeviceId;
        if (!currentId && streamRef.current) {
            currentId =
                streamRef.current.getVideoTracks()[0]?.getSettings().deviceId ??
                null;
        }

        const currentIndex = videoDevices.findIndex(
            (d) => d.deviceId === currentId
        );
        const nextIndex = (currentIndex + 1) % videoDevices.length;

        setActiveDeviceId(videoDevices[nextIndex].deviceId);
        setStatusMessage("");
    };

    // Helper function to resume camera feed
    const handleResumeCamera = () => {
        if (videoRef.current) {
            void videoRef.current.play().catch(() => {});
            setIsPaused(false);
            setStatusMessage("");
        }
    };

    if (!isOnline) {
        return (
            <div className="flex flex-col gap-3 p-6 m-4 bg-white rounded-lg shadow-md justify-center text-center max-w-md mx-auto">
                <p className="text-red-500 font-bold">
                    Camera functionality is only available with a network connection.
                </p>
                <p className="text-sm text-slate-600">
                    You can still use the Body or Talk tab, or tap the{" "}
                    <strong>instructions</strong> button at the top for offline injury guides.
                </p>
                <button
                    type="button"
                    onClick={onOpenInstructions}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-800"
                >
                    <ClipboardList className="h-4 w-4" />
                    Open Offline Instructions
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-3 p-6 m-4 bg-white rounded-lg shadow-md justify-center max-w-md mx-auto">
            {/* Live Video Feed */}
            <div className="relative w-full bg-black rounded-md overflow-hidden aspect-video flex items-center justify-center">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-cover"
                />
            </div>

            {/* Hidden canvas used purely for converting the frame to a Blob */}
            <canvas ref={canvasRef} className="hidden" />

            <div className="flex flex-col gap-2">
                {!isPaused ? (
                    <button
                        type="button"
                        onClick={handleTakeAndSendPhoto}
                        disabled={loading}
                        className={`px-4 py-2 bg-blue-600 text-white rounded font-semibold ${
                            loading ? "opacity-50 pointer-events-none" : ""
                        }`}
                    >
                        {loading ? "Analyzing..." : "Take a Photo"}
                    </button>
                ) : (
                    <button
                        type="button"
                        onClick={handleResumeCamera}
                        disabled={loading}
                        className="px-4 py-2 rounded text-center text-white bg-blue-900 font-semibold"
                    >
                        Resume Camera
                    </button>
                )}

                {videoDevices.length > 1 && !isPaused && (
                    <button
                        type="button"
                        onClick={handleSwapCamera}
                        disabled={loading}
                        className="px-4 py-2 bg-blue-600 text-white rounded font-semibold"
                    >
                        Swap Camera
                    </button>
                )}
            </div>

            {statusMessage && (
                <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-900">
                    {statusMessage}
                </div>
            )}

            {latestResult && (
                <div className="mt-2 p-4 bg-blue-50 border border-blue-200 rounded-md flex flex-col gap-2">
                    <p className="text-sm font-semibold text-blue-950">
                        {latestResult.guide.calmingReassurance}
                    </p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                        <span className="text-xs text-blue-800">
                            {latestResult.guide.steps.length} step(s)
                            {latestResult.source !== "online"
                                ? " (offline fallback)"
                                : ""}
                        </span>
                        <button
                            type="button"
                            onClick={onOpenInstructions}
                            className="inline-flex items-center gap-1.5 rounded bg-blue-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-800"
                        >
                            <ClipboardList className="h-3.5 w-3.5" />
                            View Instructions
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
