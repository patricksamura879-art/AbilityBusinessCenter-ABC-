# Ability Business Center: Web and Mobile Installation

## Windows desktop

Choose the **Shared** Windows installer to use the same hosted API and database as web and mobile. It needs an internet connection and stores no database password on the PC.

The live production URL is https://ability-business-center.netlify.app. Use this URL with the Shared Windows installer for records shared across shop devices. The staging preview is for testing and should not be used for live shop sales.

The older standalone installer uses a local API and PostgreSQL database. It does not sync with web/mobile or other PCs.

## Mobile

The PWA is added by opening the web address in a supported mobile browser and choosing **Add to Home screen** or **Install app**.

Open the production HTTPS address and choose **Add to Home screen** or **Install app**. Browser, mobile, and the Shared Windows installer use the hosted API and database. Do not use an HTTP LAN address for dependable PWA installation. `localhost` on a phone is the phone itself.

The current PWA manifest and service worker are included. Use one hosted production URL for shared PC/mobile records.

## Windows desktop

See [desktop/README.md](desktop/README.md) for install and first-run setup. The local desktop database is separate from a hosted API database unless a future desktop client is explicitly configured for shared hosting.
