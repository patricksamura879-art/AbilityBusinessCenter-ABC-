# Production Deployment Assessment

Current review: 2026-12-31

> **Current production state:** the site is live at <https://ability-business-center.netlify.app> and connected to the Neon production branch. Health, setup status, PWA assets, production admin login, and authenticated product access passed. Production contains 77 products, 7 categories, one admin, and no imported purchase or sales history. The Shared Windows installer 1.1.0 opens this same hosted app and has been built, but still needs owner-PC acceptance. Its unsigned status may trigger SmartScreen. The old 1.0.1 installer remains standalone with its own database.

> The detailed assessment below was written on 2026-12-29 and is retained as a historical snapshot. Its readiness claims are superseded by this review: versioned migrations, login throttling, PostgreSQL health/readiness checks, transaction idempotency, and automated tests are now present. The current backend suite passes (12 tests). The local API was not running during the 2026-12-30 review, and no live cloud deployment was verified. The current desktop installer uses its own local database and is not a remote thin client.

Remaining handover work is owner-PC acceptance, verifying backup and restore procedures, and testing purchases, sales, reports, and image upload with the owner. No historical purchases or sales were copied from the local backup. The shared Windows installer requires an internet connection; use it, not the old standalone installer, for records shared with web/mobile.

Historical date: 2026-12-29

Status: **READ-ONLY technical assessment; no implementation has been started.**

This report is based on a source/configuration inspection and read-only PostgreSQL metadata queries. No source code, database objects, configuration, installer, or package was modified.

## Executive summary

Ability Business Center is a working local application with:

- A vanilla HTML/CSS/JavaScript frontend
- A browser PWA shell
- An Express 5 API
- PostgreSQL
- An Electron desktop wrapper
- A Netlify static frontend deployment
- A desktop NSIS installer

The application is usable in the current local environment, but it is not yet independently deployable as a secure, stable production system.

The main blockers are:

1. The Netlify frontend is tied to a hard-coded, changing ngrok URL.
2. Runtime database/JWT credentials are present in source/runtime configuration and are not managed as deployment secrets.
3. The desktop installer/runtime setup is not production-validated.
4. Database migrations are a mutable monolithic schema file rather than versioned migrations.
5. Authentication has no rate limiting or lockout.
6. The API health endpoint does not check PostgreSQL.
7. Uploaded product images are stored in local filesystem storage.
8. The desktop process lifecycle and port configuration are not reliable for independent deployment.
9. No CI/CD, test suite, backups, observability, or TLS/reverse-proxy configuration exists.

The lowest-risk production direction is:

1. Retain the existing Express business logic and PostgreSQL schema.
2. Install PostgreSQL on an Oracle Cloud Always Free VM.
3. Host Express on that VM behind Nginx/HTTPS with systemd or Docker Compose.
4. Deploy the frontend/PWA to Netlify.
5. Store uploads on persistent VM storage or an attached volume.
6. Configure frontend/API URLs through deployment environment variables or runtime configuration.
7. Use HTTPS everywhere and rotate all secrets.
8. Add migrations, tests, monitoring, backups, and a safe owner-PC handover process.

## 1. Current working state

### Verified application state

- The local API health endpoint is working.
- PostgreSQL 16 is running locally and `ability_business` is reachable.
- The database currently contains:
  - 77 products
  - 1 user
  - 7 categories
  - 3 purchases
  - 0 sales
  - 2 settings records
- The required application tables exist.
- The Express API serves the frontend and API routes.
- The frontend uses the API as the source of truth for products, purchases, sales, settings, and authentication.
- The desktop runtime bundle was successfully built and a desktop smoke test returned a healthy API response.
- The database backup generated for installer work contains the existing application data, but clean-PC restore behavior is not yet validated.

### Retained working components

The following components can be retained after a safe production migration:

