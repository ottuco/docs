# The docs backend (`mcp-server`) and the live demos

Supplements the root `AGENTS.md`. A small Node.js HTTP service, `mcp-server/server.mjs`, deployed beside the static site as the `mcp` component on DigitalOcean App Platform. One process, three routes by ingress prefix (DigitalOcean strips the prefix):

| Prefix | Internal path | Purpose |
|---|---|---|
| `/mcp` | `POST /`, `POST /refresh`, `GET /health` | The Ottu Docs MCP for AI tools |
| `/webhook` | `POST /:orderId`, `GET /:orderId/events.json` | Webhook relay for the PaymentJourney, RecurringDemo and WalletDemo demos |
| `/seed-wallet` | `POST /` with header `x-ottu-demo: seed-wallet` | Wallet seed proxy: mints a Keycloak token (`client_credentials`) and calls the wallet service for the browser |

Same origin in production (no CORS hop); CORS is open for local dev.

## Which merchant the demos use

Per-merchant config is non-secret constants in code; only true secrets (the Keycloak client secret) come from env vars. No YAML, no env-var naming scheme.

- **Frontend** `src/utils/sandbox.ts`: `ConnectEnv` objects `SANDBOX` (`sandbox.ottu.net`) and `KSA` (`ksa.ottu.dev`), each `{merchantId, connectBaseUrl, connectApiKey, sdkApiKey}`. `ACTIVE_CONNECT` is the one switch every live demo and the API explorer's "try it" read; it is `SANDBOX`, because docs.ottu.com shows only `sandbox.ottu.net`. The Connect Api-Key is public by design.
- `src/utils/walletDemoConfig.ts` (`WALLET_DEMO`) holds the wallet demo's other knobs: currency (USD, the only wallet currency on `sandbox.ottu.net`), seed and session amounts, and the Payment Methods filter (`tags: ["demo"]`, `payment_services: ["wallet"]`).
- **Backend** `mcp-server/config.mjs`: `SANDBOX_OTTU_NET` (used by the seed handler) and `KSA_OTTU_DEV`, each `{merchantId, walletUrl, keycloak: {url, realm, clientId, clientSecretEnvVar}}`. `server.mjs` reads the secret named by `clientSecretEnvVar` (`SANDBOX_KEYCLOAK_CLIENT_SECRET`) from `process.env` at call time.
- `mcp-server/keycloak.mjs` `getKeycloakToken({url, realm, clientId, clientSecret})`: generic, cached per `url|realm|clientId` until 30 s before expiry; not tied to the wallet.
- **Adding a merchant:** a `ConnectEnv` in `sandbox.ts` (point `ACTIVE_CONNECT` at it to switch), a matching object in `config.mjs`, its `*_KEYCLOAK_CLIENT_SECRET` env var in DigitalOcean.

## Wallet demo flow

The browser can't seed a wallet: the wallet service needs a Keycloak bearer token and is a privileged "create money" endpoint. So:

1. The browser calls the Payment Methods API (Connect Api-Key) for wallet-capable `pg_codes`, with the filter above.
2. The browser POSTs `/seed-wallet` with `{customer_id, currency, amount, pg_code}`.
3. The backend gets a token and POSTs `${walletUrl}/wallet/credits` with `Authorization: Bearer`, `Merchant-Id` and a UUID `Idempotency-Key`, and returns the wallet service's answer as it is.
4. The browser creates the session with the Checkout API and mounts the Checkout SDK with `formsOfPayment: ["wallet", pg_code]`.

Wallet service rules, found against the live service (canonical body: `handleSeedWallet` in `server.mjs`):
- `POST /wallet/credits` has no trailing slash (`/wallet/credits/` is a 404).
- `Idempotency-Key` must be a UUID (`invalid_idempotency_key` otherwise).
- `session_id` is required in the body even for a bootstrap seed: use a made-up `sess_demo_<tag>`.

## Local development

Run both: Docusaurus (`npm start`, :3000) and this service (`npm run webhook:local`, :8090). On `localhost` the frontend's `seedWalletViaBackend` calls `http://localhost:8090/` by itself.

- Put `SANDBOX_KEYCLOAK_CLIENT_SECRET=<from the Keycloak admin>` in `.env.local` at the repo root (gitignored). `webhook:local` loads it with Node's `--env-file-if-exists`; plain `npm run webhook` works when the variable is already exported. The docs dev server needs no env vars.
- Webhooks from Ottu reach a local relay only through a tunnel: in local dev the demos use `https://ifr.ottu.me/webhook/{orderId}` (`src/utils/sandbox.ts`), which must point at `localhost:8090`.
- Tests: `npm test` inside `mcp-server/`.
