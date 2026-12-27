# YojanaSetu (योजना सेतु) 🇮🇳
### Civic Welfare & Government Scheme Eligibility Finder

[![Status](https://img.shields.io/badge/Status-Live%20Production-059669?style=flat-square)](#)
[![Stack](https://img.shields.io/badge/Stack-HTML5%20%7C%20TailwindCSS%20%7C%20Vanilla%20JS-047857?style=flat-square)](#)
[![Database](https://img.shields.io/badge/Database-Supabase%20(PostgreSQL)-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](#)
[![Security](https://img.shields.io/badge/Security-Row%20Level%20Security%20(RLS)-blue?style=flat-square)](#)
[![Language](https://img.shields.io/badge/Languages-8%20Indian%20Languages-amber?style=flat-square)](#)

> **"Bridging the Information Gap: Helping Every Indian Discover & Claim the Government Welfare Benefits They Deserve."**

---

## 📌 Problem Statement

Every year, tens of thousands of crores in central and state welfare budgets (scholarships, farmer cash transfers, maternity benefits, subsidized loans, healthcare coverage) go unclaimed. 

The fundamental bottleneck is **information asymmetry**:
- Welfare guidelines are locked inside complex 50-page gazette PDF notifications.
- Citizens do not know which schemes they qualify for based on age, income, caste, landholding, or occupation.
- Middlemen and informal touts exploit citizens by charging high commissions to "check eligibility" and fill forms.

**YojanaSetu** solves this with a **zero-middleman, mobile-first, bilingual civic web platform**. A citizen answers 5 quick questions, and the rule-matching engine instantly filters official schemes, explains *why* they qualify, aggregates all required documents into a single checklist, and generates a printable application dossier for submission at Common Service Centers (CSC) or Tehsil offices.

---

## 🌟 Key Features

### 1. 5-Step Interactive Eligibility Wizard
- **Step 1: Personal Profile** — Age slider with lifecycle milestones (Minor, Youth, Adult, Senior Citizen) & Gender.
- **Step 2: Domicile & Location** — All 36 States/UTs + Central schemes with Rural vs. Urban classification.
- **Step 3: Occupation** — Targeted schemes for Farmers, Students, Street Vendors, Artisans, Entrepreneurs, Daily Wage workers, and Unemployed youth.
- **Step 4: Socio-Economic Category** — Annual household income brackets, Social Category (General, OBC, SC, ST, EWS), and BPL Card verification.
- **Step 5: Special Circumstances** — Persons with Disabilities (UDID), Girl Child under 10, Pregnant/Lactating mothers, and Landowners.
- **Live Match Counter**: Shows real-time scheme counts dynamically updating as the user answers.

### 2. Instant Rule-Matching Engine
- Transparent, deterministic evaluation of multi-variable criteria.
- **"Why You Qualify" Chips**: Every scheme card clearly shows the specific criteria met (e.g., `✓ Age 24 fits 18-35 limit`, `✓ OBC category qualifies`, `✓ Income under ₹2.5L ceiling`).
- Filter by category (Healthcare, Agriculture, Education, Business, Women & Child, Pensions) and search by keywords.

### 3. Consolidated Document Checklist
- When a citizen qualifies for multiple schemes, they often need the same documents.
- The **Checklist Tab** automatically de-duplicates requirements across all qualified schemes.
- Explains **where and how** to obtain each document (e.g., Tehsil office, UIDAI portal, CSC kiosk, District CMO).
- Interactive checkboxes allow citizens to mark off documents they already possess.

### 4. Direct Official Portal Integration
- Every scheme card includes verified, direct links to official government portals (`pmjay.gov.in`, `pmkisan.gov.in`, `pmsvanidhi.mohua.gov.in`, `scholarships.gov.in`, etc.).
- Direct application links prevent citizens from falling victim to phishing or third-party fee scams.

### 5. Printable Citizen Application Dossier (`@media print`)
- Integrated print stylesheet transforms the digital checklist into an official physical A4 paper dossier.
- Formatted specifically for citizens to hand carry to CSC kiosks, Panchayat secretariats, or bank branches.

### 6. Multilingual Support (8 Indian Languages)
- Clean dropdown language selector supporting **English**, **हिन्दी (Hindi)**, **मराठी (Marathi)**, **ಕನ್ನಡ (Kannada)**, **తెలుగు (Telugu)**, **தமிழ் (Tamil)**, **മലയാളം (Malayalam)**, and **ਪੰਜਾਬੀ (Punjabi)**.
- Translates navigation, wizard questions, scheme categories, and action controls with persistent `localStorage` state.

### 7. Custom Citizen Dashboard (`dashboard.html`)
- **Overview**: Real-time KPIs for eligible schemes, saved bookmarks, document readiness %, and tracked applications.
- **Citizen Profile**: Edit personal, domicile, occupation, income, and special circumstance details synced with the wizard.
- **Saved Schemes & Documentation Progress**: Track required certificates, mark ready documents, and export/print an A4 dossier.
- **Application Tracker**: Track per-scheme status (`Interested`, `Preparing Docs`, `Ready to Apply`, `Submitted`, `Approved`, `Rejected`) and notes.
- **Cloud Account (Optional)**: Sign in with Supabase Email Auth to sync across devices, or use seamlessly in Guest Mode.

### 8. Live Government Schemes Loader (`api/live-schemes.js`)
- Vercel serverless endpoint that verifies official `.gov.in` ministry portals and optionally syncs structured scheme updates from `api.myscheme.gov.in` and `api.data.gov.in` using server-side environment variables (zero keys exposed in frontend code).
- Safely deduplicates and merges updates without overwriting existing translations or eligibility rules, with automatic offline fallback.

---

## 🏗️ Technical Architecture

YojanaSetu follows a modern **JAMstack + BaaS (Backend-as-a-Service)** architecture:

```
┌─────────────────────────────────────────────────────────────┐
│                       Client Browser                        │
│   (Mobile-Responsive HTML5 + TailwindCSS + Vanilla ES6+)    │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
               ▼ (Live Sync)                  ▼ (Offline Fallback)
┌──────────────────────────────┐ ┌────────────────────────────┐
│      Supabase Cloud DB       │ │    Local Memory / Cache    │
│  - Hosted PostgreSQL Engine  │ │  - Built-in 30 Schemes     │
│  - Row Level Security (RLS)  │ │  - LocalStorage State      │
│  - JSONB Criteria Documents  │ │  - Zero Dependency Run     │
└──────────────────────────────┘ └────────────────────────────┘
```

### Dual-Mode Data Layer:
1. **Supabase Cloud Mode (Live)**: Connects to a cloud PostgreSQL database using the `@supabase/supabase-js` v2 library. All scheme criteria, benefits, and documents are fetched in real-time from the database.
2. **Offline Fallback Mode**: If network connectivity drops or the database is unconfigured, the app falls back seamlessly to the local dataset with zero downtime.

---

## 🗄️ Database Schema (PostgreSQL)

The database is built on **Supabase PostgreSQL** with Row Level Security (RLS) enabled:

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `schemes` | Catalog of 30+ government welfare schemes | `id` (PK), `name` (JSONB), `category`, `benefit_amount` (JSONB), `eligibility` (JSONB), `documents` (JSONB), `official_url`, `source_url`, `last_synced_at` |
| `document_registry` | Directory of official certificates & guidelines | `doc_key` (PK), `name` (JSONB), `description` (JSONB), `where_to_get` (JSONB) |
| `saved_schemes` | Bookmarks saved by users | `id` (UUID), `user_id` (FK), `scheme_id` (FK) |
| `user_checklists` | Document readiness tracking | `id` (UUID), `user_id` (FK), `doc_key`, `is_ready` |
| `user_profiles` | Citizen profile JSON synced per user | `user_id` (PK, FK), `profile` (JSONB), `updated_at` |
| `application_tracking` | Per-scheme application status & notes | `id` (UUID), `user_id` (FK), `scheme_id`, `status`, `note` |

---

## 🎨 Civic Liquid Glass Design System

Unlike generic templates, YojanaSetu combines **human-centered Indian civic design standards** with a crisp **Liquid Glass** surface system:
- **Liquid Glass Surfaces**: Translucent frosted cards and floating navigation (`backdrop-filter: blur(24px) saturate(190%)`) with specular inner highlights over a subtle civic ambient backdrop.
- **Civic Color Palette**: Sovereign Emerald (`#065F46`), National Saffron/Amber (`#D97706`), and high-contrast slate typography.
- **Clean Vector Iconography**: Bespoke 1.75px stroke SVG icons for intuitive visual recognition.
- **Accessibility & Mobile-First**: Keyboard focus rings, `prefers-reduced-motion` support, and a native-style mobile bottom navigation bar.

---

## 📋 Flagship Schemes Cataloged (Sample)

| Category | Flagship Schemes Included | Key Entitlement / Benefit |
| :--- | :--- | :--- |
| 🏥 **Healthcare** | Ayushman Bharat (PM-JAY) | ₹5,00,000 / year cashless hospital treatment |
| 🌾 **Agriculture** | PM-KISAN, Kisan Credit Card, PM Fasal Bima, PM-KUSUM | ₹6,000 / yr DBT, 4% credit, solar pump subsidy |
| 🎓 **Education** | Post-Matric Scholarships, NMMSS, Free Coaching | Full tuition + maintenance allowance |
| 💼 **Business & MSME** | PM SVANidhi, PM Mudra Yojana, PM Vishwakarma | ₹50,000 collateral-free loans, toolkit grants |
| 👩 **Women & Child** | Sukanya Samriddhi, PM Matru Vandana, PM Ujjwala | 8.2% tax-free savings, ₹6,000 maternity aid |
| 🛡️ **Social Security** | Atal Pension Yojana, PMSBY, PMJJBY, Senior Pension | ₹5,000 / mo pension, ₹2 Lakh insurance cover |

---

## 📂 Repository File Structure

```
yojana-setu/
├── index.html                        # Main Single Page Application (SPA) entry point
├── dashboard.html                    # Custom Citizen Dashboard UI
├── style.css                         # Liquid Glass design system & @media print styles
├── app.js                            # State management, eligibility matching & UI renders
├── dashboard.js                      # Dashboard overview, profile, tracker & Supabase Auth
├── schemes-data.js                   # Built-in offline database of 30 welfare schemes
├── translations.js                   # 8-language regional translation dictionary
├── supabase-client.js                # Supabase client integration layer & data mapper
├── live-schemes-loader.js            # Frontend live sync loader & safe merge engine
├── api/
│   └── live-schemes.js               # Vercel serverless endpoint for official govt sources
├── supabase-schema.sql               # Base PostgreSQL DDL, RLS security & 30-scheme seed
├── supabase-dashboard-migration.sql  # Dashboard tables & per-user RLS hardening migration
├── .github/workflows/keep-alive.yml  # Scheduled Supabase keep-alive GitHub Action
└── README.md                         # Project documentation & setup guide
```

---

## 🚀 Quick Start / Local Setup

Because YojanaSetu has **zero build dependencies**, you can run it instantly without installing Node.js:

1. **Clone or Download** this repository:
   ```bash
   git clone https://github.com/your-username/yojana-setu.git
   cd yojana-setu
   ```

2. **Open the App**:
   - Simply double-click `index.html` to open it in any web browser.
   - Or start a local server using Python:
     ```bash
     python -m http.server 8000
     ```
     Visit `http://localhost:8000`.

3. **(Optional) Connect to Supabase**:
   - Run `supabase-schema.sql` in your Supabase SQL Editor, followed by `supabase-dashboard-migration.sql`.
   - Enable Email Auth under **Authentication > Providers > Email** for cross-device Dashboard sign-in.

---

## 📄 License
This project is open-source under the [MIT License](LICENSE). Built for empowering Indian citizens through transparent digital public infrastructure.
