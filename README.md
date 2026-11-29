# jetsammusic.com

One-page artist site for Jetsam: home and bio up top, then releases and upcoming shows as you scroll. Built with [Astro](https://astro.build) as a fully static site and hosted on Cloudflare Pages (free tier). Links stay on the LinkStack page at `links.jetsammusic.com`. That runs separately and this repo doesn't touch it.

## Local development

Needs Node.js (LTS, installed with nvm).

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static output in dist/
npm run preview  # serve the built dist/ locally
```

## Editing content

Page text is in `src/pages/index.astro`. Releases and shows are short lists at the top of that file, so adding a show means adding one line. Images go in `public/`.

## Deploy (Cloudflare Pages)

Every push to `main` deploys automatically once the repo is connected. Branches and pull requests get their own preview URLs.

### One-time setup (in the Cloudflare dashboard)

1. Create a GitHub repo (private is fine) and push this one to it.
2. Cloudflare dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**. Authorize the Cloudflare GitHub app for **this repo only** (choose "Only select repositories").
3. Build settings:
   - Framework preset: **Astro**
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable: `NODE_VERSION` = the version in `.nvmrc`
4. **Save and Deploy**. You get a `*.pages.dev` URL. Check the site there first.
5. Project → **Custom domains** → **Set up a custom domain** → `jetsammusic.com`. The zone is already on Cloudflare, so the DNS record is created for you. Repeat for `www.jetsammusic.com` if you want it, then add a redirect rule from `www` to the apex.
6. The existing tunnel and `links.` record are not affected. Before step 5, check the zone's DNS has no old apex (`@`) record pointing elsewhere.

The site has no secrets, server code or forms, so no API tokens or environment secrets are needed.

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
