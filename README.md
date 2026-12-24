# Biko Radio

A community radio and live-podcast web app: listen live, call in, run your own channels, catch up on replays and support the station with a membership.

This repository holds the **frontend** (React + Vite) at the repo root. It runs entirely on mock data saved in your browser, so you can use every screen without a server. A NestJS backend will replace the mock layer later (see the endpoint table below).

## Pages

| Route | Page | What you can do |
|---|---|---|
| `/` | Discover | Listen live, call in, create a channel, broadcaster tools, live chat |
| `/live` | Live shows | Search and filter live shows, listen, schedule a show, set reminders |
| `/channels` | My channels | Create / edit / delete channels, go live with a live timer, stats, chat |
| `/replays` | Replays | Search, filter, sort and page through 128 replays; player with seek; save; continue listening |
| `/membership` | Membership | Compare plans, join or cancel (no payment), where the money goes, FAQ |

`/live-shows` and `/my-channels` redirect to the new paths.

## Sign-in

There is no login or sign-up in this app. Members sign in on the main platform (Lumumba) and arrive here already signed in, the same way as on Lumumba. This part is real (everything else is still mock data, see below):

1. On load, `PlatformUserProvider` (`src/components/auth/`) asks the backend who is signed in: `GET <VITE_BACKEND_URL>/api/auth/session`, with the session cookie.
2. Nobody yet: the browser goes to the backend's `/api/auth/login?front=<this site>&next=<this page>`, which signs the member in with the main platform (no password prompt when they are signed in there) and returns them to the same page.
3. `usePlatformUser()` (`src/services/platformUser.ts`) then gives every screen the member's `id`, `name` and `image`. Nothing is drawn before that, so the app is never shown as someone else.
4. If signing in fails it is tried once more from a clean session, and then `/login` explains what to check instead of looping (`src/services/auth.ts`, `src/pages/SignIn.tsx`).

The backend is the shared NestJS service (`sumdumacommunications-api`, live at `https://api.comm.sumduma.com`). It must list this site's address in `FRONTEND_ORIGINS` and `ALLOWED_ORIGINS`. Later calls to it go through `backendFetch` (`src/services/backend.ts`), which sends the cookie and starts sign-in again on a `401`.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
```

Sign-in needs the backend on `http://localhost:4000` and the main platform it signs in with (see the backend's README). Open the app on `localhost`, not `127.0.0.1`: the session cookie belongs to the host name. Copy `.env.example` to `.env.local` to point at other addresses.

Other scripts:

```bash
npm run build                          # type-check + production build into dist/
npm run lint                           # oxlint
npx tsc --noEmit -p tsconfig.app.json  # strict type-check only
```

The microphone features (Test microphone, Go live) need `http://localhost` or HTTPS.

## Tech

React 19, TypeScript (strict), Vite, Tailwind CSS v4 (theme tokens in `src/index.css`), React Router, Font Awesome icons, Open Sans (bundled with `@fontsource`).

## Folder structure

```
src/
  components/
    layout/        AppLayout (header, sidebar, mobile drawer), FooterNotice
    ui/            Button, Card, Modal, Toast, Badge, FilterPills, SearchInput, SelectBox,
                   StatCard, GradientThumb, ProgressBar, SectionHeader, Skeleton, EmptyState, Icon, tone
    player/        HeroPlayer, FeaturedLiveShow, LiveShowCard, UpcomingShows, TodaySchedule,
                   RemindersCard, ReplayPlayer, ReplayCard, ContinueListening
    channel/       CreateChannelForm (create + edit), ChannelCard
    broadcaster/   BroadcasterTools, ScheduleShowModal, MicTestModal
    call/          CallInCard
    chat/          LiveChat
    membership/    MembershipCard, MembershipPromo, PricingCard, MyMembershipCard, FaqAccordion
  pages/           Discover, LiveShows, MyChannels, Replays, Membership, NotFound
  hooks/           useAudioPlayer, useMicTest, useAsyncData, useDebounced, useNow
  services/        api.ts (all data access), store.ts (localStorage-backed store)
  data/            mock data: shows, replays, membership, audio URLs
  types/           shared TypeScript types
  utils/           format, dates, share, channels, replays
public/   images (hero photo, Africa map), favicon
design/            HTML + PNG mock-ups the pages were built from
```

## Mock now, NestJS later

Every page gets its data through the functions in `src/services/api.ts`. Today they read and write a small store in `localStorage` (`services/store.ts`) and return mock data after a short delay. To connect the backend, replace the body of each function with a `fetch` call and keep its signature, so no component changes.

| `api.ts` function | Suggested NestJS endpoint |
|---|---|
| `getLiveShow()`, `getLiveShows()` | `GET /shows/live` |
| `getUpcomingShows()` | `GET /shows/upcoming` |
| `getSchedule()` | `GET /shows/schedule` |
| `scheduleShow(dto)` | `POST /shows` |
| `cancelScheduledShow(id)` | `DELETE /shows/:id` |
| `getReminders()` | `GET /me/reminders` |
| `setReminder(showId, on)` | `PUT` / `DELETE /shows/:id/reminder` |
| `getMyChannels()` | **real:** `GET /api/radio/channels/mine` |
| `createChannel(dto)` | **real:** `POST /api/radio/channels` |
| `updateChannel(id, dto)` | **real:** `PATCH /api/radio/channels/:id` |
| `deleteChannel(id)` | **real:** `DELETE /api/radio/channels/:id` |
| category and language lists (`useRadioOptions()`) | **real:** `GET /api/radio/options` |
| `goLive(id)` | `POST /channels/:id/go-live` |
| `endBroadcast(id)` | `POST /channels/:id/end` |
| `joinQueue()`, `leaveQueue()` | `POST` / `DELETE /shows/:id/queue` |
| `sendMessage()` and the chat list | WebSocket gateway `/chat` (one room per channel) |
| `getReplays({ q, category, sort, page })` | `GET /replays?q=&category=&sort=&page=` |
| `toggleSaved(id)` | `PUT` / `DELETE /replays/:id/saved` |
| `getContinueListening()` | `GET /me/continue-listening` |
| `saveReplayProgress(id, percent)` | `PUT /replays/:id/progress` |
| `getPlans()` | `GET /plans` |
| `getMyMembership()` | `GET /me/membership` |
| `joinPlan(planId)` | `POST /me/membership` (payment provider to be added) |
| `cancelMembership()` | `DELETE /me/membership` |

**Channels are real.** They are kept by the backend in Biko Radio's own database (`src/services/channels.ts`); a member can create as many as they want. The categories and languages in the channel form are managed on the main platform: admin > **Biko Radio** > Channel Categories / Channel Languages. The backend reads them from there, so a change in the admin shows up in the form within half a minute. Going live is not on the backend yet, so a channel's live state, and the shows and hours a broadcast adds, are still only known to the browser tab that broadcast.

Things that need real infrastructure, not just endpoints:

- **Listening and going live.** The audio URLs in `src/data/audio.ts` are demo files. Real streaming needs an Icecast or HLS server; the microphone is opened on Go live but not sent anywhere yet.
- **Call-ins.** WebRTC, plus a host screen to approve callers (a timer stands in for the host today).
- **Live chat.** Shared rooms need the WebSocket gateway.
- **Payments.** Joining a membership takes no payment.

## Browser storage

Saved data lives in `localStorage` under keys that start with `biko-radio:` (schedule, reminders, saved replays, replay progress, membership, chat, volume, follow). Clearing site data resets the app to its sample content.
