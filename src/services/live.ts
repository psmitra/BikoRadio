// A live broadcast in this browser: following it (listener counts, who is on air, your place in the call-in queue)
// over the backend's WebSocket, and its sound through Agora.
//
//   host       sends the microphone, hears the speakers, decides who speaks
//   listener   only receives: the host and every speaker
//   speaker    a listener the host let on air: also sends their microphone, muted until the host unmutes them
//
// One broadcast at a time. Screens read the state with useLive(); nothing here is saved in the browser.
import { useSyncExternalStore } from 'react'
import type { IAgoraRTCClient, IAgoraRTCRemoteUser, ILocalAudioTrack, IRemoteAudioTrack } from 'agora-rtc-sdk-ng'
import { BackendProblem, backendJson, backendUrl, send } from './backend'
import { onSocket, sendSocket, type ServerMessage } from './socket'

export interface Person {
  id: string
  name: string
  image: string | null
}
/** Someone waiting to be let on air. */
export type QueueEntry = Person & { since: string; /** their membership when it puts them ahead (2, 3); 0 or missing otherwise */ tier?: number }
/** Someone on air. `hostMuted`: only the host can unmute them. */
export type SpeakerEntry = Person & { muted: boolean; hostMuted: boolean; /** their connection dropped; their place is kept for a moment */ away?: boolean }
/** Where you stand as a caller. */
export interface CallerStatus {
  status: 'idle' | 'queued' | 'onAir'
  muted: boolean
  hostMuted: boolean
  /** queued: your membership puts you ahead of people who are not members */
  priority?: boolean
}
/** One chat message of the broadcast. `host`: written by the host. */
export interface ChatEntry {
  id: string
  user: Person
  text: string
  at: string
  host: boolean
  /** the writer's membership of the channel when they wrote (0 or missing: none; 1, 2, 3: the tiers) */
  tier?: number
  /** the host's shout-out to this member: the line is shown highlighted */
  shoutout?: Person
}
/** A member in your show whose tier gives a shout-out. `shouted`: they already had theirs in this show. */
export type GoldEntry = Person & { tier: number; shouted: boolean }
export interface AgoraPass {
  token: string
  appId: string
  channel: string
  uid: number
  role: 'publisher' | 'subscriber'
  /** the server is recording this show: this browser does not need to */
  serverRecording?: boolean
}

/**
 * The recorded file that is on air. It plays on the server, so this only says where it is: `position` seconds at the
 * moment `at` (this browser's clock), moving on at `rate` while `playing`.
 */
export interface PlayState {
  mediaId: string
  title: string
  kind: 'audio' | 'video'
  /** the file's length (0: not known yet) */
  seconds: number
  playing: boolean
  /** it played to its end */
  finished: boolean
  position: number
  at: number
  rate: number
  /** the Agora uid its sound comes from */
  uid: number
  /** it stopped by itself and could not be started again: why */
  error?: string
  /** told to play, but the file is still being opened or the point found: nothing comes out yet */
  waiting?: boolean
  /** the host's own page plays it and sends it as their sound (the server has no player): on air while that page is open */
  local?: boolean
  /** (local) it was playing when the host's page went away, or the browser would not start it: it waits for "Continue" */
  interrupted?: boolean
}
/** Where a file is now, in seconds. */
export function playPosition(p: PlayState, now = Date.now()): number {
  const at = p.position + (p.playing && !p.waiting ? (Math.max(0, now - p.at) / 1000) * p.rate : 0)
  return p.seconds > 0 ? Math.min(p.seconds, at) : at
}
/** The server's state, with its clock turned into this browser's. */
const asLocal = (play: unknown, serverNow: unknown): PlayState | null => {
  const p = play as PlayState | null | undefined
  if (!p) return null
  return { ...p, at: p.at + (Date.now() - (typeof serverNow === 'number' ? serverNow : Date.now())) }
}

