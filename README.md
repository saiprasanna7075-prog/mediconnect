<div align="center">

<a href="https://mediconnect-roan-ten.vercel.app">
  <img src="docs/banner.svg" alt="MediConnect 2.0 Banner" width="100%" />
</a>

<br />

[![Live Site](https://img.shields.io/badge/Live_App-mediconnect--roan--ten.vercel.app-06B6D4?style=for-the-badge&logo=vercel&logoColor=white)](https://mediconnect-roan-ten.vercel.app)
[![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=for-the-badge&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Neon Postgres](https://img.shields.io/badge/Neon-Postgres_DB-00E599?style=for-the-badge&logo=postgresql&logoColor=000)](https://neon.tech/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-CSS_v4-0EA5E9?style=for-the-badge&logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)
[![PAN-India](https://img.shields.io/badge/India_Hospitals-4%2C416%2B-10B981?style=for-the-badge)](#-pan-india-hospital-directory)
[![License: MIT](https://img.shields.io/badge/License-MIT-A855F7?style=for-the-badge)](LICENSE)

<br />

[**🚀 Open Live App**](https://mediconnect-roan-ten.vercel.app) · [**🎮 Instant Sandbox Demo**](https://mediconnect-roan-ten.vercel.app) · [**☁️ Deploy Your Own**](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsaiprasanna7075-prog%2Fmediconnect)

</div>

---

## 💡 What Is MediConnect 2.0?

**MediConnect 2.0** replaces scattered paper hospital folders with **one patient-owned Digital Medical ID (`MC-YYYY-XXXXX`)** and **scannable QR Health Passport** synced in real time across phones, tablets, and hospital laptops via **Neon Postgres**.

- **Zero pre-seeded fake users in production:** Starts as a clean slate backed by **Neon Postgres** (`scrypt` salted password hashing + cross-device `/api/sync`).
- **Two ways to explore right away:**
  1. **Real Account (Saved in Cloud DB):** Register with **Username + Email + Password** on your phone, get your `MC-2026-XXXXX` ID, and look it up instantly from any doctor's laptop.
  2. **Try Interactive Demo (Sandbox):** Click **Try Interactive Demo** on the home page to preview pre-loaded Cardiology & Endocrinology visits, pending consent approvals, allergies, QR cards, and hospital switching—without touching the live database.

---

## 🔄 How Cross-Device Sync & Consent Works

```mermaid
flowchart LR
    U["📱 Patient on Phone\nRegisters Username + Email + Password"] -->|"POST /api/auth\n(scrypt hash + Neon DB)"| DB[("🐘 Neon Postgres\nmediconnect_accounts\nmediconnect_patient_sync")]
    U -->|"Mints Unique ID & QR"| ID["🪪 MC-2026-XXXXX\n+ Printable QR Passport"]
    D["🩺 Any Doctor on Laptop\nSearches Bare ID or Scans QR"] -->|"GET /api/sync?medicalId=..."| DB
    D -->|"Clicks Request Patient Access"| REQ["⏳ Pending Request\nQueued to Cloud Sync"]
    REQ -->|"Auto-polls every 6s"| U
    U -->|"1-Tap Approve (30d / Always)"| OK["✅ Record Unlocked\nCross-Hospital Timeline + Rx + Labs"]
    OK --> D
```

---

## ✨ Key Features at a Glance

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>👤 Patient Portal</h3>
      <ul>
        <li><b>Real DB Accounts:</b> Register with Username, Email & Password stored securely in Neon Postgres; displays <code>@username</code> across the app.</li>
        <li><b>Digital Medical ID & QR Card:</b> Auto-generated <code>MC-YYYY-XXXXX</code> ID with <b>Emergency ID QR</b>, <b>Cross-Device Sync Link</b>, and PNG download.</li>
        <li><b>Consent Center (Share Records):</b> Live amber alerts (<code>1 req</code>) whenever any doctor from any hospital asks to view your files; approve (30d / permanent) or revoke in 1 click.</li>
        <li><b>Clinical Timeline & Adherence:</b> Track vitals trends, Morning/Afternoon/Night medication doses, lab PDFs (with SHA-256 duplicate protection), and hospital appointments.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🩺 Doctor & Hospital Portals</h3>
      <ul>
        <li><b>Cross-Device Bare-ID Search:</b> Type any <code>MC-YYYY-XXXXX</code> ID created on mobile—or scan a QR PNG/camera/text with <code>jsQR</code>—and fetch instantly from Neon Postgres.</li>
        <li><b>Zero-Trust Privacy + Break-Glass:</b> Patient files remain locked until approved, unless emergency life-saving Break-Glass override is logged with medical justification.</li>
        <li><b>Doctor Consultation & e-Rx:</b> Write clinical notes, add prescriptions (with live drug-allergy contraindication warnings), export PDFs, and run AI clinical summaries.</li>
        <li><b>Hospital Governance:</b> Manage hospital affiliations, verify clinical staff credentials, and audit every access event.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🇮🇳 PAN-India Hospital Directory

MediConnect ships with **4,416+ verified hospitals across 26 Indian States & UTs** (`MC-HOSP-1001` – `MC-HOSP-5416`), searchable by hospital name, registration ID, city, or state—plus live OpenStreetMap Nominatim lookup (`Search All India Live`), CSV export, and 1-click **Route in Google Maps** directions.

---

## 🔌 Backend API & Database Schema

| Endpoint | Methods | Purpose |
| :--- | :---: | :--- |
| [`api/auth.ts`](api/auth.ts) | `GET`, `POST` | Register & verify users (`username`, `email`, `scrypt` salted password hash, `role`), mint `MC-YYYY-XXXXX` IDs, and fetch registered doctors from `mediconnect_accounts`. |
| [`api/sync.ts`](api/sync.ts) | `GET`, `POST` | Cross-device bundle sync (`mediconnect_patient_sync`) for patients, consultations, labs, prescriptions, allergies, appointments, and conflict-safe consent updates. Supports **Neon Postgres** (primary) & **Upstash Redis** (fallback). |

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.3` · TypeScript `~7.0` · Vite `8.4` · Tailwind CSS `v4` |
| **Database & API** | Neon Serverless Postgres (`@neondatabase/serverless`) · Vercel Functions (`/api/auth`, `/api/sync`) |
| **QR & Documents** | `qrcode` (PNG passport export) · `jsqr` (in-browser QR scanner) · `jspdf` (Clinical Summary & Rx PDF) |
| **Charts & Maps** | `recharts` · `lucide-react` · OpenStreetMap Nominatim API · Google Maps Directions API |

---

## ⚡ Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/saiprasanna7075-prog/mediconnect.git
cd mediconnect

# 2. Install dependencies
npm install

# 3. Copy env template (optional for Neon Postgres / Google OAuth)
cp .env.example .env.local

# 4. Start the Vite dev server
npm run dev
```

Type-check & build production bundle:

```bash
npx tsc --noEmit
npm run build
```

> **Tip:** To run both frontend **and** Vercel serverless `/api/*` functions locally with your `.env.local` Neon `DATABASE_URL`, run `npx vercel dev`.

---

## 📁 Project Structure

```text
mediconnect/
├── api/
│   ├── auth.ts                       # Neon Postgres user auth (register, login, scrypt password verification)
│   └── sync.ts                       # Cross-device patient & permission bundle sync API
├── docs/
│   └── banner.svg                    # Repository hero banner
├── src/
│   ├── components/
│   │   ├── auth/                     # AuthModal (Username/Email/Password + Google) & NewIdRevealView
│   │   ├── common/                   # Navbar, Footer, DemoSandboxBar, HospitalDirectoryView, QRCodeModal, Modals
│   │   ├── doctor/                   # DoctorDashboard (Cross-Device Search, QRScannerModal, Rx, AI Summary)
│   │   ├── hospital/                 # HospitalAdminDashboard (Staff Verification & Audit Logs)
│   │   ├── landing/                  # LandingPage (Hero, Live ID Check, Sandbox Demo CTA, 4,416 Hospital Grid)
│   │   └── patient/                  # PatientDashboard (Consent Center, Vitals, Prescriptions, Dose Tracker, Labs)
│   ├── services/
│   │   ├── indiaHospitalsData.ts     # 4,416+ PAN-India hospital registry
│   │   ├── cloudSyncService.ts       # /api/sync REST client
│   │   ├── qrService.ts              # QR payload, PNG card exporter & jsQR decoder
│   │   ├── storageService.ts         # Reactive store, Neon /api/auth + /api/sync client & Sandbox Demo manager
│   │   ├── pdfService.ts             # Clinical record & prescription PDF generator
│   │   ├── aiService.ts              # Grounded patient history clinical summarizer
│   │   └── ocrService.ts             # Diagnostic paper scan text extractor
│   └── App.tsx                       # Lazy-loaded multi-portal router
├── supabase/                         # Optional SQL schema for Supabase deployments
├── vercel.json                       # Vite SPA + /api/* serverless rewrite config
└── .env.example                      # Safe template for DATABASE_URL, OAuth & Upstash Redis keys
```

---

## ☁️ Deploying to Vercel

1. Click **[Deploy with Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsaiprasanna7075-prog%2Fmediconnect)** or import `saiprasanna7075-prog/mediconnect`.
2. In your Vercel project dashboard, go to **Storage → Create Database → Neon Postgres** and connect it to the project (auto-injects `DATABASE_URL`).
3. Redeploy — `mediconnect_accounts` and `mediconnect_patient_sync` tables auto-initialize on the first request.

---

<div align="center">
  <sub>Built with React 19, TypeScript, Tailwind CSS & Neon Postgres • Licensed under <a href="LICENSE">MIT</a></sub>
</div>
