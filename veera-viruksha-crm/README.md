# Veera Viruksha Sales & Distribution CRM

## Status

This repository contains reference analysis, a React 19/Vite frontend scaffold, a centralized Axios API client, and a Supabase Edge REST API. The full CRM product remains in progress and is not yet production-ready.

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

## Supabase

The migrations require a Supabase project and Supabase CLI. External credentials and a deployed project are required before authentication, RLS, RPC transactions, Storage, and Edge Functions can be validated. Deploy both migrations, set Edge secrets, and deploy `crm-api`.

Users sign in with their unique Profile ID and password. A Head Office admin assigns Profile IDs and a real, accessible email address to each user. Existing `@agents.local` addresses must be replaced with users' real emails in Lines → People before email recovery can work. Forgot Password uses Supabase Auth email recovery; configure an SMTP provider in the Supabase Auth settings and add the local and deployed app URLs to the Auth redirect URL allowlist. SMTP providers may have free tiers, but quotas and terms vary.

Create the first admin Auth user in Supabase, then add its profile row with a unique `profile_code` and matching `auth_email` using the SQL Editor. If `profiles` was recreated, apply `20261228204000_profiles_recreated_permissions.sql`; apply `20261228205200_profiles_email_recovery.sql` to ensure the profile email mapping is present and synchronized. Apply `20261228202500_unified_profile_id.sql` to migrate agent employee codes to Profile IDs and remove the duplicate employee-code columns. Before applying `20261228190000_profiles_phone_identity.sql`, clean any missing, invalid, or duplicate phone values from `profiles`. After deploying changes to `backend/supabase/functions/crm-api`, redeploy the `crm-api` Edge Function. Passwords are managed and hashed by Supabase Auth; never add a password or password-hash column to `profiles`.

See [API.md](/C:/Users/sanje/OneDrive/Desktop/Veera%20Viruksha/veera-viruksha-crm/backend/supabase/functions/crm-api/API.md) for the REST surface.

## External configuration

Copy `.env.example` to the appropriate environment files and supply real project-specific values. Never commit secrets. Upstash and WhatsApp credentials are required only for their respective integrations.
