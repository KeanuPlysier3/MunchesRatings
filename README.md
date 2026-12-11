# 🏀 MunchesRatings: Player Octagons

Rate basketball players with octagon charts and turn them into 2K/FIFA-style player cards.

**Live:** https://keanuplysier3.github.io/MunchesRatings/

## What it does (the restaurant version)

Think of the site as a restaurant:

1. **The guest list** = the real players (Keanu, Rashid, Niels, …). Missing someone? Add them in the **Players** tab.
   → `src/lib/roster.ts` (default names), `src/pages/players.astro`
2. **The menu** = 7 categories (Shooting, Inside Scoring, Playmaking, Defense, Rebounding, Athleticism, Mental), 8 attributes each, so every chart is a real octagon.
   → `src/lib/attributes.ts`
3. **Placing an order** = a stat sheet. You set your own name first (everyone sees who wrote it), pick **who** you rate, optionally give them a nickname (e.g. "Rasmiel" for Rashid), add a photo, and fill in one octagon per category.
   → `src/pages/create.astro`, `src/lib/photo.ts`
4. **Changing your order** = the person who wrote a stat sheet sees **Edit my stats** on it.
   → `src/pages/player.astro` → `create/?edit=…`, `updatePlayer` in `src/lib/api.ts`
5. **The kitchen tickets** = everything is saved as a GitHub issue: 🏀 stat sheets, 👤 added players, ⚔️ 1v1 games.
   → `src/lib/model.ts` (`buildIssue`, `buildPersonIssue`, `buildGameIssue`, `buildStatLineIssue`), `src/lib/api.ts` (`fetchAll`). Also 📊 game stats.
6. **The Stats tab** = every stat sheet ever made; tap a name to see only that person's ratings.
   → `src/pages/index.astro`
7. **The Rankings tab** = for each real player, all stat sheets about them are averaged. Top 3 on a podium, the rest below.
   → `src/lib/people.ts` (`buildWorld`, `ranked`), `src/pages/rankings.astro`
8. **A player's page** = their average card, average octagons, 1v1 record and every stat sheet about them.
   → `src/pages/person.astro`, `src/lib/octagons.ts`
9. **Your profile** = tap your name at the top right. A sheet slides up with your average, best stats, what to work on (one tip per attribute), how you rate yourself vs how others see you, who rated you, and **My games**: log made 3-pointers, 2-pointers and free throws (points are worked out from them), minutes, plus-minus and the final score. Edit or remove your own games there.
   → `src/lib/profile.ts`, `src/lib/tips.ts`, game stats in `src/lib/model.ts` (`buildStatLineIssue`, `boxAverages`)
10. **Rankings switch** = rank by **Ratings** (averaged stat sheets) or game stats in one switch: **OVR · PTS · +/- · MIN · WIN%**. Under PTS you can pick **Total · 3PT · 2PT · FT** (made per game).
   → `src/pages/rankings.astro`, `statLeaders` in `src/lib/people.ts`
11. **The 1v1 tab** = log who played who and who won. The ladder uses Elo (like chess): everyone starts at 1000, beating someone ranked higher gives more points.
   Elo works like chess: start at 1000, **K = 40 for your first 10 1v1s, then 20** (FIDE does the same for new players). The chance to win also uses each player's **app rating**: every OVR point above or below the group average counts as 10 Elo (the same idea as FiveThirtyEight adding home-court points). **Cold streak:** in your last 10 1v1s each loss is −0.5 OVR and each win +0.5 back (max −5, never above your normal OVR).
   → `src/pages/1v1.astro`, `src/lib/elo.ts` (`kFor`, `winChance`, `leaderboard`, `lossPenalty`)
12. **How it works** = every ⓘ on the site opens one sheet that explains OVR, rankings, Elo, the chance to win, the cold streak and game stats, with examples calculated by the same code the site uses.
   → `src/lib/explain.ts`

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
