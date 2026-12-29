# Biko Radio

A community radio and live-podcast web app: listen live, call in, run your own channels, catch up on replays and support the station with a membership.

This repository holds the **frontend** (React + Vite) at the repo root. Sign-in, channels, live broadcasts (going live, listening, call-ins, chat) and replays are real and need the shared NestJS backend; the rest (schedule, reminders, follows, membership) still runs on mock data saved in your browser and moves to the backend stage by stage (see the endpoint table below).

## Pages

| Route | Page | What you can do |
|---|---|---|
| `/` | Discover | Listen live, call in, create a channel, broadcaster tools, live chat |
| `/live` | Live shows | Search and filter live shows, listen, schedule a show (thumbnail and time), set reminders |
| `/schedule` | Full schedule | Every upcoming show by day |
| `/channel/:id` | Channel | Where the cards lead: the channel, its host, follow, on air now, announced shows, all its recordings |
| `/host/:id` | Host | By member id: all their channels, on air now, their three most listened and three newest recordings |
| `/notifications` | Reminders and notifications | "View all" from the side menu: your reminders, and what you were told (a channel you follow scheduled a show or is live) |
| `/channels` | My channels | Create / edit / delete channels, go live with a live timer, stats, chat |
| `/replays` | Replays | Your own recordings and those of channels you follow: search, filter, sort; player with seek; save; continue listening (the same on every device) |
| `/watch-later` | Watch later | What you saved with the bookmark, live shows and recordings, with All / Live now / Recorded. A show saved while live is its recording once it ends |
| `/membership` | Memberships | Two tabs. **My memberships**: every channel you are a member of: tier, renewal, wallet; change tier, cancel, resume, pay a waiting renewal. **My channels’ members** (`?tab=members`, for hosts): totals, each channel, every member with their next renewal, and every payment received with when it can be spent. All amounts are Kalam |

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

The microphone features (Test microphone, Go live, speaking in a call-in) need `http://localhost` or HTTPS.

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
    membership/    MembershipCard, ChannelMembershipSection, PricesModal, MembershipStatus, MembershipActions
  pages/           Discover, LiveShows, MyChannels, Replays, Membership, NotFound
  hooks/           useAudioPlayer, useMicTest, useAsyncData, useDebounced, useNow
  services/        api.ts (all data access), store.ts (localStorage-backed store)
  data/            (nothing mocked is left)
  types/           shared TypeScript types
  utils/           format, dates, share, channels, replays
