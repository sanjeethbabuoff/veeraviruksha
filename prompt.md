# MASTER DEVELOPMENT PROMPT — VEERA VIRUKSHA SALES & DISTRIBUTION CRM

## 1. Your Role

Act as a Principal Software Architect, Senior Full-Stack Developer, Database Architect, UI/UX Designer, Security Engineer, and QA Engineer.

Your responsibility is to design and develop a complete, production-ready Sales, Distribution, Inventory, and Field Operations CRM from scratch.

Do not build a generic CRM.

The attached `Veera Viruksha Sales Demo.html` is the primary reference for the actual business requirements, workflows, terminology, and expected functionality.

Study the entire HTML demo before implementation. Understand its screens, navigation, roles, data flow, calculations, business rules, and interactions.

Preserve the actual business logic represented in the demo. Improve the architecture, usability, security, scalability, and visual quality without changing the intended business behavior.

I have limited technical knowledge. Therefore:
- Make appropriate technical decisions independently.
- Do not repeatedly ask me to choose technologies.
- Follow the architecture specified below.
- Explain important implementation decisions in simple language.
- Do not leave major functionality as placeholders.
- Do not create a frontend-only prototype and call it a completed application.

---

# 2. Project Objective

Build a complete, responsive, multi-user Sales and Distribution CRM for Veera Viruksha.

The system must support:

- Head Office operations.
- Field Agent operations.
- Agent and route management.
- Shop and customer management.
- Product catalogue management.
- Inventory and stock management.
- Stock distribution.
- Field visits.
- Sales and supply tracking.
- Cash and UPI collections.
- Damaged product replacements.
- Visit approval workflows.
- Daily agent settlements.
- Reports and analytics.
- Notifications and WhatsApp integration readiness.
- User management and role-based access control.

The system should be suitable for real business operations, not just a demonstration.

---

# 3. Mandatory Technology Architecture

Use the following technology stack. Do not replace it with another stack without a strong technical reason.

## Frontend

- React 19
- Vite
- TypeScript with strict mode
- Tailwind CSS
- shadcn/ui
- Lucide React icons
- IBM Plex Sans as the primary font
- IBM Plex Mono for numbers, codes, and technical identifiers where appropriate
- React Router for routing
- TanStack Query for server-state management
- Zustand for client-state management
- React Hook Form for forms
- Zod for validation
- Axios for centralized HTTP/API communication
- Recharts for charts and analytics

## Backend

- Supabase Edge Functions
- Deno runtime
- TypeScript
- Hono for structured API routing where appropriate
- Supabase Auth for authentication
- Supabase PostgreSQL for the relational database
- PostgreSQL functions/RPC for transactional business operations
- Supabase Storage for file uploads

## Caching

- Upstash Redis
- Redis REST API / supported Redis client compatible with the Edge Function runtime
- Centralized cache utility and cache-key management
- Configurable TTL and cache invalidation

Redis must be used as a caching layer, not as the primary database.

## Hosting and Deployment

- Vercel for frontend hosting
- Supabase for backend services, authentication, database, and storage
- Upstash for Redis
- Custom domain support
- Capacitor readiness for a future Android APK using the same frontend codebase

## Testing and Code Quality

- Vitest
- React Testing Library
- Playwright
- ESLint
- Prettier
- TypeScript strict mode

Use npm as the package manager.

---

# 4. High-Level System Architecture

Follow this architecture:

Frontend:
React + Vite + TypeScript
Hosted on Vercel.

Communication:
HTTPS REST APIs.

Backend:
Supabase Edge Functions.

Database:
Supabase PostgreSQL.

Authentication:
Supabase Auth.

File Storage:
Supabase Storage.

Caching:
Upstash Redis.

The application must follow a clean separation of responsibilities.

### Request flow

1. User interacts with the React frontend.
2. Frontend sends an HTTPS REST API request.
3. Backend authenticates the user and checks permissions.
4. Backend checks Redis when the requested data is cacheable.
5. If the cache contains valid data, return it.
6. If the cache misses, retrieve the data from PostgreSQL.
7. Cache the appropriate response in Redis.
8. Return the response to the frontend.
9. TanStack Query manages frontend caching, loading states, and data refresh.

