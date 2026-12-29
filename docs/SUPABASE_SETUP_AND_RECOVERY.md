# BEIBAC — Supabase Setup, First Super-Admin Bootstrap & Disaster Recovery Guide

## 1. Hosted Supabase Project Setup
1. Create a new Supabase project in the **ap-south-1 (Mumbai)** region for optimal Indian latency.
2. Open **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - Publishable Key → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - Secret Key → `SUPABASE_SECRET_KEY` (keep strictly server-side; never prefix with `NEXT_PUBLIC_`)
3. Copy `.env.example` to `.env.local` and populate the values above.

## 2. Apply Version-Controlled SQL Migrations
Run the three migrations in exact chronological order via the Supabase CLI (`supabase db push`) or the Supabase SQL Editor:
1. `supabase/migrations/202604010001_enums_and_core_users.sql`
2. `supabase/migrations/202604010002_domain_modules.sql`
3. `supabase/migrations/202604010003_rls_and_storage.sql`

## 3. Seed Verified Phase 1 & Phase 2 Data (Idempotent)
```bash
npx tsx supabase/seed.ts
```
Safe to run multiple times: uses unique slugs/keys with `ignoreDuplicates: true`, so existing manually edited records are never overwritten.

## 4. Secure First Super-Admin Bootstrap
1. In **Supabase Dashboard → Authentication → Settings**, disable public email signups (or keep staff invites restricted).
2. In **Authentication → Users → Add User**, create the founder/owner account with a strong password and mark email confirmed.
3. Run locally with `.env.local` configured:
```bash
npx tsx supabase/scripts/bootstrap-super-admin.ts --email your-verified-owner-email@domain.com
```
4. Sign in at `/admin/login`. Optionally enroll a TOTP authenticator app for MFA.

## 5. Scheduled Publication Infrastructure
Migration `0002` creates `public.publish_scheduled_content()`. To activate automated scheduled publishing:
- Enable the `pg_cron` extension in Supabase Dashboard → Database → Extensions.
- Schedule every 5 minutes:
```sql
SELECT cron.schedule(
  'beibac-publish-scheduled',
  '*/5 * * * *',
  $$SELECT public.publish_scheduled_content();$$
);
```

## 6. Backup & Disaster Recovery Strategy
Do **not** rely solely on default free-tier hosted backups. Maintain separate recovery procedures for PostgreSQL data and Storage objects:

### A. PostgreSQL Logical Backups
- Schedule weekly `pg_dump --format=custom --no-owner` dumps via GitHub Actions or an encrypted local workstation using the Supabase direct connection string.
- Also use `/admin/settings` authorised JSON/CSV exports for regular archival snapshots.
- **Restore**: Create an isolated staging branch/project first, run `pg_restore`, verify row counts and RLS policies, and only then promote.

### B. Storage Object Backups (`beibac-public-media` & `beibac-private-vault`)
- Mirror both buckets monthly to an encrypted secondary archive (e.g., S3-compatible cold storage or encrypted offline drive) using the Supabase Storage S3 protocol (`rclone sync`).
- **Restore**: Re-create buckets via Migration `0003`, sync objects back preserving exact `storage_path` prefixes, and verify signed URL access on `beibac-private-vault`.
