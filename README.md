# HelpMe - Medical Guide

**HelpMe - Medical Guide** is an offline-first Progressive Web Application (PWA) built for the **Firebase Hybrid AI Hackathon 2026**. It provides calm, step-by-step first-aid guidance and emergency triage support through three input modes—an interactive Godot anatomy map, text/live voice assistance, and camera assessment—powered by Firebase Hybrid AI with automatic offline fallback.

> **Disclaimer:** This software is a hackathon prototype created for educational and demonstration purposes only. It is **not** a substitute for professional medical advice, diagnosis, treatment, or emergency services. In the event of a medical emergency, call **911** (or your local emergency number) immediately.

---

## Features & Architecture

### Implemented
- **Application Shell & Universal Instructions (`src/App.tsx`, `src/components/TopBar.tsx`, `src/components/InstructionsModal.tsx`, `src/components/MedicalGuideCard.tsx`):**
  - Persistent top-bar **instructions** button accessible at any time across all tabs, opening a formatted step-by-step popup with urgency badges, `911` / `988` alert banners, calming reassurance, step cautions, "What NOT to Do", "When to Seek Care", and Read Aloud / Listen TTS playback.
  - Built-in searchable offline common-injury quick-reference inside the instructions popup.
- **Interactive Segmented Body Map (`src/components/Body.tsx`, `src/components/GodotViewer.tsx`, `src/components/InjurySelector.tsx`):**
  - Embedded Godot 4.7.2 anatomy map with zoomable limb sub-parts (`Head`, `Neck`, `Torso`, `Left/Right Shoulder, Forearm, Hand`, `Left/Right Quad, Knee, Shin, Foot`) and contextual injury protocols.
- **Talk & Live Voice (`src/components/Voice.tsx`, `src/components/TestComponent.tsx`, `src/lib/tts.ts`):**
  - Symptom text triage, spoken instruction playback (cloud Gemini TTS with browser `speechSynthesis` fallback), and real-time hands-free audio conversation (`gemini-3.1-flash-live-preview`).
- **Camera Assessment (`src/components/Camera.tsx`):**
  - On-demand camera capture (active only when the Camera tab is open and online) for multimodal injury triage.
- **Medical Profile (`src/components/UserInfo.tsx`):**
  - Local-only profile inputs (name, age, biological sex, weight, height, conditions/allergies) to tailor safety cautions such as pediatric supervision or blood-thinner precautions.
- **Hybrid AI, Offline Injury Database & Guardrails (`src/lib/firebase.ts`, `src/lib/localInjuryDb.ts`, `src/lib/medicalGuardrails.ts`, `src/lib/promptGenerator.ts`):**
  - Automatic 3-tier fallback: **Online AI** (`gemini-4-hydrogen`) → **Offline On-Device AI** (`InferenceMode.ONLY_ON_DEVICE` / Gemini Nano) → **Lightweight Local Injury Database** (`COMMON_INJURY_DB`).
  - Prompt-injection delimiter sanitization, deterministic `911` emergency and `988` crisis detection, JSON schema validation, and guaranteed medical disclaimer.
- **PWA Offline Support (`vite.config.ts`, `src/main.tsx`):**
  - Workbox service worker precaching React + Godot Web/WASM assets with `navigateFallbackDenylist` protection and an iframe self-nesting guard.

---

## Tech Stack

- **Frontend:** React 19, TypeScript 6, Godot 4.7.2, Tailwind CSS v4, Lucide React
- **Build & PWA:** Vite 8, `vite-plugin-pwa` (Workbox)
- **AI & Backend:** Firebase v13 (`firebase/ai` Hybrid Inference + Live Voice + TTS, Cloud Firestore with offline persistence, Firebase App Check)

---

## Getting Started

### Prerequisites
- **Node.js** (v20+ recommended) and **npm**
- A **Firebase project** with Firebase AI Logic, Firestore, and App Check enabled
- For on-device offline AI inference: a supported browser with Chrome's Built-in AI (Prompt API / Gemini Nano) enabled; otherwise, HelpMe automatically falls back to its local injury database when offline.

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env.local` in the root directory (next to `package.json`). `.env.local` is git-ignored so credentials are never committed.

```bash
cp .env.example .env.local
```

### 3. Run & Verify

```bash
npm run dev
npm run lint
npm run build
npm run preview
node scripts/verify-guardrails.mjs
```

---

## Repository Structure

```text
├── Godot/                        # Godot 4.7.2 interactive anatomy map source
├── public/godot/                 # Exported Godot Web/WASM bundle (precached by PWA)
├── scripts/
│   └── verify-guardrails.mjs     # Automated assertions for guardrails, local DB & body map
├── src/
│   ├── components/
│   │   ├── Body.tsx              # Body map triage tab
│   │   ├── BottomBar.tsx         # Bottom tab navigation
│   │   ├── BottomBarButtons.tsx  # Bottom navigation buttons
│   │   ├── Camera.tsx            # Camera capture & visual triage tab
│   │   ├── GodotViewer.tsx       # Godot iframe & console/postMessage bridge
│   │   ├── InjurySelector.tsx    # Segment & injury type selector
│   │   ├── InstructionsModal.tsx # Universal formatted instructions popup & catalog
│   │   ├── MedicalGuideCard.tsx  # Simple step-by-step instructions & TTS card
│   │   ├── TestComponent.tsx     # Talk/text prompt & live voice controls
│   │   ├── TopBar.tsx            # Header with universal instructions & user button
│   │   ├── TopBarButtons.tsx     # Top bar navigation button
│   │   ├── UserInfo.tsx          # Local medical profile form
│   │   └── Voice.tsx             # Talk tab container
│   ├── lib/
│   │   ├── firebase.ts           # Firebase App, App Check, Firestore & Hybrid AI fallback
│   │   ├── firstAidReference.ts  # 21 Godot body part IDs & 7 core trauma protocols
│   │   ├── localInjuryDb.ts      # Lightweight local common-injury database
│   │   ├── medicalGuardrails.ts  # Sanitization, red-flag detection & JSON validation
│   │   ├── promptGenerator.ts    # Prompts, profile state & guarded parsing
│   │   └── tts.ts                # Cloud TTS with browser speechSynthesis fallback
│   ├── App.tsx                   # Root shell, tab state & universal instructions modal
│   ├── index.css                 # Tailwind CSS entry point
│   └── main.tsx                  # React DOM entry point & iframe-nesting guard
├── .env.example
├── index.html
├── vite.config.ts
└── package.json
```

---

## Team

- **[Alex Kyer](https://github.com/small-SoyBean)** — Programmer and PM
- **[Andrew Bolling](https://github.com/Andrew9541)** — Programmer
- **[Jack Thompson](https://github.com/jackhthompson1101)** — Programmer

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE).
