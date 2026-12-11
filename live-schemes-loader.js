// YojanaSetu - Live Government Schemes Loader
// Fetches live scheme updates from /api/live-schemes (myScheme API, data.gov.in, official ministry portals),
// deduplicates and merges safely with Supabase / local SCHEMES_DATA without overwriting valid existing records.

(function () {
  "use strict";

  const LIVE_CACHE_KEY = "yojana_live_schemes_cache_v1";
  const LIVE_ENDPOINT = "/api/live-schemes";

  const loaderState = {
    isLoading: false,
    statusType: "idle", // 'idle' | 'loading' | 'live' | 'verified' | 'fallback' | 'error'
    message: "",
    lastSyncedAt: null,
    sources: [],
    dismissed: false
  };

  function normalizeText(str) {
    return (str || "")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .trim();
  }

  function normalizeUrl(url) {
    return (url || "")
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/+$/, "")
      .trim();
  }

  // Safely merge live schemes & portal checks into existing dataset without duplicates or data loss
  function mergeLiveSchemes(existingList, liveSchemes, portalChecks) {
    const base = Array.isArray(existingList) ? existingList.map((s) => ({ ...s })) : [];
    const byId = new Map();
    const byUrl = new Map();
    const byName = new Map();

    base.forEach((s, idx) => {
      if (s.id) byId.set(s.id, idx);
      if (s.officialUrl) byUrl.set(normalizeUrl(s.officialUrl), idx);
      if (s.name && s.name.en) byName.set(normalizeText(s.name.en), idx);
    });

    let updatedCount = 0;
    let addedCount = 0;

    // 1. Merge full live schemes (e.g. from myScheme API / data.gov.in)
    if (Array.isArray(liveSchemes)) {
      for (const live of liveSchemes) {
        if (!live || !live.name || !live.name.en) continue;

        let matchIdx = byId.get(live.id);
        if (matchIdx === undefined && live.officialUrl) {
          matchIdx = byUrl.get(normalizeUrl(live.officialUrl));
        }
        if (matchIdx === undefined) {
          matchIdx = byName.get(normalizeText(live.name.en));
        }

        if (matchIdx !== undefined) {
          const cur = base[matchIdx];
          // Preserve all valid existing fields (especially Hindi translations & detailed eligibility rules)
          base[matchIdx] = {
            ...cur,
            name: {
              en: cur.name && cur.name.en ? cur.name.en : live.name.en,
              hi: (cur.name && cur.name.hi) || (live.name && live.name.hi) || live.name.en
            },
            shortDescription: {
              en: (cur.shortDescription && cur.shortDescription.en) || (live.shortDescription && live.shortDescription.en) || "",
              hi: (cur.shortDescription && cur.shortDescription.hi) || (live.shortDescription && live.shortDescription.hi) || (cur.shortDescription && cur.shortDescription.en) || ""
            },
            officialUrl: cur.officialUrl || live.officialUrl,
            portalName: cur.portalName || live.portalName,
            sourceUrl: live.sourceUrl || cur.sourceUrl || cur.officialUrl,
            lastSyncedAt: live.lastSyncedAt || new Date().toISOString(),
            tags: Array.isArray(cur.tags) && cur.tags.length > 0 ? cur.tags : (live.tags || [])
          };
          updatedCount++;
        } else if (live.shortDescription && live.shortDescription.en && live.officialUrl) {
          // Only add genuinely new schemes that have verified minimum fields
          const newScheme = {
            id: live.id,
            name: {
              en: live.name.en,
              hi: (live.name && live.name.hi) || live.name.en
            },
            shortDescription: {
              en: live.shortDescription.en,
              hi: (live.shortDescription && live.shortDescription.hi) || live.shortDescription.en
            },
            ministry: {
              en: (live.ministry && live.ministry.en) || "Government of India",
              hi: (live.ministry && live.ministry.hi) || (live.ministry && live.ministry.en) || "भारत सरकार"
            },
            category: live.category || "social_security",
            benefitType: {
              en: (live.benefitType && live.benefitType.en) || "Official Government Benefit",
              hi: (live.benefitType && live.benefitType.hi) || "सरकारी योजना लाभ"
            },
            benefitAmount: {
              en: (live.benefitAmount && live.benefitAmount.en) || "Refer to official portal",
              hi: (live.benefitAmount && live.benefitAmount.hi) || "आधिकारिक पोर्टल देखें"
            },
            officialUrl: live.officialUrl,
            portalName: live.portalName || normalizeUrl(live.officialUrl),
            sourceUrl: live.sourceUrl || live.officialUrl,
            lastSyncedAt: live.lastSyncedAt || new Date().toISOString(),
            tags: Array.isArray(live.tags) ? live.tags : [],
            eligibility: live.eligibility || {
              minAge: 0,
              maxAge: 120,
              genders: ["all"],
              occupations: ["all"],
              maxIncome: 10000000,
              categories: ["all"],
              areas: ["all"],
              states: ["all"],
              specialConditions: []
            },
            criteriaDescriptions: {
              en: (live.criteriaDescriptions && live.criteriaDescriptions.en) || ["Check full eligibility guidelines on the official portal."],
              hi: (live.criteriaDescriptions && live.criteriaDescriptions.hi) || ["आधिकारिक पोर्टल पर विस्तृत पात्रता देखें।"]
            },
            documents: Array.isArray(live.documents) && live.documents.length ? live.documents : ["Aadhaar Card"],
            applicationSteps: {
              en: (live.applicationSteps && live.applicationSteps.en) || [`Visit ${live.officialUrl} to apply online.`],
              hi: (live.applicationSteps && live.applicationSteps.hi) || [`ऑनलाइन आवेदन के लिए ${live.officialUrl} पर जाएं।`]
            }
          };

          const newIdx = base.length;
          base.push(newScheme);
          byId.set(newScheme.id, newIdx);
          byUrl.set(normalizeUrl(newScheme.officialUrl), newIdx);
          byName.set(normalizeText(newScheme.name.en), newIdx);
          addedCount++;
        }
      }
    }

    // 2. Attach verified portal reachability & sourceUrl from official ministry portal checks
    if (Array.isArray(portalChecks)) {
      for (const check of portalChecks) {
        if (!check || !check.reachable) continue;
        const idx = byId.get(check.id);
        if (idx !== undefined) {
          base[idx].sourceUrl = base[idx].sourceUrl || check.sourceUrl || check.url;
          base[idx].lastSyncedAt = check.checkedAt || base[idx].lastSyncedAt;
          base[idx].portalVerified = true;
        }
      }
    }

    return {
      schemes: base,
      updatedCount,
      addedCount
    };
  }

  function updateBannerAndButtonUI() {
    const btn = document.getElementById("live-sync-btn");
    const btnIcon = document.getElementById("live-sync-icon");
    const btnText = document.getElementById("live-sync-text");
    const banner = document.getElementById("live-sync-banner");
    const bannerText = document.getElementById("live-sync-banner-text");

    if (btn && btnText && btnIcon) {
      if (loaderState.isLoading) {
        btn.disabled = true;
        btnIcon.classList.add("animate-spin");
        btnText.textContent = "Syncing...";
      } else {
        btn.disabled = false;
        btnIcon.classList.remove("animate-spin");
        btnText.textContent = loaderState.statusType === "live" ? "Live Synced" : "Sync Live";
      }
    }

    if (banner && bannerText) {
      if (loaderState.dismissed && !loaderState.isLoading) {
        banner.classList.add("hidden");
        return;
      }

      if (loaderState.isLoading) {
        banner.className = "mb-6 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs text-emerald-900 flex items-center justify-between gap-3 shadow-xs";
        bannerText.innerHTML = `<span class="inline-flex items-center gap-2 font-semibold"><span class="w-3.5 h-3.5 border-2 border-emerald-700 border-t-transparent rounded-full animate-spin inline-block"></span>Fetching latest government scheme updates from official sources...</span>`;
        banner.classList.remove("hidden");
      } else if (loaderState.statusType === "live") {
        banner.className = "mb-6 rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950 flex items-center justify-between gap-3 shadow-xs";
        bannerText.innerHTML = `<span class="font-semibold">✅ ${loaderState.message}</span>`;
        banner.classList.remove("hidden");
      } else if (loaderState.statusType === "verified") {
        banner.className = "mb-6 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-xs text-teal-950 flex items-center justify-between gap-3 shadow-xs";
        bannerText.innerHTML = `<span class="font-medium">🏛️ ${loaderState.message}</span>`;
        banner.classList.remove("hidden");
      } else if (loaderState.statusType === "fallback" || loaderState.statusType === "error") {
        banner.className = "mb-6 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs text-amber-950 flex items-center justify-between gap-3 shadow-xs";
        bannerText.innerHTML = `<span class="font-medium">⚠️ ${loaderState.message}</span>`;
        banner.classList.remove("hidden");
      } else {
        banner.classList.add("hidden");
      }
    }
  }

  window.dismissLiveSyncBanner = function () {
    loaderState.dismissed = true;
    updateBannerAndButtonUI();
  };

  async function syncLiveSchemes(options = {}) {
    const userInitiated = Boolean(options.userInitiated);
    if (loaderState.isLoading) return;

    loaderState.isLoading = true;
    loaderState.dismissed = false;
    loaderState.statusType = "loading";
    updateBannerAndButtonUI();

    try {
      // Cannot call relative /api/live-schemes when opened directly via file://
      if (window.location.protocol === "file:") {
        throw new Error("Opened as local file (file://). Using verified local dataset.");
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const resp = await fetch(LIVE_ENDPOINT, {
        method: "GET",
        headers: { "Accept": "application/json" },
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      if (!resp.ok) {
        throw new Error(`Live endpoint returned HTTP ${resp.status}.`);
      }

      const payload = await resp.json();
      if (!payload || !payload.ok) {
        throw new Error("Unexpected response from live scheme loader.");
      }

      loaderState.sources = payload.sources || [];
      loaderState.lastSyncedAt = payload.fetchedAt || new Date().toISOString();

      const liveSchemes = Array.isArray(payload.schemes) ? payload.schemes : [];
      const portalChecks = Array.isArray(payload.portalChecks) ? payload.portalChecks : [];
      const reachablePortals = portalChecks.filter((p) => p.reachable).length;

      const merged = mergeLiveSchemes(window.SCHEMES_DATA || [], liveSchemes, portalChecks);
      window.SCHEMES_DATA = merged.schemes;

      // Cache recent live payload locally for offline resilience
      try {
        localStorage.setItem(
          LIVE_CACHE_KEY,
          JSON.stringify({
            fetchedAt: loaderState.lastSyncedAt,
            schemes: liveSchemes,
            portalChecks
          })
        );
      } catch (storageErr) {
        console.warn("[LiveLoader] Cache write skipped:", storageErr);
      }

      // Refresh eligibility matching engine & UI
      if (window.YojanaApp && window.YojanaApp.calculateAllMatches) {
        window.YojanaApp.calculateAllMatches();
        window.YojanaApp.renderApp();
      }

      if (liveSchemes.length > 0) {
        loaderState.statusType = "live";
        loaderState.message = `Live sync complete: ${merged.addedCount} new, ${merged.updatedCount} updated from official APIs (${reachablePortals}/${portalChecks.length} ministry portals verified).`;
      } else if (reachablePortals > 0) {
        loaderState.statusType = "verified";
        const mySchemeSrc = loaderState.sources.find((s) => s.source === "myscheme.gov.in");
        const keyNote = mySchemeSrc && mySchemeSrc.status === "auth_required"
          ? " (Set MYSCHEME_API_KEY in Vercel to pull full myScheme API catalog)"
          : "";
        loaderState.message = `Verified ${reachablePortals}/${portalChecks.length} official ministry portals live. Using Supabase & verified dataset${keyNote}.`;
      } else {
        loaderState.statusType = "fallback";
        loaderState.message = "Live government sources did not return updates. Using verified Supabase / local dataset.";
      }
    } catch (err) {
      console.warn("[LiveLoader] Fallback to Supabase / local dataset:", err.message);
      loaderState.statusType = "fallback";
      if (userInitiated) {
        loaderState.message = `Live sync unavailable (${err.message}). Using verified Supabase / local fallback dataset.`;
      } else {
        // Keep silent on initial auto-check if running locally without /api server, unless user clicked Sync
        loaderState.dismissed = window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
        loaderState.message = `Live sync unavailable (${err.message}). Using verified Supabase / local fallback dataset.`;
      }
    } finally {
      loaderState.isLoading = false;
      updateBannerAndButtonUI();
    }
  }

  window.syncLiveSchemes = function () {
    return syncLiveSchemes({ userInitiated: true });
  };

  window.YojanaLiveLoader = {
    syncLiveSchemes,
    mergeLiveSchemes,
    getState: () => ({ ...loaderState })
  };

  // Run after DOMContentLoaded (after Supabase client kicks off)
  document.addEventListener("DOMContentLoaded", () => {
    setTimeout(() => {
      syncLiveSchemes({ userInitiated: false });
    }, 600);
  });
})();
