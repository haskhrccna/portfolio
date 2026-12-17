import { supabase } from "@/integrations/supabase/client";

// One visit is recorded per browser tab session. Nothing personal is stored:
// no IP address, only the referring site's host name, the device type, the
// browser, and a country guessed from the browser's time zone.

const VISIT_KEY = "pf_visit";
const MAX_TRACKED_SECONDS = 2 * 60 * 60;
const HEARTBEAT_MS = 30_000;

// IANA time zone → ISO country code, for the zones visitors are most likely
// to use. Unknown zones leave the country empty rather than guessing.
const TIMEZONE_COUNTRY: Record<string, string> = {
  "Asia/Dubai": "AE", "Asia/Muscat": "OM", "Asia/Qatar": "QA", "Asia/Bahrain": "BH",
  "Asia/Kuwait": "KW", "Asia/Riyadh": "SA", "Asia/Baghdad": "IQ", "Asia/Amman": "JO",
  "Asia/Beirut": "LB", "Asia/Damascus": "SY", "Asia/Jerusalem": "IL", "Asia/Gaza": "PS",
  "Asia/Hebron": "PS", "Asia/Aden": "YE", "Asia/Tehran": "IR", "Asia/Karachi": "PK",
  "Asia/Kolkata": "IN", "Asia/Calcutta": "IN", "Asia/Dhaka": "BD", "Asia/Colombo": "LK",
  "Asia/Kathmandu": "NP", "Asia/Kabul": "AF", "Asia/Tashkent": "UZ", "Asia/Almaty": "KZ",
  "Asia/Baku": "AZ", "Asia/Tbilisi": "GE", "Asia/Yerevan": "AM", "Asia/Bangkok": "TH",
  "Asia/Jakarta": "ID", "Asia/Kuala_Lumpur": "MY", "Asia/Singapore": "SG", "Asia/Manila": "PH",
  "Asia/Ho_Chi_Minh": "VN", "Asia/Hong_Kong": "HK", "Asia/Shanghai": "CN", "Asia/Taipei": "TW",
  "Asia/Seoul": "KR", "Asia/Tokyo": "JP", "Europe/Istanbul": "TR", "Europe/London": "GB",
  "Europe/Dublin": "IE", "Europe/Lisbon": "PT", "Europe/Madrid": "ES", "Europe/Paris": "FR",
  "Europe/Brussels": "BE", "Europe/Amsterdam": "NL", "Europe/Luxembourg": "LU",
  "Europe/Berlin": "DE", "Europe/Zurich": "CH", "Europe/Vienna": "AT", "Europe/Rome": "IT",
  "Europe/Prague": "CZ", "Europe/Warsaw": "PL", "Europe/Budapest": "HU", "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO", "Europe/Copenhagen": "DK", "Europe/Helsinki": "FI", "Europe/Athens": "GR",
  "Europe/Bucharest": "RO", "Europe/Sofia": "BG", "Europe/Kiev": "UA", "Europe/Kyiv": "UA",
  "Europe/Moscow": "RU", "Europe/Belgrade": "RS", "Africa/Cairo": "EG", "Africa/Khartoum": "SD",
  "Africa/Tripoli": "LY", "Africa/Tunis": "TN", "Africa/Algiers": "DZ", "Africa/Casablanca": "MA",
  "Africa/Lagos": "NG", "Africa/Accra": "GH", "Africa/Nairobi": "KE", "Africa/Addis_Ababa": "ET",
  "Africa/Johannesburg": "ZA", "Africa/Dar_es_Salaam": "TZ", "Africa/Kampala": "UG",
  "America/New_York": "US", "America/Chicago": "US", "America/Denver": "US",
  "America/Phoenix": "US", "America/Los_Angeles": "US", "America/Anchorage": "US",
  "Pacific/Honolulu": "US", "America/Detroit": "US", "America/Toronto": "CA",
  "America/Vancouver": "CA", "America/Edmonton": "CA", "America/Winnipeg": "CA",
  "America/Halifax": "CA", "America/Mexico_City": "MX", "America/Bogota": "CO",
  "America/Lima": "PE", "America/Santiago": "CL", "America/Sao_Paulo": "BR",
  "America/Argentina/Buenos_Aires": "AR", "Australia/Sydney": "AU", "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU", "Australia/Perth": "AU", "Australia/Adelaide": "AU",
  "Pacific/Auckland": "NZ",
};

const SEARCH_HOSTS = /(^|\.)(google|bing|duckduckgo|yahoo|yandex|baidu|ecosia|brave)\./i;
const SOCIAL_HOSTS = /(^|\.)(facebook|fb|instagram|twitter|x|whatsapp|telegram|reddit|youtube|tiktok)\.|^t\.co$/i;

const randomId = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
      });

