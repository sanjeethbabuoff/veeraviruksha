# Veera Viruksha CRM — Implementation Plan

## Reference findings

The attached HTML is a compiled React application. It includes Head Office and field-agent workflows, route navigation, stock issue, approvals, UPI, shops, products, visits, collections, replacements, settlements, and WhatsApp outbox behavior. The source project and original assets are not bundled, so business rules were taken from the master prompt and observable demo routes/content.

## Architecture

- React 19 + Vite + strict TypeScript frontend on Vercel.
- Supabase Auth, PostgreSQL, Storage, and Edge Functions.
- PostgreSQL functions/RPC are authoritative for stock, payment, visit, and settlement transactions.
- Edge Functions validate authentication and authorization, then invoke RPCs.
- Upstash Redis is an optional cache for read-heavy reference data, never a system of record.
- TanStack Query for server state and Zustand for small local UI state.

## Delivery sequence

1. Scaffold frontend and backend, document environment/configuration boundaries.
2. Create PostgreSQL schema, RLS, migrations, and transactional RPCs.
3. Implement authenticated Hono/Edge API and role authorization.
4. Build Head Office and Agent portals around demo workflows.
5. Integrate Redis, Storage, notifications, tests, and deployment documentation.

## Current phase

Foundation and reference analysis.

## Pending external configuration

- Supabase project URL and keys.
- Supabase service-role key (server only).
- Upstash Redis REST URL/token.
- WhatsApp provider credentials.
- Production Vercel/Supabase configuration.
