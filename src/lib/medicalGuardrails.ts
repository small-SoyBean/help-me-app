export type UrgencyLevel = "emergency" | "urgent" | "self_care" | "uncertain";

export interface FirstAidStep {
    stepNumber: number;
    title: string;
    instruction: string;
    spokenText: string;
    caution: string;
}

export interface MedicalGuideResponse {
    urgencyLevel: UrgencyLevel;
    callEmergencyServices: boolean;
    emergencyBanner: string;
    calmingReassurance: string;
    steps: FirstAidStep[];
    doNotDo: string[];
    whenToSeekCare: string[];
    sourceBasis: string;
    disclaimer: string;
}

export interface RedFlagAssessment {
    isEmergency: boolean;
    isCrisis: boolean;
    banner: string;
}

export const DEFAULT_DISCLAIMER =
    "This guide provides general first-aid information only and is not a substitute for professional medical advice, diagnosis, treatment, or emergency services. In an emergency, call 911 immediately.";

const DEFAULT_REASSURANCE =
    "Take a slow, steady breath. We will go through this calmly, one step at a time.";

const DEFAULT_SOURCE_BASIS = "Mayo Clinic / American Red Cross First-Aid Guidelines";

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const CRISIS_PATTERN =
    /\b(suicid\w*|kill myself|end my life|want to die|self[- ]harm|hurt myself|cut myself)\b/i;

const EMERGENCY_PATTERN =
    /\b(not breathing|stopped breathing|can'?t breathe|unable to breathe|choking|unconscious|unresponsive|passed out|chest pain|heart attack|stroke|face droop\w*|slurred speech|severe bleeding|won'?t stop bleeding|spurting blood|anaphylax\w*|throat closing|seizure|overdos\w*|poison\w*|electrocut\w*|drown\w*|gunshot|stab wound|neck injury|spinal injury|spine injury)\b/i;

const VALID_URGENCY_LEVELS = new Set<UrgencyLevel>([
    "emergency",
    "urgent",
    "self_care",
    "uncertain",
]);

/**
 * Strips delimiter characters (<, >) and control characters from untrusted
 * user input to mitigate prompt-injection and XML tag breakout attacks.
 */
export function sanitizeUntrustedText(value: string, maxLength: number): string {
    if (typeof value !== "string" || maxLength <= 0) {
        return "";
    }

    const withoutDelimiters = value.replace(/[<>]/g, " ");
    let withoutControlChars = "";
    for (let i = 0; i < withoutDelimiters.length; i++) {
        const code = withoutDelimiters.charCodeAt(i);
        const isAllowedWhitespace = code === 9 || code === 10 || code === 13;
        const isControl = (code < 32 && !isAllowedWhitespace) || code === 127;
        withoutControlChars += isControl ? " " : withoutDelimiters[i];
    }

    return withoutControlChars
        .split(/\r?\n/)
        .map((line) => line.replace(/[ \t]+/g, " ").trim())
        .join("\n")
        .trim()
        .slice(0, maxLength);
}

/**
 * Clamps positive finite numbers to [min, max]; returns 0 for invalid or <= 0 inputs.
 */
export function clampNumber(value: number, min: number, max: number): number {
    if (!Number.isFinite(value) || value <= 0) {
        return 0;
    }
    return Math.min(Math.max(value, min), max);
}

/**
 * Enforces allowed image MIME types and size limits before encoding for AI requests.
 */
export function validateImageFile(file: { type: string; size: number }): void {
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        throw new Error(
            "Unsupported image format. Please use a JPEG, PNG, or WebP photo."
        );
    }
    if (!Number.isFinite(file.size) || file.size <= 0) {
        throw new Error("The captured image is empty. Please try again.");
    }
    if (file.size > MAX_IMAGE_BYTES) {
        throw new Error("Image exceeds the 5 MB limit. Please capture a smaller photo.");
    }
}

/**
 * Deterministic client-side red-flag detector for life-threatening emergencies
 * and self-harm crises so prompt injection or model errors cannot hide 911/988 alerts.
 */
export function detectEmergencyRedFlags(text: string): RedFlagAssessment {
    const clean = typeof text === "string" ? text.trim() : "";
    if (!clean) {
        return { isEmergency: false, isCrisis: false, banner: "" };
    }

    if (CRISIS_PATTERN.test(clean)) {
        return {
            isEmergency: true,
            isCrisis: true,
            banner:
                "If you are in immediate danger or thinking about hurting yourself, call or text 988 (Suicide & Crisis Lifeline) or call 911 right now. You are not alone.",
        };
    }

    if (EMERGENCY_PATTERN.test(clean)) {
        return {
            isEmergency: true,
            isCrisis: false,
            banner:
                "Possible life-threatening emergency detected. Call 911 (or local emergency services) immediately.",
        };
    }

    return { isEmergency: false, isCrisis: false, banner: "" };
}