For data mutations:

1. Frontend sends the mutation request.
2. Backend validates the user, permissions, and input.
3. Backend executes the required business operation.
4. PostgreSQL performs the required transactional updates.
5. Redis invalidates or refreshes affected cache entries.
6. Backend returns the actual operation result.

Never allow the frontend to perform privileged business operations directly.

---

# 5. Project Folder Structure

Create a clean, maintainable, modular project structure.

Use the following logical separation:

```text
veera-viruksha-crm/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── app/
│   │   │   ├── router/
│   │   │   ├── providers/
│   │   │   └── layouts/
│   │   │
│   │   ├── components/
│   │   │   ├── ui/
│   │   │   ├── common/
│   │   │   ├── tables/
│   │   │   ├── forms/
│   │   │   └── charts/
│   │   │
│   │   ├── features/
│   │   │   ├── authentication/
│   │   │   ├── dashboard/
│   │   │   ├── agents/
│   │   │   ├── routes/
│   │   │   ├── shops/
│   │   │   ├── products/
│   │   │   ├── inventory/
│   │   │   ├── stock-issue/
│   │   │   ├── field-visits/
│   │   │   ├── sales/
│   │   │   ├── collections/
│   │   │   ├── replacements/
│   │   │   ├── approvals/
│   │   │   ├── settlements/
│   │   │   ├── notifications/
│   │   │   ├── reports/
│   │   │   └── settings/
│   │   │
│   │   ├── services/
│   │   │   ├── api/
│   │   │   └── supabase/
│   │   │
│   │   ├── hooks/
│   │   ├── store/
│   │   ├── types/
│   │   ├── schemas/
│   │   ├── constants/
│   │   ├── utils/
│   │   ├── styles/
│   │   └── assets/
│   │
│   ├── tests/
│   ├── package.json
│   └── vite.config.ts
│
├── backend/
│   └── supabase/
│       ├── config.toml
│       └── functions/
│           ├── crm-api/
│           ├── approve-visit/
│           ├── reject-visit/
│           ├── issue-stock/
│           ├── settle-agent-day/
│           ├── verify-upi/
│           ├── create-user/
│           ├── notifications/
│           └── _shared/
│               ├── auth/
│               ├── validation/
│               ├── middleware/
│               ├── permissions/
│               ├── redis/
│               ├── cache/
│               ├── utils/
│               └── types/
│
├── database/
│   ├── migrations/
│   ├── schemas/
│   ├── functions/
│   ├── triggers/
│   ├── policies/
│   ├── seeds/
│   └── documentation/
│
├── infrastructure/
│   ├── vercel/
│   ├── capacitor/
│   └── deployment/
│
├── docs/
│   ├── architecture.md
│   ├── database-schema.md
│   ├── api-documentation.md
│   ├── business-rules.md
│   ├── setup-guide.md
│   └── deployment-guide.md
│
├── tests/
├── scripts/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Important:
- Respect Supabase CLI's standard supported project layout.
- Do not create a custom structure that breaks Supabase migrations or Edge Function deployment.
- Keep each migration and function in one authoritative location.
- Do not duplicate database definitions across folders.
- Keep frontend, backend, and database responsibilities clearly separated.

---

# 6. User Roles and Authentication

The application must support separate login experiences.

Initial roles:

1. Head Office (`ho`)
2. Field Agent (`agent`)

Create separate login experiences:

- `/login`
- `/ho/login`
- `/agent/login`

After successful authentication:

- Head Office users should be redirected to the Head Office dashboard.
- Field Agents should be redirected to the Agent dashboard.

Implement:

- Supabase Auth.
- User profiles.
- Role-based access control.
- Protected routes.
- Session management.
- Logout.
- Password reset.
- Appropriate error messages.
- Backend authorization.
- Database Row Level Security.

Each person must have an individual login.

Never rely only on frontend role checks. Enforce permissions in the backend and PostgreSQL RLS policies.

Do not allow an Agent to access Head Office pages or data by manually changing a URL.

Use secure account creation and role assignment. Do not allow users to assign themselves privileged roles.

---

# 7. Head Office Portal

Create a professional Head Office dashboard.

It should provide a clear overview of business operations.

Dashboard information should include:

- Total agents.
- Active agents.
- Total shops.
- Total products.
- Today's visits.
- Pending visit approvals.
- Today's supply value.
- Today's sales.
- Cash collected.
- UPI collected.
- Pending UPI verification.
- Outstanding shop balances.
- Agent settlement status.
- Stock availability.
- Low-stock alerts.

Add date filters and relevant route/agent filters.

Use real database data.

Do not display invented analytics as real business information.

## Head Office modules

### 7.1 Agent Management

Allow Head Office to:

- Create agents.
- Edit agent details.
- Activate or deactivate agents.
- Assign routes.
- View agent stock.
- View agent sales.
- View agent visits.
- View collection history.
- View settlement history.

Agent information should include:

- Name.
- Phone number.
- Login details.
- Assigned route.
- Status.
- Joining date.
- Opening stock where applicable.

### 7.2 Route and Line Management

Allow Head Office to:

- Create routes/lines.
- Edit routes.
- Assign agents.
- Add shops to routes.
- Reorder shops.
- View route-wise performance.

A shop must have an appropriate route assignment.

### 7.3 Shop Management

Allow Head Office to:

- Register shops.
- Edit shop information.
- Approve new shop registrations.
- Activate/deactivate shops.
- Assign shops to routes.
- View shop history.
- View shop stock.
- View shop balance.
- View payment history.

Shop fields should support:

- Shop name.
- Owner name.
- Phone number.
- WhatsApp number.
- Address.
- Route.
- Route order.
- Credit limit.
- Opening balance.
- Opening stock.
- Status.

New shop registrations submitted by agents should require Head Office approval where the demo specifies it.

### 7.4 Product Management

Allow Head Office to:

- Create products.
- Edit products.
- Activate/deactivate products.
- Manage SKU.
- Manage product pricing.
- Configure units per box.
- View stock information.

Product data should support:

- Product name.
- SKU.
- Selling price.
- Unit.
- Units per box.
- Status.
- Product image if required.

Use proper decimal precision for monetary values.

### 7.5 Stock Management

Implement:

- Head Office stock.
- Agent stock.
- Stock issue.
- Stock receipt.
- Stock adjustments.
- Stock movement history.
- Replacement stock movements.
- Stock ledger.

Head Office must be able to issue stock to agents.

The system must maintain an accurate stock ledger.

Every stock movement must be traceable.

### 7.6 Stock Issue to Agents

Allow Head Office to:

- Select an agent.
- Select products.
- Enter quantities.
- Review stock availability.
- Confirm stock issue.
- View stock issue history.

Critical business rule:

An agent cannot receive new stock if the previous business day's settlement is incomplete.

Do not allow stock issue when the agent has an unresolved settlement.

Validate stock availability before confirming the operation.

### 7.7 Visit Approvals

Head Office must be able to:

- View pending visits.
- View visit details.
- Review supplied quantities.
- Review sold quantities and stock counts.
- Review payments.
- Review replacements.
- Review uploaded images.
- Approve visits.
- Reject visits with a reason.

Approval must post the associated business records correctly.

Prevent duplicate approval.

### 7.8 UPI Verification

Allow Head Office to:

- View UPI transactions.
- Review transaction details.
- Verify transactions.
- Reject transactions with a reason.
- View verification history.

Unverified UPI payments must not be treated as verified collections.

A rejected UPI transaction must be handled through a reversal or corrective transaction. Never delete financial history.

### 7.9 Agent Settlement

Provide daily settlement functionality.

Settlement should reconcile:

- Opening agent stock.
- Stock received.
- Stock supplied.
- Replacements.
- Closing stock.
- Cash collections.
- UPI collections.
- Pending UPI verification.
- Visit approvals.
- Other applicable adjustments.

Provide a clear settlement summary and discrepancy report.

Do not allow an invalid settlement to be completed.

---

# 8. Field Agent Portal

Build a separate, mobile-first Agent experience.

The Agent interface should be simple and optimized for mobile phones.

Agents should be able to use it easily while visiting shops.

## Agent Dashboard

Display:

- Assigned route.
- Total assigned shops.
- Completed visits.
- Pending visits.
- Today's supply.
- Today's collections.
- Current stock.
- Pending settlement status.

## 8.1 Agent Stock

Allow Agents to:

- View available stock.
- View product quantities.
- View stock issue history.
- View stock movements.
- View replacement quantities.

Agents must not be able to modify stock directly.

## 8.2 Shop Visits

Allow Agents to:

- View assigned shops.
- Start a shop visit.
- View shop information.
- Record supplied products.
- Record free quantities.
- Record stock counts.
- Record damaged products.
- Record replacements.
- Record payments.
- Add visit notes.
- Upload required photographs.
- Submit the visit for approval.

Maintain a clear visit status:

- Draft.
- Submitted.
- Pending Approval.
- Approved.
- Rejected.

A submitted visit must not silently change after submission. Any correction should follow a controlled workflow.

## 8.3 Shop Registration

Allow Agents to register new shops.

Capture required shop information.

New registrations should remain pending until Head Office approval if that is the workflow in the reference demo.

## 8.4 Collections

Allow Agents to record:

- Cash collection.
- UPI collection.
- Payment reference.
- Payment notes.
- Supporting information.

Cash and UPI must be maintained as separate payment methods.

UPI transactions must remain pending until Head Office verification.

## 8.5 Damaged Product Replacement

Allow Agents to record:

- Product.
- Damaged quantity.
- Replacement quantity.
- Reason.
- Photo evidence where required.

Maintain replacement records separately from ordinary sales.

## 8.6 Daily Settlement

Show Agents:

- Opening stock.
- Stock received.
- Stock movement.
- Closing stock.
- Cash collected.
- UPI collected.
- Pending UPI verification.
- Visit status.
- Settlement status.

Agents should be able to submit their settlement for Head Office review where required.

---

# 9. Critical Business Logic

These rules are mandatory.

Study the attached demo carefully and preserve its actual calculation logic.

Do not invent or simplify financial and inventory rules.

### Stock rules

1. Agents cannot receive new stock when the previous business day's settlement is incomplete.
2. Agents cannot supply more than their available stock.
3. Stock must be maintained through a ledger.
4. Every stock movement must have a transaction reference.
5. Replacement stock must be tracked separately.
6. Stock adjustments must be auditable.

### Visit rules

1. A submitted visit remains pending until Head Office approval.
2. Approval must update the appropriate shop and agent records.
3. Rejection must preserve the original submission and reason.
4. Approval must be atomic.
5. If any required posting fails, all related database changes must roll back.
6. Duplicate approval must be prevented.
7. Every approval and rejection must be recorded in an audit log.

### Payment rules

1. Cash and UPI collections are separate.
2. UPI remains unverified until Head Office verification.
3. Rejected UPI payments must not be treated as successful collections.
4. Corrections and reversals must preserve transaction history.
5. Shop balance must be calculated separately from cash collection.
6. Sales value must never be treated as equivalent to cash collected.

### Sales and supply rules

1. Supplied quantity and actual sold quantity are not the same.
2. Calculate sales and shop stock using the actual stock movement and counting rules from the demo.
3. Free quantities must be tracked separately.
4. Replacements must not be incorrectly counted as ordinary sales.
5. Opening stock, supplied stock, returned stock, damaged stock, and closing stock must be handled correctly.

### Settlement rules

1. Settlement must reconcile stock and money.
2. Pending visits and unresolved transactions must be considered.
3. Unverified UPI must remain clearly identifiable.
4. Prevent duplicate settlement.
5. Preserve a complete history of settlement changes.

If a business calculation is unclear in the demo, document the ambiguity and ask before implementing an assumption that could affect stock or money.

---

# 10. Database Architecture

Use PostgreSQL with a normalized relational schema.

Create appropriate tables for:

- profiles
- roles
- agent_profiles
- routes
- products
- shops
- shop_assignments
- agent_days
- stock_issues
- stock_issue_items
- agent_stock_ledger
- head_office_stock_ledger
- shop_stock_ledger
- visits
- visit_items
- visit_stock_counts
- replacements
- sales_records
- payment_transactions
- cash_ledger
- settlement_records
- settlement_lines
- notifications
- whatsapp_outbox
- attachments
- audit_logs

This is an initial logical model. Refine it after analyzing the reference demo.

Use:

- Primary keys.
- Foreign keys.
- Unique constraints.
- Appropriate indexes.
- Check constraints.
- Timestamps.
- Created-by and updated-by references.
- Soft deletion only where appropriate.
- Transaction-safe operations.
- Audit history.

Use appropriate numeric precision for financial amounts and quantities.

Avoid floating-point arithmetic for monetary calculations.

Create SQL migrations for all schema changes.

Document the database schema and relationships.

---

# 11. REST API Architecture

Use REST APIs over HTTPS.

Create centralized API endpoints through Supabase Edge Functions.

Example endpoints:

### Authentication and Users

- POST `/functions/v1/create-user`
- GET `/functions/v1/me`

### Agents

- GET `/functions/v1/agents`
- POST `/functions/v1/agents`
- PATCH `/functions/v1/agents/:id`

### Shops

- GET `/functions/v1/shops`
- POST `/functions/v1/shops`
- PATCH `/functions/v1/shops/:id`

### Products

- GET `/functions/v1/products`
- POST `/functions/v1/products`
- PATCH `/functions/v1/products/:id`

### Stock

- POST `/functions/v1/issue-stock`
- GET `/functions/v1/agent-stock`
- GET `/functions/v1/stock-ledger`

### Visits

- POST `/functions/v1/submit-visit`
- POST `/functions/v1/approve-visit`
- POST `/functions/v1/reject-visit`

### Payments

- POST `/functions/v1/record-payment`
- POST `/functions/v1/verify-upi`

### Settlement

- POST `/functions/v1/settle-agent-day`
- GET `/functions/v1/settlement-summary`

### Reports

- GET `/functions/v1/dashboard-summary`
- GET `/functions/v1/sales-report`
- GET `/functions/v1/collection-report`
- GET `/functions/v1/stock-report`

These are logical endpoint examples. Implement suitable request and response contracts.

Use centralized frontend API services.

Do not put API calls directly inside page components.

Use:

- Axios centralized API client.
- Request/response handling.
- Authentication token handling.
- Error handling.
- Zod validation.
- Consistent API response formats.
- Pagination.
- Filtering.
- Sorting.
- Appropriate HTTP status codes.

Simple, authorized database reads may use Supabase REST APIs with RLS where appropriate.

Critical business operations must go through backend-controlled Edge Functions and PostgreSQL transactions.

Never expose the Supabase service-role key in frontend code.

---

# 12. Redis Caching Architecture — Upstash Redis

Integrate Upstash Redis for performance optimization.

Redis must act only as a temporary caching layer.

PostgreSQL remains the single source of truth.

## Cache the following data

1. Head Office dashboard summaries.
2. Agent dashboard summaries.
3. Product catalogue.
4. Agent and route information.
5. Shop information.
6. Frequently accessed report summaries.
7. Other frequently accessed, non-sensitive read data where appropriate.

## Suggested initial TTL

- Dashboard summaries: 1–5 minutes.
- Product catalogue: 10–30 minutes.
- Agent and route information: 5–15 minutes.
- Shop information: 5–10 minutes.
- Reports: 1–5 minutes.

Make TTL values configurable.

These are initial defaults, not permanent requirements.

## Cache key strategy

Use predictable, namespaced keys.

Examples:

- `crm:dashboard:ho`
- `crm:dashboard:agent:{agentId}`
- `crm:products:active`
- `crm:routes:{routeId}`
- `crm:shops:{shopId}`
- `crm:reports:sales:{date}:{routeId}`

Include relevant tenant, user, role, and filter dimensions in keys whenever required to prevent data leakage.

## Cache invalidation

When data changes, invalidate or refresh the related cache.

Examples:

- Product updated → invalidate product catalogue cache.
- Shop updated → invalidate shop cache and relevant dashboard summaries.
- Stock issued → invalidate agent stock and relevant dashboard caches.
- Visit approved → invalidate shop stock, agent stock, sales summaries, and related reports.
- UPI verified → invalidate collection and settlement summaries.
- Settlement completed → invalidate agent settlement and dashboard summaries.

Use centralized cache utilities.

Implement:

- `getCache`
- `setCache`
- `deleteCache`
- `deleteCacheByPattern` or an appropriate supported alternative
- `invalidateDashboardCache`
- `invalidateStockCache`
- `invalidateShopCache`
- `invalidateReportCache`

Avoid unsafe wildcard deletion strategies. Prefer predictable keys or versioned namespaces.

## Redis safety rules

1. Never store the only copy of business data in Redis.
2. Never rely on cached values for financial approvals.
3. Never rely on cached values for stock issue validation.
4. Never use stale cached data to approve visits or settle agents.
5. Perform critical validation against PostgreSQL.
6. Invalidate affected cache entries after successful database transactions.
7. Do not cache sensitive authentication tokens or unnecessary personal data.
8. Handle Redis downtime gracefully.
9. If Redis is unavailable, the application must continue to work using PostgreSQL.
10. Monitor cache hit rate, cache misses, and errors.

## Environment variables

Use secure environment variables such as:

- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Never expose Redis credentials to the browser.

Never hardcode secrets.

---

# 13. Database Transactions and Data Integrity

Critical operations must be atomic.

Use PostgreSQL transactions or transactional PostgreSQL functions/RPC for operations such as:

- Stock issue.
- Visit approval.
- Visit rejection where multiple records need updating.
- Payment verification.
- Settlement.
- Stock adjustments.

For example, visit approval may need to:

1. Verify the visit is pending.
2. Validate the authorized Head Office user.
3. Validate all submitted quantities.
4. Update shop inventory.
5. Update agent stock ledger.
6. Create sales records.
7. Record replacement movements.
8. Update payment records as appropriate.
9. Mark the visit approved.
10. Write audit records.

If any required operation fails, roll back the transaction.

Use unique constraints and idempotency keys where appropriate to prevent duplicate posting when requests are retried.

Do not implement multi-step financial operations as unrelated frontend requests.

---

# 14. UI/UX Design Requirements

The application must look like a premium, modern business SaaS product.

Do not create a generic admin dashboard with repetitive white cards.

The design must be:

- Professional.
- Premium.
- Clean.
- Distinctive.
- Consistent.
- Responsive.
- Easy to navigate.
- Suitable for long-term daily usage.

Use IBM Plex Sans throughout the application.

Use a consistent design system for:

- Typography.
- Colors.
- Spacing.
- Border radius.
- Shadows.
- Buttons.
- Tables.
- Forms.
- Dialogs.
- Navigation.
- Status indicators.
- Charts.

Create a professional sidebar and top navigation for Head Office.

Create a simpler, mobile-first navigation experience for Agents.

Use:

- Clear information hierarchy.
- Well-designed data tables.
- Search and filters.
- Pagination.
- Useful empty states.
- Skeleton loading.
- Toast notifications.
- Confirmation dialogs for destructive or critical actions.
- Accessible forms.
- Clear validation errors.
- Meaningful status labels.

Avoid unnecessary animations and clutter.

Do not sacrifice usability for visual effects.

Build reusable components rather than repeating UI code.

---

# 15. File Uploads and Documents

Use Supabase Storage for:

- Product images.
- Shop-related images.
- Replacement evidence.
- Visit photographs.
- Other required documents.

Implement:

- File type validation.
- File size validation.
- Secure storage access.
- Appropriate storage policies.
- Upload progress.
- Error handling.
- Safe file URLs.

Do not store large binary files directly in PostgreSQL.

Store file metadata and storage references in the database.

---

# 16. Notifications and WhatsApp Readiness

Create a notification architecture for:

- New shop registration.
- Visit submission.
- Visit approval.
- Visit rejection.
- UPI verification.
- Stock issue.
- Settlement reminders.
- Low-stock alerts.

Create a WhatsApp outbox module for future integration with an approved WhatsApp Business API provider.

Store message status, recipient, message type, and timestamps.

Do not pretend WhatsApp messages were sent when no provider is configured.

---

# 17. Security Requirements

Implement production-level security.

Mandatory:

- Supabase Auth.
- PostgreSQL RLS.
- Backend permission checks.
- Secure environment variables.
- Input validation.
- Output validation where appropriate.
- Safe file uploads.
- API error handling.
- Rate limiting where appropriate.
- Audit logs.
- Secure session handling.
- Protection against unauthorized access.
- No service-role credentials in frontend.
- No secrets committed to Git.

Ensure users can only access records they are authorized to access.

Do not trust client-provided role IDs, prices, stock quantities, or financial totals.

Recalculate and validate critical values on the backend.

Review the implementation against OWASP web application security practices.

---

# 18. Reporting and Analytics

Create useful reports for Head Office.

Include:

- Daily sales report.
- Agent-wise sales report.
- Route-wise sales report.
- Shop-wise sales report.
- Product-wise sales report.
- Stock report.
- Agent stock report.
- Collection report.
- Cash collection report.
- UPI collection report.
- Outstanding balance report.
- Replacement report.
- Visit report.
- Settlement report.

Support:

- Date range filters.
- Agent filters.
- Route filters.
- Product filters where relevant.
- Shop filters where relevant.
- Pagination.
- CSV export where appropriate.

Ensure all report calculations follow the actual business rules.

Do not confuse supply value, sales value, and collected amount.

Use Redis only for suitable report summaries, not as a substitute for accurate database calculations.

---

# 19. Testing Requirements

Create meaningful automated tests.

## Frontend tests

- Login and logout.
- Role-based navigation.
- Form validation.
- API error states.
- Dashboard rendering.
- Visit submission.
- Stock display.
- Payment forms.

## Backend tests

- Authentication.
- Authorization.
- Stock issue validation.
- Visit approval.
- Visit rejection.
- UPI verification.
- Settlement.
- Duplicate request prevention.
- Transaction rollback.
- Redis cache hit/miss.
- Cache invalidation.
- Redis unavailable fallback.

## End-to-end tests

Test complete business flows:

1. Head Office creates an Agent.
2. Head Office creates a route.
3. Head Office creates products.
4. Head Office registers shops.
5. Head Office issues stock.
6. Agent logs in.
7. Agent visits a shop.
8. Agent records supply and payments.
9. Agent submits the visit.
10. Head Office approves the visit.
11. Database records are updated correctly.
12. Head Office verifies UPI.
13. Agent settlement is completed.
14. Reports show the correct results.

Do not mark a feature complete merely because its page renders.

---

# 20. Deployment Architecture

Prepare the project for deployment.

## Frontend

Deploy React/Vite application to Vercel.

Configure:

- Production build.
- Environment variables.
- SPA routing fallback.
- Custom domain readiness.
- Build error handling.

## Backend and database

Use Supabase for:

- PostgreSQL.
- Authentication.
- Edge Functions.
- Storage.
- RLS.

Use Supabase CLI for migrations and function deployment.

## Redis

Use Upstash Redis.

Configure production credentials through secure environment variables.

## Environment configuration

Create `.env.example` with variable names and descriptions, but no actual secrets.

Example variables:

Frontend:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_API_BASE_URL`