export interface LiveState {
  /** the broadcast this browser follows now (null: none) */
  broadcast: string | null
  /** this tab is the host and is sending the microphone */
  hosting: boolean
  /** the broadcast's sound is playing here */
  listening: boolean
  /** hosting: this tab sends a microphone (false for a host who only broadcasts a recorded file) */
  micOn: boolean
  /** the recorded file that is on air (null: none) */
  play: PlayState | null
  /** the host's own microphone is muted (the same for everyone: it comes from the backend) */
  micMuted: boolean
  /** the host has no connection: the broadcast closes at this time (ISO) unless they come back; null: the host is there */
  hostAwayUntil: string | null
  listeners: number
  speakers: SpeakerEntry[]
  /** how many speakers the host may have on air (set in the main platform's admin) */
  max: number
  /** people waiting to speak (only the host is told) */
  queue: QueueEntry[]
  you: CallerStatus
  /** the broadcast's chat: only people following the broadcast read and write it */
  chat: ChatEntry[]
  /** host: the members in the show you can thank on air (only the host is told) */
  gold: GoldEntry[]
  /** the browser refused to start the sound by itself: it starts when you press play */
  blocked: boolean
  /** host: how loud you hear each person on air, 0 to 1, by their id (1 when not set). Only you hear the difference. */
  guestVolumes: Record<string, number>
  /** the broadcast ended while you were following it */
  ended: boolean
}

const IDLE: CallerStatus = { status: 'idle', muted: false, hostMuted: false }
const EMPTY: LiveState = { broadcast: null, hosting: false, listening: false, micOn: false, play: null, micMuted: false, hostAwayUntil: null, listeners: 0, speakers: [], max: 10, queue: [], you: IDLE, chat: [], gold: [], guestVolumes: {}, blocked: false, ended: false }

// ---- state ---------------------------------------------------------------------

let state: LiveState = EMPTY
const watchers = new Set<() => void>()
const set = (patch: Partial<LiveState>) => {
  state = { ...state, ...patch }
  watchers.forEach((w) => w())
}
const subscribe = (cb: () => void) => {
  watchers.add(cb)
  return () => void watchers.delete(cb)
}

export const liveState = () => state
/** The live broadcast this browser follows: `const live = useLive()`. */
export const useLive = () => useSyncExternalStore(subscribe, liveState)

/** Things worth telling the member about (shown as toasts by the screens). */
export type LiveEvent =
  | { type: 'request'; person: QueueEntry }
  | { type: 'refused'; message: string }
  | { type: 'onAir' }
  | { type: 'offAir'; why?: string }
  | { type: 'declined' }
  | { type: 'ended'; mine: boolean }
  | { type: 'micFailed' }
  /** the sound could not be brought back after many tries */
  | { type: 'lost' }
  /** this member's sound moved to another tab or device */
  | { type: 'elsewhere'; wasHosting: boolean }
const eventWatchers = new Set<(e: LiveEvent) => void>()
const emit = (e: LiveEvent) => eventWatchers.forEach((w) => w(e))
export function onLiveEvent(cb: (e: LiveEvent) => void): () => void {
  eventWatchers.add(cb)
  return () => void eventWatchers.delete(cb)
}

// Why this browser follows the broadcast. It stops following when none of these holds any more.
const reasons = { page: false, audio: false, host: false, own: false }

// ---- the WebSocket side ----------------------------------------------------------

let socketOn = false
/** who you are, as the backend's socket greets you */
let myId: string | null = null
function startSocket() {
  if (socketOn) return
  socketOn = true
  onSocket(onMessage)
}

const say = (t: string, more: Record<string, unknown> = {}) => (state.broadcast ? sendSocket({ t, broadcast: state.broadcast, ...more }) : false)

function onMessage(m: ServerMessage) {
  if (m.t === 'ready') {
    myId = (m.me as Person | undefined)?.id ?? myId
    // (re)connected: follow again; the answer brings everything up to date
    if (state.broadcast) say('radio:join')
    return
  }
  if (!m.t.startsWith('radio:') || m.broadcast !== state.broadcast) return
  switch (m.t) {
    case 'radio:state': {
      const you = m.you as CallerStatus
      set({ micMuted: !!m.hostMicMuted, hostAwayUntil: (m.hostAwayUntil as string | null | undefined) ?? null, listeners: m.listeners as number, speakers: m.speakers as SpeakerEntry[], max: m.max as number, queue: (m.queue as QueueEntry[] | undefined) ?? [], play: fileKept(asLocal(m.play, m.now)), ended: false })
      applyStatus(you)
      applyHostMic()
      break
    }
    case 'radio:host':
      set({ micMuted: !!m.muted })
      applyHostMic()
      break
    case 'radio:media':
      set({ play: fileKept(asLocal(m.play, m.now)) })
      break
    case 'radio:host:away':
      set({ hostAwayUntil: m.closesAt as string })
      break
    case 'radio:host:back':
      set({ hostAwayUntil: null })
      break
    case 'radio:listeners':
      set({ listeners: m.count as number })
      break
    case 'radio:speakers': {
      const list = m.list as SpeakerEntry[]
      set({ speakers: list, max: m.max as number })
      // the list everyone sees is also the truth about yourself: never show (or send) something else
      const me = list.find((s) => s.id === myId)
      if (me && !state.hosting && (state.you.status !== 'onAir' || state.you.muted !== me.muted || state.you.hostMuted !== me.hostMuted)) {
        applyStatus({ status: 'onAir', muted: me.muted, hostMuted: me.hostMuted })
      }
      break
    }
    case 'radio:queue': {
      const entries = m.entries as QueueEntry[]
      const known = new Set(state.queue.map((q) => q.id))
      set({ queue: entries })
      for (const e of entries) if (!known.has(e.id)) emit({ type: 'request', person: e })
      break
    }
    case 'radio:gold':
      set({ gold: m.members as GoldEntry[] })
      break
    case 'radio:status':
      applyStatus({ status: m.status as CallerStatus['status'], muted: !!m.muted, hostMuted: !!m.hostMuted, priority: !!m.priority }, m.why as string | undefined)
      break
    case 'radio:refused':
      emit({ type: 'refused', message: String(m.message ?? '') })
      break
    case 'radio:chat:history':
      set({ chat: m.messages as ChatEntry[] })
      break
    case 'radio:chat': {
      const message = m.message as ChatEntry
      if (!state.chat.some((c) => c.id === message.id)) set({ chat: [...state.chat, message].slice(-MAX_CHAT) })
      break
    }
    case 'radio:ended':
      void broadcastEnded()
      break
  }
}

