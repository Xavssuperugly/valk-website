# Valk member dashboard

This folder contains the separate member portal deployed at https://valkdma.vercel.app. The repository root is the live-control website; do not change its Vercel root directory.

Configure the valkdma Vercel project to use this repository and root directory `member-dashboard`. Framework: Other; no build command or output override. Server routes are in api/ and public assets are routed by vercel.json.

Set DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, SESSION_SECRET (a strong random secret) and APP_ORIGIN=https://valkdma.vercel.app in Vercel. Register https://valkdma.vercel.app/api/auth?action=callback as the Discord OAuth redirect. Never commit real secrets. Only identify scope is requested.

Run `node --test tests/*.test.cjs` for checks. Discord account sign-in does not grant a licence. Licence activation and downloads remain unavailable until a real entitlement service is implemented. Guest preview is explicitly labelled and cannot unlock downloads.
