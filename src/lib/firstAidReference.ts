export type BodyPartId =
    | "head"
    | "neck"
    | "torso"
    | "left_arm"
    | "right_arm"
    | "left_leg"
    | "right_leg"
    | "left_upperarm"
    | "left_forearm"
    | "left_hand"
    | "right_upperarm"
    | "right_forearm"
    | "right_hand"
    | "left_quad"
    | "left_knee"
    | "left_shin"
    | "left_foot"
    | "right_quad"
    | "right_knee"
    | "right_shin"
    | "right_foot";

export type InjuryType =
    | "concussion"
    | "scalp_laceration"
    | "nosebleed"
    | "eye_injury"
    | "chest_pain"
    | "rib_fracture"
    | "impalement_puncture"
    | "abdominal_pain"
    | "severe_bleeding"
    | "burn"
    | "fracture"
    | "sprain";

export const INJURY_LABELS: Record<InjuryType, string> = {
  concussion: "Concussion / Head Impact",
  scalp_laceration: "Scalp Cut / Bleeding",
  nosebleed: "Nosebleed",
  eye_injury: "Eye Injury / Chemical Splash",
  chest_pain: "Chest Pain / Tightness",
  rib_fracture: "Bruised or Broken Ribs",
  impalement_puncture: "Puncture / Impaled Object",
  abdominal_pain: "Severe Abdominal Pain",
  severe_bleeding: "Severe Bleeding",
  burn: "Thermal Burn",
  fracture: "Suspected Fracture",
  sprain: "Sprain / Strain",
};

const ARM_PROTOCOLS: Partial<Record<InjuryType, string>> = {
  severe_bleeding:
      "Put on protective gloves if available. Apply firm, direct pressure directly over the wound using sterile gauze or a clean cloth. If blood soaks through, add more gauze on top without removing the original dressing and continue firm pressure. If bleeding is life-threatening and does not stop with direct pressure, apply a commercial tourniquet 2 to 3 inches above the wound (never over a joint) and tighten until bleeding stops. Call emergency services immediately.",
  burn:
      "Remove the person from the heat source and remove restrictive jewelry or clothing near the burn unless stuck to the skin. Cool the burn immediately with cool (not cold or icy) running water for 10 to 20 minutes. Cover loosely with a sterile, non-stick bandage or clean dry cloth. Do not apply ice, butter, ointments, or break blisters. Seek medical attention for deep burns, burns covering a large area, or burns encircling the arm or hand.",
  fracture:
      "Immobilize the injured arm in the position found using a rigid splint or padded sling and swathe—do not attempt to straighten or realign the bone. Check circulation, sensation, and movement (CSM) in the fingers before and after splinting by checking skin warmth, capillary refill, and finger movement. Apply a wrapped cold pack to reduce swelling and seek urgent medical care.",
  sprain:
      "Rest the injured joint and avoid movements that cause pain. Apply a cold pack wrapped in a thin towel for 15 to 20 minutes every 2 to 3 hours during the first 24 to 48 hours. Wrap the joint snugly—but not tightly enough to cut off circulation—with an elastic compression bandage, and elevate the arm above heart level when possible.",
};

const LEG_PROTOCOLS: Partial<Record<InjuryType, string>> = {
  severe_bleeding:
      "Apply firm, direct pressure to the wound with sterile gauze or a clean cloth. Maintain continuous pressure and stack additional dressings on top if blood soaks through. For life-threatening arterial bleeding on a leg that cannot be controlled with direct pressure, apply a commercial tourniquet 2 to 3 inches above the wound (avoiding the knee joint), tighten until bleeding stops, note the exact time applied, and call emergency services immediately.",
  fracture:
      "Keep the person still and support the injured leg above and below the fracture site. Immobilize the leg in the position found using a padded rigid splint—or splint the injured leg to the uninjured leg if equipment is limited—without trying to straighten deformed bones. Check pulse, skin warmth, and toe movement/sensation before and after splinting. Keep the person warm to prevent shock and get emergency medical transport.",
  sprain:
      "Follow R.I.C.E. principles: Rest the leg and avoid bearing weight on the injured ankle or knee. Ice the area using a wrapped cold pack for 15 to 20 minutes at a time. Compress the joint lightly with an elastic bandage (loosen immediately if toes become numb, tingling, or cold). Elevate the leg above the level of the heart to minimize swelling.",
  burn:
      "Cool the burned area with cool running water for at least 10 to 20 minutes. Carefully remove shoes, socks, or tight clothing near the injury before swelling begins, unless fabric is adhered to the burn. Cover loosely with a sterile non-stick dressing. Do not apply ice, creams, or home remedies, and do not pop blisters.",
};

