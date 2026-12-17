// Checks the app can reach Supabase with the keys in .env.local.
// Usage: npm run db:check
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error("✗ NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY is missing in .env.local");
  process.exit(1);
}
if (!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)) {
  console.warn(`! URL looks unusual: ${url} (expected https://<project-id>.supabase.co)`);
}

const supabase = createClient(url, key);
let ok = true;

const managers = await supabase.from("app_users").select("*", { count: "exact", head: true }).eq("role", "manager");
const employees = await supabase.from("app_users").select("*", { count: "exact", head: true }).eq("role", "employee");
const reviews = await supabase.from("reviews").select("*", { count: "exact", head: true });

for (const [name, res, expected] of [
  ["managers", managers, 2],
  ["employees", employees, 20],
  ["reviews", reviews, 80],
]) {
  if (res.error || res.count === null) {
    ok = false;
    const msg = res.error?.message || res.error?.code || `HTTP ${res.status} ${res.statusText || ""}`.trim();
    console.error(`✗ ${name}: ${msg}`);
  } else {
    const mark = res.count >= expected ? "✓" : "!";
    console.log(`${mark} ${name}: ${res.count} (expected ${expected}${name === "reviews" ? "+" : ""})`);
  }
}

if (!ok) {
  console.error("\nConnection check failed — see errors above.");
  process.exit(1);
}

// Security check: the anon key must NOT have UPDATE permission.
// Targets a non-existent id, so it can never change real data.
const upd = await supabase
  .from("reviews")
  .update({ teamwork: 5 })
  .eq("id", "00000000-0000-0000-0000-000000000000");
if (upd.error?.code === "42501") {
  console.log("✓ updates are blocked for the anon key (security hardening applied)");
} else if (upd.error) {
  console.warn(`! update check returned an unexpected error: ${upd.error.message}`);
} else {
  console.warn("! anon key still has UPDATE permission — run supabase/migrations/20261217010000_security_hardening.sql");
}

console.log(ok ? "\nSupabase is connected." : "\nConnection check failed — see errors above.");
process.exit(ok ? 0 : 1);