- Vanilla frontend UI and existing business workflows
- Express route structure
- Zod input validation
- JWT authentication model, if hardened
- PostgreSQL data model, initially with minimal schema changes
- Purchase, sale, stock, weighted-cost, report, and settings logic
- PWA manifest and static frontend
- Electron desktop client, as an optional local client
- Existing product, purchase, sales, settings, and report API contracts

The existing application should not be rewritten for Oracle deployment. Migration should preserve API behavior and data.

## 2. Frontend architecture

### Framework

The frontend is a vanilla browser application:

- `frontend/index.html`
- `frontend/app.js`
- `frontend/styles.css`
- Browser-native `fetch`, `Headers`, `FormData`, `sessionStorage`, and PWA APIs
- No React, Vue, Angular, or frontend build framework
- No frontend test suite or lint/build tool

The frontend is monolithic. `frontend/app.js` combines:

- Authentication
- Desktop/mobile UI rendering
- Product management
- Purchases
- Sales
- Reporting
- Settings
- Backup/export
- API communication
- State rendering

Business data is loaded from the API. Browser local storage scaffolding exists, but the active business-record flow is database-backed.

### API usage

The frontend uses the following API families:

- `POST /api/auth/login`
- `GET/PATCH /api/auth/me`
- `GET/POST/PATCH/DELETE /api/products`
- `GET/POST /api/purchases`
- `GET/POST /api/sales`
- `GET/PUT /api/settings`
- `GET /api/reports/summary`
- `GET /api/reports/product-profitability`
- `DELETE /api/reset`

The frontend refreshes products, purchases, sales, and settings through `frontend/app.js`.

Frontend report endpoints are present in the backend, but the currently inspected frontend calculates reports from its loaded state rather than consistently calling report endpoints. This should be verified during migration testing.

## 3. Backend architecture

### Runtime

The backend uses:

- Node.js ES modules
- Express 5
- Helmet
- CORS
- JSON body parsing
- Zod validation
- JSON Web Tokens
- bcryptjs
- pg
- Multer

Relevant files:

- `backend/src/server.js`
- `backend/src/app.js`
- `backend/src/routes/*.js`
- `backend/src/middleware/*.js`
- `backend/src/db/*.js`

The server listens on the configured port and serves:

- `/api/*`
- `/uploads`
- Frontend static files
- SPA fallback HTML

The backend is an appropriate application component to retain, but it should not remain on a changing ngrok tunnel or on a desktop-process-only lifecycle.

### Hosting requirement

The existing Express application is retained. Oracle Cloud is the database/API host, while Netlify remains the static/PWA host.

The approved Express hosting arrangement is:

- Oracle Cloud Always Free eligible VM
- Ubuntu Server where compatible
- ARM64 support if that is the available free compute architecture
- Docker Compose or systemd as the process supervisor
- Nginx as the HTTPS reverse proxy
- Let's Encrypt or another supported free TLS option
- Persistent VM disk or attached volume for PostgreSQL and uploads

The selected host must provide:

- HTTPS
- Environment secrets
- Persistent or external PostgreSQL access
- Persistent upload storage on the VM or attached volume
- Health checks
- Logs
- Restart supervision
- Firewall/network controls
- Database backup/restore access

The Express API should be deployed once and used by both desktop/PWA clients.

## 4. PostgreSQL database

### Connection

The backend uses `pg.Pool` with `DATABASE_URL`:

- `backend/src/db/pool.js`
- `backend/src/config/env.js`

The pool does not explicitly configure SSL/TLS policy. The initial production design should keep PostgreSQL on loopback and expose no public 5432 port. Express will connect locally. Any later remote database connection must require TLS and controlled credentials.

### Database tables

The live database has six application tables:

1. `users`
2. `categories`
3. `settings`
4. `products`
5. `purchases`
6. `sales`

### Table relationships

- `products.category_id -> categories.id`
- `purchases.product_id -> products.id`
- `purchases.created_by -> users.id`
- `sales.product_id -> products.id`
- `sales.created_by -> users.id`

All relationships currently use restrictive `NO ACTION` behavior. No cascade delete policy is defined.

### Indexes

Primary-key indexes:

