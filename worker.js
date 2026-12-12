import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./maintenance-config.js";

const ADMIN_PREFIX = "/admin";

const MAINTENANCE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Website Maintenance | TTCCUL</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:28px;background:#f7f8f4;color:#172a3a;font-family:Arial,Helvetica,sans-serif}
.card{width:min(100%,680px);padding:clamp(28px,6vw,58px);background:#fff;border:1px solid #e1e8e5;border-radius:22px;box-shadow:0 18px 55px rgba(15,44,76,.08);text-align:center}
.brand-logo{margin:0 auto 28px;display:flex;justify-content:center;align-items:center}.brand-logo img{display:block;width:min(100%,190px);height:auto;max-height:110px;object-fit:contain}
h1{font-size:clamp(30px,5vw,44px);line-height:1.1;letter-spacing:-.04em;margin:0 0 18px;color:#0f2c4c}p{font-size:16px;line-height:1.75;color:#5a6872;margin:0 auto 12px;max-width:500px}
.contact{display:inline-block;margin-top:22px;padding:12px 19px;border-radius:999px;background:#2c6b3f;color:#fff;text-decoration:none;font-weight:700;font-size:14px}.note{margin-top:32px;padding-top:22px;border-top:1px solid #edf0ed;font-size:12px;letter-spacing:.04em}
</style>
</head>
<body><main class="card">
<div class="brand-logo"><img src="data:image/png;base64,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" alt="TTCCUL — Tole Tea Credit Union"></div>
<h1>We’ll be back soon.</h1>
<p>Our website is temporarily unavailable while we carry out maintenance and improvements.</p>
<p>Thank you for your patience. Please check back shortly.</p>
<a class="contact" href="mailto:info@ttccul.com">Contact TTCCUL</a>
<div class="note">TTCCUL · Tole, Buea, Cameroon</div>
</main></body>
</html>`;

const PRIVATE_ADMIN_PATHS = new Set([
  "/admin.html",
  "/admin.js",
  "/admin.css",
  "/admin1.html",
  "/admin1.js",
  "/admin1.css",
  "/admin-maintenance.html",
  "/maintenance-config.js"
]);

function asset(request, env) {
  return env.ASSETS.fetch(request);
}

function maintenanceResponse(request) {
  const headers = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
    "Pragma": "no-cache",
    "Retry-After": "300",
    "X-Robots-Tag": "noindex, nofollow"
  };
  return new Response(request.method === "HEAD" ? null : MAINTENANCE_HTML, {
    status: 503,
    headers
  });
}

export async function handleRequest(request, env) {
  const url = new URL(request.url);
  const pathname = url.pathname;

  // Keep the existing administrator dashboard and maintenance controls reachable.
  if (
    PRIVATE_ADMIN_PATHS.has(pathname) ||
    pathname.startsWith(ADMIN_PREFIX) ||
    pathname.startsWith("/_vercel/")
  ) {
    return asset(request, env);
  }

  // Require an explicit environment. An absent/invalid value must never select
  // the live-site database row by accident.
  const environment = env.MAINTENANCE_ENVIRONMENT;
  if (environment !== "production" && environment !== "preview") {
    console.error("[maintenance-mode] Missing or invalid MAINTENANCE_ENVIRONMENT; allowing the asset request.");
    return asset(request, env);
  }

  const endpoint = new URL("/rest/v1/site_maintenance", SUPABASE_URL);
  endpoint.searchParams.set("select", "enabled");
  endpoint.searchParams.set("environment", "eq." + environment);

  try {
    const response = await fetch(endpoint.toString(), {
      method: "GET",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: "Bearer " + SUPABASE_ANON_KEY,
        Accept: "application/json"
      },
      cache: "no-store",
      signal: AbortSignal.timeout(4000)
    });

    if (!response.ok) {
      throw new Error("Supabase maintenance lookup returned HTTP " + response.status);
    }

    const rows = await response.json();
    if (!Array.isArray(rows) || rows.length !== 1 || typeof rows[0].enabled !== "boolean") {
      throw new Error("Supabase maintenance lookup did not return exactly one valid setting row.");
    }

    if (rows[0].enabled) {
      return maintenanceResponse(request);
    }
  } catch (error) {
    // Fail open: a Supabase/network incident must not take down the public website.
    console.error("[maintenance-mode] Lookup failed; allowing the asset request.", error);
  }

  return asset(request, env);
}

export default {
  fetch(request, env) {
    return handleRequest(request, env);
  }
};
