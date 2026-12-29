# CRM REST API

Base URL:

`https://<project-ref>.supabase.co/functions/v1/crm-api`

Send `Authorization: Bearer <Supabase access token>` for every endpoint except `/health`.

Responses use:

- Success: `{ "data": ..., "meta": ... }`
- Error: `{ "error": { "code": "...", "message": "..." } }`

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Public health check |
| GET | `/me` | Current profile |
| GET | `/shops` | Paginated shops |
| POST | `/shops` | Create shop |
| PATCH | `/shops/:id` | Update shop |
| GET | `/products` | Paginated products |
| POST | `/products` | Create product |
| PATCH | `/products/:id` | Update product |
| GET | `/profile-stock` | Stock held by profiles |
| GET | `/stock-ledger` | Stock ledger |
| POST | `/issue-stock` | Transactional stock issue |
| POST | `/submit-visit` | Transactional visit submission |
| POST | `/approve-visit` | Approve visit |
| POST | `/reject-visit` | Reject visit |
| POST | `/record-payment` | Record payment |
| POST | `/verify-upi` | Verify/reject UPI payment |
| POST | `/settle-profile-day` | Settle a profile's day |
| GET | `/settlement-summary` | Settlements |
| GET | `/dashboard-summary` | Dashboard totals |

The `profiles` table is the sole source of people. Sales staff are active profiles whose role starts with `sales_`; stock ownership and visit submissions use the profile UUID directly (`p_profile_id`). Stock issue adds the requested quantity to that profile's balance and records it in the ledger without checking or changing Head Office inventory.

Critical mutation endpoints invoke PostgreSQL `SECURITY DEFINER` RPC functions. Deploy the migrations and Supabase service secrets before use.

Users authenticate with Profile ID and password; `profiles.auth_email` stores the corresponding Supabase Auth email. Admin-created users must have a real, accessible, unique email address. Forgot Password uses Supabase Auth's email recovery flow and requires SMTP configuration plus the app URL in the Auth redirect URL allowlist. Passwords and password hashes remain exclusively in Supabase Auth, never in `profiles`.
