/**
 * Secure First Super-Admin Bootstrap Script
 *
 * Procedure:
 * 1. Create the founder/owner account directly in Supabase Dashboard -> Authentication -> Users
 *    with a verified email and strong password (never via public signup).
 * 2. Run locally with `.env.local` loaded:
 *      npx tsx supabase/scripts/bootstrap-super-admin.ts --email owner@yourdomain.com
 *
 * Never auto-assigns admin privileges to the first registered user.
 * Never hardcodes credentials.
 */
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim();
    }
  }
}

async function main() {
  loadEnvLocal();
  const emailArgIdx = process.argv.indexOf("--email");
  const email = emailArgIdx >= 0 ? process.argv[emailArgIdx + 1]?.trim() : "";

  if (!email || !email.includes("@")) {
    console.error(
      "Usage: npx tsx supabase/scripts/bootstrap-super-admin.ts --email <verified-auth-user-email>"
    );
    process.exit(1);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in environment."
    );
    process.exit(1);
  }

  const supabase = createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: usersList, error: listErr } =
    await supabase.auth.admin.listUsers();
  if (listErr) throw listErr;

  const targetUser = usersList.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );

  if (!targetUser) {
    console.error(
      `No Supabase Auth user found for "${email}". Create and verify the user in Supabase Auth first.`
    );
    process.exit(1);
  }

  if (!targetUser.email_confirmed_at) {
    console.error(
      `User "${email}" exists, but email is not verified yet. Verify the email in Supabase Auth before assigning SUPER_ADMIN.`
    );
    process.exit(1);
  }

  // Ensure profile exists
  const { error: profErr } = await supabase.from("profiles").upsert(
    {
      id: targetUser.id,
      email: targetUser.email,
      full_name:
        (targetUser.user_metadata?.full_name as string | undefined) ||
        "BEIBAC Super Admin",
      is_active: true,
    },
    { onConflict: "id" }
  );
  if (profErr) throw profErr;

  // Assign SUPER_ADMIN role
  const { error: roleErr } = await supabase.from("user_roles").upsert(
    {
      user_id: targetUser.id,
      role: "SUPER_ADMIN",
    },
    { onConflict: "user_id,role", ignoreDuplicates: true }
  );
  if (roleErr) throw roleErr;

  // Record audit trail
  await supabase.from("audit_logs").insert({
    actor_id: targetUser.id,
    action: "BOOTSTRAP_SUPER_ADMIN",
    entity_type: "user_roles",
    entity_id: targetUser.id,
    metadata: { email: targetUser.email },
  });

  console.log(`Verified SUPER_ADMIN role assigned to ${targetUser.email}.`);
}

main().catch((err) => {
  console.error("Bootstrap failed:", err);
  process.exit(1);
});