- `users_pkey`
- `categories_pkey`
- `settings_pkey`
- `products_pkey`
- `purchases_pkey`
- `sales_pkey`

Unique indexes:

- `categories_name_key`
- `products_name_key`

Application indexes:

- `idx_products_category`
- `idx_purchases_product`
- `idx_purchases_date`
- `idx_sales_product`
- `idx_sales_date`

### Additional migration considerations

The live database has:

- UUID primary keys generated with `pgcrypto`
- Numeric price/cost fields
- Integer stock/quantity fields
- Check constraints for positive quantities and non-negative values
- Check constraints for valid stock and cost values
- Timestamp columns

Missing or weak areas include:

- No database check ensures purchase `units_received = quantity * units_per_purchase`.
- No database check ensures purchase `total_cost = quantity * unit_cost`.
- No database check ensures sales `profit = total - cost`.
- No role constraint on `users.role`.
- No unique constraint on `users.name`.
- No index on `users.active`, `users.role`, or creator foreign keys.
- No database trigger maintains `updated_at`.
- No row-level security policies.
- No database-level least-privilege separation.
- No explicit ON DELETE policy.

### Existing database contents

Read-only counts:

- `users`: 1
- `products`: 77
- `purchases`: 3
- `sales`: 0
- `categories`: 7
- `settings`: 2

These counts should be captured again immediately before migration, with a database checksum/row count report.

## 5. Database migration files

Relevant files:

- `backend/src/db/schema.sql`
- `backend/src/db/migrate.js`

Current migration behavior:

- Reads one monolithic schema file.
- Executes it against PostgreSQL.
- Uses `CREATE TABLE IF NOT EXISTS`.
- Uses `CREATE INDEX IF NOT EXISTS`.
- Adds settings defaults.
- Does not maintain migration version history.
- Does not alter existing tables.
- Does not define rollback or downgrade behavior.

This is not safe for future production schema evolution.

Before Oracle VM migration:

- Export the complete schema and data.
- Create a forward-only migration baseline.
- Record the existing database version.
- Add migration/version metadata.
- Reconcile schema differences between local and Oracle VM PostgreSQL.
- Test migrations on a disposable database copy.

## 6. Authentication and user management

### Current authentication

- PIN login accepts 4–8 digits.
- PINs are compared with bcrypt hashes.
- Login scans active users and performs synchronous comparisons.
- JWT includes user ID, name, and role.
- JWT is stored in browser `sessionStorage`.
- Profile changes can update name/PIN.
- Admin authorization is enforced for product writes/settings/reset.

Relevant files:

- `backend/src/routes/auth.js`
- `backend/src/middleware/auth.js`
- `frontend/app.js`

### Security problems

- No rate limiting or lockout.
- No MFA.
- No refresh-token rotation.
- No token revocation.
- No issuer/audience checks.
- No secure HTTP-only cookie model.
- `sessionStorage` is exposed to JavaScript/XSS.
- No initial-user provisioning for independent API deployment.
- The desktop installer uses a hard-coded initial admin hash.
- No role constraint or user-management API exists.

### Authentication decision

For the Oracle VM deployment, retain the existing Express JWT/PIN authentication model.

Required first-stage changes:

- Rotate JWT/database secrets.
- Add rate limiting and secure session handling.
- Add a controlled bootstrap process for the initial admin.
- Keep the existing login experience and administrator account.
- Preserve existing role behavior.

Do not introduce another authentication system during the first deployment. Authentication migration is a separate future project.

## 7. API endpoints

### Authentication

- `POST /api/auth/login`
- `GET /api/auth/me`
- `PATCH /api/auth/me`

### Products

- `GET /api/products`
- `POST /api/products`
- `PATCH /api/products/:id`
- `DELETE /api/products/:id`

### Purchases

- `GET /api/purchases`
- `POST /api/purchases`

### Sales

- `GET /api/sales`
- `POST /api/sales`

### Settings

- `GET /api/settings`
- `PUT /api/settings`