const MAX_CHAT = 300

/** Write in the chat of the broadcast you follow. False when it could not be sent (not connected). */
export const sendChat = (text: string) => say('radio:chat:send', { text })
/** Host: thank a member by name in front of everyone in the show (once per member per show). */
export const shoutOut = (user: string) => say('radio:shoutout', { user })

async function broadcastEnded() {
  if (!state.broadcast || state.ended) return
  forgetHosting()
  const mine = state.hosting || reasons.own
  reasons.audio = reasons.host = reasons.own = false
  hostMic = null
  clearTimeout(restoreTimer)
  await serial(leaveAgora)
  set({ ended: true, blocked: false, listening: false, hosting: false, micOn: false, play: null, micMuted: false, hostAwayUntil: null, speakers: [], queue: [], gold: [], you: IDLE, listeners: 0 })
  emit({ type: 'ended', mine })
}

/** Follow `id` (and stop following anything else). */
async function attach(id: string) {
  startSocket()
  if (state.broadcast === id) return
  if (state.broadcast) {
    say('radio:leave')
    await serial(leaveAgora)
  }
  reasons.page = reasons.audio = reasons.host = reasons.own = false
  state = { ...EMPTY, broadcast: id }
  watchers.forEach((w) => w())
  say('radio:join') // not connected yet? `ready` sends it
}

function detachIfUnused() {
  if (reasons.page || reasons.audio || reasons.host || reasons.own || !state.broadcast) return
  say('radio:leave')
  set({ ...EMPTY })
}

/** A page about this broadcast is open: keep its counts, speakers and your call-in status up to date. */
export async function watchBroadcast(id: string) {
  if (state.hosting && state.broadcast !== id) return // on air yourself: your own broadcast stays the one followed
  await attach(id)
  reasons.page = true
}

/**
 * Your own broadcast is live (`id`), or not any more (null). Following it from every page keeps the backend aware
 * that the host is still here: a host who stays away for a minute has their broadcast ended.
 */
export async function keepOwnBroadcast(id: string | null) {
  if (!id) {
    if (!reasons.own) return
    reasons.own = false
    detachIfUnused()
    return
  }
  if (state.broadcast && state.broadcast !== id) return // busy with someone else's show in this tab
  await attach(id)
  reasons.own = true
}
export function unwatchBroadcast(id: string) {
  if (state.broadcast !== id) return
  reasons.page = false
  detachIfUnused()
}

// ---- call-ins ----------------------------------------------------------------------

/** Ask the host to let you speak. */
export const requestToSpeak = () => say('radio:queue:join')
/** Withdraw your request, or leave the air. */
export const leaveQueueOrAir = () => say('radio:queue:leave')
/** On air: mute or unmute yourself (unmuting only works when the host has not muted you). */
export const muteMyself = (muted: boolean) => say('radio:speaker:self', { muted })

