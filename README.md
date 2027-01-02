# Afterlife — every object has a voice

## Launch demo

[Open Afterlife](https://afterlife-fantom1.pages.dev/) or [play the launch sequence](https://afterlife-fantom1.pages.dev/launch). The public demo starts in NVIDIA live mode with fictional records. Switch to Guided mode for deterministic recovery estimates. The shared gateway caps model requests at 80 per UTC day and 30 per IP per day. One turn may use several requests. The three independent providers are [NovaWorks](https://afterlife-fantom1-maker.pages.dev/), [Genesis](https://afterlife-fantom1-donor.pages.dev/) and [SecondLife](https://afterlife-fantom1-repair.pages.dev/).

On the launch page, press Space. Use H to hide controls and D to enter the product experience. See the [108-second recording and editing script](docs/DEMO.md).

## Talk to a product

Run `npm run dev` for the guided demo. Choose a laptop, chair, bicycle, lamp, kettle or backpack, tap the character to speak, or use the question bar. Open Passport for the component record and QR code. The repair flow asks for permission before reading each provider's public records. These are fictional products and estimates.

For live NVIDIA chat, set `NVIDIA_API_KEY` in a local, ignored `.env` file and run `npm run demo`. The startup check tests Nemotron 3.5 Lightning with a two-turn tool call. If it fails, guided mode stays available. Set `AF_LOCAL_PORT=18787` if port 8787 is occupied. The local gateway uses port 8791 and allows 30 calls per run. Browser speech support varies by device.


Hackathon prototype for the Cognizant Open Agentic Web Challenge. A product is a portable, first-person agent with a public passport, documented lifecycle, and the ability to ask independent service providers about recovery. The demonstration uses entirely fictional data.

## Quick start (Node.js 22+; Windows, Linux, macOS)

```sh
npm test
npm run dev
```

Open http://localhost:8787. No package install, database or API key is required for the guided preview. Leave the terminal running. Other independent origins:

| Site | URL | Capability |
|---|---|---|
| Passport | http://localhost:8787 | Product facts, verification |
| NovaWorks | http://localhost:8788 | Manufacturer specifications |
| Genesis | http://localhost:8789 | Donor inventory |
| SecondLife | http://localhost:8790 | Non-binding service estimate |

Choose the NovaBook laptop, try "Who made you?", then "Find a recovery plan." Approve each origin separately. The deterministic preview fetches three real HTTP endpoints and rejects the wrong revision and uninspected candidate; the only eligible component produces a ₹2,400 illustrative estimate. Repeat for furniture (₹800). Decline a contact to demonstrate fail-closed behavior. Export the JSON receipt. The product's passport QR is generated locally. Device voices, speech synthesis and optional speech recognition use browser capabilities; microphone transcription may use a browser-vendor service and varies by browser.

## Actual agent mode

Select Live agent to boot the vendored official Cognizant browser runtime. Configure an available supported model in the runtime's model settings (BYOK); the default network model is a placeholder choice for a compatible router and may require changing. Use the same product question, approve peer contacts, and inspect the official trace. No credentials are included, and live LLM inference and browser bridge execution have not been verified in this checkpoint. Guided preview is deliberately separate and is not a claim of LLM execution. Model/router free quotas are not guaranteed; verify availability before recording. Do not share a key in a repo or recording.

## Publish your own product

```sh
npm run publish-product -- framework/sample-product.json published-example
```

The CLI accepts a public profile object or array and generates a separate static website with its own manifest and action definitions. The supplied textile example has no recovery need. The standalone profile has no demonstration providers. The schema rejects unknown top-level and nested fields; it does not detect personal information inside allowed text. Publish only authorized public data. Product agent identity is not a cryptographic proof of ownership or authenticity.

## Deploy

See [the deployment runbook](docs/DEPLOYMENT.md) for exact configuration and validation. Use `npm run build:deploy` for hosted builds; it validates all four independent HTTPS origins. The default build remains a localhost development build.

```sh
npm run build
```

Publish each of `dist/passport`, `dist/manufacturer`, `dist/donor`, `dist/repair` to a distinct static HTTPS origin (e.g. separate free Cloudflare Pages projects, subject to provider terms). Set AF_PASSPORT_ORIGIN, AF_MANUFACTURER_ORIGIN, AF_DONOR_ORIGIN, AF_REPAIR_ORIGIN to the four actual origins, with no paths, before rebuilding and uploading. CORS headers support public cross-origin records. Keep the bridge and runtime files with each site. Do not expose private records or claim the demo operators are real companies.

## Repository layout

- public/core.js — deterministic compatibility, allocation, and validation
- public/catalog.js — clearly fictional fixture records
- public/site-actions.js — role-specific read-only tool definitions
- public/bridge/ — runtime action bridge
- public/runtime/ — vendored Cognizant agentic-web browser runtime
- public/vendor/ — QR code library
- build.mjs — generates four independently hosted manifests, networks and static sites
- framework/ — portable product schema and publisher CLI
- tests/ — Node test suite and optional browser acceptance test

Runtime sources pinned to https://github.com/cognizant-ai-lab/agentic-web (commit c1083748806d7c1d84fea06e85142630c39f73cb); see public/runtime/LICENSE.txt and attribution. The optional LangChain bundle is not vendored; default runner path only. QR code generator retains its upstream license in public/vendor. Original Afterlife code is an unpublished prototype; choose its public license before releasing.

## Scope and limitations

No real repair, payment, booking, reservation, ownership transfer, blockchain, private owner data, verified manufacturer signatures or live inventory. A part-number match is not physical safety certification. The demo allocation is an exact small-instance optimizer, not a production exchange. The four local origins simulate independent operators; no external companies or public hosts are connected. See docs/ROADMAP.md and docs/TEST_REPORT.md.

### NVIDIA and expressive voice (v0.3)

See [NVIDIA demo setup](docs/NVIDIA_DEMO.md) for the optional publisher-funded gateway, quota caps and Magpie speech, plus browser voice fallback. No credentials are included. The default live configuration uses OpenRouter BYOK; guided mode is keyless. Use the model selector to select a supported tool-calling model.