export const describeDevice = (ua: string) => {
  const device = /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)
    ? "Tablet"
    : /Mobi|iPhone|iPod|Android/i.test(ua)
      ? "Mobile"
      : "Desktop";

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Firefox|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome|CriOS/.test(ua)
            ? "Chrome"
            : /Safari/.test(ua)
              ? "Safari"
              : "Other";

  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X|Macintosh/.test(ua)
          ? "macOS"
          : /Linux|CrOS/.test(ua)
            ? "Linux"
            : "Other";

  return { device, browser, os };
};

export const describeSource = (referrerHost: string | null, utmSource: string | null) => {
  if (utmSource) {
    const s = utmSource.toLowerCase();
    if (s.includes("linkedin")) return "LinkedIn";
    if (s.includes("google") || s.includes("bing")) return "Search";
    if (s.includes("mail")) return "Email";
    return "Campaign";
  }
  if (!referrerHost) return "Direct";
  if (/(^|\.)linkedin\.com$|^lnkd\.in$/i.test(referrerHost)) return "LinkedIn";
  if (/(^|\.)github\.com$/i.test(referrerHost)) return "GitHub";
  if (/(^|\.)(mail|outlook)\./i.test(referrerHost)) return "Email";
  if (SEARCH_HOSTS.test(referrerHost)) return "Search";
  if (SOCIAL_HOSTS.test(referrerHost)) return "Social";
  return "Other sites";
};

const isBot = (ua: string) =>
  /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit/i.test(ua);

let started = false;

export const trackVisitor = async () => {
  if (started || typeof window === "undefined") return;
  started = true;

  try {
    const ua = navigator.userAgent || "";
    if (isBot(ua)) return;
    // Don't count the owner browsing the admin pages.
    if (/^\/(admin|login)/.test(window.location.pathname)) return;

    // One record per tab session; later page loads in the same tab reuse it.
    const existing = sessionStorage.getItem(VISIT_KEY);
    if (existing) {
      const { id, sessionId, startedAt } = JSON.parse(existing);
      startDurationTracking(id, sessionId, startedAt);
      return;
    }

    let referrerHost: string | null = null;
    try {
      const ref = document.referrer ? new URL(document.referrer).hostname : "";
      referrerHost = ref && ref !== window.location.hostname ? ref.toLowerCase() : null;
    } catch {
      referrerHost = null;
    }

    const params = new URLSearchParams(window.location.search);
    const clip = (v: string | null) => (v ? v.slice(0, 80) : null);
    const utmSource = clip(params.get("utm_source"));
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || null;
    const { device, browser, os } = describeDevice(ua);

    const id = randomId();
    const sessionId = randomId();
    const startedAt = Date.now();

    const { error } = await supabase.from("visitors").insert({
      id,
      session_id: sessionId,
      page_url: window.location.pathname,
      visited_at: new Date(startedAt).toISOString(),
      referrer_host: referrerHost,
      source: describeSource(referrerHost, utmSource),
      utm_source: utmSource,
      utm_medium: clip(params.get("utm_medium")),
      utm_campaign: clip(params.get("utm_campaign")),
      device,
      browser,
      os,
      language: (navigator.language || "").slice(0, 16) || null,
      timezone,
      country: (timezone && TIMEZONE_COUNTRY[timezone]) || null,
    });

    if (error) return;
    sessionStorage.setItem(VISIT_KEY, JSON.stringify({ id, sessionId, startedAt }));
    startDurationTracking(id, sessionId, startedAt);
  } catch {
    // Tracking must never break the site.
  }
};

// Counts only the time the page is actually visible on screen.
const startDurationTracking = (id: string, sessionId: string, startedAt: number) => {
  if (Date.now() - startedAt > MAX_TRACKED_SECONDS * 1000) return;

  const savedKey = `${VISIT_KEY}_ms`;
  // Carry over time already counted in this tab before a reload.
  let visibleMs = Number(sessionStorage.getItem(savedKey) || 0);
  let visibleSince: number | null = document.visibilityState === "visible" ? Date.now() : null;
  let lastSent = -1;

  const total = () => visibleMs + (visibleSince ? Date.now() - visibleSince : 0);

  const send = () => {
    sessionStorage.setItem(savedKey, String(total()));
    const seconds = Math.min(Math.round(total() / 1000), MAX_TRACKED_SECONDS);
    if (seconds <= lastSent) return;
    lastSent = seconds;
    void supabase.rpc("record_visit_duration", {
      p_id: id,
      p_session_id: sessionId,
      p_seconds: seconds,
    });
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (visibleSince) visibleMs += Date.now() - visibleSince;
      visibleSince = null;
      send();
    } else if (!visibleSince) {
      visibleSince = Date.now();
    }
  });
  window.addEventListener("pagehide", send);

  const timer = window.setInterval(() => {
    if (total() / 1000 >= MAX_TRACKED_SECONDS) {
      window.clearInterval(timer);
      send();
      return;
    }
    if (document.visibilityState === "visible") send();
  }, HEARTBEAT_MS);
};

export const getVisitorCount = async () => {
  const { data, error } = await supabase.rpc("get_visitor_count");
  if (error) return 0;
  return Number(data) || 0;
};