// host: the recorded file on air. It plays on the server; these only tell it what to do, and everyone is told the result.
/** Put one of your files on air (in place of the one that is). */
// (A file this page plays itself is steered here, and the server is told the result: see "a file played by this page".)
export const playFile = (media: string) => {
  if (fileEl && fileOf === media) {
    // the same file again: from the top
    fileEl.currentTime = 0
    startFileSound()
    return true
  }
  return say('radio:media:load', { media })
}
export const resumeFile = () => {
  if (!fileEl) return say('radio:media:play')
  if (fileEl.ended) fileEl.currentTime = 0
  startFileSound()
  return true
}
export const pauseFile = () => {
  if (!fileEl) return say('radio:media:pause')
  fileEl.pause()
  return true
}
/** Jump to a second of the file. */
export const seekFile = (position: number) => {
  if (!fileEl) return say('radio:media:seek', { position: Math.max(0, position) })
  fileEl.currentTime = Math.max(0, position)
  fileChanged()
  return true
}
/** 0.5 to 2 times the normal speed. */
export const setFileRate = (rate: number) => {
  if (!fileEl) return say('radio:media:rate', { rate })
  fileEl.playbackRate = Math.min(2, Math.max(0.5, rate))
  return true
}
/** Take the file off air; the broadcast goes on. */
export const stopFile = () => say('radio:media:stop')

// host
export const letOnAir = (users: string[]) => say('radio:queue:approve', { users })
export const declineRequest = (user: string) => say('radio:queue:decline', { user })
export const muteSpeaker = (user: string, muted: boolean) => say('radio:speaker:mute', { user, muted })
export const removeSpeaker = (user: string) => say('radio:speaker:remove', { user })

/** The server said where you stand: go on air, follow a mute, or go back to listening. */
function applyStatus(next: CallerStatus, why?: string) {
  const before = state.you
  set({ you: next })
  if (state.hosting) return
  if (next.status === 'onAir') {
    if (before.status !== 'onAir') emit({ type: 'onAir' })
    void serial(() => goOnAir(next.muted)).catch(() => {
      emit({ type: 'micFailed' })
      leaveQueueOrAir() // could not open the microphone: free the place
    })
  } else if (before.status === 'onAir') {
    emit({ type: 'offAir', why })
    void serial(goOffAir)
  } else if (before.status === 'queued' && next.status === 'idle' && why === 'declined') {
    emit({ type: 'declined' })
  }
}

// ---- the Agora side ------------------------------------------------------------------

type Rtc = typeof import('agora-rtc-sdk-ng').default
let rtc: Rtc | null = null
let client: IAgoraRTCClient | null = null
let joined: string | null = null
let local: ILocalAudioTrack | null = null
const remote = new Map<string, IRemoteAudioTrack>()
let volume = 1

// People who are only listening take Agora's low-latency audience level (about two seconds behind, and billed at the
// lower Broadcast Streaming rate). The host and guests on air send as hosts, in real time, at the premium rate.
const AUDIENCE = { level: 1 } as const

// One Agora step at a time (joining, changing role, publishing): they must not overlap.
let chain: Promise<unknown> = Promise.resolve()
function serial<T>(step: () => Promise<T>): Promise<T> {
  const next = chain.catch(() => undefined).then(step)
  chain = next
  return next
}

const fetchPass = (id: string) => backendJson<AgoraPass>(`/api/radio/broadcasts/${id}/token`, send('POST'))

/** Enter the broadcast's Agora channel (once), playing whoever is on air. */
async function enter(id: string, pass?: AgoraPass) {
  if (client && joined === id) return
  await leaveAgora()
  rtc ??= (await import('agora-rtc-sdk-ng')).default
  rtc.setLogLevel(3)
  // after a reload the browser may refuse to start sound without a click: show "play" instead of silence
  rtc.onAutoplayFailed = () => set({ listening: false, blocked: true })
  const c = rtc.createClient({ mode: 'live', codec: 'vp8' })
  c.on('user-published', (user: IAgoraRTCRemoteUser, type: string) => {
    if (type !== 'audio') return
    void c
      .subscribe(user, 'audio')
      .then((track) => {
        remote.set(String(user.uid), track)
        track.setVolume(level(String(user.uid)))
        track.play()
        rewire()
      })
      .catch(() => undefined) // they stopped sending before we got to them (muted or removed again): nothing to play
  })
  const dropped = (user: IAgoraRTCRemoteUser) => {
    if (remote.delete(String(user.uid))) rewire()
  }
  c.on('user-unpublished', dropped)
  c.on('user-left', dropped)
  // the pass runs out (a speaker's every few minutes): ask for a new one; the backend answers with what you may do now
  const renew = () => void fetchPass(id).then((p) => c.renewToken(p.token)).catch(() => undefined)
  // Agora gave up on the connection (it retries short drops by itself): start again from scratch
  c.on('connection-state-change', (now: string, _before: string, reason?: string) => {
    if (now !== 'DISCONNECTED' || reason === 'LEAVE' || client !== c) return
    // the same member joined from another tab or device: that one has the sound now, do not fight over it
    if (reason === 'UID_BANNED' || reason === 'UID_CONFLICT') return void takenOver()
    scheduleRestore(0)
  })
  c.on('token-privilege-will-expire', renew)
  c.on('token-privilege-did-expire', renew)

  const p = pass ?? (await fetchPass(id))
  if (p.role === 'publisher') await c.setClientRole('host')
  else await c.setClientRole('audience', AUDIENCE)
  await c.join(p.appId, p.channel, p.token, p.uid)
  client = c
  joined = id
}