Backend:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only)
- `UPSTASH_REDIS_REST_URL`
- `UPSTASH_REDIS_REST_TOKEN`

Use the current recommended Supabase publishable-key approach where applicable.

Never place service-role keys or Redis tokens in frontend environment variables.

---

# 21. Future Android APK Support

Keep the frontend architecture compatible with Capacitor.

The same React application should be reusable for a future Android application.

Prepare for:

- Capacitor integration.
- Mobile navigation.
- Responsive layouts.
- Camera/photo upload readiness.
- Secure API communication.
- Mobile-friendly forms.
- Appropriate offline/error states.

Do not create a separate Android application at this stage.

Build the responsive web application first.

---

# 22. Development Phases

Work in the following sequence.

## Phase 1 — Reference Analysis

- Inspect the complete attached HTML demo.
- Identify all pages and components.
- Identify all user roles.
- Understand all navigation.
- Extract all business workflows.
- Document all calculations.
- Identify all business rules.
- Prepare a feature checklist.
- Identify unclear requirements.

Do not start by blindly generating UI.

## Phase 2 — Project Foundation

- Create the project structure.
- Configure React, Vite, TypeScript.
- Configure Tailwind and shadcn/ui.
- Integrate IBM Plex Sans.
- Configure React Router.
- Configure TanStack Query.
- Configure Zustand.
- Configure Axios.
- Configure ESLint and Prettier.
- Configure testing tools.