### Reports

- `GET /api/reports/summary`
- `GET /api/reports/product-profitability`

### System

- `GET /api/health`
- `DELETE /api/reset`
- `GET /uploads/:file`

### API behavior to preserve

- Purchase transactions use database transactions.
- Stock is updated in the same transaction as purchase/sale records.
- Sales check available stock and rollback on insufficient quantity.
- Product/category writes are administrative.
- Settings writes are administrative.
- Reset is administrative and destructive.
- Product deletion is soft if referenced by purchases/sales.
- Product images are stored in the local uploads directory.

## 8. Hard-coded deployment URLs

### Frontend

`frontend/app.js`:

- Uses a hard-coded ngrok URL for Netlify-hosted frontend.
- Adds an ngrok browser-warning bypass header.
- Uses the API base for product image URLs.

### Backend

- CORS defaults to `http://localhost:3000`.
- Runtime configuration includes a fixed Netlify origin.

### Desktop

- Desktop API health URL is hard-coded to `127.0.0.1:3000`.
- Desktop frontend URL is hard-coded to `127.0.0.1:3000`.
- Desktop runtime port is not propagated consistently.

### Documentation

- Local setup assumes `localhost:3000`.
- LAN setup assumes HTTP port 3000.
- PWA HTTPS guidance exists but no HTTPS deployment configuration is included.

### Required frontend changes

- Introduce a runtime or build-time API URL.
- Do not derive production API URL solely from `.netlify.app`.
- Support separate:
  - local desktop API
  - LAN API
  - production HTTPS API
- Use HTTPS for production.
- Ensure uploaded image URLs use the configured API/storage public URL.
- Remove ngrok bypass behavior from production code.
- Add clear API unavailable/offline UI.

## 9. PWA installation and service worker

### PWA

`frontend/manifest.webmanifest` provides:

- Standalone display
- Start URL
- Scope
- Theme/background colors
- 192/512 icons

### Service worker

`frontend/sw.js`:

- Caches static shell assets.
- Uses a network-first fallback for static requests.
- Excludes `/api`.
- Does not cache all required icons/images.
- Does not queue offline mutations.
- Does not define API/offline user state.

### Required PWA changes

- Add a production API URL.
- Cache all required icons and static assets.
- Introduce service-worker versioning.
- Add explicit offline states.
- Preserve data integrity by disabling/queueing writes correctly when offline.
- Serve PWA only over HTTPS.
- Add security headers to the static host.

## 10. Electron desktop application

The Electron app:

- Starts a bundled API process
- Waits for local API health
- Loads `http://127.0.0.1:3000/`
- Uses context isolation
- Exposes a minimal preload bridge
- Detaches/unrefs the API process
- Does not currently cleanly own/terminate the backend

The desktop app is optional for the Oracle VM deployment. It can remain a local client or become a thin client, but it should not be the only source of truth or startup mechanism.

Required desktop changes before independent deployment:

- Use runtime-generated database/API configuration.
- Eliminate hard-coded port assumptions.
- Verify database readiness.
- Supervise or terminate the API predictably.
- Avoid stale backend processes.
- Generate a unique JWT/database secret.
- Remove source/runtime credentials from installer resources.
- Test fresh install, reinstall, upgrade, reboot, and uninstall.

## 11. Build and deployment scripts

### Existing scripts

Root:

- `npm run dev`
- `npm run start`
- `npm run install:all`
- syntax check

Backend:

- `npm run start`
- `npm run dev`
- `npm run migrate`

Desktop:

- `npm run dist`

### Missing production tooling

- No test suite
- No CI/CD workflow
- No migration framework
- No backend container image
- No backend health/readiness deployment checks
- No reverse proxy/TLS configuration
- No backup/restore automation
- No structured logging
- No metrics/alerting
- No release signing
- No dependency vulnerability gate
- No reproducible runtime bundle build script

The existing installer and desktop build should not be handed over until clean-PC validation is complete.

## 12. Oracle VM migration scope

### Move to Oracle Cloud VM