async function leaveAgora() {
  const c = client
  client = null
  joined = null
  try {
    local?.close()
  } catch {
    /* already closed */
  }
  local = null
  fileTrack = null // left with the channel; the file itself stays, and is sent again after coming back
  remote.clear()
  rewire()
  if (c) {
    c.removeAllListeners()
    await c.leave().catch(() => undefined)
  }
}

/** The host let you on air: send your microphone (muted or not, as the server says). */
async function goOnAir(muted: boolean) {
  const id = state.broadcast
  if (!id) return
  await enter(id)
  if (!client || state.you.status !== 'onAir') return
  if (!local) {
    const pass = await fetchPass(id) // now a sending pass
    await client.renewToken(pass.token)
    await client.setClientRole('host')
    const mic = await rtc!.createMicrophoneAudioTrack()
    local = mic
    await mic.setMuted(true)
    await client.publish(mic)
    reasons.audio = true
    set({ listening: true })
  }
  await local.setMuted(state.you.status === 'onAir' ? state.you.muted : muted)
}

/** Off air: stop sending, keep listening. */
async function goOffAir() {
  if (!client || !local || state.hosting) return
  const mic = local
  local = null
  await client.unpublish(mic).catch(() => undefined)
  mic.close()
  await client.setClientRole('audience', AUDIENCE).catch(() => undefined)
  if (state.broadcast) await fetchPass(state.broadcast).then((p) => client?.renewToken(p.token)).catch(() => undefined)
}

// ---- listening ---------------------------------------------------------------------------

/** Play a live broadcast here. */
export async function listenLive(id: string) {
  if (state.hosting) throw new Error('You are on air. End your broadcast before listening to another show.')
  await attach(id)
  reasons.audio = true
  try {
    await serial(() => enter(id))
    for (const track of remote.values()) track.play() // also restarts sound the browser held back
    void context?.resume()
    set({ listening: true, blocked: false })
  } catch (e) {
    reasons.audio = false
    detachIfUnused()
    throw e
  }
}

/** Stop the sound. Someone who is on air leaves the air with it. */
export async function stopListening() {
  if (state.hosting) return
  if (state.you.status !== 'idle') leaveQueueOrAir()
  reasons.audio = false
  await serial(leaveAgora)
  set({ listening: false })
  detachIfUnused()
}

/** 0 to 1, for what you hear. */
export function setLiveVolume(v: number) {
  volume = v
  applyVolume()
}

// The volume control belongs to the player, for someone listening. A host has no player: whatever that control was
// last left at (0 while a player is paused or muted), the host always hears the people on air in full.
// Instead, the studio gives the host a volume for each person on air.
const level = (userId: string) => Math.round((state.hosting ? (state.guestVolumes[userId] ?? 1) : volume) * 100)
function applyVolume() {
  for (const [userId, track] of remote) track.setVolume(level(userId))
}

/** Host: how loud you hear one person on air (0 to 1). It changes nothing for listeners or the recording. */
export function setGuestVolume(userId: string, v: number) {
  set({ guestVolumes: { ...state.guestVolumes, [userId]: Math.min(1, Math.max(0, v)) } })
  applyVolume()
  if (fileOut) fileOut.monitor.gain.value = state.guestVolumes[FILE_VOLUME] ?? 1
}

// ---- hosting -----------------------------------------------------------------------------

/**
 * Start hosting from this tab: send the microphone, or with `mic` null only be there (a host who broadcasts a
 * recorded file hears it like everyone else and steers it). `pass` comes with the answer to "go live" (or from a new
 * token when resuming).
 */
