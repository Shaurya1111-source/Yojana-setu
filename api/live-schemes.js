// Vercel Serverless Function: /api/live-schemes
// Fetches live scheme data from official Indian government APIs & ministry portals
// without exposing API keys or Supabase service-role credentials to the browser.

const OFFICIAL_MINISTRY_PORTALS = [
  { id: "pm-jay", url: "https://beneficiary.nha.gov.in" },
  { id: "pm-kisan", url: "https://pmkisan.gov.in" },
  { id: "pm-svanidhi", url: "https://pmsvanidhi.mohua.gov.in" },
  { id: "pm-fasal-bima", url: "https://pmfby.gov.in" },
  { id: "pm-ujjwala", url: "https://www.pmuy.gov.in" },
  { id: "post-matric-sc-st", url: "https://scholarships.gov.in" },
  { id: "pm-awas-gramin", url: "https://pmayg.dord.gov.in" },
  { id: "atal-pension", url: "https://www.jansuraksha.gov.in" },
  { id: "pm-kvy-skill", url: "https://www.skillindiadigital.gov.in" }
];

function stripHtml(html) {
  if (!html || typeof html !== "string") return "";
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function mapCategory(rawCategory, tags = []) {
  const text = `${rawCategory || ""} ${(tags || []).join(" ")}`.toLowerCase();
  if (text.includes("health") || text.includes("medical") || text.includes("wellness")) return "health";
  if (text.includes("agri") || text.includes("farmer") || text.includes("rural")) return "agriculture";
  if (text.includes("educat") || text.includes("scholar") || text.includes("skill") || text.includes("student")) return "education";
  if (text.includes("hous") || text.includes("shelter")) return "housing";
  if (text.includes("business") || text.includes("entrepreneur") || text.includes("msme") || text.includes("loan")) return "business";
  if (text.includes("women") || text.includes("child") || text.includes("matern")) return "women";
  if (text.includes("pension") || text.includes("senior")) return "pension";
  return "social_security";
}

function extractTextList(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((item) => {
        if (typeof item === "string") return stripHtml(item);
        if (item && typeof item === "object") {
          return stripHtml(item.text || item.title || item.description || item.name || "");
        }
        return "";
      })
      .filter(Boolean);
  }
  if (typeof val === "string") {
    const cleaned = stripHtml(val);
    return cleaned ? [cleaned] : [];
  }
  return [];
}

