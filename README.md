# jetsammusic.com

Artist site for Jetsam: a one-page home (bio, music, shows, booking) plus a link-in-bio page at `/links`. Built with [Astro](https://astro.build) as a fully static site and hosted on Cloudflare Workers as static assets (free tier). Live at **https://jetsammusic.com**; see [How the domain is set up](#how-the-domain-is-set-up).

## Local development

Needs Node.js (LTS, installed with nvm).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run preview  # serve the built dist/ locally
```

## Editing content

- **Home page:** `src/pages/index.astro`. Bio, releases and shows are short lists at the top of the file, so adding a show means adding one line. Past shows hide automatically on the next build.
- **Links page:** `src/pages/links.astro`. One line per button, top to bottom; `featured: true` makes a button mint.
- **Shared `<head>` (title, share image, favicon):** `src/layouts/Base.astro`. **Styles:** `src/styles/global.css`.
- **Images:** `src/assets/` (optimized at build time) or `public/` (served as-is). Strip metadata before adding photos (`exiftool -all= photo.jpg`): phone photos can carry GPS location.

## Deploy (Cloudflare Workers, static assets)

Cloudflare now hosts static sites through **Workers** (the old separate "Pages" product is folded in). `wrangler.jsonc` tells it to serve the built `dist/` folder with no server code. Every push to `main` deploys automatically once the repo is connected; other branches get their own preview URLs.

Check a deploy locally without uploading anything: `npm run build && npx wrangler deploy --dry-run`.

### One-time setup (in the Cloudflare dashboard)

1. Cloudflare dashboard → your **account** (not the domain) → **Workers & Pages** → **Create application** → **Connect GitHub**. Authorize the Cloudflare GitHub app for **this repo only** ("Only select repositories" → `jetsammusic-site`).
2. Settings:
   - Project name: `jetsammusic-site` (must match `name` in `wrangler.jsonc`)
   - Build command: `npm run build`
   - Deploy command: `npx wrangler deploy`
   - Preview / non-production branch command: `npx wrangler preview` (Cloudflare's default; open beta, branch previews only. Fallback: `npx wrangler versions upload`)
   - Root directory: `/` (leave blank)
   - Build variable: `NODE_VERSION` = the version in `.nvmrc`
3. **Deploy**. You get a `jetsammusic-site.<your-subdomain>.workers.dev` URL. Check the site there first, on your phone too.
4. Project → **Settings** → **Domains & Routes** → **Add** → **Custom domain** → leave the subdomain empty for the root domain (`jetsammusic.com`), enable for production. Cloudflare creates the DNS record and certificate. Any old apex (`@`) records must be deleted first.

The site has no secrets, server code or forms, so no API tokens or environment secrets are needed. The Cloudflare build uses a deploy token Cloudflare created for this project during setup and keeps internally; never put a Cloudflare API token in this repo.

## How the domain is set up

All of this lives in the Cloudflare dashboard (zone `jetsammusic.com`), not in this repo.

| Address | How it works |
|---|---|
| `jetsammusic.com` | Custom domain on the `jetsammusic-site` Worker. |
| `www.jetsammusic.com` | DNS: `CNAME www → jetsammusic.com`, **proxied**. Redirect rule (template "Redirect from WWW to root"): `https://www.*` → `https://{1}`, 301. |
| `links.jetsammusic.com` | DNS: `AAAA links 100::`, **proxied** (placeholder; traffic never reaches it). Redirect rule "links subdomain to /links": Hostname equals `links.jetsammusic.com` → static `https://jetsammusic.com/links/`, 301, query string not kept. Every path redirects, including old LinkStack URLs. |
| `jetsammusic-site.bjustinhofheins.workers.dev` | Test address. Can be turned off under the Worker's **Settings → Domains & Routes**. |
| Email (`booking@`) | Cloudflare Email Routing (MX `route1/2/3.mx.cloudflare.net`). Don't touch the MX/TXT records. |

Other zone settings: **Always Use HTTPS** is on (SSL/TLS → Edge Certificates). Cloudflare's bot "JavaScript detections" injects an inline script that the CSP blocks; harmless, or turn it off under Security → Bots.

**History (2026-11-29):** `links.jetsammusic.com` used to be LinkStack in Docker on JLab behind a Cloudflare Tunnel. It was replaced by this site's `/links` page; LinkStack, the `cloudflared` connector and the `jlab` tunnel were removed (see `homelab-tf`). GoDaddy leftover DNS records (apex parking `A` records, `www`, `pay` → GoDaddy pay links) were deleted at the same time.

### Security headers

`public/_headers` sets security headers on every response (CSP, no framing, no referrer leakage, HSTS). If you embed something new (e.g. a Bandcamp or YouTube player), add its domain to `frame-src` in the CSP or it will be blocked.

## Commit safety (secrets)

Secrets never go in this repo. Two layers enforce that:

- **`.gitignore`** blocks secret files: `.env*` (except `.env.example`), `*.pem`, `*.key`, `secrets/` and `kubeconfig`, plus build output (`dist/`, `.astro/`, `node_modules/`).
- **A [gitleaks](https://github.com/gitleaks/gitleaks) pre-commit hook** (`.githooks/pre-commit`) scans the staged changes on every commit and blocks the commit if anything looks like a secret: an API token, a private key, a password in a script. Its output is redacted, so the value is never printed.

This site needs no secrets at all. If one is ever needed (e.g. a deploy token), keep it in an environment variable or Cloudflare's encrypted project settings, never in a file here. Don't put a home address or public IP on the site or in the repo.

#### Setup on a new clone

Git doesn't run hooks from a fresh clone automatically. Turn it on once per clone:

```bash
git config core.hooksPath .githooks
```

The hook needs `gitleaks` on your `PATH` (or in `~/.local/bin`). If gitleaks is missing, the hook refuses to commit instead of letting the commit through unchecked.

#### When the hook blocks a commit

- **A real secret:** take it out of the file, move it where it belongs (see above), re-stage and commit again. If it was ever committed or pushed before, rotate it: assume it's exposed.
- **A false positive:** add a `gitleaks:allow` comment on that line, or skip the check once with `git commit --no-verify`.

To scan the full history at any time:

```bash
gitleaks git . --redact
```