export async function hostBroadcast(id: string, pass: AgoraPass, mic: MediaStream | null) {
  await attach(id)
  reasons.host = true
  try {
    hostMic = mic
    await serial(() => sendHostMic(id, pass))
    rewire()
    rememberHosting(id, !!mic)
    set({ hosting: true, micOn: !!mic, listening: false, ended: false })
    applyVolume() // guests already on air (a host coming back) are heard in full too
  } catch (e) {
    reasons.host = false
    hostMic = null
    await serial(leaveAgora)
    detachIfUnused()
    throw e
  }
}

export async function stopHosting() {
  reasons.host = false
  hostMic = null
  forgetHosting()
  clearTimeout(restoreTimer)
  await serial(leaveAgora)
  set({ hosting: false, micOn: false })
  detachIfUnused()
}

/** A host who was only broadcasting a file starts speaking as well: send this microphone. */
export async function addHostMic(mic: MediaStream) {
  const id = state.broadcast
  if (!state.hosting || !id) throw new Error('You are not on air in this tab.')
  hostMic = mic
  try {
    await serial(() => sendHostMic(id))
  } catch (e) {
    hostMic = null
    throw e
  }
  rewire()
  rememberHosting(id, true)
  set({ micOn: true })
}

/** The host mutes or unmutes their own microphone: listeners hear silence while it is muted. */
export function setHostMicMuted(muted: boolean): boolean {
  if (!state.hosting) return false
  // the backend tells everyone, this tab included: the microphone follows what it says (applyHostMic)
  return say('radio:host:mute', { muted })
}

/** Make the host's microphone match the shared state. */
function applyHostMic() {
  if (state.hosting && local) void local.setMuted(state.micMuted).catch(() => undefined)
}

async function sendHostMic(id: string, pass?: AgoraPass) {
  await enter(id, pass)
  if (!hostMic || !client) return
  if (local) {
    // a microphone is being replaced
    await client.unpublish(local).catch(() => undefined)
    local.close()
    local = null
  }
  const track = rtc!.createCustomAudioTrack({ mediaStreamTrack: hostMic.getAudioTracks()[0] })
  local = track
  await client.publish(track)
  if (state.micMuted) await track.setMuted(true)
}

// This tab is the one sending the host's voice. Remembered for the tab (it survives a reload, not a new tab), so
// after a reload the microphone can be connected again without asking.
const HOSTING_KEY = 'biko-radio:hosting'
const HOSTING_MIC_KEY = 'biko-radio:hosting:mic'
const rememberHosting = (id: string, mic: boolean) => {
  try {
    sessionStorage.setItem(HOSTING_KEY, id)
    sessionStorage.setItem(HOSTING_MIC_KEY, mic ? '1' : '0')
  } catch {
    /* storage blocked: the studio offers "Reconnect microphone" instead */
  }
}
const forgetHosting = () => {
  try {
    sessionStorage.removeItem(HOSTING_KEY)
    sessionStorage.removeItem(HOSTING_MIC_KEY)
  } catch {
    /* nothing to forget */
  }
}
/** The broadcast this tab was hosting before it was reloaded (null: none). */
export function hostedBeforeReload(): string | null {
  try {
    return sessionStorage.getItem(HOSTING_KEY)
  } catch {
    return null
  }
}

/** Before the reload this tab was sending a microphone (false: it was only steering a recorded file). */
export function hostedWithMic(): boolean {
  try {
    return sessionStorage.getItem(HOSTING_MIC_KEY) !== '0'
  } catch {
    return true
  }
}

async function takenOver() {
  const wasHosting = state.hosting
  reasons.audio = reasons.host = false
  hostMic = null
  forgetHosting()
  await serial(leaveAgora)
  set({ listening: false, hosting: false, micOn: false })
  emit({ type: 'elsewhere', wasHosting })
}

// ---- getting the sound back after the connection to Agora was lost --------------------------

let restoreTimer: ReturnType<typeof setTimeout> | undefined
let restoreTries = 0

function scheduleRestore(tries: number) {
  restoreTries = tries
  clearTimeout(restoreTimer)
  restoreTimer = setTimeout(() => void restore(), Math.min(15_000, 1000 * 2 ** tries))
}

/** Join again as whatever this browser was: the host, a speaker on air, or a listener. */
async function restore() {
  const id = state.broadcast
  if (!id || state.ended || (!reasons.host && !reasons.audio)) return
  try {
    await serial(async () => {
      await leaveAgora()
      // a host without a microphone (a recorded file is on air) simply comes back in
      if (reasons.host) await sendHostMic(id, await fetchPass(id))
      else await enter(id)
      await sendFile()
    })
    rewire()
    if (!state.hosting && state.you.status === 'onAir') await serial(() => goOnAir(state.you.muted))
    restoreTries = 0
  } catch (e) {
    if (e instanceof BackendProblem && e.status === 404) return void broadcastEnded() // it ended while we were away
    if (restoreTries < 8) scheduleRestore(restoreTries + 1)
    else emit({ type: 'lost' })
  }
}

