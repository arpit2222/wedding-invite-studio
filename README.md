# Wedding Invite Studio

White-label wedding product for photographers and venues:

- **Themed invites** that play like a movie trailer as guests scroll (intro, teaser, date reveal, functions, story photos, countdown, venue with Directions, RSVP, closing line).
- **RSVP with a selfie** and a separate consent tick. Without consent the selfie never leaves the phone.
- **Photo delivery**: the photographer bulk-uploads, guests upload from a table QR, and face matching gives every guest a page with the photos they're in, next to the couple-approved shared album. Download and Share on WhatsApp on every photo.
- **Couple / studio dashboard**: edit the invite with a live phone preview and theme switcher, see RSVPs (CSV export), approve or hide photos, copy links and QR codes, and send "your photos are ready" WhatsApp messages.

Phase 1 is web only: no payments and no WhatsApp bot yet (sharing uses `wa.me` links that the couple sends from their own phone).

## Run the demo

```bash
npm install
npm run dev
```

Open http://localhost:3000. The first request seeds a sample wedding, **Arjun & Myra**, with illustrated guests and photos, so everything works with no accounts or keys:

| Page | URL |
| --- | --- |
| Invite | `/w/arjun-weds-myra` (add `?theme=bollywood-premiere` or `?theme=cricket-final`) |
| RSVP with selfie | `/w/arjun-weds-myra/rsvp` |
| Guest QR upload | `/w/arjun-weds-myra/upload` |
| A guest's photos | `/w/arjun-weds-myra/photos?g=demo-riya` |
| Printable QR table card | `/w/arjun-weds-myra/qr` |
| Photographer upload | `/w/arjun-weds-myra/studio-upload?k=demo-photographer-key` |
| Dashboard | `/dashboard` |

`npm run reset-demo` wipes local data; the sample wedding is seeded again on the next request.

In demo mode the face matcher is a **mock**: seeded photos list who is drawn in them, and any new guest lands in about a third of the photos. Switch to AWS Rekognition for real matching (below).

## Themes

| Id | Look |
| --- | --- |
| `midnight-city` | Dark skyline, searchlights, flying bats, the couple's initials as a signal in the sky |
| `bollywood-premiere` | Curtain opening, gold movie poster, the family as the "With" cast credits, clapperboard date, show-timing tickets |
| `cricket-final` | Floodlit ground, Team Groom vs Team Bride crests, toss, scoreboard date, functions as innings, "Match starts in" |

All artwork is original CSS/SVG. The themes deliberately avoid franchise names, logos and signature fonts (no Batman, DC, Warner Bros, IPL or BCCI marks), so they can be sold as templates.

Every theme reads the same data model (`src/lib/types.ts`), so adding a theme means one new component in `src/components/invite/themes/` plus an entry in `src/lib/themes.ts`.

## How face matching works

`src/lib/faces/` defines a `FaceMatcher` interface with two implementations:

- `mock.ts`: the demo default.
- `rekognition.ts`: AWS Rekognition, meant for `ap-south-1` (Mumbai) so face data stays in India. One collection per wedding (`<prefix>-<weddingId>`). A consented selfie is indexed as `guest_<id>`, each event photo's faces as `photo_<id>`, and `SearchFaces` from either side links guests to photos whichever arrives first. When a guest deletes their selfie from their photos page, their face data, selfie file and matches are removed.

Turn it on with `FACE_MATCHER=rekognition` and AWS credentials (see `.env.example`).

## Going live

| Piece | Local demo | Production |
| --- | --- | --- |
| Database | `.data/db.json` | Supabase (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, run `supabase/schema.sql`) |
| Files | `.data/files/` | Cloudflare R2 (`R2_*`) |
| Face matching | mock | AWS Rekognition (`FACE_MATCHER=rekognition`, `AWS_*`) |
| Dashboard access | open | set `ADMIN_KEY`, then sign in at `/login` |

Step-by-step setup: [docs/going-live.md](docs/going-live.md).

Copy `.env.example` to `.env.local` and fill in only what you use. Keys stay in env files and are never committed. On Vercel, set them in the project settings. The local JSON store needs a writable disk, so a Vercel deploy needs Supabase and R2.

Set `SEED_DEMO=false` in production.

## Uploads and previews

- Every photo gets a 480 px thumbnail and a 1600 px preview. Download gives the original.
- A photo's id comes from its content, so sending the same file twice never adds it twice. A stopped bulk upload resumes when the same files are chosen again.
- If face matching fails, the photo or RSVP is still saved, and the dashboard's Photos tab offers **Match again**.
- Photos the server can't decode (HEIC, mostly) are refused with a message to save them as JPEG.

## Privacy notes

- Selfies are only stored when the guest ticks consent, are never served publicly, and can be deleted by the guest.
- Selfies and face data are deleted automatically 90 days after the last function (`FACE_DATA_RETENTION_DAYS`). Guests keep the photos already found for them. Call `/api/maintenance/cleanup` daily so this also happens while nobody visits.
- A guest's photo page is unlocked by an unguessable token in their link (`?g=…`), also remembered on their phone.
- Nothing reaches the shared album until the couple approves it. Guests always see photos they appear in unless the couple hides one.

## Stack

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS 4, Motion, `qrcode`, Supabase JS, AWS SDK v3 (S3 for R2, Rekognition), sharp.

## Roadmap

- Phase 2: WhatsApp Cloud API number. Guests send photos to it with the wedding code from the invite QR (as a document for full quality), and the bot sends RSVP reminders and "your photos are ready" links.
- More themes: Royal palace, Magic castle.
- Per-studio accounts (Supabase Auth) so each photographer or venue sees only their weddings.