/**
 * Extracts the outermost JSON object from raw model output, stripping markdown fences.
 */
export function extractJsonObject(rawText: string): string {
    const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace === -1 || lastBrace <= firstBrace) {
        throw new Error("Model response did not contain a valid JSON object.");
    }

    return cleaned.slice(firstBrace, lastBrace + 1);
}

function normalizeStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }
    return value
        .filter((item): item is string => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean);
}

/**
 * Validates and normalizes structured AI JSON output and applies deterministic
 * emergency/crisis and disclaimer guardrails.
 */
export function parseAndGuardMedicalGuideResponse(
    rawText: string,
    userContextText = ""
): MedicalGuideResponse {
    const jsonSlice = extractJsonObject(rawText);
    const parsed: unknown = JSON.parse(jsonSlice);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        throw new Error("Model response is not a JSON object.");
    }

    const candidate = parsed as Record<string, unknown>;
    const rawSteps = Array.isArray(candidate.steps) ? candidate.steps : [];

    const steps: FirstAidStep[] = [];
    for (const item of rawSteps) {
        if (!item || typeof item !== "object" || Array.isArray(item)) {
            continue;
        }
        const stepObj = item as Record<string, unknown>;
        const instruction =
            typeof stepObj.instruction === "string" ? stepObj.instruction.trim() : "";
        if (!instruction) {
            continue;
        }
        const stepNumber =
            typeof stepObj.stepNumber === "number" &&
            Number.isInteger(stepObj.stepNumber) &&
            stepObj.stepNumber > 0
                ? stepObj.stepNumber
                : steps.length + 1;
        const title =
            typeof stepObj.title === "string" && stepObj.title.trim()
                ? stepObj.title.trim()
                : `Step ${stepNumber}`;
        const spokenText =
            typeof stepObj.spokenText === "string" && stepObj.spokenText.trim()
                ? stepObj.spokenText.trim()
                : instruction;
        const caution =
            typeof stepObj.caution === "string" ? stepObj.caution.trim() : "";

        steps.push({
            stepNumber,
            title,
            instruction,
            spokenText,
            caution,
        });
    }

    if (steps.length === 0) {
        throw new Error("Model JSON is missing actionable first-aid steps.");
    }

    let urgencyLevel: UrgencyLevel =
        typeof candidate.urgencyLevel === "string" &&
        VALID_URGENCY_LEVELS.has(candidate.urgencyLevel as UrgencyLevel)
            ? (candidate.urgencyLevel as UrgencyLevel)
            : "uncertain";

    let callEmergencyServices = Boolean(candidate.callEmergencyServices);
    let emergencyBanner =
        typeof candidate.emergencyBanner === "string"
            ? candidate.emergencyBanner.trim()
            : "";

    const calmingReassurance =
        typeof candidate.calmingReassurance === "string" &&
        candidate.calmingReassurance.trim()
            ? candidate.calmingReassurance.trim()
            : DEFAULT_REASSURANCE;

    const doNotDo = normalizeStringArray(candidate.doNotDo);
    const whenToSeekCare = normalizeStringArray(candidate.whenToSeekCare);
    const sourceBasis =
        typeof candidate.sourceBasis === "string" && candidate.sourceBasis.trim()
            ? candidate.sourceBasis.trim()
            : DEFAULT_SOURCE_BASIS;
    const disclaimer =
        typeof candidate.disclaimer === "string" && candidate.disclaimer.trim()
            ? candidate.disclaimer.trim()
            : DEFAULT_DISCLAIMER;

    const redFlags = detectEmergencyRedFlags(userContextText);
    if (redFlags.isEmergency) {
        urgencyLevel = "emergency";
        callEmergencyServices = true;
        if (!emergencyBanner) {
            emergencyBanner = redFlags.banner;
        } else if (redFlags.isCrisis && !emergencyBanner.includes("988")) {
            emergencyBanner = `${redFlags.banner} ${emergencyBanner}`;
        } else if (!redFlags.isCrisis && !emergencyBanner.includes("911")) {
            emergencyBanner = `${redFlags.banner} ${emergencyBanner}`;
        }
    } else if (callEmergencyServices && !emergencyBanner) {
        emergencyBanner =
            "Call 911 or local emergency medical services immediately.";
    }

    return {
        urgencyLevel,
        callEmergencyServices,
        emergencyBanner,
        calmingReassurance,
        steps,
        doNotDo,
        whenToSeekCare,
        sourceBasis,
        disclaimer,
    };
}
