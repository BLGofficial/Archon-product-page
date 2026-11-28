# ARCHON SCROLLCRAFT — Deployment & Production Guide

**Product:** ARCHON Mastering Edition (Professional VST3 Audio Mastering Plugin)  
**Brand:** XYP3RN Tech  
**Stack:** React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + GSAP / ScrollTrigger + Lenis (Static SPA)

---

## 1. Centralized Production Configuration

All production URLs, commercial availability states, and legal/contact destinations are centralized in `src/config/production.ts` and read from public build-time `VITE_*` environment variables (documented in `.env.example`).

No private API keys or backend secrets are required or bundled into the frontend.

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_SITE_NAME` | No | `ARCHON Mastering Edition` | Branded site name used in SEO & Open Graph metadata |
| `VITE_SITE_URL` | Recommended | `null` | Canonical production origin (e.g. `https://archon.xyp3rn.com`) injected into `<link rel="canonical">`, `og:url`, `og:image`, `dist/sitemap.xml`, and `dist/robots.txt` at build time |
| `VITE_PRODUCT_STATUS` | No | `coming-soon` | Controls commercial CTA state: `coming-soon`, `available`, or `sold-out` |
| `VITE_PRODUCT_PRICE` | No | `null` | Confirmed display price string (never invented) |
| `VITE_PURCHASE_URL` | No | `null` | Verified `https://` checkout destination (enabled when `VITE_PRODUCT_STATUS=available`) |
| `VITE_WAITLIST_ENDPOINT` | No | `null` | Verified `https://` or `/api/...` POST endpoint for waitlist registrations |
| `VITE_LICENSE_DESCRIPTION` | No | `null` | Confirmed licensing terms summary |
| `VITE_OFFICIAL_WEBSITE_URL` | No | `null` | Official XYP3RN Tech website (`https://`) |
| `VITE_INSTAGRAM_URL` | No | `null` | Official Instagram profile (`https://`) |
| `VITE_YOUTUBE_URL` | No | `null` | Official YouTube channel (`https://`) |
| `VITE_CONTACT_EMAIL` | No | `null` | Official contact email (renders `mailto:` in footer when set; falls back to `#conversion` when unset) |
| `VITE_PRIVACY_POLICY_URL` | No | `null` | Privacy Policy URL (`https://` or root-relative `/privacy`) |
| `VITE_TERMS_URL` | No | `null` | Terms & Conditions URL (`https://` or root-relative `/terms`) |

> **Important:** `VITE_*` variables are embedded into the client bundle at **build time** (`npm run build`). Never store secrets or API keys in `VITE_*` variables.

---

## 2. Publishing from Google AI Studio to Cloud Run

1. **Review Configuration:** Confirm any desired `VITE_*` build-time values are configured in your environment or `src/config/production.ts`. Leave unconfirmed commercial fields unset so pre-launch Coming Soon states remain factually accurate.
2. **Verify Build Locally / In Studio:**
   - `npm run lint` (`tsc --noEmit`)
   - `npm run build` (`vite build` → outputs static production bundle to `dist/`)
3. **Publish via AI Studio Deploy Flow:**
   - Open the **Deploy** / **Publish to Cloud Run** action in Google AI Studio.
   - Select the target Google Cloud project and region (create a new Cloud Run service for staging or select your approved production service).
   - Confirm deployment explicitly — do not overwrite a live production service without verifying staging first.
4. **Post-Deploy Verification Checklist:**
   - Open the deployed HTTPS URL on desktop and mobile devices.
   - Verify `/` loads with zero browser console errors and all media assets return HTTP `200`.
   - Verify `/robots.txt` and `/sitemap.xml` resolve cleanly.
   - Verify navigation links, mobile drawer, Before/After slider, FAQ accordion, and waitlist form validation.
   - Verify `prefers-reduced-motion` fallback renders static visualizers and clean typography.

---

## 3. GitHub Synchronization & External Development

This repository is self-contained and has zero AI Studio runtime lock-in:

1. **Sync to GitHub:** Use Google AI Studio's **Save to GitHub** integration (or push the project directory to your repository). `.gitignore` excludes `node_modules/`, `dist/`, and local `.env*` files while keeping `.env.example` committed.
2. **Run Outside AI Studio:**
   ```bash
   cp .env.example .env.local
   npm install
   npm run dev        # Development server on http://localhost:3000
   npm run lint       # TypeScript verification (tsc --noEmit)
   npm run build      # Production static bundle in dist/
   npm run preview    # Local production preview on http://localhost:3000
   ```
3. **Production Hosting Compatibility:** `dist/` is a standard static SPA bundle compatible with Google Cloud Run, Firebase Hosting, Cloudflare Pages, Vercel, or Netlify. Configure immutable cache headers (`Cache-Control: public, max-age=31536000, immutable`) for `/assets/*` and revalidation (`no-cache`) for `index.html`.
