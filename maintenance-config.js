// Public Supabase configuration shared by the Vercel request gate and admin control page.
// This is the same anon/public key already used by the public website; never place a service-role key here.
export const SUPABASE_URL = "https://rsphnnhihngekkjzbeji.supabase.co";
export const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJzcGhubmhpaG5nZWtranpiZWppIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzMjA4NTAsImV4cCI6MjEwMTg5Njg1MH0.-keZ2nlMghxPxEYXVQ65RQlWTq0s3XiomeN7ptLY4xA";
export const ADMIN_EMAIL = "info@ttccul.com";

const PRODUCTION_HOSTNAMES = new Set([
  "ttccu.com",
  "www.ttccu.com",
  "ttccul-website.vercel.app"
]);

export function getMaintenanceEnvironment(hostname) {
  const host = String(hostname || "").toLowerCase();
  return PRODUCTION_HOSTNAMES.has(host) ? "production" : "preview";
}
