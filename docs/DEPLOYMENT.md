# Deployment runbook

Preferred: four separate static HTTPS sites. No application secrets, server, or database required for the guided demo. Actual live model inference needs the visitor's supported provider credentials. Keep fictional-record labeling visible.

## Static hosting (Cloudflare Pages or equivalent)

Create four projects pointing to the same repository, then assign distinct public HTTPS origins to passport, manufacturer, donor and repair. For each project, configure Node.js 22+, build command `npm run build:deploy` and output directory as follows:

| Role | Output |
|---|---|
| passport | dist/passport |
| manufacturer | dist/manufacturer |
| donor | dist/donor |
| repair | dist/repair |

Set all four AF_HTTPS origin variables listed in .env.example in each project's build environment; replace placeholder example.com values with the actual project URLs. Variables are public origin URLs, not secrets. Redeploy all four from the same commit after the URLs are known. The production build rejects missing, malformed, or duplicate origins. _headers supports public record CORS. Do not enable restrictive framing or CSP without checking the official bridge/runtime.

## Optional Node/container hosting

Use the Dockerfile or the start command `npm start`. Create four services with the same source. Each needs `AF_ROLE` set to its role, the four distinct HTTPS origin variables, and a port supplied by the platform (default 8080). The healthcheck is GET /healthz. Actual host creation can incur charges; static hosting is preferred.

## Acceptance checklist

- Visit the deployed passport; verify no localhost or example.com links remain.
- Get /agent-manifest.json on each host, plus its referenced network, public records, and bridge assets.
- In browser, run laptop and furniture guided recovery and decline peer consent; confirm results and QR link.
- Test text-to-speech and microphone permissions (device/browser dependent).
- Configure a supported visitor-owned model and check real official runtime cross-origin trace.
- Inspect public records to verify they contain no private owner data or tokens.
- Confirm application URL and demo video before hackathon submission.

CI checks local recovery, static builds, and a headless guided UI smoke test. It does not provision hosting, use a paid model, or guarantee production runtime behavior. Never publish credentials in these variables or in a browser bundle.

Optional NVIDIA inference and speech: [gateway setup](NVIDIA_DEMO.md). The production site builds without it; configure secrets only on the Worker.

## Direct upload from Windows

For a fresh set of four Cloudflare Pages projects, sign in with Wrangler and run the following commands in PowerShell 7 from the repository root. This uses direct uploads rather than Git-linked projects. The script reads the real assigned domains, builds all four sites, uploads the passport last and checks the public URLs. It does not provision a model gateway or add secrets.

    npx wrangler@4 login --scopes account:read user:read pages:write
    ./scripts/deploy-pages.ps1

To redeploy an existing set you have verified belongs to AfterLife, specify -Reuse. Use -Prefix to choose a different shared project name. For local testing, run node scripts/check-sites.mjs --local with npm run dev already running. See [the recording plan](DEMO.md).
