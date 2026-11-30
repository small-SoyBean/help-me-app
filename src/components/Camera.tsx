import { useState, useEffect, useRef } from 'react';
import { generateAIResponseFromImage } from '../lib/firebase';
import { Camera as CameraIcon, RefreshCw, RotateCcw, WifiOff, Loader2 } from 'lucide-react';

export default function Camera() {
    const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);
    const [response, setResponse] = useState("");
    const [loading, setLoading] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null);

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);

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

    useEffect(() => {
        if (!isOnline) return;
        let cancelled = false;

        const stopCamera = () => {
            streamRef.current?.getTracks().forEach(track => track.stop());
            streamRef.current = null;
            if (videoRef.current) videoRef.current.srcObject = null;
        };

        const openStream = async (constraints: MediaStreamConstraints): Promise<MediaStream> => {
            const maxAttempts = 3;
            for (let attempt = 1; ; attempt++) {
                try {
                    return await navigator.mediaDevices.getUserMedia(constraints);
                } catch (err) {
                    const name = err instanceof DOMException ? err.name : '';
                    if (name === 'NotReadableError' && attempt < maxAttempts && !cancelled) {
                        await new Promise(resolve => setTimeout(resolve, 300 * attempt));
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
                    : { video: { facingMode: 'environment' } };

                const stream = await openStream(constraints);

                if (cancelled) {
                    stream.getTracks().forEach(track => track.stop());
                    return;
                }

                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    await videoRef.current.play().catch(() => {});
                }

                setResponse("");
                setIsPaused(false);

                const devices = await navigator.mediaDevices.enumerateDevices();
                if (!cancelled) {
                    setVideoDevices(devices.filter(d => d.kind === 'videoinput'));
                }
            } catch (error) {
                if (cancelled) return;
                const err = error as { name?: string; message?: string };
                const name = err?.name ?? 'Unknown';
                console.error("Error accessing camera:", name, err?.message, error);

                if (name === 'NotReadableError') {
                    setResponse("The camera is in use by another app or tab. Close anything else using it and try again.");
                } else if (name === 'NotAllowedError') {
                    setResponse("Camera permission was denied. Please allow access in your browser settings.");
                } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
                    setResponse("No matching camera was found.");
                } else {
                    setResponse(`Error accessing the camera (${name}: ${err?.message ?? 'no details'}).`);
                }
            }
        };

        startCamera();

        return () => {
            cancelled = true;
            stopCamera();
        };
    }, [isOnline, activeDeviceId]);

    const handleTakeAndSendPhoto = async () => {
        if (!videoRef.current || !canvasRef.current) return;

        const video = videoRef.current;
        const canvas = canvasRef.current;
        const context = canvas.getContext('2d');

        if (!context) return;

        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;

        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        video.pause();
        setIsPaused(true);

        canvas.toBlob(async (blob) => {
            if (!blob) {
                setResponse("Failed to capture image.");
                return;
            }

            setLoading(true);
            setResponse("");

            try {
                await generateAIResponseFromImage(blob, (currentText) => {
                    setResponse(currentText);
                });
            } catch (error) {
                console.error("Error analyzing image:", error);
                setResponse("Error generating response. Check the console.");
            } finally {
                setLoading(false);
            }
        }, 'image/jpeg', 0.8);
    };

    const handleSwapCamera = () => {
        if (videoDevices.length < 2) return;

        let currentId = activeDeviceId;
        if (!currentId && streamRef.current) {
            currentId = streamRef.current.getVideoTracks()[0]?.getSettings().deviceId ?? null;
        }

        const currentIndex = videoDevices.findIndex(d => d.deviceId === currentId);
        const nextIndex = (currentIndex + 1) % videoDevices.length;

        setActiveDeviceId(videoDevices[nextIndex].deviceId);
        setResponse("");
    };

    const handleResumeCamera = () => {
        if (videoRef.current) {
            videoRef.current.play();
            setIsPaused(false);
            setResponse("");
        }
    };

    if (!isOnline) {
        return (
            <div className="flex flex-col h-full bg-white px-6 items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-500">
                    <WifiOff className="w-6 h-6" />
                </div>
                <p className="text-sm font-semibold text-slate-800">Offline Mode</p>
                <p className="text-xs text-slate-500 max-w-xs">
                    Camera injury analysis requires an active network connection. Use the Body tab for offline first aid steps.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col h-full bg-white text-slate-900 px-4 pt-4 pb-4">
            <div className="text-center mb-3">
                <span className="text-xs font-semibold tracking-widest text-slate-400 uppercase">
                    Visual Injury Scan
                </span>
            </div>

            <div className={`relative w-full bg-slate-950 rounded-3xl overflow-hidden flex items-center justify-center transition-all ${
                response || loading ? 'h-56 shrink-0' : 'flex-1'
            }`}>
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                />

                {isPaused && (
                    <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-900/75 backdrop-blur-xs text-white text-xs font-medium">
                        Photo Captured
                    </span>
                )}
            </div>

            <canvas ref={canvasRef} className="hidden" />

            {(response || loading) && (
                <div className="flex-1 overflow-y-auto mt-3 p-4 bg-slate-50 border border-slate-100 rounded-2xl text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {loading && !response ? (
                        <span className="flex items-center gap-2 text-slate-500">
                            <Loader2 className="w-4 h-4 animate-spin text-blue-700" />
                            Analyzing injury photo...
                        </span>
                    ) : (
                        response
                    )}
                </div>
            )}

            <div className="pt-4 pb-1 flex items-center justify-center">
                {!isPaused ? (
                    <div className="relative w-full flex items-center justify-center">
                        <button
                            onClick={handleTakeAndSendPhoto}
                            disabled={loading}
                            aria-label="Take a Photo"
                            className="w-16 h-16 rounded-full bg-blue-700 hover:bg-blue-800 active:scale-90 disabled:opacity-50 flex items-center justify-center text-white shadow-md ring-4 ring-blue-100 transition"
                        >
                            <CameraIcon className="w-7 h-7" />
                        </button>

                        {videoDevices.length > 1 && (
                            <button
                                onClick={handleSwapCamera}
                                disabled={loading}
                                aria-label="Swap Camera"
                                className="absolute right-6 w-12 h-12 rounded-full bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-50 flex items-center justify-center text-slate-700 transition"
                            >
                                <RefreshCw className="w-5 h-5" />
                            </button>
                        )}
                    </div>
                ) : (
                    <button
                        onClick={handleResumeCamera}
                        disabled={loading}
                        className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 disabled:opacity-50 text-slate-800 font-medium text-sm transition"
                    >
                        <RotateCcw className="w-4 h-4 text-blue-700" />
                        <span>Retake Photo</span>
                    </button>
                )}
            </div>
        </div>
    );
}