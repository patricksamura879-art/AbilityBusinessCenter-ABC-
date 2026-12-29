# Ability Business Center: Web and Mobile Installation

## Web

Open `http://localhost:3000` on the PC running the system.

For another PC on the same network, open `http://<server-PC-IP>:3000`. Find the IP with `ipconfig`. The Windows Firewall and network profile must allow inbound TCP 3000.

## Mobile

The PWA is added by opening the web address in a supported mobile browser and choosing **Add to Home screen** or **Install app**.

LAN HTTP caveat: many Android/iPhone browsers do not offer reliable PWA installation for a non-HTTPS LAN address. For dependable mobile installation, host the app behind HTTPS (for example a reverse proxy/domain/TLS certificate) and open that HTTPS address on the phone. `localhost` and a phone cannot be treated as the same origin.

The current PWA manifest and service worker are included. For shared PC/mobile use, both should reach the same server URL/database.

## Windows desktop

Run `desktop/dist/Ability-Business-Center-Setup-1.0.0.exe`, install it, and ensure PostgreSQL 16 is installed/running with `ability_business` configured.

The desktop app starts the bundled API and opens the application. It is not a database bundling: PostgreSQL remains a separate prerequisite.