public/   images (hero photo, Africa map), favicon
design/            HTML + PNG mock-ups the pages were built from
```

## Mock now, NestJS later

Every page gets its data through the functions in `src/services/api.ts`. Today they read and write a small store in `localStorage` (`services/store.ts`) and return mock data after a short delay. To connect the backend, replace the body of each function with a `fetch` call and keep its signature, so no component changes.

| `api.ts` function | Suggested NestJS endpoint |
|---|---|
| `getLiveShow()`, `getLiveShows()` | **real:** `GET /api/radio/shows/live` |
| upcoming shows (`useUpcoming()`, `services/notices.ts`) | **real:** `GET /api/radio/schedules` |
| `scheduleShow(dto)` | **real:** `POST /api/radio/schedules` (one form with the thumbnail) |
| `cancelScheduledShow(id)` | **real:** `DELETE /api/radio/schedules/:id` |
| `setReminder(showId, on)` | **real:** `PUT` / `DELETE /api/radio/schedules/:id/reminder` |
| `followChannel(id, on)`, `useFollowed()` | **real:** `PUT` / `DELETE /api/radio/channels/:id/follow`, `GET /api/radio/follows` |
| notifications (`useNotices()`, `useUnread()`) | **real:** `GET /api/radio/notifications`, `POST /api/radio/notifications/read`, WebSocket `radio:notice` |
| `getMyChannels()` | **real:** `GET /api/radio/channels/mine` |
| `createChannel(dto)` | **real:** `POST /api/radio/channels` |
| `updateChannel(id, dto)` | **real:** `PATCH /api/radio/channels/:id` |
| `deleteChannel(id)` | **real:** `DELETE /api/radio/channels/:id` |
| category and language lists (`useRadioOptions()`) | **real:** `GET /api/radio/options` |
| `goLive(id, { title, description, cover, mediaId })` | **real:** `POST /api/radio/channels/:id/go-live`, then `POST /api/radio/broadcasts/:id/cover`. With `mediaId` one of your recorded files goes on air and the microphone is not opened |
| `getMediaLibrary()`, `uploadMedia(file)`, `deleteMedia(id)` (services/media.ts) | **real:** your recorded files. `GET /api/radio/media`; an upload is `POST /api/radio/media`, each 8 MB piece as `PUT /api/radio/media/:id/pieces/:n`, then `POST /api/radio/media/:id/done`; `DELETE /api/radio/media/:id` |
| `playFile(id)`, `resumeFile()`, `pauseFile()`, `seekFile(s)`, `setFileRate(x)`, `stopFile()` (services/live.ts) | **real:** the host steers the file over the socket (`radio:media:load / play / pause / seek / rate / stop`). The file plays on the server; everyone is told `radio:media { play, now }`, kept as `useLive().play` Where the backend has no player service (`from: "browser"` in `GET /api/radio/media`), this page plays the file itself and sends it as the host's own sound beside the microphone: the controls act on the page's player, the server is told where it is (`radio:media:at`), and a closed or reloaded page stops the file until the host presses "Continue" |
| `resumeBroadcast(id)` | **real:** `POST /api/radio/broadcasts/:id/token` |
| `endBroadcast(id)` | **real:** `POST /api/radio/broadcasts/:id/end` |
| call-ins (`services/live.ts`) | **real:** WebSocket messages `radio:*` (table below) |
| live chat (`sendChat()`, `useLive().chat`) | **real:** WebSocket `radio:chat:send` / `radio:chat` / `radio:chat:history` |
| `getReplays({ q, category, sort, page })`, `getReplay(id)`, `getMyRecordings()` | **real:** `GET /api/radio/replays`, `GET /api/radio/replays/:id` |
| `deleteReplay(id)` | **real:** `DELETE /api/radio/replays/:id` |
| the recording itself (sent while live) | **real:** `POST /api/radio/broadcasts/:id/recording` |
| `toggleSaved(id)` | **real:** `PUT` / `DELETE /api/radio/replays/:id/saved` |
| `getContinueListening()`, saved ids and progress (`services/library.ts`) | **real:** `GET /api/radio/library` |
| `saveReplayProgress(id, percent)` | **real:** `PUT /api/radio/replays/:id/progress` (every 10 s while playing, at the end, and when the page is left) |
| `getChannelPage(id)`, `getHostPage(id)` | **real:** `GET /api/radio/channels/:id`, `GET /api/radio/hosts/:id` |
| `updateScheduledShow(id, dto)` | **real:** `PATCH /api/radio/schedules/:id`, then `POST .../cover` for a new thumbnail |
| `getChannelMembership(id)`, `saveChannelPrices(id, prices)` | **real:** `GET` / `PUT /api/radio/channels/:id/membership` (the tiers a channel sells; its owner sets only the fees) |
| `getMyMemberships()` | **real:** `GET /api/radio/memberships` |
| `joinTier(id, tier)` | **real:** `POST /api/radio/channels/:id/membership` (paid from the Kalam wallet on the main platform) |
| `cancelMembership(id)`, `resumeMembership(id)`, `payMembership(id)` | **real:** `DELETE .../membership`, `POST .../membership/resume`, `POST .../membership/pay` |

**Channels are real.** They are kept by the backend in Biko Radio's own database (`src/services/channels.ts`); a member can create as many as they want. The categories and languages in the channel form are managed on the main platform: admin > **Biko Radio** > Channel Categories / Channel Languages. The backend reads them from there, so a change in the admin shows up in the form within half a minute.

## Scheduled shows, reminders and follows

- A scheduled show is an announcement: its card shows the **thumbnail and the time**. It never starts by itself.
  The host goes live from the studio, which is pre-filled with the show when its time is near.
- A show the host has not started **15 minutes** after its time leaves the schedule. Until then its card says
  "Waiting for the host".
- "Remind me" tells you 10 minutes before the show and when it goes live. Reminders are in the side menu, with
  **View all** (on phones: the bell in the header).
- Following a channel tells you when it schedules a show and when it goes live.
- `src/services/notices.ts` holds all of it in memory, from the backend; nothing of it is in the browser.

## Live broadcasts

Real, with real sound. Nothing about a broadcast is kept in the browser.

- **One at a time.** A member can be live on one channel at a time, however many channels they have. Going live on a second one shows the backend's message ("You are already live on …").
- **Sound** goes through Agora (`agora-rtc-sdk-ng`, the same project as the calls app): the host and the people on air send, everyone else only receives. The backend hands out the pass that decides which of the two a browser may do.
- **The host** (Studio page) sees the real listener count, hears a chime and sees a list when someone asks to join, lets in one person or several at once, mutes / unmutes and removes them. How many can be on air besides the host is set on the main platform: admin > **Biko Radio** > Live Settings (10 by default).
- **A listener** (the show's page) presses "Request to join", waits (or cancels), and once let in is on air **muted** until the host unmutes them. They can mute themself; they cannot undo the host's mute. Leaving the page cancels the request or takes them off air.
- **Everyone** hears the host and every unmuted speaker, and sees the same "On air now" list: the host and each speaker with "speaking", "muted" or "reconnecting". Who is muted is one state kept by the backend (the host's own microphone included); every screen, and every microphone, follows it, also after a refresh or for someone who joins later.
- **Ending.** The host ends it, or it ends by itself when the host has been away for a minute.
- **Chat.** Each live broadcast has its own chat. Only the people in that broadcast (its host, its listeners, the people on air) read and write it; it is shown on the show's page, in the studio and, on the other pages, for the live show you are in at that moment. Someone who joins later gets the last 100 messages. Outside a live show there is no chat.
- **Recording.** The host's browser records the whole conversation (host and speakers) and sends it to the backend every 5 seconds, which keeps it in Biko Radio's own storage bucket (not Agora's cloud). Nothing is kept in the browser. When the broadcast ends it appears under Replays and "Your recordings"; the host can delete it. A host who reloads the page during the show gets a recording in two parts, which the player plays as one.
- **Covers.** The image the host uploads is shown wherever the show or its recording appears, instead of the stock studio photo.

### Refreshes and lost connections

| What happens | What the app does |
|---|---|
| The WebSocket drops (weak network, server restart) | It reconnects by itself and asks for the broadcast's state again: counts, who is on air, the queue, your own status and the chat are brought up to date |
| A listener reloads the page | The show's page starts the sound again. If the browser refuses to start sound without a click, the player shows "play" instead of staying silent |
| Someone waiting or on air reloads, or their network drops | Their place is kept for 20 seconds; back in time, they are still waiting / still on air (their microphone reconnects, muted or not as before). Leaving the page on purpose frees the place at once |
| The host reloads the page | The browser asks before leaving. After the reload the microphone and the recording reconnect by themselves (the tab remembers it was hosting); if that fails the Studio offers "Reconnect microphone". Listeners hear silence for those seconds |
| The host is live in another tab or device | This tab says "You are still on air" and offers to take over or end |
| The same member opens the same live show in a second tab | Only one place can carry the sound: the other tab says so and stops, instead of the two fighting over it |
| The host's microphone is unplugged | The microphone that is available now is connected; if there is none, the Studio offers "Reconnect microphone" |
| The connection to Agora is lost for good | The app joins again as what it was (host, speaker or listener), with growing pauses between tries; after many failures it says so |
| The host is away (never connected after going live, or left in the middle) | Listeners see "The host is away. The show closes at …". After 15 minutes without the host the backend ends the broadcast; everyone is told, and what was recorded becomes the replay |
| A pass runs out | A new one is fetched (a speaker's every 5 minutes, so a removed speaker cannot keep sending) |

| File | What it does |
|---|---|
| `src/services/socket.ts` | The one WebSocket to the backend (ticket from `/api/ws-ticket`, reconnects by itself) |
| `src/services/live.ts` | Following a broadcast (`useLive()`), the call-in messages, and Agora (listen, host, go on / off air) |
| `src/hooks/useLivePlayer.ts` | Lets the app's one player play a live broadcast like any other track |
| `src/components/call/CallInCard.tsx` | The listener's side of the call-in |
| `src/components/broadcaster/CallInPanel.tsx` | The host's side: requests and who is on air |
| `src/components/live/LiveNotices.tsx` | Toasts for what happens in the broadcast you follow; keeps your own broadcast followed on every page |

Messages (every one carries `broadcast`): the browser sends `radio:join`, `radio:leave`, `radio:queue:join`, `radio:queue:leave`, `radio:speaker:self { muted }` and, as host, `radio:host:mute { muted }`, `radio:queue:approve { users }`, `radio:queue:decline { user }`, `radio:speaker:mute { user, muted }`, `radio:speaker:remove { user }`. The backend sends `radio:state`, `radio:host` (the host's microphone), `radio:listeners`, `radio:speakers`, `radio:queue` (host only), `radio:status` (where you stand), `radio:refused` and `radio:ended`.

Things that still need more than endpoints:

- **Saved replays and "Continue listening"** are still remembered per browser.
- **Follows, reminders, the schedule.** Shared rooms need the WebSocket gateway.
- **Membership benefits.** Memberships are real and paid (Kalam wallet on the main platform, `services/memberships.ts`), but what each tier unlocks in the radio is not built yet: the benefit lines are shown as the admin wrote them.

## Browser storage

Saved data lives in `localStorage` under keys that start with `biko-radio:` (volume). Channels, live broadcasts, chat, recordings, follows, scheduled shows, reminders, notifications, saved replays and listening progress are not kept there.