function normalizeHostname(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function normalizeMySchemeItem(item, detail, nowIso) {
  const fields = item.fields || item;
  const slug = fields.slug || item.id || "";
  const enName = stripHtml(fields.schemeName || fields.schemeShortTitle || "");
  if (!enName) return null;

  const detailData = detail && (detail.data || detail.en || detail);
  const basic = (detailData && detailData.basicDetails) || {};
  const schemeContent = (detailData && detailData.schemeContent) || {};
  const eligibilityData = (detailData && detailData.eligibilityCriteria) || {};
  const appProcess = (detailData && detailData.applicationProcess) || [];
  const docsData = (detailData && detailData.documents_required) || [];

  const descEn = stripHtml(
    schemeContent.briefDescription ||
    fields.briefDescription ||
    basic.schemeShortTitle ||
    ""
  );

  const ministryEn = stripHtml(
    (basic.nodalMinistryName && basic.nodalMinistryName.label) ||
    fields.nodalMinistryName ||
    "Government of India"
  );

  const rawCategories = Array.isArray(fields.schemeCategory)
    ? fields.schemeCategory
    : basic.schemeCategory
      ? [basic.schemeCategory.label || basic.schemeCategory]
      : [];

  const tags = Array.isArray(fields.tags)
    ? fields.tags.map((t) => stripHtml(typeof t === "string" ? t : t.label || "")).filter(Boolean)
    : [];

  const benefitList = extractTextList(schemeContent.benefits || fields.benefits);
  const benefitAmountEn = benefitList[0] ? benefitList[0].slice(0, 140) : "";

  const criteriaList = extractTextList(
    eligibilityData.eligibilityDescription || fields.eligibilityDescription
  );

  const documents = extractTextList(docsData.length ? docsData : fields.documentsRequired);

  const stepsEn = [];
  if (Array.isArray(appProcess)) {
    for (const proc of appProcess) {
      if (proc && proc.process) {
        stepsEn.push(...extractTextList(proc.process));
      } else {
        stepsEn.push(...extractTextList(proc));
      }
    }
  } else {
    stepsEn.push(...extractTextList(appProcess));
  }

  const sourceUrl = slug ? `https://www.myscheme.gov.in/schemes/${slug}` : "https://www.myscheme.gov.in/";
  const officialUrl =
    (basic.schemeUrl && String(basic.schemeUrl).startsWith("http") && basic.schemeUrl) ||
    (fields.schemeUrl && String(fields.schemeUrl).startsWith("http") && fields.schemeUrl) ||
    sourceUrl;

  return {
    id: slug || enName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
    name: { en: enName },
    shortDescription: descEn ? { en: descEn } : null,
    ministry: { en: ministryEn },
    category: mapCategory(rawCategories.join(" "), tags),
    benefitType: { en: "Official Government Benefit" },
    benefitAmount: benefitAmountEn ? { en: benefitAmountEn } : null,
    officialUrl,
    portalName: normalizeHostname(officialUrl) || "myscheme.gov.in",
    sourceUrl,
    tags: tags.slice(0, 6),
    eligibility: {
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
    criteriaDescriptions: criteriaList.length ? { en: criteriaList.slice(0, 6) } : null,
    documents: documents.slice(0, 10),
    applicationSteps: stepsEn.length ? { en: stepsEn.slice(0, 6) } : null,
    lastSyncedAt: nowIso
  };
}

async function fetchFromMyScheme(keyword, nowIso) {
  const apiKey = process.env.MYSCHEME_API_KEY;
  if (!apiKey) {
    return {
      sourceStatus: {
        source: "myscheme.gov.in",
        status: "auth_required",
        message: "MYSCHEME_API_KEY not configured on server (official API requires x-api-key)."
      },
      schemes: []
    };
  }

  const qParam = encodeURIComponent("[]");
  const kwParam = encodeURIComponent(keyword || "");
  const searchUrl = `https://api.myscheme.gov.in/search/v4/schemes?lang=en&q=${qParam}&keyword=${kwParam}&sort=&from=0&size=15`;

  try {
    const resp = await fetch(searchUrl, {
      headers: {
        "Accept": "application/json",
        "Origin": "https://www.myscheme.gov.in",
        "x-api-key": apiKey
      },
      signal: AbortSignal.timeout(6000)
    });

    if (!resp.ok) {
      return {
        sourceStatus: {
          source: "myscheme.gov.in",
          status: resp.status === 401 || resp.status === 403 ? "auth_required" : "error",
          httpStatus: resp.status,
          message: `myScheme API responded with HTTP ${resp.status}.`
        },
        schemes: []
      };
    }

    const json = await resp.json();
    const hits =
      (json.data && json.data.hits && json.data.hits.items) ||
      (json.data && json.data.schemes) ||
      (Array.isArray(json.data) ? json.data : []);

    // Fetch detailed info for up to 8 schemes in parallel
    const topHits = hits.slice(0, 12);
    const detailResults = await Promise.allSettled(
      topHits.slice(0, 8).map(async (item) => {
        const slug = (item.fields && item.fields.slug) || item.slug;
        if (!slug) return null;
        const detailUrl = `https://api.myscheme.gov.in/schemes/v4/public/schemes?lang=en&slug=${encodeURIComponent(slug)}`;
        const dResp = await fetch(detailUrl, {
          headers: {
            "Accept": "application/json",
            "Origin": "https://www.myscheme.gov.in",
            "x-api-key": apiKey
          },
          signal: AbortSignal.timeout(4000)
        });
        if (!dResp.ok) return null;
        return dResp.json();
      })
    );

    const schemes = [];
    topHits.forEach((item, idx) => {
      const detail =
        idx < detailResults.length && detailResults[idx].status === "fulfilled"
          ? detailResults[idx].value
          : null;
      const normalized = normalizeMySchemeItem(item, detail, nowIso);
      if (normalized) schemes.push(normalized);
    });

    return {
      sourceStatus: {
        source: "myscheme.gov.in",
        status: "ok",
        count: schemes.length,
        message: `Fetched ${schemes.length} live schemes from api.myscheme.gov.in.`
      },
      schemes
    };
  } catch (err) {
    return {
      sourceStatus: {
        source: "myscheme.gov.in",
        status: "error",
        message: err.message || "Failed to reach api.myscheme.gov.in"
      },
      schemes: []
    };
  }
}

async function fetchFromDataGov(nowIso) {
  const apiKey = process.env.DATA_GOV_API_KEY;
  const resourceId = process.env.DATA_GOV_RESOURCE_ID;
  if (!apiKey || !resourceId) {
    return {
      sourceStatus: {
        source: "data.gov.in",
        status: "not_configured",
        message: "DATA_GOV_API_KEY / DATA_GOV_RESOURCE_ID not configured on server."
      },
      schemes: []
    };
  }

  try {
    const url = `https://api.data.gov.in/resource/${encodeURIComponent(resourceId)}?api-key=${encodeURIComponent(apiKey)}&format=json&limit=20`;
    const resp = await fetch(url, {
      headers: { "Accept": "application/json" },
      signal: AbortSignal.timeout(5000)
    });
    if (!resp.ok) {
      return {
        sourceStatus: {
          source: "data.gov.in",
          status: "error",
          httpStatus: resp.status,
          message: `data.gov.in API responded with HTTP ${resp.status}.`
        },
        schemes: []
      };
    }
    const json = await resp.json();
    const records = Array.isArray(json.records) ? json.records : [];
    const schemes = [];
    for (const rec of records) {
      const title = stripHtml(rec.scheme_name || rec.scheme || rec.title || rec.name_of_scheme || "");
      if (!title) continue;
      const desc = stripHtml(rec.description || rec.objective || rec.details || "");
      const ministry = stripHtml(rec.ministry || rec.department || "Government of India");
      const urlVal = rec.official_url || rec.website || rec.url || "https://data.gov.in/";
      schemes.push({
        id: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
        name: { en: title },
        shortDescription: desc ? { en: desc } : null,
        ministry: { en: ministry },
        category: mapCategory(rec.sector || rec.category || ministry, []),
        benefitType: { en: "Official Government Scheme" },
        benefitAmount: rec.benefit ? { en: stripHtml(String(rec.benefit)) } : null,
        officialUrl: String(urlVal).startsWith("http") ? urlVal : "https://data.gov.in/",
        portalName: normalizeHostname(urlVal) || "data.gov.in",
        sourceUrl: `https://data.gov.in/resource/${resourceId}`,
        tags: [],
        eligibility: {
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
        criteriaDescriptions: null,
        documents: [],
        applicationSteps: null,
        lastSyncedAt: nowIso
      });
    }
    return {
      sourceStatus: {
        source: "data.gov.in",
        status: "ok",
        count: schemes.length,
        message: `Fetched ${schemes.length} records from data.gov.in.`
      },
      schemes
    };
  } catch (err) {
    return {
      sourceStatus: {
        source: "data.gov.in",
        status: "error",
        message: err.message || "Failed to reach api.data.gov.in"
      },
      schemes: []
    };
  }
}

async function checkOfficialMinistryPortals(nowIso) {
  const results = await Promise.allSettled(
    OFFICIAL_MINISTRY_PORTALS.map(async (portal) => {
      const resp = await fetch(portal.url, {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; YojanaSetu/1.0; +https://yojana-setu.vercel.app)",
          "Accept": "text/html,application/xhtml+xml"
        },
        signal: AbortSignal.timeout(3500)
      });

      if (!resp.ok) {
        return {
          id: portal.id,
          url: portal.url,
          reachable: false,
          httpStatus: resp.status,
          checkedAt: nowIso
        };
      }

      const html = await resp.text();
      const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const descMatch =
        html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([\s\S]*?)["']/i) ||
        html.match(/<meta[^>]+content=["']([\s\S]*?)["'][^>]+name=["']description["']/i);

      return {
        id: portal.id,
        url: portal.url,
        sourceUrl: portal.url,
        reachable: true,
        httpStatus: resp.status,
        title: titleMatch ? stripHtml(titleMatch[1]).slice(0, 120) : "",
        metaDescription: descMatch ? stripHtml(descMatch[1]).slice(0, 260) : "",
        checkedAt: nowIso
      };
    })
  );

  return results.map((r, idx) =>
    r.status === "fulfilled"
      ? r.value
      : {
          id: OFFICIAL_MINISTRY_PORTALS[idx].id,
          url: OFFICIAL_MINISTRY_PORTALS[idx].url,
          reachable: false,
          error: r.reason ? r.reason.message : "Timeout",
          checkedAt: nowIso
        }
  );
}

async function syncToSupabaseServerSide(liveSchemes, portalChecks, nowIso) {
  const supabaseUrl = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return { synced: false, reason: "Server-side Supabase credentials not configured." };
  }

  try {
    // Fetch existing schemes so we never overwrite valid fields with empty/incomplete data
    const existingResp = await fetch(`${supabaseUrl}/rest/v1/schemes?select=*`, {
      headers: {
        "apikey": serviceKey,
        "Authorization": `Bearer ${serviceKey}`
      },
      signal: AbortSignal.timeout(4000)
    });

    const existingRows = existingResp.ok ? await existingResp.json() : [];
    const byId = new Map(existingRows.map((r) => [r.id, r]));

    const rowsToUpsert = [];

    // 1. Merge full live schemes (only when meaningful fields exist)
    for (const s of liveSchemes) {
      const existing = byId.get(s.id);
      if (existing) {
        rowsToUpsert.push({
          ...existing,
          name: { ...(existing.name || {}), ...(s.name || {}) },
          short_description: s.shortDescription && s.shortDescription.en
            ? { ...(existing.short_description || {}), ...s.shortDescription }
            : existing.short_description,
          official_url: s.officialUrl || existing.official_url,
          portal_name: s.portalName || existing.portal_name,
          source_url: s.sourceUrl || existing.source_url,
          last_synced_at: nowIso,
          updated_at: nowIso
        });
      } else if (s.name && s.name.en && s.shortDescription && s.shortDescription.en) {
        rowsToUpsert.push({
          id: s.id,
          name: s.name,
          short_description: s.shortDescription,
          ministry: s.ministry || { en: "Government of India" },
          category: s.category || "social_security",
          benefit_type: s.benefitType || { en: "Government Benefit" },
          benefit_amount: s.benefitAmount || { en: "See official portal" },
          official_url: s.officialUrl,
          portal_name: s.portalName,
          source_url: s.sourceUrl || s.officialUrl,
          last_synced_at: nowIso,
          tags: s.tags || [],
          eligibility: s.eligibility,
          criteria_descriptions: s.criteriaDescriptions || { en: ["Refer to official portal for detailed eligibility."] },
          documents: s.documents && s.documents.length ? s.documents : ["Aadhaar Card"],
          application_steps: s.applicationSteps || { en: [`Apply online at ${s.officialUrl}`] }
        });
      }
    }

    // 2. Update last_synced_at / source_url for verified reachable ministry portals
    for (const check of portalChecks) {
      if (!check.reachable) continue;
      const existing = byId.get(check.id);
      if (existing && !rowsToUpsert.some((r) => r.id === check.id)) {
        rowsToUpsert.push({
          ...existing,
          source_url: existing.source_url || check.sourceUrl,
          last_synced_at: nowIso,
          updated_at: nowIso
        });
      }
    }

    if (rowsToUpsert.length === 0) {
      return { synced: true, updatedCount: 0 };
    }

    const upsertResp = await fetch(`${supabaseUrl}/rest/v1/schemes`, {
      method: "POST",
      headers: {
        "apikey": serviceKey,
        "Authorization": `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
        "Prefer": "resolution=merge-duplicates"
      },
      body: JSON.stringify(rowsToUpsert),
      signal: AbortSignal.timeout(5000)
    });

    return {
      synced: upsertResp.ok,
      updatedCount: upsertResp.ok ? rowsToUpsert.length : 0,
      status: upsertResp.status
    };
  } catch (err) {
    return { synced: false, reason: err.message };
  }
}

module.exports = async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Cache-Control", "s-maxage=300, stale-while-revalidate=600");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  const nowIso = new Date().toISOString();
  const keyword = (req.query && req.query.keyword) || "";

  const [mySchemeResult, dataGovResult, portalChecks] = await Promise.all([
    fetchFromMyScheme(keyword, nowIso),
    fetchFromDataGov(nowIso),
    checkOfficialMinistryPortals(nowIso)
  ]);

  const combinedSchemes = [...mySchemeResult.schemes, ...dataGovResult.schemes];
  const reachablePortals = portalChecks.filter((p) => p.reachable).length;

  const supabaseSyncResult = await syncToSupabaseServerSide(combinedSchemes, portalChecks, nowIso);

  return res.status(200).json({
    ok: true,
    fetchedAt: nowIso,
    sources: [
      mySchemeResult.sourceStatus,
      dataGovResult.sourceStatus,
      {
        source: "official-ministry-portals",
        status: reachablePortals > 0 ? "ok" : "unreachable",
        reachableCount: reachablePortals,
        totalChecked: portalChecks.length,
        message: `Verified ${reachablePortals}/${portalChecks.length} official ministry portals.`
      }
    ],
    schemes: combinedSchemes,
    portalChecks,
    supabaseSync: supabaseSyncResult
  });
};
