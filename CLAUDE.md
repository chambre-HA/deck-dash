# CLAUDE.md - Deck Dash

## Overview
A fast picture quiz. See the picture, then press one of the four answers below it (or keys 1-4).
The user tried flick-to-corner answers and rejected them: keep answers together and press-only.
Desktop and mobile, no accounts: scores and known cards live in the player's localStorage.

## Tech Stack
- **Framework**: Next.js 16 (App Router), TypeScript, Tailwind CSS 4
- **Animations**: Framer Motion (3D flip)
- **Content**: Google Sheets CSV, filled by n8n + Claude

## Game
- **Modes** (`lib/game.ts`): Full deck (up to 30 cards), Blitz (60 s, right +1 s, wrong -3 s), Zoom (close-up pulls
  back, 3 lives), Daily dash (10 cards across all decks, seeded by local date), Missed cards (practice, no best score)
- **Seeds**: every round is dealt from a seed. Challenge links `/<topic>?mode=&seed=&beat=` deal the same cards and answer
  order. Editing a deck in the sheet changes what an old seed deals.
- **The card clock** runs only while the picture is visible: not while it loads, during feedback, or with the tab hidden.
- Cards whose picture fails everywhere are skipped; four failures in a row show an error page.

## Design
Everything follows the logo: thick white card frames with a tilted card behind (`.frame`, `.pile` in `globals.css`),
slanted Barlow Condensed (`.display`), blue table, yellow for the main action. Play cards use the original layout: one card
filling the screen height (`--card-w`: tall on computers too, so faces fit), picture on top (cover, no bars), four stacked answers inside it. Same size for
every card. An answer frames the card green or red, and the
card then turns over in 3D to the next one (`FlipFace.tsx`, motion-lib recipe `flip-card`; the user tried fly-off and a smoke poof and went back to a flip). Time pressure is sound:
`clock.mp3` ticks through every round (faster in Blitz's last 10 s). The user removed the burning yellow frame timer, and the code-drawn
comic stickers (last in 9eba2de) until better ones are made in Google Flow. The
table colour heats up with the streak multiplier.

## Project Structure
```
app/
├── page.tsx                    # Home: daily dash + decks
├── [topicId]/page.tsx          # Deck page: modes, best scores, challenge (layout.tsx = share preview)
├── play/[topicId]/Game.tsx     # The round: phases, clock, scoring, keyboard ("daily" is a topicId here)
├── results/[topicId]/page.tsx  # Score, missed cards, sharing
├── request/page.tsx            # Make a new deck (async job pattern)
├── components/PlayCard.tsx     # Card, right/wrong frame, zoom
└── api/                        # image-proxy, request-deck, request-deck/status
lib/
├── game.ts                     # Modes, seeded dealing, types
├── scoring.ts                  # Points and multiplier
├── progress.ts                 # localStorage progress, last result in sessionStorage
├── googleSheets.ts             # Sheet CSV; 10 min cache, refreshed in the background
├── images.ts                   # Wikimedia thumbnail -> original -> proxy
├── share.ts, share-card.ts     # Links, share picture drawn on canvas
└── async-job/                  # submit → poll → complete
```

## Commands
```bash
npm run dev      # Start development server
npm run build    # Production build
npm run start    # Start production server
npm run lint     # Run ESLint
```

## API Routes
| Route | Method | Purpose |
|-------|--------|---------|
| `/api/image-proxy?url=` | GET | Proxy images to bypass CORS/hotlinking |
| `/api/request-deck` | POST | Submit deck request to n8n, returns `{ jobId }` |
| `/api/request-deck/status?jobId=` | GET | Poll R2 for async job result |

## Scoring
Per right answer: (100 + up to 100 for speed over 8 s, 200 in Zoom) × streak multiplier.
Multiplier: ×2 from 4 in a row, ×3 from 8, ×4 from 12. A wrong answer scores 0 and resets the streak.

## Environment Variables
```
# Required
NEXT_PUBLIC_GOOGLE_SHEETS_ID=your_google_sheet_id
N8N_WEBHOOK_URL=https://api.vibeuncle.com/webhook/generate-deck
R2_PUBLIC_URL=https://deck-dash-assets.vibeuncle.com

# Optional
NEXT_PUBLIC_GOOGLE_SHEETS_PUBLISHED_URL=custom_csv_url
```

## Async Job Pattern
Deck generation uses the standard VibeUncle async job pattern (see `/ASYNC_JOB_GUIDE.md`):
1. Client POSTs to `/api/request-deck` → n8n returns `{ jobId }` immediately
2. n8n processes AI request in background, writes result to R2 at `jobs/{jobId}.json`
3. Client polls `/api/request-deck/status?jobId=xxx` every 5 seconds
4. On completion, redirects to the new deck page

## Data Source
Uses Google Sheets "Publish to web" CSV export feature (no API key needed). Columns: topic_id, topic_name, card_id, image_url, correct_answer. Wrong answers are picked from the same deck. Rows without an image_url are skipped.
Wikimedia rate-limits by IP: never bulk-check image URLs from this server.
