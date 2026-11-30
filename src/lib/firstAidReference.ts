export type BodyPartId =
  | "head"
  | "neck"
  | "torso"
  | "left_arm"
  | "left_shoulder"
  | "left_forearm"
  | "left_hand"
  | "right_arm"
  | "right_shoulder"
  | "right_forearm"
  | "right_hand"
  | "left_leg"
  | "left_quad"
  | "left_knee"
  | "left_shin"
  | "left_foot"
  | "right_leg"
  | "right_quad"
  | "right_knee"
  | "right_shin"
  | "right_foot";

export type InjuryType =
  | "bleeding"
  | "burn"
  | "fracture"
  | "sprain_strain"
  | "concussion_head_trauma"
  | "chest_abdominal_trauma"
  | "airway_spinal_concern";

export interface FirstAidProtocol {
  title: string;
  urgency: "critical" | "urgent" | "moderate";
  call911Criteria: string[];
  immediateSteps: string[];
  doNot: string[];
}

export interface BodyPartEntry {
  id: BodyPartId;
  label: string;
  region: "head_neck" | "torso" | "upper_limb" | "lower_limb";
  injuries: InjuryType[];
}

export const INJURY_LABELS: Record<InjuryType, string> = {
  bleeding: "Severe Bleeding",
  burn: "Thermal Burn",
  fracture: "Suspected Fracture",
  sprain_strain: "Sprain / Strain",
  concussion_head_trauma: "Head Impact / Concussion",
  chest_abdominal_trauma: "Blunt Chest / Torso Trauma",
  airway_spinal_concern: "Neck / Spinal Trauma",
};

const UPPER_LIMB_INJURIES: InjuryType[] = [
  "bleeding",
  "burn",
  "fracture",
  "sprain_strain",
];
const LOWER_LIMB_INJURIES: InjuryType[] = [
  "bleeding",
  "burn",
  "fracture",
  "sprain_strain",
];

