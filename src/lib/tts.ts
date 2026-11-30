import { checkIsOnline, getHybridModel } from "./firebase.ts";

const MAX_TTS_LENGTH = 2000;

let audioCtx: AudioContext | null = null;
let activeSource: AudioBufferSourceNode | null = null;

export function stopSpeaking(): void {
    if (activeSource) {
        try {
            activeSource.onended = null;
            activeSource.stop();
            activeSource.disconnect();
        } catch {
            // Ignore already-stopped source errors
        }
        activeSource = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
    }
}

export async function playPcmBase64(
    base64Data: string,
    sampleRate = 24000
): Promise<void> {
    stopSpeaking();

    if (!audioCtx) {
        audioCtx = new AudioContext({ sampleRate });
    }
    if (audioCtx.state === "suspended") {
        await audioCtx.resume();
    }

    // 1. Decode Base64 string -> raw binary bytes
    const binaryString = window.atob(base64Data);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }

    // 2. Interpret bytes as signed 16-bit integers (Int16) and normalize to Float32 (-1.0 to 1.0)
    const int16Samples = new Int16Array(bytes.buffer);
    const float32Samples = new Float32Array(int16Samples.length);
    for (let i = 0; i < int16Samples.length; i++) {
        float32Samples[i] = int16Samples[i] / 32768.0;
    }

    // 3. Put samples into a Web Audio buffer and play
    const audioBuffer = audioCtx.createBuffer(
        1,
        float32Samples.length,
        sampleRate
    );
    audioBuffer.getChannelData(0).set(float32Samples);

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);
    activeSource = source;

    return new Promise((resolve) => {
        source.onended = () => {
            if (activeSource === source) {
                activeSource = null;
            }
            resolve();
        };
        source.start();
    });
}

function speakWithBrowserFallback(text: string): Promise<void> {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        return Promise.reject(
            new Error("Speech playback is not supported in this browser.")
        );
    }

    window.speechSynthesis.cancel();
    return new Promise((resolve, reject) => {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.95;
        utterance.onend = () => resolve();
        utterance.onerror = () =>
            reject(new Error("Browser speech synthesis failed."));
        window.speechSynthesis.speak(utterance);
    });
}

// Generate speech from text and play it, falling back to browser speech synthesis offline or on error
export async function speakText(textToRead: string): Promise<void> {
    const cleanText = textToRead.trim().slice(0, MAX_TTS_LENGTH);
    if (!cleanText) return;

    stopSpeaking();

    if (!checkIsOnline()) {
        await speakWithBrowserFallback(cleanText);
        return;
    }

    try {
        const ttsModel = getHybridModel(true, true);
        const result = await ttsModel.generateContent(cleanText);
        const inlinePart = result.response.inlineDataParts()?.[0];
        if (!inlinePart?.inlineData?.data) {
            throw new Error("No audio data returned from gemini-3.8-flash-tts");
        }
        await playPcmBase64(inlinePart.inlineData.data, 24000);
    } catch {
        await speakWithBrowserFallback(cleanText);
    }
}
