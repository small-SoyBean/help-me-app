import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { getAI, getGenerativeModel, getLiveGenerativeModel, type AudioConversationController, type InlineDataPart, startAudioConversation, GoogleAIBackend, InferenceMode, ResponseModality } from "firebase/ai";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import {
    MEDICAL_SYSTEM_INSTRUCTION,
    type MedicalGuideResponse,
    type TriagePromptInput,
    generatePromptText,
    generateTriageUserPrompt,
    medicalGuideSchema,
    parseMedicalGuideResponse,
} from "./promptGenerator.ts";

export type InferenceSource = "online" | "on-device" | "local_db" | "offline-fallback";

export interface MedicalGuideResult {
    guide: MedicalGuideResponse;
    source: InferenceSource;
}
// Returns boolean depending on if the device has a network connection or not
export function checkIsOnline(): boolean {
    return typeof navigator !== "undefined" ? navigator.onLine : true;
}

// Properly type the debug token on globalThis so TypeScript/ESLint never complain
declare global {
    interface Window {
        FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
    }
}

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

// Safeguard: Warn immediately if .env.local hasn't loaded
if (!firebaseConfig.apiKey) {
    console.error(
        "Missing VITE_FIREBASE_API_KEY! Make sure .env.local is in the project root folder (next to package.json) and restart 'npm run dev'."
    );
}

// 1. Initialize Firebase
const app = initializeApp(firebaseConfig);

// 2. Configure App Check Debug Token before initializeAppCheck
if (import.meta.env.DEV) {
    window.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

initializeAppCheck(app, {
    provider: new ReCaptchaEnterpriseProvider(import.meta.env.VITE_RECAPTCHA_SITE_KEY),
    isTokenAutoRefreshEnabled: true,
});

// 3. Initialize Firestore with modern multi-tab offline caching
export const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
    }),
});

// 4. Initialize Firebase AI Logic Backend
export const ai = getAI(app, { backend: new GoogleAIBackend() });

// Call this inside your click/triage handler (required by Chrome's on-device Prompt API)
export function getHybridModel(online: boolean, tts = false) {
    if (online) {
        if (tts) {
            return getGenerativeModel(ai, {
                model: "gemini-3.8-flash-tts",
                generationConfig: {
                    responseModalities: [ResponseModality.AUDIO],
                    speechConfig: {
                        voiceConfig: {
                            prebuiltVoiceConfig: { voiceName: "Kore" },
                        },
                    },
                },
            });
        }
        return getGenerativeModel(ai, {
            model: "gemini-4-hydrogen",
            systemInstruction: MEDICAL_SYSTEM_INSTRUCTION,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: medicalGuideSchema,
            },
        });
    }
    return getGenerativeModel(ai, {
        mode: InferenceMode.PREFER_ON_DEVICE,
        onDeviceParams: {
            createOptions: {
                initialPrompts: [
                    {
                        role: "system",
                        content: [{ type: "text", value: MEDICAL_SYSTEM_INSTRUCTION }],
                    },
                ],
            },
        },
        inCloudParams: {
            model: "gemini-4-hydrogen",
            systemInstruction: MEDICAL_SYSTEM_INSTRUCTION,
            generationConfig: {
                responseMimeType: "application/json",
                responseSchema: medicalGuideSchema,
            },
        },
    });
}

// Helper function for converting photo to usable AI part
async function fileToGenerativePart(file: File | Blob): Promise<InlineDataPart> {
    const base64EncodedDataPromise = new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]);
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });

    return {
        type: "inlineData",
        inlineData: {
            data: await base64EncodedDataPromise,
            mimeType: file.type,
        },
    };
}

// Function to generate a structured medical guide text response
export async function generateAIResponse(
    input: string | TriagePromptInput,
    onUpdate?: (text: string) => void,
    online = checkIsOnline()
): Promise<string> {
    try {
        const model = getHybridModel(online, false);

        if (!online) {
            await model.initializeDeviceModel((val) =>
                console.log(`Download progress: ${Math.round(val * 10000) / 100}%`)
            );
        }

        const triageInput: TriagePromptInput =
            typeof input === "string" ? { userDescription: input } : input;
        const formattedPrompt = online
            ? generateTriageUserPrompt(triageInput)
            : generatePromptText(triageInput);

        const result = await model.generateContentStream(formattedPrompt);

        let fullText = "";
        for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            fullText += chunkText;
            onUpdate?.(fullText);
        }
        return fullText;
    } catch (error) {
        console.error("Error generating response:", error);
        throw error;
    }
}

// Convenience wrapper that streams raw progress and resolves to MedicalGuideResult
export async function generateMedicalGuide(
    input: string | TriagePromptInput,
    onUpdate?: (text: string) => void,
    online: boolean = checkIsOnline()
): Promise<MedicalGuideResult> {
    const fullText = await generateAIResponse(input, onUpdate, online);
    const guide = parseMedicalGuideResponse(fullText);
    return {
        guide,
        source: online ? "online" : "on-device",
    };
}

// Function to generate structured response given an image
export async function generateAIResponseFromImage(
    imageFile: File | Blob,
    onUpdate?: (text: string) => void,
    online: boolean = checkIsOnline()
): Promise<string> {
    try {
        const model = getHybridModel(online, false);

        if (!online) {
            await model.initializeDeviceModel((val) =>
                console.log(`Download progress: ${Math.round(val * 10000) / 100}%`)
            );
        }

        const defaultInput: TriagePromptInput = {
            userDescription: "Please analyze the attached image and provide a triage assessment."
        };

        const formattedPrompt = online
            ? generateTriageUserPrompt(defaultInput)
            : generatePromptText(defaultInput);

        const imagePart = await fileToGenerativePart(imageFile);

        const result = await model.generateContentStream([formattedPrompt, imagePart]);

        let fullText = "";
        for await (const chunk of result.stream) {
            const chunkText = chunk.text();
            fullText += chunkText;
            onUpdate?.(fullText);
        }
        return fullText;
    } catch (error) {
        console.error("Error generating multimodal response:", error);
        throw error;
    }
}

// Wrapper for converting image response to JSON
export async function generateMedicalGuideFromImage(
    imageFile: File | Blob,
    onUpdate?: (text: string) => void,
    online: boolean = checkIsOnline()
): Promise<MedicalGuideResult> {
    const fullText = await generateAIResponseFromImage(imageFile, onUpdate, online);
    const guide = parseMedicalGuideResponse(fullText);
    return {
        guide,
        source: online ? "online" : "on-device",
    };
}

// Live ai stuff
let conversationController: AudioConversationController | null = null;
let activeLiveSession: Awaited<ReturnType<ReturnType<typeof getLiveGenerativeModel>["connect"]>> | null = null;

export async function talkToMe() {
    if (conversationController || activeLiveSession) {
        await stopTalkToMe();
    }

    const liveModel = getLiveGenerativeModel(ai, {
        model: "gemini-3.1-flash-live-preview",
        generationConfig: {
            responseModalities: [ResponseModality.AUDIO],
        },
    });

    activeLiveSession = await liveModel.connect();
    conversationController = await startAudioConversation(activeLiveSession);
}

export async function stopTalkToMe() {
    await conversationController?.stop();
    conversationController = null;

    await activeLiveSession?.close?.();
    activeLiveSession = null;
}