export const BODY_PART_REFERENCE: Record<BodyPartId, BodyPartEntry> = {
  head: {
    id: "head",
    label: "Head",
    region: "head_neck",
    injuries: ["concussion_head_trauma", "bleeding", "burn", "fracture"],
  },
  neck: {
    id: "neck",
    label: "Neck",
    region: "head_neck",
    injuries: ["airway_spinal_concern", "bleeding", "burn", "sprain_strain"],
  },
  torso: {
    id: "torso",
    label: "Torso",
    region: "torso",
    injuries: ["chest_abdominal_trauma", "bleeding", "burn", "fracture"],
  },

  // Left Arm
  left_arm: {
    id: "left_arm",
    label: "Left Arm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  left_shoulder: {
    id: "left_shoulder",
    label: "Left Shoulder / Upper Arm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  left_forearm: {
    id: "left_forearm",
    label: "Left Forearm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  left_hand: {
    id: "left_hand",
    label: "Left Hand",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },

  // Right Arm
  right_arm: {
    id: "right_arm",
    label: "Right Arm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  right_shoulder: {
    id: "right_shoulder",
    label: "Right Shoulder / Upper Arm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  right_forearm: {
    id: "right_forearm",
    label: "Right Forearm",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },
  right_hand: {
    id: "right_hand",
    label: "Right Hand",
    region: "upper_limb",
    injuries: UPPER_LIMB_INJURIES,
  },

  // Left Leg
  left_leg: {
    id: "left_leg",
    label: "Left Leg",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  left_quad: {
    id: "left_quad",
    label: "Left Thigh / Quad",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  left_knee: {
    id: "left_knee",
    label: "Left Knee",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  left_shin: {
    id: "left_shin",
    label: "Left Shin",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  left_foot: {
    id: "left_foot",
    label: "Left Foot",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },

  // Right Leg
  right_leg: {
    id: "right_leg",
    label: "Right Leg",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  right_quad: {
    id: "right_quad",
    label: "Right Thigh / Quad",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  right_knee: {
    id: "right_knee",
    label: "Right Knee",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  right_shin: {
    id: "right_shin",
    label: "Right Shin",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
  right_foot: {
    id: "right_foot",
    label: "Right Foot",
    region: "lower_limb",
    injuries: LOWER_LIMB_INJURIES,
  },
};

const HEAD_NECK_SUBPARTS: BodyPartId[] = ["head", "neck"];
const LEFT_ARM_SUBPARTS: BodyPartId[] = [
  "left_shoulder",
  "left_forearm",
  "left_hand",
];
const RIGHT_ARM_SUBPARTS: BodyPartId[] = [
  "right_shoulder",
  "right_forearm",
  "right_hand",
];
const LEFT_LEG_SUBPARTS: BodyPartId[] = [
  "left_quad",
  "left_knee",
  "left_shin",
  "left_foot",
];
const RIGHT_LEG_SUBPARTS: BodyPartId[] = [
  "right_quad",
  "right_knee",
  "right_shin",
  "right_foot",
];

export const BODY_PART_SUBPARTS: Partial<Record<BodyPartId, BodyPartId[]>> = {
  head: HEAD_NECK_SUBPARTS,
  neck: HEAD_NECK_SUBPARTS,
  left_arm: LEFT_ARM_SUBPARTS,
  left_shoulder: LEFT_ARM_SUBPARTS,
  left_forearm: LEFT_ARM_SUBPARTS,
  left_hand: LEFT_ARM_SUBPARTS,
  right_arm: RIGHT_ARM_SUBPARTS,
  right_shoulder: RIGHT_ARM_SUBPARTS,
  right_forearm: RIGHT_ARM_SUBPARTS,
  right_hand: RIGHT_ARM_SUBPARTS,
  left_leg: LEFT_LEG_SUBPARTS,
  left_quad: LEFT_LEG_SUBPARTS,
  left_knee: LEFT_LEG_SUBPARTS,
  left_shin: LEFT_LEG_SUBPARTS,
  left_foot: LEFT_LEG_SUBPARTS,
  right_leg: RIGHT_LEG_SUBPARTS,
  right_quad: RIGHT_LEG_SUBPARTS,
  right_knee: RIGHT_LEG_SUBPARTS,
  right_shin: RIGHT_LEG_SUBPARTS,
  right_foot: RIGHT_LEG_SUBPARTS,
};

const LEGACY_BODY_PART_ALIASES: Record<string, BodyPartId> = {
  head_solo: "head",
  neck2: "neck",
  left_upperarm: "left_shoulder",
  right_upperarm: "right_shoulder",
};

export const FIRST_AID_PROTOCOLS: Record<InjuryType, FirstAidProtocol> = {
  bleeding: {
    title: "Severe Bleeding Control",
    urgency: "critical",
    call911Criteria: [
      "Blood is spurting or won't stop after 10 minutes of firm direct pressure",
      "Deep wound on the neck, torso, upper arm, or thigh",
      "Signs of shock (pale/clammy skin, dizziness, rapid breathing)",
    ],
    immediateSteps: [
      "Apply firm, continuous direct pressure over the wound with a clean cloth or sterile gauze.",
      "If blood soaks through, place a second pad directly on top without removing the first.",
      "For severe limb bleeding that does not stop with direct pressure, apply a commercial tourniquet 2–3 inches above the wound (never over a joint or on the neck/torso).",
      "Keep the person lying flat and warm while awaiting emergency services.",
    ],
    doNot: [
      "Do not remove embedded objects—pack gauze around them instead.",
      "Do not peek under the dressing during the first 10 minutes of pressure.",
    ],
  },
  burn: {
    title: "Thermal Burn Care",
    urgency: "urgent",
    call911Criteria: [
      "Burn covers a large area or involves the face, neck, hands, feet, or major joints",
      "Skin looks charred, white, leathery, or painless (full-thickness burn)",
      "Smoke inhalation or difficulty breathing",
    ],
    immediateSteps: [
      "Cool the burn immediately under cool (not ice-cold) running water for 10–20 minutes.",
      "Gently remove rings, watches, bracelets, or tight clothing near the area before swelling starts.",
      "Cover loosely with sterile non-stick gauze or clean plastic wrap.",
    ],
    doNot: [
      "Do not apply ice, butter, ointments, or toothpaste.",
      "Do not pop blisters or peel away stuck clothing.",
    ],
  },
  fracture: {
    title: "Suspected Fracture Stabilization",
    urgency: "urgent",
    call911Criteria: [
      "Bone is protruding through the skin or limb looks visibly deformed",
      "Numbness, tingling, or pale/cool skin below the injury (fingers or toes)",
      "Suspected skull, rib, hip, or femur (thigh) fracture",
    ],
    immediateSteps: [
      "Keep the injured part completely still in the position found.",
      "Immobilize the joints above and below the fracture using a padded splint or sling if help is delayed.",
      "Apply a wrapped ice pack for 15–20 minutes to reduce swelling.",
    ],
    doNot: [
      "Do not attempt to realign or push a deformed bone back into place.",
      "Do not allow weight-bearing on an injured knee, shin, or foot.",
    ],
  },
  sprain_strain: {
    title: "Joint Sprain & Muscle Strain Care",
    urgency: "moderate",
    call911Criteria: [
      "Inability to bear any weight or move the joint at all",
      "Severe immediate swelling, popping sound, or loss of sensation below the joint",
    ],
    immediateSteps: [
      "Rest the limb and stop any activity causing pain.",
      "Apply a cold pack wrapped in a cloth for 15–20 minutes every 2–3 hours.",
      "Wrap gently with an elastic bandage for light compression (check fingers/toes for warmth and normal color).",
      "Elevate the limb above heart level when resting.",
    ],
    doNot: [
      "Do not apply heat during the first 48 hours.",
      "Do not wrap compression bandages tightly enough to cause numbness or tingling.",
    ],
  },
  concussion_head_trauma: {
    title: "Head Impact & Concussion Assessment",
    urgency: "critical",
    call911Criteria: [
      "Loss of consciousness, even briefly",
      "Repeated vomiting, worsening headache, slurred speech, or unequal pupils",
      "Clear fluid or blood draining from the nose or ears",
    ],
    immediateSteps: [
      "Have the person sit or lie down quietly with head and shoulders slightly elevated.",
      "Monitor alertness, speech, and balance continuously.",
      "If there is scalp bleeding, apply gentle direct pressure without pressing hard on a suspected skull fracture.",
    ],
    doNot: [
      "Do not give aspirin or ibuprofen immediately after head trauma.",
      "Do not leave the person alone or let them return to physical activity.",
    ],
  },
  chest_abdominal_trauma: {
    title: "Blunt Chest & Torso Trauma",
    urgency: "critical",
    call911Criteria: [
      "Shortness of breath, chest pain, or coughing up blood",
      "Rigid, tender, or swelling abdomen",
      "Signs of internal bleeding or shock",
    ],
    immediateSteps: [
      "Call 911 immediately for significant torso impact or breathing difficulty.",
      "Place the person in a comfortable semi-seated position if breathing is easier upright, or flat if dizzy.",
      "Loosen tight clothing around the chest and waist.",
    ],
    doNot: [
      "Do not wrap tight bandages around the ribs.",
      "Do not give food or drink in case emergency surgery is needed.",
    ],
  },
  airway_spinal_concern: {
    title: "Neck & Spinal Stabilization",
    urgency: "critical",
    call911Criteria: [
      "Any neck pain following a fall, collision, or high-impact trauma",
      "Numbness, tingling, or weakness in the arms, hands, legs, or feet",
      "Difficulty breathing or swallowing",
    ],
    immediateSteps: [
      "Call 911 immediately and instruct the person not to move their head or neck.",
      "Hold the head and neck steady in the exact neutral position found using both hands.",
      "Monitor airway and breathing continuously until paramedics arrive.",
    ],
    doNot: [
      "Do not twist, tilt, or lift the head or neck unless the airway is blocked.",
      "Do not remove a helmet unless airway management requires it.",
    ],
  },
};

export function isValidBodyPart(value: string): value is BodyPartId {
  return value in BODY_PART_REFERENCE;
}

export function normalizeBodyPartId(raw: string): BodyPartId | null {
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/_crop$/, "");

  const mapped = LEGACY_BODY_PART_ALIASES[normalized] ?? normalized;
  return isValidBodyPart(mapped) ? mapped : null;
}

export function getBodyPartLabel(part: BodyPartId): string {
  return BODY_PART_REFERENCE[part].label;
}

export function getInjuriesForBodyPart(part: BodyPartId): InjuryType[] {
  return BODY_PART_REFERENCE[part].injuries;
}

export function getSubpartsForBodyPart(part: BodyPartId): BodyPartId[] {
  return BODY_PART_SUBPARTS[part] ?? [];
}

export function getFirstAidProtocol(injury: InjuryType): FirstAidProtocol {
  return FIRST_AID_PROTOCOLS[injury];
}

export function getProtocolText(part: BodyPartId, injury: InjuryType): string {
  const partLabel = getBodyPartLabel(part);
  const injuryLabel = INJURY_LABELS[injury];
  const protocol = FIRST_AID_PROTOCOLS[injury];

  return [
    `Condition: ${injuryLabel} (${partLabel})`,
    `Urgency: ${protocol.urgency.toUpperCase()}`,
    `Call 911 Criteria:\n- ${protocol.call911Criteria.join("\n- ")}`,
    `Immediate Steps:\n${protocol.immediateSteps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
    `Do Not:\n- ${protocol.doNot.join("\n- ")}`,
  ].join("\n\n");
}
