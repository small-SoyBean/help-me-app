import {
    FIRST_AID_PROTOCOLS,
    INJURY_LABELS,
    type InjuryType,
    getBodyPartLabel,
    normalizeBodyPartId,
} from "./firstAidReference.ts";
import {
    DEFAULT_DISCLAIMER,
    type FirstAidStep,
    type MedicalGuideResponse,
    type UrgencyLevel,
    detectEmergencyRedFlags,
} from "./medicalGuardrails.ts";

export interface CommonInjuryStep {
    title: string;
    instruction: string;
    caution?: string;
}

export interface CommonInjuryRecord {
    id: string;
    title: string;
    keywords: string[];
    urgencyLevel: UrgencyLevel;
    callEmergencyServices: boolean;
    emergencyBanner: string;
    calmingReassurance: string;
    steps: CommonInjuryStep[];
    doNotDo: string[];
    whenToSeekCare: string[];
    sourceBasis: string;
}

export interface LocalInjuryQuery {
    bodyPart?: string;
    injuryType?: string;
    userDescription?: string;
}

const PROTOCOL_KEYWORDS: Record<InjuryType, string[]> = {
    bleeding: ["bleeding", "blood", "laceration", "deep cut", "gash", "wound", "hemorrhage"],
    burn: ["burn", "scald", "hot water", "fire", "sunburn", "blister", "thermal"],
    fracture: ["fracture", "broken bone", "broken", "crack", "deformed", "splint"],
    sprain_strain: ["sprain", "strain", "twisted", "rolled ankle", "pulled muscle", "ligament", "rice"],
    concussion_head_trauma: ["concussion", "head injury", "hit head", "head impact", "head trauma", "headache after fall"],
    chest_abdominal_trauma: ["chest trauma", "abdominal trauma", "torso injury", "rib", "blunt chest", "stomach hit"],
    airway_spinal_concern: ["neck injury", "spinal", "spine", "neck pain", "whiplash", "airway"],
};

function mapProtocolUrgency(urgency: "critical" | "urgent" | "moderate"): UrgencyLevel {
    if (urgency === "critical") return "emergency";
    if (urgency === "urgent") return "urgent";
    return "self_care";
}

function createProtocolRecords(): CommonInjuryRecord[] {
    return (Object.keys(FIRST_AID_PROTOCOLS) as InjuryType[]).map((injuryKey) => {
        const protocol = FIRST_AID_PROTOCOLS[injuryKey];
        const urgencyLevel = mapProtocolUrgency(protocol.urgency);
        const isCritical = urgencyLevel === "emergency";
        return {
            id: injuryKey,
            title: INJURY_LABELS[injuryKey],
            keywords: PROTOCOL_KEYWORDS[injuryKey],
            urgencyLevel,
            callEmergencyServices: isCritical,
            emergencyBanner: isCritical
                ? "Call 911 (or local emergency services) immediately if any emergency signs below are present."
                : "",
            calmingReassurance:
                "Take a slow, steady breath. Stay as calm as you can and follow one clear step at a time.",
            steps: protocol.immediateSteps.map((step, index) => ({
                title: `Step ${index + 1}`,
                instruction: step,
            })),
            doNotDo: protocol.doNot,
            whenToSeekCare: protocol.call911Criteria,
            sourceBasis: "HelpMe Local Injury Database (Mayo Clinic / American Red Cross aligned)",
        };
    });
}

