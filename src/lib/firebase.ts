import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import {
    getAI,
    getGenerativeModel,
    getLiveGenerativeModel,
    type AudioConversationController,
    type GenerativeModel,
    type InlineDataPart,
    type Part,
    startAudioConversation,
    GoogleAIBackend,
    InferenceMode,
    ResponseModality,
} from "firebase/ai";
import {
    initializeFirestore,
    persistentLocalCache,
    persistentMultipleTabManager,
} from "firebase/firestore";
import {
    LIVE_VOICE_SYSTEM_INSTRUCTION,
    MEDICAL_SYSTEM_INSTRUCTION,
    type MedicalGuideResponse,
    type TriagePromptInput,
    generatePatientProfileBlock,
    generatePromptText,
    generateTriageUserPrompt,
    medicalGuideSchema,
    parseMedicalGuideResponse,
} from "./promptGenerator.ts";
import { buildLocalDbGuideResponse } from "./localInjuryDb.ts";

export type InferenceSource = "online" | "offline_ai" | "local_db";

export interface MedicalGuideResult {
    guide: MedicalGuideResponse;
    source: InferenceSource;
    fallbackReason?: string;
}

const PRIMARY_CLOUD_MODEL = "gemini-4-hydrogen";
const FALLBACK_CLOUD_MODEL = "gemini-3.5-flash-lite";

// Returns boolean depending on whether the device has a network connection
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
    window.FIREBASE_APPCHECK_DEBUG_TOKEN =
        import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || true;
}

const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
if (recaptchaSiteKey) {
    initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
    });
} else {
    console.warn(
        "Missing VITE_RECAPTCHA_SITE_KEY; Firebase App Check is not initialized."
    );
}

// 3. Initialize Firestore with modern multi-tab offline caching
export const db = initializeFirestore(app, {
    localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
    }),
});

// 4. Initialize Firebase AI Logic Backend
export const ai = getAI(app, { backend: new GoogleAIBackend() });

function getCloudModel(modelName: string) {
    return getGenerativeModel(ai, {
        model: modelName,
        systemInstruction: MEDICAL_SYSTEM_INSTRUCTION,
        generationConfig: {
            responseMimeType: "application/json",
            responseSchema: medicalGuideSchema,
        },
    });
}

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
        return getCloudModel(PRIMARY_CLOUD_MODEL);
    }

    return getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_ON_DEVICE,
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
    });
}

// Helper function for converting photo to usable AI part
async function fileToGenerativePart(file: File | Blob): Promise<InlineDataPart> {
    const base64EncodedDataPromise = new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const result = reader.result as string;
            const commaIndex = result.indexOf(",");
            if (commaIndex === -1) {
                reject(new Error("Invalid image data URL."));
                return;
            }
            resolve(result.slice(commaIndex + 1));
        };
        reader.onerror = () => reject(new Error("Failed to read captured image."));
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

function normalizeTriageInput(input: string | TriagePromptInput): TriagePromptInput {
    return typeof input === "string" ? { userDescription: input } : input;
}

function buildContextString(input: TriagePromptInput): string {
    return [input.bodyPart, input.injuryType, input.userDescription]
        .filter(Boolean)
        .join(" ");
}

function hasOnDevicePromptApi(): boolean {
    return (
        typeof window !== "undefined" &&
        "LanguageModel" in window &&
        Boolean((window as Window & { LanguageModel?: unknown }).LanguageModel)
    );
}

async function consumeModelText(
    model: GenerativeModel,
    request: string | Array<string | Part>,
    onUpdate?: (text: string) => void
): Promise<string> {
    if (!onUpdate) {
        const result = await model.generateContent(request);
        return result.response.text();
    }

    try {
        const streamResult = await model.generateContentStream(request);
        void streamResult.response.catch(() => {});

        let fullText = "";
        for await (const chunk of streamResult.stream) {
            const chunkText = chunk.text();
            fullText += chunkText;
            onUpdate(fullText);
        }
        return fullText;
    } catch {
        const fallbackResult = await model.generateContent(request);
        const text = fallbackResult.response.text();
        onUpdate(text);
        return text;
    }
}

async function runCloudRequest(
    request: string | Array<string | Part>,
    onUpdate?: (text: string) => void
): Promise<string> {
    try {
        return await consumeModelText(
            getCloudModel(PRIMARY_CLOUD_MODEL),
            request,
            onUpdate
        );
    } catch (primaryError) {
        console.warn(
            `Primary cloud model (${PRIMARY_CLOUD_MODEL}) failed; retrying with ${FALLBACK_CLOUD_MODEL}:`,
            primaryError
        );
        return consumeModelText(
            getCloudModel(FALLBACK_CLOUD_MODEL),
            request,
            onUpdate
        );
    }
}

async function runCloudTextAI(
    triageInput: TriagePromptInput,
    onUpdate?: (text: string) => void
): Promise<string> {
    const formattedPrompt = generateTriageUserPrompt(triageInput);
    return runCloudRequest(formattedPrompt, onUpdate);
}

async function runOfflineDeviceTextAI(
    triageInput: TriagePromptInput,
    onUpdate?: (text: string) => void
): Promise<string> {
    if (!hasOnDevicePromptApi()) {
        throw new Error(
            "On-device Prompt API (window.LanguageModel) is unavailable in this browser."
        );
    }

    const model = getHybridModel(false, false);
    await model.initializeDeviceModel((val) =>
        console.log(`Download progress: ${Math.round(val * 10000) / 100}%`)
    );

    const formattedPrompt = generatePromptText(triageInput);
    return consumeModelText(model, formattedPrompt, onUpdate);
}

