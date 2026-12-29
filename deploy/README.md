# Oracle/Netlify deployment preparation package

These files prepare a future deployment. They do not deploy, create cloud resources,
modify live configuration, migrate a live database, rotate credentials, or copy data.

## Files

- `oracle-ubuntu-setup.sh`: future Ubuntu VM package/user/directory/firewall setup.
  It intentionally does not create a database, deploy application files, migrate,
  write secrets, configure TLS, or start the application.
- `env.production.example`: production environment template; copy to a protected
  `/srv/ability/current/backend/.env` only during an approved deployment.
- `ability.service`: systemd unit for the Express API.
- `nginx.conf.example`: Nginx HTTPS reverse proxy template.
- `Caddyfile.example`: Caddy HTTPS reverse proxy alternative.
- `backup-retention.sh`: future local retention policy for database/upload backups.
- `scripts/backup-postgres.sh`, `scripts/backup-uploads.sh`: existing backup scripts.
- `scripts/restore-postgres.sh`, `scripts/restore-uploads.sh`: existing guarded restore scripts.
- `migration-plan.md`: controlled database/upload migration and rollback plan.
- `netlify.toml.example`: future Netlify static/PWA build configuration.
- `netlify-build.sh`: future Netlify build-time runtime-config generator.
- `netlify-env.example`: Netlify build environment template.

## Oracle VM future sequence

1. Approve architecture, VM shape, region, domain, DNS, cost, and backup retention.
2. Run `oracle-ubuntu-setup.sh` only on a newly approved VM.
3. Install Node.js 20+ using the approved NodeSource or package method.
4. Create a dedicated PostgreSQL application role and database; never expose 5432.
5. Copy application package to `/srv/ability/releases/<release>`.
6. Copy `env.production.example` to protected `/srv/ability/current/backend/.env`,
   replace every placeholder, and set `UPLOAD_DIR=/srv/ability/uploads`.
7. Install `ability.service`, run `systemctl daemon-reload`, enable/start only after
   the approved release and database are ready.
8. Install one reverse proxy template, configure DNS, obtain HTTPS certificate,
   and allow only ports 22/80/443 through UFW.
9. Validate `/api/health` and `/api/ready` through HTTPS.
10. Run migrations only on an approved staging or cutover database.

## Netlify future sequence

1. Set `API_BASE_URL` in Netlify build environment to the exact Oracle HTTPS API origin.
2. Use `netlify.toml.example` as the approved config template.
3. Build with `netlify-build.sh` to generate `frontend/runtime-config.js`.
4. Set backend `CORS_ORIGINS` to the exact Netlify site origin and any approved custom domain.
5. Verify PWA install, service worker update, API calls, CORS, uploads, login, and
   purchase/sale flows.

## Free-tier/cost uncertainty

Oracle Always Free availability, VM shape, ARM/x86 eligibility, network egress,
public IPv4, boot volume, and account/region restrictions change. Confirm current
Oracle terms before purchase or account creation. The VM may be unavailable,
capacity constrained, or require a paid account. A public IPv4 or DNS/HTTPS
certificate may have cost/availability constraints. Keep a paid fallback budget.

Netlify free tier limits build minutes, bandwidth, concurrent builds, deploy
previews, functions/add-ons, team features, and domain/TLS behavior. Confirm current
limits. The static/PWA app is a good free-tier fit, but API traffic is on Oracle,
not Netlify. Netlify cannot host the PostgreSQL/API in this architecture.

No cost figure is guaranteed. Verify current provider prices and account credits.