const EXTRA_COMMON_INJURIES: CommonInjuryRecord[] = [
    {
        id: "minor_cut_scrape",
        title: "Minor Cuts & Scrapes",
        keywords: ["cut", "scrape", "abrasion", "scratch", "paper cut", "minor bleeding", "skinned knee"],
        urgencyLevel: "self_care",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Take a slow breath. Most minor cuts and scrapes can be cared for safely at home in a few gentle steps.",
        steps: [
            {
                title: "Wash your hands",
                instruction: "Wash your hands with soap and clean water before touching the cut.",
            },
            {
                title: "Stop mild bleeding",
                instruction: "Press gently on the cut with a clean cloth or sterile gauze for a few minutes until bleeding stops.",
            },
            {
                title: "Rinse with clean water",
                instruction: "Rinse the wound under cool or lukewarm running water to remove dirt. Avoid harsh soap directly inside the wound.",
                caution: "Do not use hydrogen peroxide or iodine, which can irritate healing tissue.",
            },
            {
                title: "Cover cleanly",
                instruction: "Apply a thin layer of plain petroleum jelly and cover with a sterile adhesive bandage.",
            },
        ],
        doNotDo: [
            "Do not scrub dirt out aggressively or blow on the wound.",
            "Do not remove a deeply embedded object—seek medical care instead.",
        ],
        whenToSeekCare: [
            "Bleeding does not stop after 10 minutes of firm direct pressure.",
            "The cut is deep, gaping, on the face, or caused by a dirty/rusty object.",
            "Redness spreads, swelling worsens, warmth increases, pus appears, or a fever develops.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
    {
        id: "nosebleed",
        title: "Nosebleed",
        keywords: ["nosebleed", "bloody nose", "nose bleeding", "bleeding nose"],
        urgencyLevel: "self_care",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Take a calm breath through your mouth. Most nosebleeds look scarier than they are and stop with steady pressure.",
        steps: [
            {
                title: "Sit upright and lean forward",
                instruction: "Sit up straight and lean your head slightly forward so blood drains out the nose rather than down your throat.",
            },
            {
                title: "Pinch the soft part",
                instruction: "Use your thumb and index finger to firmly pinch both nostrils just below the bony bridge for 10 to 15 continuous minutes while breathing through your mouth.",
                caution: "Do not let go early to check if bleeding has stopped.",
            },
            {
                title: "Rest quietly afterward",
                instruction: "Once bleeding stops, keep your head above your heart and avoid blowing, picking, or bending over for several hours.",
            },
        ],
        doNotDo: [
            "Do not tilt your head backward—swallowing blood can cause nausea or coughing.",
            "Do not pack tissues or gauze tightly inside the nostrils.",
        ],
        whenToSeekCare: [
            "Bleeding lasts longer than 20 minutes despite firm pinching.",
            "The nosebleed followed a head or facial injury, or makes breathing difficult.",
            "You take blood thinners or feel dizzy, weak, or faint.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
    {
        id: "choking",
        title: "Choking / Blocked Airway",
        keywords: ["choking", "choke", "can't breathe", "blocked airway", "heimlich", "swallowed object"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Choking is a life-threatening emergency. Have someone call 911 immediately while helping.",
        calmingReassurance:
            "Act quickly and steadily. Stay focused on clearing the airway one step at a time.",
        steps: [
            {
                title: "Check if they can cough",
                instruction: "If the person can cough forcefully or speak, encourage them to keep coughing—do not slap their back while they are clearing it themselves.",
            },
            {
                title: "Give 5 back blows",
                instruction: "If they cannot breathe, cough, or speak, lean them forward and deliver 5 firm blows between the shoulder blades with the heel of your hand.",
                caution: "For infants under 1 year, call 911 and use supported infant back blows and chest thrusts rather than abdominal thrusts.",
            },
            {
                title: "Give 5 abdominal thrusts",
                instruction: "Stand behind the person, place a fist just above the navel, grasp it with your other hand, and pull inward and upward 5 times. Alternate 5 back blows and 5 abdominal thrusts.",
            },
            {
                title: "Start CPR if unresponsive",
                instruction: "If the person becomes unresponsive, lower them safely to the floor, ensure 911 is called, and begin CPR if trained.",
            },
        ],
        doNotDo: [
            "Do not blindly reach your fingers into the throat if you cannot clearly see the object.",
            "Do not give abdominal thrusts to infants under 1 year old.",
        ],
        whenToSeekCare: [
            "Any choking episode where breathing is blocked or abdominal thrusts were needed.",
            "Persistent cough, throat pain, or trouble swallowing afterward.",
        ],
        sourceBasis: "HelpMe Local Injury Database (American Red Cross / Mayo Clinic)",
    },
    {
        id: "bite_sting",
        title: "Insect Stings & Animal Bites",
        keywords: ["bee sting", "wasp", "sting", "bug bite", "insect bite", "dog bite", "animal bite", "tick"],
        urgencyLevel: "urgent",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Take a slow breath. Let's clean the area gently and watch carefully for any allergy warning signs.",
        steps: [
            {
                title: "Move away safely",
                instruction: "Move to a safe area away from insects or animals. If a stinger is visible, scrape it out sideways with a flat edge like a card.",
                caution: "Avoid squeezing a venom sac with tweezers if a flat scrape works.",
            },
            {
                title: "Wash with soap and water",
                instruction: "Wash the bite or sting thoroughly with mild soap and clean running water.",
            },
            {
                title: "Apply a cool compress",
                instruction: "Hold a clean cloth-wrapped ice pack on the spot for 10 to 20 minutes to reduce pain and swelling.",
            },
            {
                title: "Monitor closely",
                instruction: "Watch for breathing trouble, hives, or swelling of the lips, face, or throat—call 911 immediately if any appear.",
            },
        ],
        doNotDo: [
            "Do not scratch the bite or sting, which raises infection risk.",
            "Do not delay calling 911 if breathing or swallowing becomes difficult.",
        ],
        whenToSeekCare: [
            "Any signs of anaphylaxis (hives, facial/throat swelling, wheezing, dizziness)—call 911 and use an epinephrine auto-injector if prescribed.",
            "Any animal bite that breaks the skin, or bites from stray/wild animals (tetanus and rabies evaluation needed).",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic / CDC)",
    },
    {
        id: "allergic_reaction",
        title: "Severe Allergic Reaction (Anaphylaxis)",
        keywords: ["anaphylaxis", "allergic reaction", "epipen", "hives", "swollen throat", "swollen lips", "allergy"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Severe allergic reactions can escalate rapidly. Call 911 immediately.",
        calmingReassurance:
            "Stay calm and act right away. Focus on calling 911 and using prescribed epinephrine if available.",
        steps: [
            {
                title: "Call 911 immediately",
                instruction: "Call 911 or local emergency services right away, even if symptoms look like they are starting to improve.",
            },
            {
                title: "Use epinephrine if prescribed",
                instruction: "If the person carries a prescribed epinephrine auto-injector, assist them in injecting it into the outer mid-thigh right away.",
                caution: "Follow the auto-injector's printed instructions; do not inject into fingers, hands, or veins.",
            },
            {
                title: "Position safely",
                instruction: "Help the person lie flat with legs slightly raised, unless they are vomiting or struggling to breathe (let them sit up comfortably if breathing is easier).",
            },
        ],
        doNotDo: [
            "Do not wait to see if symptoms go away before calling 911.",
            "Do not rely on antihistamines alone for breathing or throat swelling.",
        ],
        whenToSeekCare: [
            "Any trouble breathing, hoarseness, throat tightness, widespread hives, dizziness, or swelling of lips/tongue.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
    {
        id: "heat_illness",
        title: "Heat Exhaustion & Heatstroke",
        keywords: ["heat exhaustion", "heatstroke", "heat stroke", "overheated", "dehydration", "sunstroke"],
        urgencyLevel: "urgent",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Pause activity right away and get somewhere cool. Cooling down steadily helps the body recover safely.",
        steps: [
            {
                title: "Move to shade or AC",
                instruction: "Stop all physical activity and move the person into an air-conditioned space or cool shaded area.",
            },
            {
                title: "Loosen clothing and cool down",
                instruction: "Remove extra layers and apply cool, wet cloths or mist with cool water while fanning the skin.",
                caution: "If the person is confused, vomiting, or stops sweating (possible heatstroke), call 911 immediately.",
            },
            {
                title: "Sip cool fluids if alert",
                instruction: "If the person is fully awake and not nauseated, offer small sips of cool water or an electrolyte drink.",
            },
        ],
        doNotDo: [
            "Do not give liquids to anyone who is confused, drowsy, or vomiting.",
            "Do not give alcohol or very sugary/caffeinated drinks.",
        ],
        whenToSeekCare: [
            "Confusion, slurred speech, fainting, seizure, or body temperature feeling extremely hot—call 911 immediately.",
            "Symptoms fail to improve after 30 to 60 minutes of cooling.",
        ],
        sourceBasis: "HelpMe Local Injury Database (CDC / Mayo Clinic)",
    },
    {
        id: "hypothermia_frostbite",
        title: "Hypothermia & Frostbite",
        keywords: ["hypothermia", "frostbite", "freezing", "shivering", "cold exposure", "numb fingers", "numb toes"],
        urgencyLevel: "urgent",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Get out of the cold carefully. Gentle, gradual warming protects cold tissue and keeps the body safe.",
        steps: [
            {
                title: "Move out of the cold",
                instruction: "Bring the person indoors or shelter them from wind and remove any wet clothing gently.",
            },
            {
                title: "Warm the core gently",
                instruction: "Cover the head and body with dry blankets or coats. For frostbitten fingers or toes, soak gently in warm (not hot) water if refreezing will not occur.",
                caution: "If the person is confused, slurring words, or barely responsive, call 911 immediately.",
            },
            {
                title: "Offer warm sips if fully alert",
                instruction: "If fully awake and able to swallow safely, offer a warm, non-alcoholic, non-caffeinated drink.",
            },
        ],
        doNotDo: [
            "Do not rub or massage frostbitten skin, and do not use direct stove/radiator heat or hot water.",
            "Do not thaw frostbitten skin if there is a risk it will refreeze before reaching shelter.",
        ],
        whenToSeekCare: [
            "Uncontrollable shivering that stops, confusion, drowsiness, or slow breathing—call 911.",
            "Skin looks white, grayish-yellow, waxy, or feels numb/hard.",
        ],
        sourceBasis: "HelpMe Local Injury Database (CDC / Mayo Clinic)",
    },
    {
        id: "fainting",
        title: "Fainting & Dizziness",
        keywords: ["faint", "fainting", "passed out", "lightheaded", "dizzy", "syncope"],
        urgencyLevel: "urgent",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Take slow breaths and stay down for a few minutes. Keeping blood flowing to the brain helps you recover safely.",
        steps: [
            {
                title: "Lie flat safely",
                instruction: "Have the person lie flat on their back. If they are breathing normally and uninjured, elevate their legs about 12 inches (30 cm).",
            },
            {
                title: "Loosen tight clothing",
                instruction: "Loosen tight collars, belts, or scarves and ensure fresh air.",
            },
            {
                title: "Wait before standing",
                instruction: "Do not get up too fast—rest lying down for several minutes before slowly sitting up.",
                caution: "If the person does not wake up within 1 minute, call 911 immediately.",
            },
        ],
        doNotDo: [
            "Do not stand the person up immediately after fainting.",
            "Do not splash water on their face or give food/drink until fully alert.",
        ],
        whenToSeekCare: [
            "The person does not regain consciousness within 1 minute, is not breathing, or fell and hit their head—call 911.",
            "Chest pain, palpitations, pregnancy, diabetes, or repeated fainting.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
    {
        id: "seizure",
        title: "Seizure First Aid",
        keywords: ["seizure", "convulsion", "epilepsy", "shaking uncontrollably", "fitting"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Time the seizure. Call 911 if it lasts more than 5 minutes, repeats, or involves injury or trouble breathing.",
        calmingReassurance:
            "Stay calm and focus on protecting the person from hitting hard objects while the seizure passes.",
        steps: [
            {
                title: "Clear the area",
                instruction: "Move sharp or hard objects away and place something soft and flat, like a folded jacket, under their head.",
            },
            {
                title: "Turn gently onto one side",
                instruction: "Carefully roll the person onto one side so fluid can drain and the airway stays clear, and loosen tight neckwear.",
            },
            {
                title: "Stay and time it",
                instruction: "Stay with the person until they are fully awake and oriented, and note how long the seizure lasted.",
            },
        ],
        doNotDo: [
            "Do not hold the person down or try to stop their movements.",
            "Do not put anything in their mouth—they cannot swallow their tongue.",
        ],
        whenToSeekCare: [
            "Seizure lasts longer than 5 minutes, a second seizure starts, or it is their first-ever seizure—call 911.",
            "Difficulty breathing afterward, injury during the seizure, pregnancy, or water immersion.",
        ],
        sourceBasis: "HelpMe Local Injury Database (CDC / American Red Cross)",
    },
    {
        id: "eye_injury",
        title: "Eye Injury & Chemical Splash",
        keywords: ["eye injury", "something in eye", "chemical in eye", "eye splash", "scratched eye", "foreign object eye"],
        urgencyLevel: "urgent",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Keep your hands away from rubbing the eye. Gentle rinsing with clean water is the safest first step for debris or splashes.",
        steps: [
            {
                title: "Flush with clean water",
                instruction: "For dust or chemical splashes, flush the eye immediately with clean, lukewarm running water or saline for at least 15 minutes with the eye open.",
                caution: "Do not flush or press on the eye if an object is impaled in the eyeball—cover loosely and call 911.",
            },
            {
                title: "Remove contact lenses if flushing",
                instruction: "If wearing contact lenses during a chemical splash and they do not wash out, gently remove them after flushing begins.",
            },
            {
                title: "Protect the eye",
                instruction: "Keep the eye closed without pressing on it and seek prompt medical evaluation if pain or blurred vision persists.",
            },
        ],
        doNotDo: [
            "Do not rub or press on the injured eye.",
            "Do not try to remove a metal shard or embedded object with tweezers.",
        ],
        whenToSeekCare: [
            "Any chemical splash, vision loss, severe pain, blood in the eye, or unequal pupils.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
    {
        id: "poisoning",
        title: "Suspected Poisoning",
        keywords: ["poison", "poisoning", "swallowed chemical", "bleach", "overdose", "toxic", "ingested"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Call 911 immediately if the person is drowsy, unconscious, or having trouble breathing; otherwise call Poison Control (1-800-222-1222 in the US).",
        calmingReassurance:
            "Stay calm and keep the container nearby so emergency responders know exactly what was involved.",
        steps: [
            {
                title: "Check responsiveness and breathing",
                instruction: "If the person is unconscious, having a seizure, or struggling to breathe, call 911 immediately.",
            },
            {
                title: "Contact Poison Control or 911",
                instruction: "If they are awake and breathing normally, call Poison Control (1-800-222-1222 in the US) or local emergency services right away.",
            },
            {
                title: "Keep the substance label",
                instruction: "Have the bottle, pill package, or plant nearby to share exact ingredients and estimated amount.",
            },
        ],
        doNotDo: [
            "Do not force the person to vomit unless specifically instructed by Poison Control or 911.",
            "Do not give milk, water, or home antidotes without professional instruction.",
        ],
        whenToSeekCare: [
            "Every suspected poisoning or medication overdose requires immediate 911 or Poison Control guidance.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic / Poison Control)",
    },
    {
        id: "chest_pain_heart",
        title: "Chest Pain / Suspected Heart Emergency",
        keywords: ["chest pain", "heart attack", "tight chest", "crushing chest", "chest pressure"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Chest pain or pressure can signal a heart attack. Call 911 immediately.",
        calmingReassurance:
            "Sit down, stay still, and focus on slow breaths while help is on the way.",
        steps: [
            {
                title: "Call 911 immediately",
                instruction: "Call 911 or local emergency services right away rather than trying to drive yourself to the hospital.",
            },
            {
                title: "Rest comfortably",
                instruction: "Have the person sit or recline in a calm, comfortable position and loosen tight clothing.",
            },
            {
                title: "Prepare for dispatch instructions",
                instruction: "Keep the phone on speaker so the 911 dispatcher can guide you clearly until paramedics arrive.",
                caution: "Do not take aspirin unless advised by 911/a doctor and you have no aspirin allergy or bleeding risk.",
            },
        ],
        doNotDo: [
            "Do not ignore chest pressure, jaw/arm pain, cold sweats, or sudden shortness of breath.",
            "Do not walk around or exert yourself.",
        ],
        whenToSeekCare: [
            "Call 911 immediately for any unexplained chest pain, tightness, or shortness of breath.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic / American Heart Association)",
    },
    {
        id: "stroke",
        title: "Suspected Stroke (FAST)",
        keywords: ["stroke", "face drooping", "slurred speech", "arm weakness", "fast"],
        urgencyLevel: "emergency",
        callEmergencyServices: true,
        emergencyBanner: "Time is critical for a stroke. Call 911 immediately and note the time symptoms started.",
        calmingReassurance:
            "Keep the person calm and still while emergency medical services are on the way.",
        steps: [
            {
                title: "Check FAST signs and call 911",
                instruction: "Look for Face drooping, Arm weakness, or Speech difficulty. If any are present, call 911 immediately.",
            },
            {
                title: "Note the exact time",
                instruction: "Write down or remember the exact time the person was last known to feel normal for paramedics.",
            },
            {
                title: "Keep safe and lying on side if needed",
                instruction: "Keep the person resting safely with head and shoulders slightly supported, or on their side if drowsy or nauseated.",
            },
        ],
        doNotDo: [
            "Do not give food, water, or medications (including aspirin) to someone showing stroke signs.",
            "Do not let them drive or wait to see if symptoms pass.",
        ],
        whenToSeekCare: [
            "Call 911 immediately for sudden weakness, numbness, confusion, vision loss, or severe sudden headache.",
        ],
        sourceBasis: "HelpMe Local Injury Database (CDC / Mayo Clinic)",
    },
    {
        id: "bruise_swelling",
        title: "Bruise & Minor Swelling",
        keywords: ["bruise", "swelling", "bump", "contusion", "black eye", "minor impact"],
        urgencyLevel: "self_care",
        callEmergencyServices: false,
        emergencyBanner: "",
        calmingReassurance:
            "Take a deep breath. Simple rest and gentle cooling usually ease bruising and swelling comfortably.",
        steps: [
            {
                title: "Rest the area",
                instruction: "Stop activity and rest the bruised body part comfortably.",
            },
            {
                title: "Apply a wrapped cold pack",
                instruction: "Hold an ice pack wrapped in a clean cloth over the bruise for 15 minutes at a time during the first 24 to 48 hours.",
                caution: "Never place bare ice directly onto skin.",
            },
            {
                title: "Elevate if practical",
                instruction: "Prop the bruised limb up comfortably above heart level when resting.",
            },
        ],
        doNotDo: [
            "Do not apply heat during the first 48 hours, which can increase swelling.",
            "Do not puncture or drain a swollen bruise.",
        ],
        whenToSeekCare: [
            "Extreme pain, rapid tight swelling, numbness/tingling, or inability to move a nearby joint.",
            "Bruising around the eye with vision changes, or unexplained frequent bruising.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic First Aid)",
    },
];

export const COMMON_INJURY_DB: readonly CommonInjuryRecord[] = [
    ...createProtocolRecords(),
    ...EXTRA_COMMON_INJURIES,
];

function normalizeText(value?: string): string {
    return (value ?? "").toLowerCase().replace(/[^a-z0-9/\s]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Searches the lightweight local injury database for matching common injuries.
 */
export function searchLocalInjuryDb(
    query: LocalInjuryQuery,
    limit = 2
): CommonInjuryRecord[] {
    const rawInjuryNorm = normalizeText(query.injuryType).replace(/\s+/g, "_");
    const combinedText = normalizeText(
        [query.bodyPart, query.injuryType, query.userDescription].filter(Boolean).join(" ")
    );

    if (!rawInjuryNorm && !combinedText) {
        return [];
    }

    const scored: Array<{ record: CommonInjuryRecord; score: number }> = [];

    for (const record of COMMON_INJURY_DB) {
        let score = 0;

        if (rawInjuryNorm && record.id === rawInjuryNorm) {
            score += 100;
        }

        const titleLower = normalizeText(record.title);
        if (titleLower && combinedText.includes(titleLower)) {
            score += 30;
        }

        for (const keyword of record.keywords) {
            const normKw = normalizeText(keyword);
            if (!normKw) continue;
            if (combinedText.includes(normKw)) {
                score += normKw.includes(" ") ? 18 : 10;
            }
        }

        if (score > 0) {
            scored.push({ record, score });
        }
    }

    scored.sort((a, b) => b.score - a.score);
    return scored.slice(0, limit).map((item) => item.record);
}

/**
 * Formats matched records into a compact reference block so local/offline AI
 * stays grounded in verified first-aid guidance.
 */
export function formatLocalDbReference(query: LocalInjuryQuery): string | null {
    const matches = searchLocalInjuryDb(query, 2);
    if (matches.length === 0) {
        return null;
    }

    return matches
        .map((record) => {
            const stepsText = record.steps
                .map((s, idx) => `${idx + 1}. ${s.title}: ${s.instruction}`)
                .join("\n");
            return [
                `Condition: ${record.title}`,
                `Urgency: ${record.urgencyLevel.toUpperCase()}`,
                `Steps:\n${stepsText}`,
                `Do Not:\n- ${record.doNotDo.join("\n- ")}`,
                `Seek Care / Call 911 If:\n- ${record.whenToSeekCare.join("\n- ")}`,
            ].join("\n");
        })
        .join("\n\n---\n\n");
}

function formatBodyPartForTitle(bodyPart?: string): string | null {
    if (!bodyPart?.trim()) return null;
    const normalized = normalizeBodyPartId(bodyPart);
    if (normalized) {
        return getBodyPartLabel(normalized);
    }
    return bodyPart.trim();
}

/**
 * Builds a complete, simple-to-read MedicalGuideResponse directly from the
 * lightweight local injury database when offline AI is unavailable.
 */
export function buildLocalDbGuideResponse(
    query: LocalInjuryQuery = {},
    note?: string
): MedicalGuideResponse {
    const bodyLabel = formatBodyPartForTitle(query.bodyPart);
    const matches = searchLocalInjuryDb(query, 1);
    const contextText = [bodyLabel, query.injuryType, query.userDescription]
        .filter(Boolean)
        .join(" ");
    const redFlags = detectEmergencyRedFlags(contextText);

    if (matches.length > 0) {
        const record = matches[0];
        const steps: FirstAidStep[] = record.steps.map((s, index) => ({
            stepNumber: index + 1,
            title: s.title,
            instruction: s.instruction,
            spokenText: s.instruction,
            caution: s.caution ?? "",
        }));

        const isEmergency = record.callEmergencyServices || redFlags.isEmergency;
        const emergencyBanner = redFlags.isEmergency
            ? redFlags.banner
            : record.emergencyBanner;
        const reassurance = [
            bodyLabel
                ? `Focusing on your ${bodyLabel.toLowerCase()}: ${record.calmingReassurance}`
                : record.calmingReassurance,
            note?.trim() ?? "",
        ]
            .filter(Boolean)
            .join(" ");

        return {
            urgencyLevel: isEmergency ? "emergency" : record.urgencyLevel,
            callEmergencyServices: isEmergency,
            emergencyBanner,
            calmingReassurance: reassurance,
            steps,
            doNotDo: record.doNotDo,
            whenToSeekCare: record.whenToSeekCare,
            sourceBasis: record.sourceBasis,
            disclaimer: DEFAULT_DISCLAIMER,
        };
    }

    const fallbackReassurance = [
        "Take a slow, steady breath. Let's focus on keeping safe and comfortable one step at a time.",
        note?.trim() ?? "",
    ]
        .filter(Boolean)
        .join(" ");

    return {
        urgencyLevel: redFlags.isEmergency ? "emergency" : "uncertain",
        callEmergencyServices: redFlags.isEmergency,
        emergencyBanner: redFlags.banner,
        calmingReassurance: fallbackReassurance,
        steps: [
            {
                stepNumber: 1,
                title: "Pause and Stay Safe",
                instruction:
                    "Sit or lie down in a calm, safe spot and check that breathing is steady and comfortable.",
                spokenText:
                    "Sit or lie down somewhere safe, and check that breathing is steady.",
                caution:
                    "Do not move someone if you suspect a head, neck, or spinal injury.",
            },
            {
                stepNumber: 2,
                title: "Apply Basic Care & Monitor",
                instruction:
                    "If there is minor bleeding, press gently with a clean cloth; if there is a minor burn, cool under running water. Watch symptoms closely.",
                spokenText:
                    "For minor bleeding apply gentle clean pressure, or cool minor burns with running water, and watch symptoms closely.",
                caution: "",
            },
            {
                stepNumber: 3,
                title: "Pick a Specific Topic if Needed",
                instruction:
                    "Open the Instructions popup anytime to browse common injuries (cuts, burns, sprains, nosebleeds, choking, stings, and more).",
                spokenText:
                    "Open the Instructions button at the top anytime to browse common injury guides.",
                caution: "",
            },
        ],
        doNotDo: [
            "Do not give food, drink, or unprescribed medication if the person is drowsy, confused, or severely injured.",
            "Do not apply butter, toothpaste, or unverified home remedies to burns or open wounds.",
        ],
        whenToSeekCare: [
            "Severe or uncontrolled bleeding, trouble breathing, chest pain, fainting, or sudden weakness.",
            "Symptoms that worsen or do not start improving promptly.",
        ],
        sourceBasis: "HelpMe Local Injury Database (Mayo Clinic / American Red Cross aligned)",
        disclaimer: DEFAULT_DISCLAIMER,
    };
}