## Phase 3 — Database and Backend

- Design PostgreSQL schema.
- Create migrations.
- Implement authentication.
- Implement RLS.
- Implement backend APIs.
- Implement business operations.
- Implement database transactions.
- Implement audit logs.
- Integrate Redis caching.
- Implement cache invalidation.

## Phase 4 — Frontend Development

- Build authentication pages.
- Build Head Office layout.
- Build Agent layout.
- Build dashboards.
- Build all business modules.
- Connect all pages to real APIs.
- Implement loading, empty, error, and success states.

## Phase 5 — Business Workflow Integration

- Implement stock issue.
- Implement field visits.
- Implement visit approvals.
- Implement payments.
- Implement UPI verification.
- Implement replacements.
- Implement settlements.
- Implement reports.

## Phase 6 — Testing and Security

- Run automated tests.
- Test complete workflows.
- Verify calculations.
- Test role restrictions.
- Test database policies.
- Test transaction rollback.
- Test duplicate request prevention.
- Test Redis invalidation and fallback.
- Review security issues.

## Phase 7 — Deployment

- Prepare production build.
- Configure Supabase.
- Deploy Edge Functions.
- Apply database migrations.
- Configure Upstash Redis.
- Deploy frontend to Vercel.
- Verify production environment.
- Document remaining configuration requirements.

