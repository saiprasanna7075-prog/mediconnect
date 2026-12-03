<div align="center">

# 🩺 MediConnect 2.0

**Unified Cross-Hospital Patient Medical Identity, PAN-India Directory (`4,416+` Hospitals), Real QR Health Cards & Clinical Interoperability Platform**

[![React 19](https://img.shields.io/badge/React-19.3-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7.0-3178C6?style=for-the-badge&logo=typescript&logoColor=fff)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8.4-646CFF?style=for-the-badge&logo=vite&logoColor=fff)](https://vite.dev/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=fff)](https://tailwindcss.com/)
[![PAN-India Hospitals](https://img.shields.io/badge/India_Hospitals-4%2C416%2B_Verified-10B981?style=for-the-badge&logo=googlemaps&logoColor=fff)](#-overview)
[![Vercel Ready](https://img.shields.io/badge/Vercel-Deploy_Ready-000000?style=for-the-badge&logo=vercel&logoColor=fff)](#-deploying-to-vercel)
[![License: MIT](https://img.shields.io/badge/License-MIT-A855F7?style=for-the-badge)](LICENSE)

<br />

<a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsaiprasanna7075-prog%2Fmediconnect">
  <img src="https://vercel.com/button" alt="Deploy with Vercel" />
</a>

</div>

---

## ✨ Overview

**MediConnect 2.0** unifies patient medical histories, prescriptions, lab documents, hospital affiliations, and emergency consent across participating hospitals in India under one patient-controlled **Digital Medical ID (`MC-YYYY-XXXXX`)** and **scannable QR Health Passport**.

Instead of repeating paper files between clinics, patients hold cryptographic ownership over their health records—granting or revoking doctor/hospital access anytime, scanning or presenting real ISO-compliant QR cards, booking hospital visits with one-click Google Maps directions, and tracking daily prescribed medication doses.

---

## 🧭 System Architecture

```mermaid
flowchart LR
    P["👤 Patient Portal\nDigital ID + Real QR Card"] -->|"Consent & Assignment"| D["🩺 Doctor Portal\nAssigned Records & Rx"]
    P -->|"Book Visit & Navigate"| M["🗺️ Google Maps Route\nHospital Destination"]
    D -->|"Scan PNG / Camera QR\n(jsQR Decoder)"| P
    D -->|"Verify / Prescribe Rx\n+ Upload Lab Files"| S["🔐 Storage & Audit Layer\n(LocalStorage / Supabase)"]
    H["🏥 Hospital Admin Portal\nDoctor License Governance"] -->|"Approve / Manage Staff"| D
    N["🇮🇳 4,416+ PAN-India Hospitals\n+ OpenStreetMap Live Search"] --> D
    N --> P
```

---

## 🚀 Key Capabilities

| Module | What It Does |
| :--- | :--- |
| 🆔 **Unified Patient Passport & Real QR** | Mints animated `MC-YYYY-XXXXX` IDs (`NewIdRevealView`), generates genuine ISO-18004 PNG QR cards (`qrcode`) with **Emergency ID QR** & **Lookup Link QR** (`?medicalId=`) modes, and exports printable `MediConnect-QR-<ID>.png` cards. |
| 📷 **In-Browser Doctor QR Scanner** | Doctors click **Scan Patient QR** (`QRScannerModal`) to decode patient QR PNG/JPG cards, webcam streams, or pasted payloads using `jsQR`—immediately resolving and loading authorized records. |
| 🇮🇳 **4,416+ PAN-India Hospital Directory** | Search across **4,416 verified hospitals** spanning **26 Indian States & UTs** (`MC-HOSP-1001`–`MC-HOSP-5416`, `PPN`/`NON PPN`/registration IDs), filter by state/type, export to **CSV**, or query OpenStreetMap Nominatim India live (`Search All India Live`). |
| 👨‍⚕️ **Doctor–Hospital Affiliation & Maps Route** | Every doctor displays **Belongs to Hospital** (`MC-HOSP-XXXX`, address, city, state) with live hospital switching across India and clickable **Show Route on Google Maps** destination links (`https://www.google.com/maps/dir/?api=1&destination=...`). |
| 🔒 **Zero-Trust Isolation & Doctor-Only `Rx`** | Doctors can only inspect patient identities and upload lab/diagnostic files for **patients assigned to them** (unless **Break-Glass Emergency Override** is invoked with mandatory justification & audit logging). Only assigned doctors can issue prescriptions (`Rx`), with automatic drug-allergy contraindication checks. |
| 📄 **Smart Documents & Duplicate Protection** | Patients and doctors can upload PDFs/images with **SHA-256 content hashing** (`DocumentUploadModal`) to prevent uploading identical duplicate files, preview documents in-app, and allow patients to delete incorrect uploads. |
| 🗓️ **Appointments & Daily Dose Tracker** | Patients can book OPD/follow-up visits directly from **Doctors & Hospitals**, manage schedules in **Appointments**, and track daily Morning/Afternoon/Night medication adherence in **Prescriptions**. |
| ✏️ **First-Time Onboarding & Live Profile Edit** | New Patients and Doctors logging in for the first time are prompted to enter their real details & hospital affiliation before minting credentials, and patients can edit demographics/emergency info anytime with automatic QR payload sync. |

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React `19.3`, TypeScript `~7.0`, Vite `8.4`, Tailwind CSS `v4` |
| **UI & Charts** | `lucide-react`, `recharts`, `canvas-confetti` |
| **QR & Documents** | `qrcode` (PNG card generator), `jsqr` (client-side QR decoder), `jspdf` (Clinical Summary & `Rx` PDF exports) |
| **Registry & Maps** | PAN-India Hospitals JSON (`4,416` records), OpenStreetMap Nominatim API (`countrycodes=in`), Google Maps Directions URL API |
| **Persistence / Auth** | Reactive LocalStorage engine (`storageService.ts`), Local Gmail Sign-In + Google OAuth 2.0 support, optional Supabase schema (`supabase/schema.sql`) |

---

## ⚡ Quick Start

```bash
# 1. Clone the repository
git clone https://github.com/saiprasanna7075-prog/mediconnect.git
cd mediconnect

# 2. Install dependencies
npm install

# 3. (Optional) Configure environment variables for Live Google OAuth / Supabase
cp .env.example .env

# 4. Run development server
npm run dev
```

Build and type-check production assets:

```bash
npx tsc --noEmit
npm run build
```

---

## 🎮 Demo Accounts (1-Click Switcher)

Use the floating **Switch Demo Accounts** button in the bottom-right corner—or sign in manually with:

<details>
<summary><strong>View Pre-Seeded Demo Identities</strong></summary>

| Role | Name | Identifier / Email | Highlights |
| :--- | :--- | :--- | :--- |
| **Patient** | Arjun Patel | `arjun.patel@example.com` (`MC-2026-88412`) | Cross-hospital heart & diabetes history, Penicillin/Sulfa alerts, QR Passport |
| **Doctor** | Dr. Rajesh Verma | `dr.verma@metroheart.org` (`MCI-CARDIO-49210`) | Interventional Cardiology • Metro Heart (`MC-HOSP-1001`) |
| **Doctor** | Dr. Sunita Rao | `dr.rao@apexhospital.org` | Endocrinology • Apex Institute (`MC-HOSP-1002`) |
| **Hospital Admin** | Metro Heart Admin | `admin@metroheart.org` | Doctor license approvals & compliance audit logs |

</details>

---

## 📁 Project Structure

```text
├── api/
│   └── sync.ts                       # Vercel serverless API for cross-device patient ID & record sync
├── public/
├── src/
│   ├── components/
│   │   ├── auth/                     # AuthModal (Local Gmail, OAuth, Onboarding) & NewIdRevealView
│   │   ├── common/                   # HospitalDirectoryView, SearchableHospitalSelect, RealQRCode, QRCodeModal, Document Modals
│   │   ├── doctor/                   # DoctorDashboard (Assigned Patients, Cross-Device Search, QRScannerModal, Rx)
│   │   ├── hospital/                 # HospitalAdminDashboard (Verification, Audits)
│   │   ├── landing/                  # LandingPage with live 4,416+ India Hospital Grid
│   │   └── patient/                  # PatientDashboard (Passport, Edit Profile, Dose Tracker, Appointments, Sharing)
│   ├── services/
│   │   ├── panIndiaHospitals.json    # 4,336 parsed PAN-India hospitals
│   │   ├── indiaHospitalsData.ts     # Combined 4,416 hospital catalog
│   │   ├── hospitalSearchService.ts  # OpenStreetMap India live lookup & Google Maps route helpers
│   │   ├── cloudSyncService.ts       # /api/sync REST client for Mobile <-> Laptop patient synchronization
│   │   ├── qrService.ts              # Portable QR payload/token encoder, PNG card exporter & jsQR decoder
│   │   ├── storageService.ts         # Reactive store, cross-device lookup, SHA-256 duplicate checks & appointments
│   │   ├── pdfService.ts             # Clinical record & Rx PDF exports
│   │   ├── aiService.ts              # Patient history clinical summarizer
│   │   └── ocrService.ts             # Diagnostic document text extraction helper
│   ├── types/                        # TypeScript interfaces across roles & records
│   └── App.tsx                       # Code-split lazy portal router & OAuth/QR/Sync-Link handler
├── supabase/                         # SQL schema & seed data for cloud Postgres deployment
├── vercel.json                       # Vite build & SPA rewrite configuration (preserving /api/*)
└── .env.example                      # Safe template for OAuth, Supabase & Upstash Redis keys
```

---

## ☁️ Deploying to Vercel (with Mobile ↔ Laptop Cross-Device Sync)

1. Click the **Deploy with Vercel** button at the top of this README (or import `saiprasanna7075-prog/mediconnect` in the Vercel Dashboard).
2. Vercel auto-detects **Vite** using [`vercel.json`](vercel.json) (`npm run build` → `dist`) and deploys `/api/sync`.
3. **Instant Zero-Setup Cross-Device Sync:** Even before connecting any database, mobile-created Patient IDs sync straight to any laptop browser by scanning the patient's **Emergency ID QR / Lookup Link QR** or opening their **Cross-Device Sync Link**.
4. **Automatic Bare-ID Search Across Devices (Mobile ↔ Laptop):** In your Vercel Project Dashboard, go to **Storage → Create Database → Upstash Redis** and connect it to the project (this auto-injects `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`), or add Supabase env vars (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`), then redeploy. Doctors can then type any bare `MC-2026-XXXXX` ID created on another device and pull the full record immediately.

---

<div align="center">
  <sub>Built with React 19, TypeScript & Tailwind CSS • Licensed under <a href="LICENSE">MIT</a></sub>
</div>