// Function to generate a structured medical guide text response with automatic online -> offline -> local DB fallback
export async function generateAIResponse(
    input: string | TriagePromptInput,
    onUpdate?: (text: string) => void,
    online = checkIsOnline()
): Promise<string> {
    const triageInput = normalizeTriageInput(input);

    if (online) {
        try {
            return await runCloudTextAI(triageInput, onUpdate);
        } catch (error) {
            console.warn(
                "Online AI failed; switching to offline on-device AI fallback.",
                error
            );
        }
    }

    try {
        return await runOfflineDeviceTextAI(triageInput, onUpdate);
    } catch (offlineError) {
        console.warn(
            "Offline on-device AI unavailable; using local injury database.",
            offlineError
        );
        const dbJson = JSON.stringify(buildLocalDbGuideResponse(triageInput));
        onUpdate?.(dbJson);
        return dbJson;
    }
}

// Convenience wrapper that falls back seamlessly: online AI -> offline on-device AI -> local injury database
export async function generateMedicalGuide(
    input: string | TriagePromptInput,
    onUpdate?: (text: string) => void,
    online = checkIsOnline()
): Promise<MedicalGuideResult> {
    const triageInput = normalizeTriageInput(input);
    const contextText = buildContextString(triageInput);
    let fallbackReason: string | undefined;

    if (online) {
        try {
            const fullText = await runCloudTextAI(triageInput, onUpdate);
            return {
                guide: parseMedicalGuideResponse(fullText, contextText),
                source: "online",
            };
        } catch (error) {
            fallbackReason =
                error instanceof Error ? error.message : "Online AI request failed.";
            console.warn(
                "Online AI error; falling back to offline on-device AI:",
                error
            );
        }
    }

    try {
        const offlineText = await runOfflineDeviceTextAI(triageInput, onUpdate);
        return {
            guide: parseMedicalGuideResponse(offlineText, contextText),
            source: "offline_ai",
            fallbackReason,
        };
    } catch (offlineError) {
        console.warn(
            "On-device AI unavailable; falling back to local injury database:",
            offlineError
        );
        return {
            guide: buildLocalDbGuideResponse(triageInput),
            source: "local_db",
            fallbackReason:
                fallbackReason ??
                (offlineError instanceof Error
                    ? offlineError.message
                    : "On-device AI unavailable."),
        };
    }
}

// Function to generate structured response given an image with automatic offline fallback
export async function generateAIResponseFromImage(
    imageFile: File | Blob,
    onUpdate?: (text: string) => void,
    online: boolean = checkIsOnline(),
    userDescription?: string
): Promise<string> {
    const result = await generateMedicalGuideFromImage(
        imageFile,
        onUpdate,
        online,
        userDescription
    );
    return JSON.stringify(result.guide);
}

// Wrapper for converting image response to structured MedicalGuideResult with online -> offline fallback
export async function generateMedicalGuideFromImage(
    imageFile: File | Blob,
    onUpdate?: (text: string) => void,
    online: boolean = checkIsOnline(),
    userDescription?: string
): Promise<MedicalGuideResult> {
    const triageInput: TriagePromptInput = {
        userDescription:
            userDescription?.trim() ||
            "Please analyze the attached image and provide a triage assessment.",
    };
    const contextText = userDescription ?? "";
    const imagePart = await fileToGenerativePart(imageFile);
    let fallbackReason: string | undefined;

    if (online) {
        try {
            const formattedPrompt = generateTriageUserPrompt(triageInput);
            const fullText = await runCloudRequest(
                [formattedPrompt, imagePart],
                onUpdate
            );
            return {
                guide: parseMedicalGuideResponse(fullText, contextText),
                source: "online",
            };
        } catch (error) {
            fallbackReason =
                error instanceof Error ? error.message : "Online image AI failed.";
            console.warn(
                "Online image AI failed; falling back to offline AI:",
                error
            );
        }
    }

    try {
        if (!hasOnDevicePromptApi()) {
            throw new Error(
                "On-device Prompt API (window.LanguageModel) is unavailable in this browser."
            );
        }

        const offlineModel = getHybridModel(false, false);
        await offlineModel.initializeDeviceModel((val) =>
            console.log(`Download progress: ${Math.round(val * 10000) / 100}%`)
        );
        const offlinePrompt = generatePromptText(triageInput);

        let fullText = "";
        try {
            fullText = await consumeModelText(
                offlineModel,
                [offlinePrompt, imagePart],
                onUpdate
            );
        } catch {
            fullText = await consumeModelText(
                offlineModel,
                offlinePrompt,
                onUpdate
            );
        }

        return {
            guide: parseMedicalGuideResponse(fullText, contextText),
            source: "offline_ai",
            fallbackReason,
        };
    } catch (offlineError) {
        console.warn(
            "Offline image AI unavailable; falling back to local injury database:",
            offlineError
        );
        return {
            guide: buildLocalDbGuideResponse(
                { userDescription },
                "Online photo analysis was unavailable, so offline first-aid guidance is shown. For specific injuries, select a body part or browse common injuries in Instructions."
            ),
            source: "local_db",
            fallbackReason:
                fallbackReason ??
                (offlineError instanceof Error
                    ? offlineError.message
                    : "Offline image AI unavailable."),
        };
    }
}

// Live AI controls with duplicate-session guard and clean shutdown
let conversationController: AudioConversationController | null = null;
let activeLiveSession:
    | Awaited<ReturnType<ReturnType<typeof getLiveGenerativeModel>["connect"]>>
    | null = null;

export async function talkToMe() {
    if (conversationController || activeLiveSession) {
        await stopTalkToMe();
    }

    const liveModel = getLiveGenerativeModel(ai, {
        model: "gemini-3.1-flash-live-preview",
        systemInstruction: `${LIVE_VOICE_SYSTEM_INSTRUCTION}\n\n${generatePatientProfileBlock()}`,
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
