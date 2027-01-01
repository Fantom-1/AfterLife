# NVIDIA demo setup (v0.3)

The application works without a gateway in guided mode and supports visitor-owned OpenRouter credentials in live mode. The optional publisher-funded gateway uses NVIDIA's developer trial endpoints. Verify your account's entitlement, usage allowance, and applicable demo terms before enabling it; the hosted voice catalog may not currently offer free access.

## 1. Create the gateway

From the repository root, edit gateway/wrangler.toml: set ALLOWED_ORIGINS to the four actual Pages HTTPS origins; set NVIDIA_MODEL to the exact ID returned by your NVIDIA model's API example. The default is Nemotron 3.5 Lightning. For local use, put NVIDIA_API_KEY in the ignored root .env and run npm run demo. The two-request startup test uses fictional data and falls back to guided mode if it fails. The loopback gateway allows 30 chat requests per run. Some hosted model examples need a different ID (including a staging prefix); do a real tool-call smoke test first.

Run from gateway/:

    npx wrangler login
    npx wrangler deploy
    npx wrangler secret put NVIDIA_API_KEY
    npx wrangler secret put QUOTA_SALT

Paste the NVIDIA key only into Wrangler's secret prompt; use an independent random long value for QUOTA_SALT. Do not commit secrets. The initial deployment may return 503 until both secrets are set. The SQLite Durable Object quota guard is required and fails closed. Adjust the sample quotas to fit your actual allowance: 80 chat / 25 audio attempts per UTC day, 30 chat / 10 audio per IP per day; failed upstream attempts count. IPs are daily salted hashes, not stored raw. These caps are local application safeguards, not statements about NVIDIA's quota.

Only enable ENABLE_TTS=true after the hosted Magpie API successfully returns WAV audio using the account key. The default is off. No API key is sent to the browser, no personal information should be entered, and audio is only sent after the visitor chooses the NVIDIA voice engine. Origin restrictions protect browser use, but are not authentication against a custom client; the durable global ceiling limits resource use. Keep the gateway disabled outside testing if your trial does not permit public usage.

## 2. Build four Pages websites

Set the existing four AF_*_ORIGIN deployment variables on all four projects. Add:

    AF_GATEWAY_ORIGIN=https://YOUR-ACTUAL-WORKER.workers.dev
    AF_NVIDIA_MODEL=YOUR_EXACT_APPROVED_MODEL_ID
    AF_ENABLE_TTS=false

The gateway and Pages must use exactly the same model ID and allowed origins. The build sets publisher_funded=true and uses the same gateway for each peer. BYOK remains available with OpenRouter; choose a model from that provider in settings rather than retaining the NVIDIA model ID. Standalone published products do not inherit our gateway.

Once voice is verified, set ENABLE_TTS=true on the Worker and AF_ENABLE_TTS=true on the Pages build environments, then redeploy. Select NVIDIA Magpie from the voice engine selector, enable speech, and try a short answer. Cloud voice reads up to 500 characters per reply to conserve quota; captions retain the full answer. Device speech remains selectable and is used upon cloud errors. Stop audio cancels active synthesis/playback. No ASR audio is sent to the gateway; browser speech recognition remains optional.

## 3. Recording acceptance (do not skip)

- Guided mode, no model key: product question, repair matching, QR, consent denial.
- Live mode with actual NVIDIA key configured on Worker: verify model output, tool calls, three peer origins, evidence and no fabricated records.
- Compare Microsoft/Chrome device voices and Magpie Aria/Mia if accessible. Verify speech, fallback, audio stop, and avatar animation.
- Confirm actual public endpoint /agent-manifest.json and network files on all four sites. Check the official runtime trace for real model calls; do not present a mocked test as real.
- Rehearse then record under two minutes. Show the passport, natural conversation, cross-origin recovery and the standalone publisher. Use fictional product records.
- Remove secrets from screenshots, recordings and terminal output.

Tests use mocked upstream responses, not NVIDIA's actual service. No provider account has been provisioned or billed by these code changes.

## Two-call rehearsal check

With NVIDIA_API_KEY available privately in your local shell and AF_NVIDIA_MODEL set to the provider's exact model ID, run node scripts/probe-nvidia.mjs from the project root. This uses up to two hosted requests and the same streaming client as the website. It checks an actual tool call for the laptop and verifies that the model consumes the real fixture result. It does not replace the browser check of the deployed Worker and peers. Missing credentials cause a local exit without sending data.
