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
.brand{font-size:12px;letter-spacing:.16em;text-transform:uppercase;font-weight:700;color:#2c6b3f}.symbol{width:58px;height:58px;margin:28px auto 20px;border:2px solid #dce9dd;border-radius:50%;display:grid;place-items:center;color:#2c6b3f;font-size:27px}
h1{font-size:clamp(30px,5vw,44px);line-height:1.1;letter-spacing:-.04em;margin:0 0 18px;color:#0f2c4c}p{font-size:16px;line-height:1.75;color:#5a6872;margin:0 auto 12px;max-width:500px}
.contact{display:inline-block;margin-top:22px;padding:12px 19px;border-radius:999px;background:#2c6b3f;color:#fff;text-decoration:none;font-weight:700;font-size:14px}.note{margin-top:32px;padding-top:22px;border-top:1px solid #edf0ed;font-size:12px;letter-spacing:.04em}
</style>
</head>
<body><main class="card">
<div class="brand">Tole Tea Cooperative Credit Union Ltd</div>
<div class="symbol" aria-hidden="true">✦</div>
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