export const FIRST_AID_REFERENCE: Record<
    BodyPartId,
    Partial<Record<InjuryType, string>>
> = {
  head: {
    concussion:
        "Have the person stop all physical activity immediately and sit or lie down in a safe area. Monitor closely for red-flag emergency symptoms including worsening headache, repeated vomiting, slurred speech, confusion, unequal pupils, weakness/numbness, or loss of consciousness—call emergency services immediately if any appear. Do not give pain relievers like ibuprofen or aspirin initially, and do not leave the person alone for the first 24 hours.",
    scalp_laceration:
        "Because scalp wounds bleed heavily, apply gentle but firm direct pressure with a thick, sterile dressing or clean cloth. If you suspect an underlying skull fracture (visible depression, fluid or blood draining from the ears or nose, or bruising behind the ears/around the eyes), do NOT press hard directly over the bone—apply gentle pressure around the edges of the wound and stabilize the head and neck while waiting for emergency medical care.",
    nosebleed:
        "Have the person sit upright and lean slightly forward—never tilt the head back, as blood can run down the throat and cause choking or vomiting. Pinch the soft part of the nostrils firmly shut just below the bony bridge for 10 to 15 continuous minutes while breathing through the mouth. Apply a cold compress across the bridge of the nose. Seek medical care if bleeding lasts longer than 20 minutes or follows a high-impact head injury.",
    eye_injury:
        "Do not rub, press on, or attempt to remove an object embedded in the eye. If a chemical splashed into the eye, flush immediately with clean, lukewarm water for at least 15 to 20 minutes, holding the eyelid open and letting water run away from the unaffected eye. For a physical blow or embedded object, cover both eyes loosely (a rigid paper cup taped over an impaled object avoids pressure on the globe) to prevent sympathetic eye movement, and seek emergency care.",
  },

  torso: {
    chest_pain:
        "Have the person stop all activity immediately and rest in a comfortable, semi-upright seated position to ease breathing. Call emergency services immediately. Loosen any tight clothing. If the person is alert, has no aspirin allergy, and has not been advised against it by a doctor, have them chew one adult 325 mg aspirin (or two to four 81 mg low-dose aspirins). Be prepared to begin CPR if the person becomes unresponsive and stops breathing normally.",
    rib_fracture:
        "Keep the person in a comfortable upright or slightly leaning position that makes breathing easiest. Encourage slow, deep breaths every few minutes to prevent lung complications, holding a pillow or folded jacket gently against the injured side when coughing. Do NOT wrap or tape tightly around the chest, as restricting chest expansion increases the risk of pneumonia. Seek prompt medical evaluation, especially if breathing becomes painful or short.",
    impalement_puncture:
        "Do NOT remove any impaled object—removing it can trigger catastrophic internal bleeding. Stabilize the object in place using bulky dressings packed around its base. If there is an open sucking chest wound without an impaled object, cover it with a vented chest seal or non-porous plastic taped on three sides so air can escape during exhalation without entering during inhalation. Call emergency services immediately and treat for shock.",
    abdominal_pain:
        "Have the person lie down in a comfortable position, often with knees slightly bent to relax the abdominal muscles. Do not give food, water, or pain medications, which can mask worsening symptoms or complicate emergency surgery. Watch for warning signs such as a rigid or board-like abdomen, severe tenderness, fever, persistent vomiting, or blood in stool/vomit, and arrange urgent medical evacuation.",
  },

  left_arm: ARM_PROTOCOLS,
  right_arm: ARM_PROTOCOLS,
  left_leg: LEG_PROTOCOLS,
  right_leg: LEG_PROTOCOLS,
};

export function isValidBodyPart(part: string): part is BodyPartId {
  return part in FIRST_AID_REFERENCE;
}

export function getInjuriesForBodyPart(part: BodyPartId): InjuryType[] {
  return Object.keys(FIRST_AID_REFERENCE[part]) as InjuryType[];
}

export function getProtocolText(
    part: BodyPartId,
    injury: InjuryType
): string | null {
  return FIRST_AID_REFERENCE[part]?.[injury] ?? null;
}