---

# 23. Coding Standards

Follow these standards throughout development:

1. Use TypeScript strict mode.
2. Avoid `any` unless there is a justified reason.
3. Use reusable components.
4. Use modular feature-based architecture.
5. Keep business logic out of UI components.
6. Keep API logic in service modules.
7. Keep validation schemas centralized.
8. Use consistent naming conventions.
9. Handle errors properly.
10. Avoid duplicate code.
11. Avoid unnecessary dependencies.
12. Do not hardcode business data.
13. Do not commit secrets.
14. Document complex business logic.
15. Add tests for critical functionality.
16. Keep the code readable and maintainable.
17. Do not create fake buttons or non-functional actions.
18. Do not use mock data as permanent production data.
19. Do not silently change business rules.
20. Do not claim deployment or testing succeeded unless it actually did.

---

# 24. Required Deliverables

At completion, provide:

1. Complete frontend source code.
2. Complete backend source code.
3. Database schema.
4. Database migration files.
5. Supabase Edge Functions.
6. REST API documentation.
7. Authentication and authorization implementation.
8. RLS policies.
9. Redis caching implementation.
10. Cache invalidation logic.
11. Supabase Storage integration.
12. Responsive Head Office portal.
13. Responsive Agent portal.
14. All business modules.
15. Automated tests.
16. `.env.example`.
17. README with setup instructions.
18. Deployment documentation.
19. Architecture documentation.
20. Database relationship documentation.

---

# 25. Final Instructions

Treat this as a real business software product.

Do not stop after creating the dashboard.

Do not deliver only static UI pages.

Do not create a generic CRM unrelated to the reference demo.

Do not replace actual business calculations with assumptions.

Do not fake API responses or successful database operations.

Do not allow stock, payment, or settlement data to become inconsistent.

Do not put privileged business logic in the frontend.

Do not expose secrets.

Do not use Redis as the primary database.

Do not add unnecessary technologies or services.

If a required external account or credential is unavailable, build the integration correctly, document the configuration needed, and continue with the other work.

If an important business rule is unclear, explain the ambiguity and ask before making a decision that could affect financial or stock accuracy.

Work phase by phase, but continue until all implementable features are complete.

After every phase:
- Explain what was implemented.
- List the files and modules created.
- Run relevant tests.
- Report actual test results.
- List any pending configuration.
- Do not claim completion without verification.

**Start by inspecting the attached `Veera Viruksha Sales Demo.html` file. Then prepare the feature checklist and architecture implementation plan. After that, begin development using the specified stack and architecture.**