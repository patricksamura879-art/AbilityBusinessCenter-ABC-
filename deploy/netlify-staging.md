# Netlify staging preview

This repository can deploy the PWA and Express API together as a Netlify draft preview. Preview requests use the existing Neon `ability-staging` branch. The standalone Windows installer keeps its own database and does not sync with this hosted app.

## Preview runtime configuration

In the Netlify site settings, add these variables to the **deploy-preview** context only:

| Variable | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `DATABASE_URL` | Secret pooled connection string for the Neon `ability-staging` branch and the `ability_preview_app` role |
| `JWT_SECRET` | Secret random value, at least 32 characters; use a value dedicated to this preview |
| `DATABASE_SSL` | `require` |
| `DATABASE_POOL_MAX` | `5` |
| `UPLOAD_STORAGE` | `netlify-blobs` |
| `UPLOAD_MAX_FILE_SIZE` | `4194304` |

Mark `DATABASE_URL` and `JWT_SECRET` as secrets. Netlify supplies preview-context values to the preview build and Function runtime. The build does not print these values. The API permits same-origin requests, so `CORS_ORIGINS` can stay unset for the preview. Do not put these values in the production context. No production Neon branch or production deploy is part of this setup.

## Current draft preview

The current draft URL is [Ability Business Center staging preview](https://6b35a3b5dfcfc9dff8895890--ability-business-center.netlify.app). It was deployed with `netlify deploy --build --context deploy-preview`; do not use `--prod`.

Verified on the draft:

- `/api/health` returned `{"status":"ok","database":"ok"}`.
- `/api/auth/status` returned HTTP 200 and reports setup is already complete.
- `/runtime-config.js` and the PWA shell returned HTTP 200.

Next, sign in with an owner-approved staging account and test a product, image, purchase, sale, and report. These tests will write to the staging branch. Product images use Netlify Blobs and stay separate from the desktop installation.

Before inviting the owner, verify the preview URL, staging user access, backup and restore procedure, and the owner's actual device/browser requirements. The preview is not a production cutover.

## Current setup state

The Netlify Function adapter, same-origin API routes, and Netlify Blobs upload support are in the repository. The staging Neon schema is migrated. A `ability_preview_app` read/write role and the deploy-preview settings are configured on the existing Netlify site. The preview is connected to the staging branch. The 77 products and 7 categories from `desktop/data/ability_business.dump` were imported into staging; users, purchases, and sales from that file were excluded. One earlier staging demo product and its test transaction history remain. A separate `Owner Preview` administrator has been provisioned for staging and verified with a protected API request. Change its temporary PIN from the profile menu after first sign-in.

The staging environment file contains a database migration credential that was exposed in a tool result during setup. Rotate the affected Neon role password before using that credential again; the preview role is separate.
