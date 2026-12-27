// YojanaSetu - Custom Citizen Dashboard Logic
// Shares localStorage state with index.html and optionally syncs to Supabase per-user tables when signed in.

(function () {
  "use strict";

  const STORAGE_KEYS = {
    LANG: "yojana_lang",
    PROFILE: "yojana_user_profile",
    BOOKMARKS: "yojana_bookmarks",
    CHECKED_DOCS: "yojana_checked_docs",
    TRACKING: "yojana_app_tracking"
  };

  const DEFAULT_PROFILE = {
    name: "",
    age: 24,
    gender: "all",
    state: "All India (Central)",
    area: "all",
    occupation: "farmer",
    income: 200000,
    category: "obc",
    hasBpl: false,
    conditions: []
  };

  const STATUS_OPTIONS = [
    { id: "interested", label: "Interested", color: "bg-slate-100 text-slate-800 border-slate-300" },
    { id: "preparing", label: "Preparing Docs", color: "bg-amber-50 text-amber-900 border-amber-300" },
    { id: "ready", label: "Ready to Apply", color: "bg-sky-50 text-sky-900 border-sky-300" },
    { id: "submitted", label: "Submitted", color: "bg-indigo-50 text-indigo-900 border-indigo-300" },
    { id: "approved", label: "Approved", color: "bg-emerald-50 text-emerald-900 border-emerald-300" },
    { id: "rejected", label: "Rejected", color: "bg-rose-50 text-rose-900 border-rose-300" }
  ];

  const STATES_LIST = [
    "All India (Central)", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
    "Chhattisgarh", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh",
    "Jammu & Kashmir", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
    "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha",
    "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
    "Uttar Pradesh", "Uttarakhand", "West Bengal"
  ];

  const OCCUPATIONS = [
    { id: "farmer", label: "Farmer / Cultivator" },
    { id: "student", label: "Student" },
    { id: "street_vendor", label: "Street Vendor / Hawker" },
    { id: "artisan", label: "Artisan / Weaver / Craftsperson" },
    { id: "small_business", label: "Small Business / MSME" },
    { id: "daily_wage", label: "Daily Wage / Unorganized Worker" },
    { id: "unemployed", label: "Unemployed / Job Seeker" },
    { id: "salaried", label: "Salaried / Regular Employee" },
    { id: "homemaker", label: "Homemaker" },
    { id: "retired", label: "Retired / Senior Citizen" }
  ];

  const CONDITIONS = [
    { id: "has_girl_child_under_10", label: "Have a girl child under 10 years" },
    { id: "is_pregnant_or_lactating", label: "Pregnant or lactating mother" },
    { id: "owns_cultivable_land", label: "Own cultivable agricultural land" },
    { id: "has_disability", label: "Person with Disability (40%+ UDID)" },
    { id: "is_widow", label: "Widow / Single woman head of household" }
  ];

  const NAV_ITEMS = [
    {
      id: "overview",
      label: "Overview",
      hiLabel: "सारांश",
      subtitle: "Summary of your matched schemes, saved bookmarks & readiness",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/></svg>`
    },
    {
      id: "profile",
      label: "Citizen Profile",
      hiLabel: "नागरिक प्रोफ़ाइल",
      subtitle: "Update your personal, income, and domicile details",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
    },
    {
      id: "saved",
      label: "Saved Schemes",
      hiLabel: "सहेजी गई योजनाएं",
      subtitle: "Your bookmarked Central & State welfare schemes",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/></svg>`
    },
    {
      id: "documents",
      label: "Documentation",
      hiLabel: "दस्तावेज़ प्रक्रिया",
      subtitle: "Track required certificates and where to obtain them",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`
    },
    {
      id: "tracker",
      label: "Application Tracker",
      hiLabel: "आवेदन ट्रैकर",
      subtitle: "Monitor submission stages and personal notes",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>`
    },
    {
      id: "account",
      label: "Cloud Account",
      hiLabel: "क्लाउड खाता",
      subtitle: "Sign in with Supabase to sync your dashboard across devices",
      icon: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>`
    }
  ];

  const dashState = {
    lang: localStorage.getItem(STORAGE_KEYS.LANG) || "en",
    section: "overview",
    userProfile: Object.assign({}, DEFAULT_PROFILE, safeJsonParse(localStorage.getItem(STORAGE_KEYS.PROFILE), {})),
    bookmarkedIds: new Set(safeJsonParse(localStorage.getItem(STORAGE_KEYS.BOOKMARKS), [])),
    checkedDocs: new Set(safeJsonParse(localStorage.getItem(STORAGE_KEYS.CHECKED_DOCS), [])),
    tracking: safeJsonParse(localStorage.getItem(STORAGE_KEYS.TRACKING), {}),
    qualifiedSchemes: [],
    supabaseClient: null,
    supabaseUser: null,
    authMode: "signin" // 'signin' | 'signup'
  };

  function safeJsonParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getLocalized(obj) {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[dashState.lang] || obj.en || "";
  }

  function showToast(msg) {
    const el = document.getElementById("dash-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.add("hidden"), 3000);
  }

  // Deterministic Eligibility Evaluator (matches app.js logic)
  function evaluateEligibility(scheme, profile) {
    const elig = scheme.eligibility || {};
    let isEligible = true;
    let score = 100;

    if (profile.age < (elig.minAge ?? 0) || profile.age > (elig.maxAge ?? 120)) {
      isEligible = false;
      score -= 40;
    }
    if (elig.genders && !elig.genders.includes("all") && profile.gender !== "all" && !elig.genders.includes(profile.gender)) {
      isEligible = false;
      score -= 35;
    }
    if (elig.maxIncome && profile.income > elig.maxIncome) {
      isEligible = false;
      score -= 30;
    }
    if (elig.occupations && !elig.occupations.includes("all") && !elig.occupations.includes(profile.occupation)) {
      isEligible = false;
      score -= 30;
    }
    if (elig.categories && !elig.categories.includes("all") && !elig.categories.includes(profile.category)) {
      isEligible = false;
      score -= 25;
    }
    if (elig.areas && !elig.areas.includes("all") && profile.area !== "all" && !elig.areas.includes(profile.area)) {
      isEligible = false;
      score -= 20;
    }
    if (elig.states && !elig.states.includes("all") && profile.state !== "All India (Central)" && !elig.states.includes(profile.state)) {
      isEligible = false;
      score -= 20;
    }
    if (elig.specialConditions && elig.specialConditions.length > 0) {
      const conds = profile.conditions || [];
      let met = false;
      for (const req of elig.specialConditions) {
        if (req === "bpl_or_low_income" && (profile.hasBpl || profile.income <= 250000)) met = true;
        else if (req === "bpl_only" && profile.hasBpl) met = true;
        else if (conds.includes(req)) met = true;
      }
      if (!met) {
        isEligible = false;
        score -= 25;
      }
    }

    return { isEligible, matchScore: Math.max(0, Math.min(100, score)) };
  }

  function calculateAllMatches() {
    const raw = window.SCHEMES_DATA || [];
    dashState.qualifiedSchemes = raw.map((s) => {
      const ev = evaluateEligibility(s, dashState.userProfile);
      return { ...s, isEligible: ev.isEligible, matchScore: ev.matchScore };
    });
  }

  // Document consolidation across Saved Schemes (or Qualified Schemes if no bookmarks yet)
  function getConsolidatedDocuments() {
    const allSchemes = window.SCHEMES_DATA || [];
    const savedList = allSchemes.filter((s) => dashState.bookmarkedIds.has(s.id));
    const sourceList = savedList.length > 0 ? savedList : dashState.qualifiedSchemes.filter((s) => s.isEligible);

    const docMap = new Map();
    const reg = window.DOCUMENT_REGISTRY || {};

    for (const scheme of sourceList) {
      for (const docRaw of (scheme.documents || [])) {
        let canonical = docRaw;
        const lower = docRaw.toLowerCase();
        if (lower.includes("aadhaar")) canonical = "Aadhaar Card";
        else if (lower.includes("ration")) canonical = "Ration Card (BPL / Antyodaya / State Food Security)";
        else if (lower.includes("income")) canonical = "Income Certificate";
        else if (lower.includes("caste")) canonical = "Caste Certificate";
        else if (lower.includes("land") || lower.includes("khasra") || lower.includes("khatauni")) canonical = "Land Record Documents (Khatauni / RoR / Patta)";
        else if (lower.includes("bank") || lower.includes("passbook")) canonical = "Aadhaar-linked Bank Account Passbook";
        else if (lower.includes("udid") || lower.includes("disability")) canonical = "Unique Disability ID (UDID) Card";
        else if (lower.includes("birth")) canonical = "Birth Certificate";

        if (!docMap.has(canonical)) {
          const info = reg[canonical] || {};
          docMap.set(canonical, {
            key: canonical,
            label: getLocalized(info.name) || canonical,
            desc: getLocalized(info.desc) || "",
            whereToGet: getLocalized(info.whereToGet) || "Nearest Common Service Center (CSC) or Tehsil office.",
            schemes: []
          });
        }
        const schemeName = getLocalized(scheme.name);
        const entry = docMap.get(canonical);
        if (!entry.schemes.includes(schemeName)) {
          entry.schemes.push(schemeName);
        }
      }
    }

    return {
      usingSavedOnly: savedList.length > 0,
      schemeCount: sourceList.length,
      docs: Array.from(docMap.values())
    };
  }

  // ---- Supabase Auth & Cloud Sync (Optional, Per-User RLS) ----
  function getSupabaseClient() {
    if (dashState.supabaseClient) return dashState.supabaseClient;
    const cfg = window.YojanaSupabase ? window.YojanaSupabase.getConfig() : {};
    if (cfg.url && cfg.key && window.supabase && typeof window.supabase.createClient === "function") {
      dashState.supabaseClient = window.supabase.createClient(cfg.url, cfg.key);
      return dashState.supabaseClient;
    }
    return null;
  }

  async function initSupabaseAuth() {
    const sb = getSupabaseClient();
    if (!sb) {
      updateAccountPill();
      return;
    }
    try {
      const { data } = await sb.auth.getUser();
      dashState.supabaseUser = (data && data.user) || null;
      if (dashState.supabaseUser) {
        await pullUserDataFromSupabase();
      }
    } catch (e) {
      console.warn("[Dashboard] Supabase auth check:", e.message);
    }
    updateAccountPill();
    renderView();
  }

  async function pullUserDataFromSupabase() {
    const sb = getSupabaseClient();
    if (!sb || !dashState.supabaseUser) return;
    const uid = dashState.supabaseUser.id;

    try {
      // 1. Profile
      const { data: profRow } = await sb.from("user_profiles").select("profile").eq("user_id", uid).maybeSingle();
      if (profRow && profRow.profile && Object.keys(profRow.profile).length > 0) {
        dashState.userProfile = Object.assign({}, DEFAULT_PROFILE, profRow.profile);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(dashState.userProfile));
      }

      // 2. Saved Schemes
      const { data: savedRows } = await sb.from("saved_schemes").select("scheme_id").eq("user_id", uid);
      if (Array.isArray(savedRows) && savedRows.length > 0) {
        savedRows.forEach((r) => dashState.bookmarkedIds.add(r.scheme_id));
        localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(dashState.bookmarkedIds)));
      }

      // 3. Checklists
      const { data: docRows } = await sb.from("user_checklists").select("doc_key, is_ready").eq("user_id", uid);
      if (Array.isArray(docRows) && docRows.length > 0) {
        docRows.forEach((r) => {
          if (r.is_ready) dashState.checkedDocs.add(r.doc_key);
        });
        localStorage.setItem(STORAGE_KEYS.CHECKED_DOCS, JSON.stringify(Array.from(dashState.checkedDocs)));
      }

      // 4. Application Tracking
      const { data: appRows } = await sb.from("application_tracking").select("scheme_id, status, note, updated_at").eq("user_id", uid);
      if (Array.isArray(appRows) && appRows.length > 0) {
        appRows.forEach((r) => {
          dashState.tracking[r.scheme_id] = { status: r.status, note: r.note || "", updatedAt: r.updated_at };
        });
        localStorage.setItem(STORAGE_KEYS.TRACKING, JSON.stringify(dashState.tracking));
      }

      calculateAllMatches();
    } catch (err) {
      console.warn("[Dashboard] Cloud pull warning:", err.message);
    }
  }

  async function pushProfileToSupabase() {
    const sb = getSupabaseClient();
    if (!sb || !dashState.supabaseUser) return;
    await sb.from("user_profiles").upsert({
      user_id: dashState.supabaseUser.id,
      profile: dashState.userProfile,
      updated_at: new Date().toISOString()
    });
  }

  async function pushBookmarkToSupabase(schemeId, isSaved) {
    const sb = getSupabaseClient();
    if (!sb || !dashState.supabaseUser) return;
    if (isSaved) {
      await sb.from("saved_schemes").upsert({ user_id: dashState.supabaseUser.id, scheme_id: schemeId }, { onConflict: "user_id,scheme_id" });
    } else {
      await sb.from("saved_schemes").delete().eq("user_id", dashState.supabaseUser.id).eq("scheme_id", schemeId);
    }
  }

  async function pushDocToSupabase(docKey, isReady) {
    const sb = getSupabaseClient();
    if (!sb || !dashState.supabaseUser) return;
    await sb.from("user_checklists").upsert({
      user_id: dashState.supabaseUser.id,
      doc_key: docKey,
      is_ready: isReady,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,doc_key" });
  }

  async function pushTrackingToSupabase(schemeId, status, note) {
    const sb = getSupabaseClient();
    if (!sb || !dashState.supabaseUser) return;
    await sb.from("application_tracking").upsert({
      user_id: dashState.supabaseUser.id,
      scheme_id: schemeId,
      status,
      note: (note || "").slice(0, 500),
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,scheme_id" });
  }

  // ---- UI Rendering ----
  function updateAccountPill() {
    const dot = document.getElementById("dash-account-dot");
    const lbl = document.getElementById("dash-account-label");
    if (!dot || !lbl) return;

    if (dashState.supabaseUser) {
      dot.className = "w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0";
      lbl.textContent = dashState.userProfile.name || dashState.supabaseUser.email || "Signed In";
    } else {
      dot.className = "w-2 h-2 rounded-full bg-amber-500 shrink-0";
      lbl.textContent = dashState.userProfile.name || "Guest Mode";
    }
  }

  function renderSidebar() {
    const nav = document.getElementById("dash-nav");
    if (!nav) return;

    nav.innerHTML = NAV_ITEMS.map((item) => {
      const active = dashState.section === item.id;
      const text = dashState.lang === "hi" ? item.hiLabel : item.label;
      return `
        <button
          type="button"
          onclick="switchDashSection('${item.id}')"
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all text-left ${
            active
              ? "bg-emerald-700 text-white shadow-sm"
              : "text-emerald-100/85 hover:bg-emerald-900 hover:text-white"
          }">
          ${item.icon}
          <span class="sidebar-lbl truncate">${text}</span>
        </button>
      `;
    }).join("");
  }

  function renderHeader() {
    const current = NAV_ITEMS.find((n) => n.id === dashState.section) || NAV_ITEMS[0];
    const titleEl = document.getElementById("dash-page-title");
    const subEl = document.getElementById("dash-page-subtitle");
    if (titleEl) titleEl.textContent = dashState.lang === "hi" ? current.hiLabel : current.label;
    if (subEl) subEl.textContent = current.subtitle;

    const langs = window.LANGUAGE_OPTIONS || [
      { code: "en", native: "English", name: "English" },
      { code: "hi", native: "हिन्दी", name: "Hindi" }
    ];
    const currentLangObj = langs.find((l) => l.code === dashState.lang) || langs[0];
    const curLangEl = document.getElementById("lang-current-label");
    if (curLangEl) curLangEl.textContent = currentLangObj.native;

    const langMenuEl = document.getElementById("lang-menu");
    if (langMenuEl) {
      langMenuEl.innerHTML = langs.map((l) => {
        const active = l.code === dashState.lang;
        return `
          <button type="button" onclick="setDashLang('${l.code}')" class="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left ${active ? "bg-emerald-800 text-white font-bold" : "text-slate-800 hover:bg-white/80 font-medium"}">
            <span>${l.native} <span class="${active ? "text-emerald-200" : "text-slate-400"} text-[10px] ml-1">${l.name !== l.native ? l.name : ""}</span></span>
            ${active ? `<svg class="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>` : ""}
          </button>
        `;
      }).join("");
    }
  }

  function renderOverview() {
    const eligible = dashState.qualifiedSchemes.filter((s) => s.isEligible);
    const saved = (window.SCHEMES_DATA || []).filter((s) => dashState.bookmarkedIds.has(s.id));
    const docSummary = getConsolidatedDocuments();
    const readyDocs = docSummary.docs.filter((d) => dashState.checkedDocs.has(d.key)).length;
    const totalDocs = docSummary.docs.length;
    const docPct = totalDocs > 0 ? Math.round((readyDocs / totalDocs) * 100) : 0;
    const trackedCount = Object.keys(dashState.tracking).length;
    const p = dashState.userProfile;

    return `
      <div class="space-y-6">
        <!-- KPI Row -->
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Eligible Schemes</span>
            <p class="text-2xl font-black text-emerald-800 mt-1">${eligible.length}</p>
            <p class="text-xs text-slate-500 mt-0.5">Matched to your profile</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs cursor-pointer hover:border-emerald-300" onclick="switchDashSection('saved')">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Saved Schemes</span>
            <p class="text-2xl font-black text-amber-600 mt-1">${saved.length}</p>
            <p class="text-xs text-slate-500 mt-0.5">Bookmarked for action</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs cursor-pointer hover:border-emerald-300" onclick="switchDashSection('documents')">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Docs Readiness</span>
            <p class="text-2xl font-black text-slate-900 mt-1">${docPct}%</p>
            <p class="text-xs text-slate-500 mt-0.5">${readyDocs} of ${totalDocs} ready</p>
          </div>
          <div class="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs cursor-pointer hover:border-emerald-300" onclick="switchDashSection('tracker')">
            <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tracked Apps</span>
            <p class="text-2xl font-black text-emerald-900 mt-1">${trackedCount}</p>
            <p class="text-xs text-slate-500 mt-0.5">Status & notes saved</p>
          </div>
        </div>

        <!-- Two Column Overview -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Citizen Profile Summary -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="font-bold text-slate-900 text-base">Citizen Profile</h2>
              <button onclick="switchDashSection('profile')" class="text-xs font-bold text-emerald-800 hover:underline">Edit</button>
            </div>
            <div class="space-y-2 text-xs text-slate-700">
              <div class="flex justify-between py-1.5 border-b border-slate-100"><span class="text-slate-500">Name</span><span class="font-bold">${escapeHtml(p.name || "Not set (Guest)")}</span></div>
              <div class="flex justify-between py-1.5 border-b border-slate-100"><span class="text-slate-500">Age</span><span class="font-bold">${p.age} yrs</span></div>
              <div class="flex justify-between py-1.5 border-b border-slate-100"><span class="text-slate-500">State / UT</span><span class="font-bold">${escapeHtml(p.state)}</span></div>
              <div class="flex justify-between py-1.5 border-b border-slate-100"><span class="text-slate-500">Occupation</span><span class="font-bold capitalize">${escapeHtml(p.occupation.replace("_", " "))}</span></div>
              <div class="flex justify-between py-1.5 border-b border-slate-100"><span class="text-slate-500">Annual Income</span><span class="font-bold">₹${Number(p.income).toLocaleString("en-IN")}</span></div>
              <div class="flex justify-between py-1.5"><span class="text-slate-500">Category</span><span class="font-bold uppercase">${escapeHtml(p.category)}${p.hasBpl ? " • BPL" : ""}</span></div>
            </div>
          </div>

          <!-- Documentation & Saved Quick View -->
          <div class="lg:col-span-2 space-y-5">
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div class="flex items-center justify-between mb-2">
                <h2 class="font-bold text-slate-900 text-base">Documentation Progress</h2>
                <button onclick="switchDashSection('documents')" class="text-xs font-bold text-emerald-800 hover:underline">Open Checklist →</button>
              </div>
              <p class="text-xs text-slate-500 mb-3">${docSummary.usingSavedOnly ? `Consolidated for your ${docSummary.schemeCount} saved scheme(s)` : `Consolidated for your ${docSummary.schemeCount} eligible scheme(s)`}</p>
              <div class="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                <div class="bg-emerald-700 h-3 rounded-full transition-all" style="width: ${docPct}%"></div>
              </div>
              <div class="mt-2 flex justify-between text-xs font-semibold text-slate-600">
                <span>${readyDocs} / ${totalDocs} documents collected</span>
                <span>${docPct}% complete</span>
              </div>
            </div>

            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs">
              <div class="flex items-center justify-between mb-3">
                <h2 class="font-bold text-slate-900 text-base">Recent Saved Schemes</h2>
                <button onclick="switchDashSection('saved')" class="text-xs font-bold text-emerald-800 hover:underline">View All (${saved.length})</button>
              </div>
              ${saved.length === 0 ? `
                <div class="text-center py-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p class="text-xs text-slate-600 mb-2">You haven't bookmarked any schemes yet.</p>
                  <a href="index.html" class="inline-block px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900">Find Schemes Now</a>
                </div>
              ` : `
                <div class="space-y-2.5">
                  ${saved.slice(0, 3).map((s) => `
                    <div class="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50">
                      <div class="min-w-0">
                        <p class="font-bold text-sm text-slate-900 truncate">${escapeHtml(getLocalized(s.name))}</p>
                        <p class="text-xs text-emerald-800 font-semibold">${escapeHtml(getLocalized(s.benefitAmount))}</p>
                      </div>
                      <button onclick="openOfficialPortal('${escapeHtml(s.officialUrl)}')" class="px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold shrink-0 hover:bg-emerald-900">Portal ↗</button>
                    </div>
                  `).join("")}
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderProfileSection() {
    const p = dashState.userProfile;
    return `
      <form onsubmit="saveDashProfile(event)" class="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-2xs space-y-6 max-w-4xl">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Citizen Full Name</label>
            <input id="prof-name" type="text" value="${escapeHtml(p.name)}" placeholder="e.g. Ramesh Kumar" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-700 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Age (Years)</label>
            <input id="prof-age" type="number" min="1" max="110" value="${Number(p.age)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-700 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Gender</label>
            <select id="prof-gender" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="all" ${p.gender === "all" ? "selected" : ""}>All / Prefer not to say</option>
              <option value="female" ${p.gender === "female" ? "selected" : ""}>Female</option>
              <option value="male" ${p.gender === "male" ? "selected" : ""}>Male</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">State / UT</label>
            <select id="prof-state" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${STATES_LIST.map((st) => `<option value="${escapeHtml(st)}" ${p.state === st ? "selected" : ""}>${escapeHtml(st)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Area Type</label>
            <select id="prof-area" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="all" ${p.area === "all" ? "selected" : ""}>All / Both</option>
              <option value="rural" ${p.area === "rural" ? "selected" : ""}>Rural (Gramin)</option>
              <option value="urban" ${p.area === "urban" ? "selected" : ""}>Urban (Shahri)</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Primary Occupation</label>
            <select id="prof-occupation" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              ${OCCUPATIONS.map((o) => `<option value="${o.id}" ${p.occupation === o.id ? "selected" : ""}>${escapeHtml(o.label)}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Annual Household Income (₹)</label>
            <input id="prof-income" type="number" min="0" step="10000" value="${Number(p.income)}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-emerald-700 focus:outline-none">
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1.5">Social Category</label>
            <select id="prof-category" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white">
              <option value="general" ${p.category === "general" ? "selected" : ""}>General</option>
              <option value="obc" ${p.category === "obc" ? "selected" : ""}>OBC</option>
              <option value="sc" ${p.category === "sc" ? "selected" : ""}>SC</option>
              <option value="st" ${p.category === "st" ? "selected" : ""}>ST</option>
              <option value="ews" ${p.category === "ews" ? "selected" : ""}>EWS</option>
            </select>
          </div>
        </div>

        <div class="pt-2 border-t border-slate-100">
          <label class="flex items-center gap-2.5 cursor-pointer text-sm font-semibold text-slate-800">
            <input id="prof-bpl" type="checkbox" ${p.hasBpl ? "checked" : ""} class="w-4 h-4 accent-emerald-700 rounded">
            <span>I hold a BPL / Antyodaya Ration Card</span>
          </label>
        </div>

        <div class="pt-2 border-t border-slate-100">
          <span class="block text-xs font-bold text-slate-700 uppercase mb-2.5">Special Circumstances</span>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            ${CONDITIONS.map((c) => `
              <label class="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer text-xs font-semibold text-slate-700">
                <input type="checkbox" name="prof-cond" value="${c.id}" ${(p.conditions || []).includes(c.id) ? "checked" : ""} class="w-4 h-4 accent-emerald-700 rounded">
                <span>${escapeHtml(c.label)}</span>
              </label>
            `).join("")}
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <span class="text-xs text-slate-500">Changes automatically update the 5-Step Eligibility Finder.</span>
          <button type="submit" class="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shadow-sm transition-all">
            Save Citizen Profile
          </button>
        </div>
      </form>
    `;
  }

  function renderSavedSection() {
    const saved = dashState.qualifiedSchemes.filter((s) => dashState.bookmarkedIds.has(s.id));
    if (saved.length === 0) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
          <h2 class="text-lg font-bold text-slate-900">No Saved Schemes Yet</h2>
          <p class="text-xs text-slate-500 mt-2 mb-5">Bookmark schemes in the Eligibility Finder to track their documents and application status here.</p>
          <a href="index.html" class="inline-block px-5 py-2.5 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900">Explore Schemes</a>
        </div>
      `;
    }

    return `
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${saved.map((s) => {
          const tracked = dashState.tracking[s.id];
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col justify-between gap-4">
              <div>
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <span class="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${s.isEligible ? "bg-emerald-100 text-emerald-900" : "bg-slate-100 text-slate-600"}">
                      ${s.isEligible ? "Eligible Match" : "Saved Catalog"}
                    </span>
                    <h3 class="font-bold text-base text-slate-900 mt-1.5">${escapeHtml(getLocalized(s.name))}</h3>
                    <p class="text-xs text-slate-500">${escapeHtml(getLocalized(s.ministry))}</p>
                  </div>
                  <button onclick="removeSavedScheme('${escapeHtml(s.id)}')" class="text-xs font-bold text-rose-600 hover:underline shrink-0">Remove</button>
                </div>
                <p class="text-xs text-slate-600 mt-3 line-clamp-2">${escapeHtml(getLocalized(s.shortDescription))}</p>
                <div class="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-900">
                  Benefit: ${escapeHtml(getLocalized(s.benefitAmount))}
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                <button onclick="trackSavedScheme('${escapeHtml(s.id)}')" class="px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-900 text-xs font-bold hover:bg-emerald-100">
                  ${tracked ? `Status: ${escapeHtml(tracked.status)}` : "+ Track Application"}
                </button>
                <button onclick="openOfficialPortal('${escapeHtml(s.officialUrl)}')" class="px-3.5 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900">
                  Visit Official Portal ↗
                </button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderDocumentsSection() {
    const summary = getConsolidatedDocuments();
    const readyCount = summary.docs.filter((d) => dashState.checkedDocs.has(d.key)).length;
    const total = summary.docs.length;
    const pct = total > 0 ? Math.round((readyCount / total) * 100) : 0;

    return `
      <div class="space-y-5">
        <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="flex-1">
            <h2 class="font-bold text-slate-900 text-base">Document Readiness (${readyCount}/${total})</h2>
            <p class="text-xs text-slate-500 mt-0.5">${summary.usingSavedOnly ? `Showing deduplicated documents for your ${summary.schemeCount} saved scheme(s).` : `Showing deduplicated documents for your ${summary.schemeCount} eligible scheme(s).`}</p>
            <div class="w-full bg-slate-100 rounded-full h-2.5 mt-3 overflow-hidden">
              <div class="bg-emerald-700 h-2.5 rounded-full transition-all" style="width: ${pct}%"></div>
            </div>
          </div>
          <button onclick="window.print()" class="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0">
            Print Dossier
          </button>
        </div>

        ${total === 0 ? `
          <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center text-xs text-slate-500">
            No document requirements found. Complete your profile or bookmark schemes first.
          </div>
        ` : `
          <div class="space-y-3">
            ${summary.docs.map((doc) => {
              const checked = dashState.checkedDocs.has(doc.key);
              return `
                <label class="block bg-white rounded-2xl border ${checked ? "border-emerald-300 bg-emerald-50/30" : "border-slate-200"} p-4 cursor-pointer hover:border-emerald-300 transition-all">
                  <div class="flex items-start gap-3">
                    <input type="checkbox" ${checked ? "checked" : ""} onchange="toggleDashDoc('${escapeHtml(doc.key)}')" class="mt-1 w-4 h-4 accent-emerald-700 rounded shrink-0">
                    <div class="flex-1 min-w-0">
                      <div class="flex flex-wrap items-center justify-between gap-2">
                        <span class="font-bold text-sm ${checked ? "line-through text-slate-500" : "text-slate-900"}">${escapeHtml(doc.label)}</span>
                        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${checked ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}">${checked ? "Ready" : "Pending"}</span>
                      </div>
                      ${doc.desc ? `<p class="text-xs text-slate-600 mt-1">${escapeHtml(doc.desc)}</p>` : ""}
                      <p class="text-[11px] text-emerald-800 font-medium mt-1.5">Where to get: ${escapeHtml(doc.whereToGet)}</p>
                      <p class="text-[11px] text-slate-400 mt-1">Required for: ${escapeHtml(doc.schemes.slice(0, 4).join(", "))}${doc.schemes.length > 4 ? ` +${doc.schemes.length - 4} more` : ""}</p>
                    </div>
                  </div>
                </label>
              `;
            }).join("")}
          </div>
        `}
      </div>
    `;
  }

  function renderTrackerSection() {
    const allSchemes = window.SCHEMES_DATA || [];
    const trackedIds = new Set([...dashState.bookmarkedIds, ...Object.keys(dashState.tracking)]);
    const list = allSchemes.filter((s) => trackedIds.has(s.id));

    return `
      <div class="space-y-4">
        <div class="bg-white rounded-2xl border border-slate-200 p-4 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
          <span>Track your application status and notes for saved schemes.</span>
          <span class="font-bold text-emerald-800">${Object.keys(dashState.tracking).length} scheme(s) actively tracked</span>
        </div>

        ${list.length === 0 ? `
          <div class="bg-white rounded-2xl border border-slate-200 p-8 text-center">
            <p class="text-sm font-bold text-slate-900">No Applications Tracked Yet</p>
            <p class="text-xs text-slate-500 mt-1 mb-4">Save schemes from the Eligibility Finder to start tracking your progress.</p>
            <a href="index.html" class="inline-block px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold">Go to Eligibility Finder</a>
          </div>
        ` : list.map((s) => {
          const cur = dashState.tracking[s.id] || { status: "interested", note: "" };
          return `
            <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-2xs space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 class="font-bold text-sm text-slate-900">${escapeHtml(getLocalized(s.name))}</h3>
                  <p class="text-xs text-slate-500">${escapeHtml(s.portalName)}</p>
                </div>
                <select id="track-status-${escapeHtml(s.id)}" class="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-bold bg-white">
                  ${STATUS_OPTIONS.map((opt) => `<option value="${opt.id}" ${cur.status === opt.id ? "selected" : ""}>${opt.label}</option>`).join("")}
                </select>
              </div>
              <div class="flex flex-col sm:flex-row gap-2">
                <input id="track-note-${escapeHtml(s.id)}" type="text" maxlength="500" value="${escapeHtml(cur.note || "")}" placeholder="Add note (e.g., CSC reference number, pending certificate...)" class="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs focus:border-emerald-700 focus:outline-none">
                <button onclick="saveAppTracking('${escapeHtml(s.id)}')" class="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold shrink-0">Save Update</button>
              </div>
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderAccountSection() {
    const sb = getSupabaseClient();
    const cfg = window.YojanaSupabase ? window.YojanaSupabase.getConfig() : {};

    if (!sb) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl space-y-4">
          <h2 class="text-base font-bold text-slate-900">Guest Mode Active (Local Browser Storage)</h2>
          <p class="text-xs text-slate-600 leading-relaxed">
            Your citizen profile, saved schemes, document checklist, and application tracker are currently saved safely in your browser's local storage.
          </p>
          <div class="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1.5">
            <p class="font-bold">Want to sync across devices with Supabase Auth?</p>
            <p>1. Open the <a href="index.html" class="underline font-bold">Eligibility Finder</a> and click <strong>Connect Cloud DB</strong> to enter your Supabase Project URL &amp; anon key.</p>
            <p>2. Run <code>supabase-dashboard-migration.sql</code> in Supabase SQL Editor and enable Email Auth.</p>
          </div>
        </div>
      `;
    }

    if (dashState.supabaseUser) {
      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl space-y-4">
          <div class="flex items-center gap-2 text-emerald-800 font-bold text-sm">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span>Signed in to Supabase Cloud</span>
          </div>
          <div class="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 text-xs space-y-1">
            <p><span class="text-slate-500">Email:</span> <strong>${escapeHtml(dashState.supabaseUser.email)}</strong></p>
            <p><span class="text-slate-500">Project:</span> <span class="font-mono">${escapeHtml(cfg.url)}</span></p>
          </div>
          <div class="flex flex-wrap gap-3">
            <button onclick="manualCloudSync()" class="px-4 py-2 rounded-xl bg-emerald-800 text-white text-xs font-bold hover:bg-emerald-900">Sync Now</button>
            <button onclick="signOutSupabase()" class="px-4 py-2 rounded-xl border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50">Sign Out</button>
          </div>
        </div>
      `;
    }

    const isSignup = dashState.authMode === "signup";
    return `
      <div class="bg-white rounded-2xl border border-slate-200 p-6 max-w-md space-y-4">
        <div>
          <h2 class="text-base font-bold text-slate-900">${isSignup ? "Create Citizen Cloud Account" : "Sign In to Sync Dashboard"}</h2>
          <p class="text-xs text-slate-500 mt-1">Supabase is connected (${escapeHtml(cfg.url)}). Sign in to sync your profile, bookmarks, and tracking across devices.</p>
        </div>
        <form onsubmit="handleSupabaseAuth(event)" class="space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Email Address</label>
            <input id="auth-email" type="email" required placeholder="citizen@example.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input id="auth-pass" type="password" required minlength="6" placeholder="Minimum 6 characters" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm">
          </div>
          <button type="submit" class="w-full py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold">
            ${isSignup ? "Create Account" : "Sign In"}
          </button>
        </form>
        <button onclick="toggleAuthMode()" class="text-xs font-bold text-emerald-800 hover:underline">
          ${isSignup ? "Already have an account? Sign In" : "New user? Create an account"}
        </button>
      </div>
    `;
  }

  function renderView() {
    renderSidebar();
    renderHeader();
    updateAccountPill();

    const view = document.getElementById("dash-view");
    if (!view) return;

    if (dashState.section === "overview") view.innerHTML = renderOverview();
    else if (dashState.section === "profile") view.innerHTML = renderProfileSection();
    else if (dashState.section === "saved") view.innerHTML = renderSavedSection();
    else if (dashState.section === "documents") view.innerHTML = renderDocumentsSection();
    else if (dashState.section === "tracker") view.innerHTML = renderTrackerSection();
    else if (dashState.section === "account") view.innerHTML = renderAccountSection();
  }

  // ---- Global Event Handlers ----
  window.switchDashSection = function (sec) {
    dashState.section = sec;
    closeDashMenu();
    renderView();
  };

  window.toggleDashLangMenu = function (event) {
    if (event) event.stopPropagation();
    const menu = document.getElementById("lang-menu");
    const btn = document.getElementById("lang-dropdown-btn");
    if (!menu) return;
    const isHidden = menu.classList.toggle("hidden");
    if (btn) btn.setAttribute("aria-expanded", String(!isHidden));
  };

  document.addEventListener("click", (e) => {
    const wrap = document.getElementById("lang-dropdown-wrap");
    const menu = document.getElementById("lang-menu");
    if (wrap && menu && !wrap.contains(e.target)) {
      menu.classList.add("hidden");
    }
  });

  window.setDashLang = function (lang) {
    dashState.lang = lang;
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
    const menu = document.getElementById("lang-menu");
    if (menu) menu.classList.add("hidden");
    renderView();
  };

  window.openDashMenu = function () {
    const side = document.getElementById("dash-sidebar");
    const bd = document.getElementById("dash-backdrop");
    if (side) side.classList.remove("-translate-x-full");
    if (bd) bd.classList.remove("hidden");
  };

  window.closeDashMenu = function () {
    const side = document.getElementById("dash-sidebar");
    const bd = document.getElementById("dash-backdrop");
    if (side) side.classList.add("-translate-x-full");
    if (bd) bd.classList.add("hidden");
  };

  window.toggleSidebarCollapse = function () {
    const side = document.getElementById("dash-sidebar");
    if (side) side.classList.toggle("sidebar-collapsed");
  };

  window.saveDashProfile = async function (e) {
    e.preventDefault();
    const conds = Array.from(document.querySelectorAll('input[name="prof-cond"]:checked')).map((el) => el.value);
    dashState.userProfile = {
      name: (document.getElementById("prof-name").value || "").trim(),
      age: Number(document.getElementById("prof-age").value) || 24,
      gender: document.getElementById("prof-gender").value,
      state: document.getElementById("prof-state").value,
      area: document.getElementById("prof-area").value,
      occupation: document.getElementById("prof-occupation").value,
      income: Number(document.getElementById("prof-income").value) || 0,
      category: document.getElementById("prof-category").value,
      hasBpl: Boolean(document.getElementById("prof-bpl").checked),
      conditions: conds
    };

    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(dashState.userProfile));
    calculateAllMatches();
    await pushProfileToSupabase();
    showToast("Citizen profile saved!");
    renderView();
  };

  window.removeSavedScheme = async function (schemeId) {
    dashState.bookmarkedIds.delete(schemeId);
    localStorage.setItem(STORAGE_KEYS.BOOKMARKS, JSON.stringify(Array.from(dashState.bookmarkedIds)));
    await pushBookmarkToSupabase(schemeId, false);
    showToast("Removed from saved schemes");
    renderView();
  };

  window.trackSavedScheme = async function (schemeId) {
    if (!dashState.tracking[schemeId]) {
      dashState.tracking[schemeId] = { status: "preparing", note: "", updatedAt: new Date().toISOString() };
      localStorage.setItem(STORAGE_KEYS.TRACKING, JSON.stringify(dashState.tracking));
      await pushTrackingToSupabase(schemeId, "preparing", "");
    }
    switchDashSection("tracker");
  };

  window.toggleDashDoc = async function (docKey) {
    const isNowChecked = !dashState.checkedDocs.has(docKey);
    if (isNowChecked) dashState.checkedDocs.add(docKey);
    else dashState.checkedDocs.delete(docKey);

    localStorage.setItem(STORAGE_KEYS.CHECKED_DOCS, JSON.stringify(Array.from(dashState.checkedDocs)));
    await pushDocToSupabase(docKey, isNowChecked);
    renderView();
  };

  window.saveAppTracking = async function (schemeId) {
    const statusEl = document.getElementById(`track-status-${schemeId}`);
    const noteEl = document.getElementById(`track-note-${schemeId}`);
    const status = statusEl ? statusEl.value : "interested";
    const note = noteEl ? noteEl.value.slice(0, 500) : "";

    dashState.tracking[schemeId] = { status, note, updatedAt: new Date().toISOString() };
    localStorage.setItem(STORAGE_KEYS.TRACKING, JSON.stringify(dashState.tracking));
    await pushTrackingToSupabase(schemeId, status, note);
    showToast("Application tracking updated!");
    renderView();
  };

  window.openOfficialPortal = function (url) {
    if (!url) return;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  window.toggleAuthMode = function () {
    dashState.authMode = dashState.authMode === "signin" ? "signup" : "signin";
    renderView();
  };

  window.handleSupabaseAuth = async function (e) {
    e.preventDefault();
    const sb = getSupabaseClient();
    if (!sb) return;
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-pass").value;

    try {
      const res = dashState.authMode === "signup"
        ? await sb.auth.signUp({ email, password })
        : await sb.auth.signInWithPassword({ email, password });

      if (res.error) {
        showToast(res.error.message);
        return;
      }
      dashState.supabaseUser = res.data.user;
      if (dashState.supabaseUser) {
        await pullUserDataFromSupabase();
        showToast(dashState.authMode === "signup" ? "Account created! Check email if verification is enabled." : "Signed in & synced!");
      }
      renderView();
    } catch (err) {
      showToast(err.message || "Authentication failed");
    }
  };

  window.manualCloudSync = async function () {
    await pushProfileToSupabase();
    await pullUserDataFromSupabase();
    showToast("Synced with Supabase Cloud!");
    renderView();
  };

  window.signOutSupabase = async function () {
    const sb = getSupabaseClient();
    if (sb) await sb.auth.signOut();
    dashState.supabaseUser = null;
    showToast("Signed out (using local browser mode)");
    renderView();
  };

  // Compatibility bridge for supabase-client.js and live-schemes-loader.js
  window.YojanaApp = {
    calculateAllMatches,
    renderApp: renderView
  };

  document.addEventListener("DOMContentLoaded", () => {
    calculateAllMatches();
    renderView();
    initSupabaseAuth();
  });
})();