// ---- sound for the waves, and for the host's recording -------------------------------------

let context: AudioContext | null = null
let analyser: AnalyserNode | null = null
let mix: MediaStreamAudioDestinationNode | null = null
let wired: AudioNode[] = []
let hostMic: MediaStream | null = null

function audio(): AudioContext | null {
  if (context) return context
  try {
    context = new AudioContext()
    analyser = context.createAnalyser()
    analyser.fftSize = 128
    analyser.smoothingTimeConstant = 0.8
    mix = context.createMediaStreamDestination()
  } catch {
    context = null // not supported: the waves fall back to their simple animation
  }
  return context
}

/** Connect whoever is on air now to the analyser (what you hear) and to the recording mix (with the host's own voice). */
function rewire() {
  for (const node of wired) node.disconnect()
  wired = []
  const ctx = remote.size > 0 || hostMic ? audio() : context
  if (!ctx || !analyser || !mix) return
  for (const track of remote.values()) {
    try {
      const node = ctx.createMediaStreamSource(new MediaStream([track.getMediaStreamTrack()]))
      node.connect(analyser)
      node.connect(mix)
      wired.push(node)
    } catch {
      /* this voice is still heard, just not drawn or recorded */
    }
  }
  if (hostMic) {
    const node = ctx.createMediaStreamSource(hostMic)
    node.connect(mix)
    wired.push(node)
  }
  void ctx.resume()
}

// A browser may keep the sound engine asleep until the first click (after a reload): wake it then.
if (typeof document !== 'undefined') document.addEventListener(
    'pointerdown',
    () => {
      void context?.resume()
      // a host has no "play" button: when the browser held the guests' sound back, their first click starts it
      if (state.hosting && state.blocked) {
        for (const track of remote.values()) track.play()
        set({ blocked: false })
      }
    },
    { passive: true },
  )

// ---- a recorded file played by this page -----------------------------------------------------
// On a server with no player the host's own page plays the file and sends it as the host's sound, beside the
// microphone. This page is then the truth about the file: it steers the sound element directly and tells the server
// where it is (at every change and every few seconds), and the server tells everyone else. The file is on air only
// while this page is open: closed or reloaded, it stops, and "Continue" starts it again from where it was.

let fileEl: HTMLAudioElement | null = null
let fileOf: string | null = null
let fileOut: { source: AudioNode; stream: MediaStream; monitor: GainNode } | null = null
let fileTrack: ILocalAudioTrack | null = null
let fileHeld = false
let fileClock: ReturnType<typeof setInterval> | undefined
/** the key of "what you hear" of the file in `guestVolumes` (its uid is 0) */
const FILE_VOLUME = '0'
const CANNOT = 'This browser cannot broadcast a recorded file. Try Chrome or Edge on a computer.'

/** The file as this page's player has it. */
function fileTruth(): PlayState | null {
  const el = fileEl
  const p = state.play
  if (!el || !p) return p
  const playing = !el.paused && !el.ended
  const length = Number.isFinite(el.duration) && el.duration > 0 ? Math.round(el.duration * 10) / 10 : p.seconds
  const next: PlayState = { ...p, seconds: length, position: el.ended && length > 0 ? length : el.currentTime, at: Date.now(), playing, finished: el.ended, rate: el.playbackRate }
  delete next.interrupted
  delete next.waiting
  delete next.error
  if (playing && (el.seeking || el.readyState < 3)) next.waiting = true // still loading that part
  if (!playing && !el.ended && fileHeld) next.interrupted = true
  return next
}

/** What the server says about a file this page is playing: the page knows better, and says so when they differ. */
function fileKept(server: PlayState | null): PlayState | null {
  if (!fileEl && server?.local && server.mediaId === fileOf && state.play?.error === CANNOT) return { ...server, playing: false, error: CANNOT }
  if (!fileEl || !server?.local || server.mediaId !== fileOf) return server
  const mine = fileTruth()
  if (mine && (mine.playing !== server.playing || mine.finished !== server.finished)) queueMicrotask(tellFile)
  return mine
}

function tellFile() {
  const el = fileEl
  if (!el) return
  const playing = !el.paused && !el.ended
  say('radio:media:at', { position: el.currentTime, playing, rate: el.playbackRate, finished: el.ended, ...(Number.isFinite(el.duration) && el.duration > 0 ? { seconds: el.duration } : {}) })
}