The following components should be deployed on the Oracle VM:

1. PostgreSQL database
   - Install PostgreSQL on Ubuntu.
   - Keep 5432 bound to localhost or the private VM interface.
   - Apply a versioned baseline schema.
   - Import existing data.
   - Verify row counts and relational integrity.

2. Express API
   - Deploy the existing Express API.
   - Keep API contracts and business logic unchanged.
   - Run through Docker Compose or systemd.
   - Configure automatic restart after reboot.

3. Product uploads
   - Store uploads on persistent VM storage or an attached volume.
   - Keep stable `/uploads/...` paths in `products.image_path`.
   - Back up uploads separately.
   - Add cleanup/versioning.

4. Database and file backups
   - Automate PostgreSQL dumps.
   - Automate or schedule upload backups.
   - Store an encrypted backup outside the VM.
   - Test restore procedures.

### Keep outside Oracle VM

The existing Express API business logic is deployed on Oracle. The frontend remains on Netlify. The Express API should host:

- Existing route contracts
- Transactional purchase/sale logic
- Weighted-cost calculation
- Reports
- Settings
- JWT/PIN authentication if retained
- File upload orchestration
- API authorization

## 13. Hosting arrangement

Recommended production arrangement:

- Frontend/PWA: Netlify or equivalent static HTTPS host
- Backend: Oracle Cloud Always Free VM
- Database: PostgreSQL on the same VM
- Uploads: Persistent VM disk/attached volume
- Desktop: Optional Electron client pointed to production API

Recommended API URL:

- `https://api.example-domain...`

Do not use:

- A changing ngrok URL
- Localhost/127.0.0.1 for deployed PWA/mobile
- HTTP on a LAN for dependable PWA installation
- A desktop API as the public backend

HTTPS and CORS should be configured together. The frontend origin and API origin can differ, but they must be explicit and controlled.

## 14. Required frontend changes

Before production deployment:

1. Replace hard-coded ngrok URL with runtime/build configuration.
2. Remove ngrok warning-header logic.
3. Add a production API base URL.
4. Support desktop/local/LAN/production environments.
5. Convert image URLs to configured API/storage URLs.
6. Make API failure/offline states explicit.
7. Avoid stale session state after backend URL changes.
8. Add request timeout and safe error handling.
9. Update PWA cache/version logic.
10. Deploy under HTTPS.
11. Ensure product, purchase, sale, settings, login, report, and reset flows are tested against production API.

## 15. Required security improvements

### Secrets

- Rotate PostgreSQL passwords.
- Rotate JWT secret.
- Remove runtime secrets from source, installer resources, and logs.
- Use deployment secret storage.
- Remove hard-coded initial admin credentials.
- Change example passwords and development defaults.

### Authentication

- Add login rate limiting.
- Add lockout/attempt tracking.
- Add request throttling.
- Add JWT issuer/audience.
- Consider short-lived access tokens and refresh strategy.
- Consider secure HTTP-only cookies.
- Add MFA or stronger admin authentication.
- Add controlled user provisioning.
- Restrict role values.

### Network/security headers

- HTTPS-only access.
- Trusted proxy configuration.
- CSP.
- HSTS.
- Referrer policy.
- Permissions policy.
- Secure cache-control for authenticated content.

### Upload security

- Validate MIME and extension.
- Limit size.
- Generate safe names.
- Scan or validate content.
- Store on persistent VM storage or a controlled object store.
- Restrict public access.
- Clean obsolete files.

### Database

- Least-privilege application role.
- TLS required.
- No public broad database access.
- No service-role key in clients.
- Row-level security where appropriate.
- Controlled backup/restore.
- Migration audit.

### API

- Database readiness health endpoint.
- Request IDs.
- Structured logs.
- Secret redaction.
- Safe error responses.
- Timeouts.
- Graceful shutdown.
- Restrict/reset endpoint in production.

## 16. Safe migration and testing sequence

### Phase A — Freeze and capture

