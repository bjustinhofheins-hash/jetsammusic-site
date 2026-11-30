# jetsammusic.com

Artist site for Jetsam: a one-page home (bio, music, shows, booking) plus a link-in-bio page at `/links`. Built with [Astro](https://astro.build) as a fully static site and hosted on Cloudflare Pages (free tier). The `/links` page replaces the LinkStack app; see [Switching links.jetsammusic.com over](#switching-linksjetsammusiccom-over).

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

### Switching links.jetsammusic.com over

Today `links.jetsammusic.com` is served by LinkStack in Docker on JLab (`module "linkstack"` in `~/homelab-tf`) through a Cloudflare Tunnel. Switch in this order so the link in your bio never breaks:

1. **Get the main site live first** (steps above) and check `https://jetsammusic.com/links` works.
2. **Redirect the subdomain.** Cloudflare dashboard → jetsammusic.com → **Rules** → **Redirect Rules** → **Create rule**:
   - When: Hostname equals `links.jetsammusic.com`
   - Then: Static redirect to `https://jetsammusic.com/links`, status **301**, preserve query string off.

   The existing `links` DNS record is already proxied (orange cloud), so the rule takes effect immediately, before traffic ever reaches the tunnel.
3. **Test** `links.jetsammusic.com` in a private window and from your phone on mobile data. It should land on the new page.
4. **Retire LinkStack** (in `~/homelab-tf`, not this repo), only after step 3 works:
   - Zero Trust dashboard → **Networks** → **Tunnels** → your tunnel → remove the `links.jetsammusic.com` public hostname. If it was the only one (it is today), you can delete the tunnel and the `cloudflared` module too.
   - Cloudflare deletes the tunnel's DNS record with it. The redirect rule needs *a* proxied record for `links`, so add `AAAA links 100::` with proxy **on** (a standard placeholder; traffic never reaches it).
   - Remove `module "linkstack"` (and its volume) from `main.tf`, run `terraform plan`, review, then `terraform apply` yourself. The LinkStack volume holds its database: export anything you want to keep first.

After that, nothing on JLab is reachable from the internet.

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
