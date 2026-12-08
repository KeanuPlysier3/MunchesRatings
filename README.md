# 🏀 MunchesRatings: Player Octagons

Rate basketball players with octagon charts and turn them into 2K/FIFA-style player cards.

**Live:** https://keanuplysier3.github.io/MunchesRatings/

## What it does (the restaurant version)

Think of the site as a restaurant:

1. **The menu** = the 7 categories (Shooting, Inside Scoring, Playmaking, Defense, Rebounding, Athleticism, Mental). Each has 8 attributes, so every chart is a real octagon.
   → `src/lib/attributes.ts`
2. **Placing an order** = creating a player. You fill in your name and the player's info, then go through one octagon per category (drag the points or use the sliders, 1–20). You can add a photo (it gets cropped and shrunk on the phone first).
   → `src/lib/photo.ts` makes the photo small enough to fit in the issue
   → `src/pages/create.astro`
3. **The kitchen ticket** = the order is written as a GitHub issue in this repo (a small JSON block inside the issue).
   → `src/lib/model.ts` (`buildIssue` / `parseIssue`) and `src/lib/api.ts` (`createPlayer`)
4. **Serving the food** = the home page reads every issue through the GitHub REST API and shows each player as a card with an overall rating (OVR).
   → `src/pages/index.astro`, `src/lib/card.ts`
5. **Asking who ordered what** = click a creator's name to filter, so you only see the players they rated.
   → `src/pages/index.astro` (`?by=Name`)
6. **Looking at the plate up close** = clicking a card shows all octagons for that player. You can compare with another player (green vs blue, like in FM).
   → `src/pages/player.astro`, `src/lib/radar.ts`

### Ratings

- Attributes go from 1 to 20.
- Category score and OVR are the average converted to a 1–99 scale (`avg / 20 × 99`).
- Card tiers: Bronze < 60 · Silver 60+ · Gold 72+ · Amethyst 82+ · Diamond 90+.

## Saving players: two modes

| Mode | When | How it saves |
| --- | --- | --- |
| **Without token** (default) | No secret set | "Save" opens a pre-filled GitHub issue. The visitor presses *Create* (needs a free GitHub account). |
| **With token** | Secret `GH_ISSUES_TOKEN` set | "Save" creates the issue directly. No GitHub account needed for visitors. |

### Adding the token (optional)

1. GitHub → Settings → Developer settings → **Fine-grained tokens** → *Generate new token*.
2. Repository access: **Only select repositories** → `MunchesRatings`.
3. Permissions → Repository → **Issues: Read and write** (nothing else).
4. Give it an expiry date and copy it.
5. Repo → Settings → Secrets and variables → Actions → **New repository secret** with name `GH_ISSUES_TOKEN`.
6. Actions tab → *Deploy to GitHub Pages* → **Run workflow**.

⚠️ The token ends up in the website's JavaScript (scrambled, see `astro.config.mjs`), so anyone determined can find it. That's why it should only have *Issues* access on this one repo: the worst case is spam issues, not changes to your code. It also raises the reading limit from 60 to 5,000 requests per hour.

## Moderation

Every player is an issue. **Close** an issue to hide that player from the site. Names are not verified, so anyone can type any creator name.

## Local development

```bash
npm install
npm run dev     # http://localhost:4321/MunchesRatings/
npm test        # data logic tests (plain Node 22+)
```

Put `PUBLIC_GH_TOKEN=...` in a `.env` file to test direct saving locally (never commit it).

## Deploy

Push to `main`. `.github/workflows/deploy.yml` tests and builds the site with Astro and hands it straight to GitHub Pages
(Settings → Pages → Source: **GitHub Actions**). The built site is never committed, so the token never ends up in the repo.

Icons come from [Lucide](https://lucide.dev) (ISC license).