function fileChanged() {
  if (!fileEl) return
  set({ play: fileTruth() })
  tellFile()
}

/** Start the sound (the host pressed play, or the state says it plays). A browser that wants a click first: it waits. */
function startFileSound() {
  const el = fileEl
  if (!el) return
  const held = () => {
    if (fileEl !== el) return
    fileHeld = true
    fileChanged()
  }
  const ctx = context
  void (async () => {
    if (ctx && (ctx.state as string) !== 'running') {
      // the sound engine sleeps until the first click after a reload: without it nothing would reach the listeners
      await Promise.race([ctx.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 400))])
      if ((ctx.state as string) !== 'running') return held()
    }
    if (fileEl !== el) return
    try {
      await el.play()
    } catch {
      held()
    }
  })()
}

/** Send the file's sound into the broadcast (again, after the connection was made anew). */
async function sendFile() {
  if (!fileOut || !client || fileTrack || !state.hosting) return
  const track = rtc!.createCustomAudioTrack({ mediaStreamTrack: fileOut.stream.getAudioTracks()[0], encoderConfig: 'high_quality_stereo' })
  fileTrack = track
  await client.publish(track)
}

function dropFile() {
  clearInterval(fileClock)
  const el = fileEl
  const track = fileTrack
  fileEl = null
  fileOf = null
  fileTrack = null
  fileHeld = false
  if (el) {
    el.pause()
    el.removeAttribute('src')
    el.load()
  }
  if (fileOut) {
    fileOut.source.disconnect()
    fileOut.monitor.disconnect()
    fileOut = null
  }
  if (track) {
    const c = client
    void serial(async () => {
      if (c && c === client) await c.unpublish(track).catch(() => undefined)
    })
  }
}

function openFile(p: PlayState) {
  const ctx = audio()
  const el = new Audio()
  el.crossOrigin = 'use-credentials' // the sound is taken from the element: the browser allows that only so
  el.preload = 'auto'
  el.src = backendUrl(`/api/radio/media/${encodeURIComponent(p.mediaId)}/file`)
  el.playbackRate = p.rate
  const from = playPosition(p)
  if (from > 0 && !p.finished) el.currentTime = from
  fileEl = el
  fileOf = p.mediaId
  fileHeld = !!p.interrupted
  try {
    if (!ctx) throw new Error('no sound engine')
    const source = ctx.createMediaElementSource(el)
    const out = ctx.createMediaStreamDestination()
    const monitor = ctx.createGain()
    monitor.gain.value = state.guestVolumes[FILE_VOLUME] ?? 1
    source.connect(out)
    source.connect(monitor)
    monitor.connect(ctx.destination)
    if (mix) source.connect(mix) // the browser's own recording, where that is used
    fileOut = { source, stream: out.stream, monitor }
  } catch {
    fileEl = null // (fileOf stays: it is not tried again for this file)
    say('radio:media:at', { position: from, playing: false })
    set({ play: { ...p, playing: false, error: CANNOT } })
    return
  }
  for (const e of ['play', 'pause', 'playing', 'waiting', 'seeking', 'seeked', 'ratechange', 'ended', 'durationchange', 'canplay'] as const) el.addEventListener(e, fileChanged)
  el.addEventListener('playing', () => {
    fileHeld = false
  })
  el.addEventListener('error', () => {
    if (fileEl !== el) return
    say('radio:media:at', { position: el.currentTime || 0, playing: false })
    set({ play: { ...(fileTruth() ?? p), playing: false, error: 'The file could not be loaded.' } })
  })
  fileClock = setInterval(tellFile, 3000)
  void serial(sendFile).catch(() => undefined)
  if (p.playing) startFileSound()
}

/** Keep this page's player in step with what is on air: it is there while this tab hosts and the file is the page's to play. */
function followFile() {
  const p = state.play
  const want = state.hosting && p?.local ? p.mediaId : null
  if (want === fileOf) return
  dropFile()
  if (want && p) openFile(p)
}
watchers.add(followFile)

/** This page itself is playing the recorded file that is on air (closing it stops the file). */
export const playsFileHere = () => !!fileEl

/** The sound you are listening to, for the waves (null when the browser cannot analyse it). */
export const liveAnalyser = () => (state.listening ? analyser : null)

/** Host: your microphone and every speaker in one stream, so the recording holds the whole conversation. */
export function recordingStream(): MediaStream | null {
  audio()
  rewire()
  return mix?.stream ?? null
}
