# Valk web control

Standalone static website for GitHub and Vercel.

Website: https://valk-website-alpha.vercel.app
Vercel project: valk-dma / valk-website. Deployment protection may require your Vercel sign-in. The dashboard talks directly to
the running Valk desktop web server over the user's local network. No cloud relay,
database, application secrets, or native binaries are needed in this repository.

## Develop and validate

Node 24; no third-party dependencies.

- Run `node dev.mjs` and open http://127.0.0.1:8878.
- Run `node --test tests/*.test.mjs`.
- Run `node build.mjs`; output is `dist/`.

## Publish on GitHub and Vercel

1. Create a private GitHub repository and push this project directory only.
2. In Vercel, import that GitHub repository. Use framework preset Other, build
   command `node build.mjs`, and output directory `dist`. The included
   `vercel.json` supplies those settings and security headers.
3. Choose the stable production URL. No environment variables are required.
4. Vercel's Git integration deploys subsequent commits automatically once linked.

Official reference: https://vercel.com/docs/git/vercel-for-github

## Connect the website to Valk

Use the accompanying Website-Ready Valk build, not the previous Web-UI-Updated build.

1. Start Valk on the DMA PC and open Control from website.
2. On the local page, select Session. Under Pair your hosted website, paste your
   exact Vercel production address and choose Allow website.
3. On your main PC, open the hosted website. Paste the full LAN session link from
   Valk and choose Connect to Valk. Use the same normal LAN on both PCs.
4. Allow local-network access if the browser asks. Use current Chrome or Edge;
   browser versions that block HTTPS-to-local HTTP cannot use this direct flow.
5. If necessary, use the included Enable-Main-PC.cmd on the Valk PC to permit its
   web port through Windows Firewall. Do not forward port 8765 on your router.

For local development, pair http://127.0.0.1:8878 instead. Only that exact local
origin is authorized; this is not a wildcard grant.

Chrome local-network documentation: https://developer.chrome.com/blog/local-network-access

## Session handling

The desktop app authorizes one exact website origin per web-control session. Its
192-bit random session token is also required on every cross-origin API request.
Cross-origin cookie authentication is rejected. Only the local authenticated page
can pair or revoke a website. Restarting browser control clears pairing and issues
a new token. The browser keeps the token in memory only, never in local storage,
a URL, or requests to Vercel. Reloading the hosted page requires reconnecting.
Disconnect forgets the token and cancels in-flight browser requests; use Revoke
access in Valk to revoke the website itself. Public-site visitors cannot control
a user's app without that user's pairing and session link.

Browser profiles and favourites are saved in that browser's local storage. Desktop
configuration persistence remains the desktop app's responsibility. Unsupported
controls remain disabled and hidden unless Show unconnected is selected.

## Validation and remaining limits

Passed: bridge endpoint validation, pairing error handling, request routing,
credential isolation, disconnect cleanup, static build, HTTP asset checks, C++
build/offline checks, and native HTTP integration tests for origin pairing,
preflight, bearer authentication, writes, denied unauthorized origins, and revocation.

The new connection screen has not been visually verified: browser access was
unavailable. The initial production deployment is live on Vercel. GitHub automatic deployments
need the repository connected in the Vercel project Git settings. Real HTTPS-to-LAN
browser access and a separate game PC remain end-to-end verification steps.
