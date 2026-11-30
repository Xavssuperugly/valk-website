# Valk five-digit online pairing

Click Control from website in Valk, enter its five-digit code at https://valk-website-alpha.vercel.app/, then click Allow browser in Valk. The relay uses outbound HTTPS, so devices may use different networks.

## Required setup
Connect Upstash Redis to the valk-website Vercel project and redeploy. The server reads UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN (also accepts KV_REST_API_URL and KV_REST_API_TOKEN). Keep these secrets only in Vercel environment variables.

Without storage, pairing returns an explicit setup error. This release has been compiled and checked offline; live cross-network pairing still needs verification with the connected store.

Codes expire after five minutes and can be claimed once. Valk requires desktop approval before sharing controls. Credentials are kept in memory, never URLs. Disconnect or Stop browser control ends access. Sessions expire after two minutes offline and eight hours maximum. Closing a browser tab without Disconnect leaves access until expiry or desktop stop.

The relay checks setting values and queues updates. Native validation runs again before the render thread changes settings. Socket workers never access runtime memory. The relay exposes no remote shell or arbitrary file access.

Run node --test tests/*.test.mjs and node build.mjs. Deploy the repository root, including api/relay.js. The local static development server does not emulate the relay.