1. Announce a maintenance window.
2. Stop/disable writes to the source database.
3. Export a full PostgreSQL dump.
4. Capture source schema metadata.
5. Capture row counts and checksums.
6. Capture product image inventory.
7. Export current settings and user identity metadata without secrets.
8. Verify backups are readable.

### Phase B — Prepare Oracle VM

1. Create an Oracle Always Free eligible VM if capacity is available.
2. Select Ubuntu Server and ARM64/x86 architecture supported by the free offering.
3. Configure SSH keys and firewall rules.
4. Install Docker or systemd dependencies.
5. Install PostgreSQL and keep port 5432 non-public.
6. Create a versioned baseline migration.
7. Apply schema to a staging database.
8. Configure persistent upload storage and backup locations.

### Phase C — Restore and validate

1. Restore the dump to staging.
2. Verify every table, row count, constraint, relationship, and index.
3. Verify 77 products and all existing business data.
4. Verify 1 user and authentication behavior without exposing PIN/hash values.
5. Verify settings.
6. Verify uploaded images.
7. Run read-only SQL integrity checks.
8. Test purchase/sale/stock behavior on staging.

### Phase D — Deploy Express

1. Deploy Express to a managed host/container.
2. Configure the local PostgreSQL `DATABASE_URL` using secrets.
3. Verify Express-to-PostgreSQL connectivity over loopback/private networking.
4. Configure CORS and API origin.
5. Configure upload storage.
6. Rotate JWT secret.
7. Add health/readiness endpoint.
8. Test API from staging frontend.

### Phase E — Deploy frontend/PWA

1. Configure production API URL.
2. Deploy HTTPS frontend to Netlify/static host.
3. Verify login.
4. Verify product, purchase, sale, settings, report, and export flows.
5. Test mobile PWA installation.
6. Test image upload/display.
7. Test offline/error behavior.

### Phase F — Desktop and owner-PC testing

1. Build a clean desktop package from the same release.
2. Test on a clean Windows 11 PC.
3. Verify PostgreSQL or database connection configuration.
4. Verify data restoration.
5. Verify login and existing business records.
6. Verify desktop close/reopen behavior.
7. Verify reboot behavior.
8. Verify uninstall/reinstall/upgrade.

### Phase G — Cutover

1. Re-freeze writes.
2. Take final source backup.
3. Import final delta or repeat final restore.
4. Validate counts/checksums.
5. Switch frontend API URL.
6. Switch desktop/PWA clients to production API.
7. Monitor errors and database health.
8. Keep rollback backup ready.

### Phase H — Post-cutover

1. Confirm all workflows.
2. Confirm PWA installation.
3. Confirm desktop operation.
4. Confirm mobile/LAN behavior.
5. Confirm backups.
6. Confirm logs/alerts.
7. Document support and recovery procedures.

## 17. Decision points requiring approval

Before implementation:

1. Keep Express JWT/PIN authentication for the first deployment.
2. Select the Express hosting provider.
3. Select the production domain and HTTPS API hostname.
4. Choose whether Netlify remains the static frontend host.
5. Choose persistent VM storage and backup location for product images.
6. Decide whether desktop local PostgreSQL remains supported or desktop becomes a thin client.
7. Decide whether to keep or remove ngrok.
8. Decide whether PWA-only or PWA plus APK is required.
9. Decide whether to sign the desktop installer.
10. Define backup retention and recovery targets.

## 18. Production readiness conclusion

The existing application contains working business features and a usable local database. It should be preserved, not rewritten.

Independent production deployment is blocked until:

- API hosting is independent of ngrok.
- Oracle VM PostgreSQL, uploads, and restore procedures are tested.
- Runtime secrets are rotated and removed from source/packages.
- Versioned migrations are implemented.
- Authentication is hardened.
- PWA API URL and HTTPS are configured.
- Desktop process/configuration behavior is made predictable.
- Database backup/restore and clean-PC tests pass.

No implementation should proceed until the owner approves the migration plan and hosting/authentication decisions above.
