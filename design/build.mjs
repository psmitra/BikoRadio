// Generates the page mockups (HTML) in the Biko Radio style. Run: node build.mjs
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { pathToFileURL, fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const fe = path.join(here, '..', 'frontend')
const require = createRequire(path.join(fe, 'package.json'))
const solid = require('@fortawesome/free-solid-svg-icons')
const reg = require('@fortawesome/free-regular-svg-icons')
const url = (p) => pathToFileURL(p).href

const ic = (name, size = 16, color = 'currentColor', set = solid) => {
  const d = set[name]
  if (!d) throw new Error('missing icon ' + name)
  const [w, h, , , p] = d.icon
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${size}" height="${size}" fill="${color}" style="flex:none"><path d="${p}"/></svg>`
}
const icr = (n, s, c) => ic(n, s, c, reg)

const font = (w) => `@font-face{font-family:"Open Sans";font-weight:${w};src:url("${url(path.join(fe, `node_modules/@fontsource/open-sans/files/open-sans-latin-${w}-normal.woff2`))}") format("woff2")}`
const hero = url(path.join(fe, 'public/images/hero.jpg'))
const africa = url(path.join(fe, 'public/images/africa-map.svg'))

const css = `
${[400, 500, 700, 800].filter((w) => w !== 500).map(font).join('\n')}
:root{--brand:#1d5fe0;--gold:#ffd60a;--live:#e5322d;--ink:#14213d;--muted:#5b6577;--line:#dde3ee;--surface:#f4f7fc}
*{box-sizing:border-box;margin:0}
body{font-family:"Open Sans",sans-serif;background:var(--surface);color:var(--ink);font-size:14px;width:1920px}
.app{display:flex;flex-direction:column;min-height:100vh}
header{height:62px;background:#fff;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 16px}
.logo{display:flex;align-items:center;gap:8px;font-size:21px;font-weight:700}.logo b{color:var(--brand)}
.body{display:flex;flex:1}
aside{width:224px;background:#fff;border-right:1px solid var(--line);padding:12px;display:flex;flex-direction:column;gap:4px;position:relative}
.nav{display:flex;align-items:center;gap:12px;padding:13px 16px;border-radius:6px;font-weight:700;font-size:14px}
.nav.on{background:linear-gradient(90deg,#14b0ff,#0a63e6);color:#fff;box-shadow:0 0 6px rgba(20,176,255,.35)}
.sep{border-top:1px solid var(--line);margin:10px 0 6px;padding-top:8px}
.tagline{margin-top:auto;padding:0 4px 8px;position:relative;height:250px}
.tagline img{position:absolute;left:0;top:0;width:150px;opacity:.9}
.tagline .t{position:absolute;left:36px;top:78px;font-weight:700;letter-spacing:.18em;line-height:24px;color:#475569;font-size:13px;text-transform:uppercase}
.tagline .q{position:absolute;left:0;top:176px;font-weight:700;font-style:italic;line-height:20px}
main{flex:1;padding:24px;min-width:0}
.card{background:#fff;border:1px solid var(--line);border-radius:8px;padding:20px;box-shadow:0 1px 2px rgba(20,33,61,.05)}
h1{font-size:26px;font-weight:800}h2{font-size:19px;font-weight:700}h3{font-size:16px;font-weight:700}
.muted{color:var(--muted)}.sm{font-size:13px}.xs{font-size:12px}
.row{display:flex;align-items:center}.gap8{gap:8px}.gap12{gap:12px}.gap16{gap:16px}.sb{justify-content:space-between}.grow{flex:1}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid var(--line);background:#fff;border-radius:6px;padding:10px 16px;font-weight:700;font-size:14px;color:var(--ink);white-space:nowrap}
.btn.blue{background:linear-gradient(90deg,#14b0ff,#0a63e6);color:#fff;border-color:transparent;box-shadow:0 0 6px rgba(20,176,255,.35)}
.btn.gold{background:var(--gold);border-color:var(--gold)}
.btn.red{background:var(--live);border-color:var(--live);color:#fff}
.btn.danger{color:var(--live);border-color:rgba(229,50,45,.55)}
.btn.sm{padding:7px 12px;font-size:13px}
.live{display:inline-flex;align-items:center;gap:5px;background:var(--live);color:#fff;font-size:11px;font-weight:800;padding:3px 8px;border-radius:5px;letter-spacing:.04em}
.live i{width:6px;height:6px;border-radius:50%;background:#fff}
.chip{padding:7px 16px;border:1px solid var(--line);background:#fff;border-radius:999px;font-weight:700;font-size:13px}
.chip.on{background:var(--brand);border-color:var(--brand);color:#fff}
.input{height:42px;border:1px solid var(--line);background:#fff;border-radius:6px;padding:0 14px;display:flex;align-items:center;gap:10px;color:#8a93a5}
.cover{border-radius:8px;position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#fff}
.tag{font-size:11px;font-weight:700;padding:3px 9px;border-radius:5px;background:#e8f0fe;color:var(--brand)}
.banner{background:#e8f0fe;border:1px solid #cfe0fb;border-radius:6px;padding:11px 16px;display:flex;align-items:center;gap:12px;justify-content:space-between}
.grid{display:grid;gap:20px}
.bar{height:5px;border-radius:99px;background:#e6ebf4;overflow:hidden}.bar>i{display:block;height:100%;background:linear-gradient(90deg,#14b0ff,#0a63e6)}
.dateblock{width:56px;height:60px;border-radius:8px;background:var(--surface);border:1px solid var(--line);display:flex;flex-direction:column;align-items:center;justify-content:center;flex:none}
.dateblock b{font-size:21px;line-height:22px}.dateblock span{font-size:11px;font-weight:700;color:var(--brand);text-transform:uppercase}
.icobox{width:40px;height:40px;border-radius:8px;background:#e8f0fe;color:var(--brand);display:flex;align-items:center;justify-content:center;flex:none}
hr{border:0;border-top:1px solid var(--line)}
.stat{display:flex;align-items:center;gap:14px}
.stat b{font-size:24px;font-weight:800;display:block;line-height:28px}
.note{position:fixed;right:10px;bottom:6px;font-size:11px;color:#9aa4b6}
`

const g = (a, b) => `linear-gradient(135deg,${a},${b})`
const covers = [g('#0a63e6', '#14b0ff'), g('#14284b', '#1d5fe0'), g('#e5322d', '#ff8a4c'), g('#0f9d74', '#5be0b0'), g('#7c3aed', '#c084fc'), g('#e6a800', '#ffd60a')]

const navItems = [
  ['Discover', 'faHouse', solid, '/'], ['Live shows', 'faMicrophone', solid], ['My channels', 'faRadio', solid],
  ['Replays', 'faCirclePlay', reg], ['Membership', 'faUsers', solid],
]
const shell = (active, content) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="app">
<header><div class="logo">${ic('faMicrophoneLines', 34, '#1d5fe0')}<span><span style="color:#14284b">Biko</span> <b>Radio</b></span></div><span style="font-weight:500">Back to Lumumba</span></header>
<div class="body"><aside>
${navItems.map(([l, i, s]) => `<div class="nav ${l === active ? 'on' : ''}">${ic(i, 18, 'currentColor', s)} ${l}</div>`).join('')}
<div class="sep"></div>
<div class="nav" style="padding:9px 16px">${ic('faCirclePlay', 20, '#1d5fe0')} Lumumba</div>
<div class="nav" style="padding:9px 16px 9px 48px">Sankara Television</div>
<div class="tagline"><img src="${africa}"><div class="t">Radio<br>People<br>Community<br>Change</div><div class="q">“Different voices.<br>A stronger tomorrow.”<br><span class="muted" style="font-style:normal;display:block;margin-top:10px">Biko Radio</span></div></div>
</aside><main>${content}</main></div></div></body></html>`

const footer = `<div class="banner" style="margin-top:20px"><div class="row gap12">${ic('faCircleInfo', 22, '#1d5fe0')}<span><b>Screen callers before going on air.</b> <span class="muted">Keep the conversation safe, respectful and on topic.</span></span></div><span class="xs muted"><b style="color:#14284b">Biko</b> <b style="color:#1d5fe0">Radio</b> <span style="color:#ffd60a">—</span> Radio for a more connected world.</span></div>`

const listen = (n) => `<span class="xs muted row" style="gap:5px">${ic('faHeadphones', 12)} ${n} listening</span>`

// ───────────── 1. LIVE SHOWS ─────────────
const liveCard = (i, title, host, cat, n) => `<div class="card" style="padding:0;overflow:hidden">
<div class="cover" style="height:120px;border-radius:0;background:${covers[i]}">${ic('faMicrophone', 44, 'rgba(255,255,255,.9)')}<span class="live" style="position:absolute;left:12px;top:12px"><i></i>LIVE</span><span class="xs" style="position:absolute;right:12px;top:12px;background:rgba(0,0,0,.35);padding:3px 8px;border-radius:5px">${ic('faHeadphones', 11)} ${n}</span></div>
<div style="padding:14px 16px 16px"><h3>${title}</h3><p class="sm muted" style="margin:2px 0 10px">${host}</p><div class="row sb"><span class="tag">${cat}</span><span class="btn blue sm">${ic('faPlay', 11)} Listen</span></div></div></div>`

const upRow = (d, m, t, host, time, cat, bell) => `<div class="row gap16" style="padding:14px 0;border-top:1px solid var(--line)">
<div class="dateblock"><b>${d}</b><span>${m}</span></div>
<div class="grow"><h3>${t}</h3><p class="sm muted">${host} · ${time}</p></div><span class="tag">${cat}</span>
<span class="btn sm ${bell ? 'blue' : ''}" style="width:150px">${ic(bell ? 'faCheck' : 'faBell', 13)} ${bell ? 'Reminder set' : 'Remind me'}</span></div>`

const liveShows = shell('Live shows', `
<div class="row sb" style="margin-bottom:16px"><div><h1>Live shows</h1><p class="muted" style="margin-top:2px">Tune in to what’s on air right now, or plan your listening.</p></div>
<div class="row gap12"><div class="input" style="width:300px">${ic('faMagnifyingGlass', 15)} Search shows or hosts…</div><span class="btn gold">${ic('faCalendarPlus', 15)} Schedule show</span></div></div>
<div class="row gap8" style="margin-bottom:20px"><span class="chip on">All</span><span class="chip">Talk</span><span class="chip">Music</span><span class="chip">News</span><span class="chip">Community</span><span class="chip">Education</span><span class="chip">Faith</span></div>
<div class="grid" style="grid-template-columns:1fr 1fr 380px">
 <div style="grid-column:1/3">
  <div class="row gap8" style="margin-bottom:12px"><h2>Live now</h2><span class="live"><i></i>4 ON AIR</span></div>
  <div class="cover" style="height:300px;border-radius:8px;background:#14284b url(${hero}) center/cover;align-items:flex-end;justify-content:flex-start">
   <div style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(10,20,50,.85),rgba(10,20,50,.1))"></div>
   <span class="live" style="position:absolute;left:18px;top:18px"><i></i>LIVE</span>
   <div style="position:absolute;right:26px;top:22px;text-align:right;font-size:30px;font-weight:800;line-height:34px">Biko Radio<br><span style="color:#5b9bff">ON AIR</span></div>
   <div style="position:relative;padding:22px 26px;width:100%" class="row sb"><div><div class="xs" style="font-weight:800;letter-spacing:.08em;opacity:.9">FEATURED LIVE SHOW</div><div style="font-size:34px;font-weight:800;line-height:40px">Community voices</div><div style="font-style:italic;opacity:.9">Real people. Real conversations. Stronger communities.</div></div>
   <div class="row gap12"><span class="xs" style="background:rgba(255,255,255,.18);padding:6px 12px;border-radius:6px">${ic('faHeadphones', 12)} 1,284 listening</span><span class="btn blue">${ic('faPlay', 12)} Listen live</span></div></div>
  </div>
  <div class="grid" style="grid-template-columns:repeat(3,1fr);margin-top:20px">
   ${liveCard(1, 'Morning Rise Africa', 'with Amara Okoye', 'Talk', '642')}${liveCard(3, 'The People’s Hour', 'with Kwame Mensah', 'Community', '418')}${liveCard(4, 'Sankofa Sounds', 'with DJ Zuri', 'Music', '1,102')}
  </div>
  <div class="card" style="margin-top:20px"><div class="row sb" style="margin-bottom:6px"><h2>Upcoming shows</h2><span class="sm" style="color:var(--brand);font-weight:700">View full schedule →</span></div>
   ${upRow('26', 'Nov', 'Youth Voices Roundtable', 'Hosted by Nia Adebayo', 'Wed · 6:00 pm', 'Talk', true)}
   ${upRow('27', 'Nov', 'Pan-African Business Hour', 'Hosted by Tunde Bakare', 'Thu · 8:30 am', 'News')}
   ${upRow('28', 'Nov', 'Friday Night Highlife', 'Hosted by DJ Zuri', 'Fri · 9:00 pm', 'Music', true)}
   ${upRow('30', 'Nov', 'Faith & Community', 'Hosted by Pastor Joy', 'Sun · 10:00 am', 'Faith')}
  </div>
 </div>
 <div class="grid" style="align-content:start;gap:20px">
  <div class="card"><div class="row gap8" style="margin-bottom:14px">${ic('faClock', 18, '#1d5fe0')}<h2>Today’s schedule</h2></div>
   ${[['Now', 'Community voices', 1], ['2:00 pm', 'Morning Rise Africa (replay)', 0], ['4:00 pm', 'The People’s Hour', 0], ['6:00 pm', 'Youth Voices Roundtable', 0], ['9:00 pm', 'Sankofa Sounds', 0]].map(([t, n, on]) => `<div class="row gap12" style="padding:9px 0;border-top:1px solid var(--line)"><span class="sm" style="width:58px;font-weight:700;color:${on ? 'var(--live)' : 'var(--muted)'}">${t}</span><span class="grow sm" style="font-weight:${on ? 700 : 400}">${n}</span>${on ? '<span class="live"><i></i>LIVE</span>' : ''}</div>`).join('')}
  </div>
  <div class="card"><div class="row gap8" style="margin-bottom:6px">${ic('faBell', 18, '#1d5fe0')}<h2>Your reminders</h2></div><p class="sm muted" style="margin-bottom:12px">We’ll notify you before these shows start.</p>
   ${[['Youth Voices Roundtable', 'Wed · 6:00 pm'], ['Friday Night Highlife', 'Fri · 9:00 pm']].map(([a, b]) => `<div class="row gap12" style="padding:10px 0;border-top:1px solid var(--line)"><div class="icobox">${ic('faBell', 15)}</div><div class="grow"><div class="sm" style="font-weight:700">${a}</div><div class="xs muted">${b}</div></div>${ic('faXmark', 14, '#9aa4b6')}</div>`).join('')}
  </div>
  <div class="card" style="border-top:4px solid var(--gold)"><div class="row gap8" style="margin-bottom:6px">${ic('faCrown', 20, '#e6b800')}<h2>Never miss a show</h2></div><p class="sm muted" style="margin-bottom:14px">Members get show reminders, member chat and saved replays.</p><div class="btn gold" style="width:100%">Join membership</div></div>
 </div>
</div>${footer}`)

// ───────────── 2. MY CHANNELS ─────────────
const stat = (i, n, l, c = '#1d5fe0') => `<div class="card stat"><div class="icobox" style="width:46px;height:46px;background:#eef3fd;color:${c}">${ic(i, 20)}</div><div><b>${n}</b><span class="xs muted">${l}</span></div></div>`
const chan = (i, name, cat, desc, followers, shows, live) => `<div class="card" style="padding:0;overflow:hidden">
<div class="cover" style="height:96px;border-radius:0;background:${covers[i]}">${ic('faTowerBroadcast', 38, 'rgba(255,255,255,.9)')}${live ? '<span class="live" style="position:absolute;left:12px;top:12px"><i></i>LIVE · 1h 12m</span>' : '<span class="xs" style="position:absolute;left:12px;top:12px;background:rgba(0,0,0,.3);padding:3px 8px;border-radius:5px;font-weight:700">OFFLINE</span>'}</div>
<div style="padding:16px 18px 18px"><h3>${name}</h3><p class="sm muted">${cat}</p><p class="sm" style="margin:10px 0 12px;min-height:38px">${desc}</p>
<div class="row gap16 xs muted" style="margin-bottom:14px"><span class="row" style="gap:5px">${ic('faUserGroup', 12)} ${followers} followers</span><span class="row" style="gap:5px">${ic('faMicrophone', 12)} ${shows} shows</span></div>
<div class="row gap8"><span class="btn ${live ? 'red' : 'blue'} grow">${live ? ic('faStop', 12) + ' End broadcast' : ic('faPlay', 12) + ' Go live'}</span><span class="btn" title="Edit">${ic('faPen', 13)}</span><span class="btn danger">${ic('faTrash', 13)}</span></div></div></div>`

const myChannels = shell('My channels', `
<div class="row sb" style="margin-bottom:20px"><div><h1>My channels</h1><p class="muted" style="margin-top:2px">Create, manage and broadcast from your own radio channels.</p></div><span class="btn gold">${ic('faPlus', 14)} Create channel</span></div>
<div class="grid" style="grid-template-columns:repeat(4,1fr);margin-bottom:22px">${stat('faRadio', '3', 'Channels')}${stat('faHeadphones', '2,840', 'Total listeners', '#0f9d74')}${stat('faClock', '36 h', 'Time on air', '#e6a800')}${stat('faUserGroup', '1,126', 'Followers', '#7c3aed')}</div>
<div class="grid" style="grid-template-columns:1fr 1fr 380px">
 <div style="grid-column:1/3"><div class="grid" style="grid-template-columns:1fr 1fr">
  ${chan(0, 'The People’s Hour', 'Community · English', 'Open conversations with the people shaping our neighbourhoods.', '642', '28', true)}
  ${chan(3, 'Sankofa Sounds', 'Music · Multilingual', 'Highlife, Afrobeat and soul — the sound of the continent.', '318', '14', false)}
  ${chan(4, 'Youth Voices', 'Talk · English', 'Young Africans on work, culture and the future.', '166', '7', false)}
  <div class="card" style="border:2px dashed #b9c6de;background:#fafcff;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:10px;min-height:330px"><div class="icobox" style="width:56px;height:56px;border-radius:50%">${ic('faPlus', 22)}</div><h3>Create a new channel</h3><p class="sm muted" style="max-width:240px">Start your own channel and share your voice with the Biko Radio community.</p><span class="btn gold">Create channel</span></div>
 </div></div>
 <div class="grid" style="align-content:start;gap:20px">
  <div class="card"><div class="row gap8" style="margin-bottom:4px">${ic('faGear', 18, '#1d5fe0')}<h2>Broadcaster tools</h2></div><p class="sm muted" style="margin-bottom:14px">Everything you need to go live.</p>
   <div class="grid" style="gap:10px">
   ${[['Open studio', 'Enter your broadcast studio', 'faHeadphones', 1], ['Test microphone', 'Check your audio setup', 'faMicrophone', 0], ['Schedule show', 'Plan for a future date', 'faCalendarDays', 0], ['Go live', 'Start broadcasting now', 'faTowerBroadcast', 1]].map(([a, b, i, on]) => `<div class="row gap12" style="padding:12px 14px;border-radius:6px;${on ? 'background:linear-gradient(90deg,#14b0ff,#0a63e6);color:#fff' : 'border:1px solid var(--line)'}">${ic(i, 20)}<div><div style="font-weight:700">${a}</div><div class="xs" style="opacity:.85">${b}</div></div></div>`).join('')}</div></div>
  <div class="card"><div class="row sb" style="margin-bottom:10px"><h2>Live chat</h2><span class="live"><i></i>The People’s Hour</span></div>
   ${[['Amina', '10:56 am', 'Great topic today!'], ['Kofi', '10:57 am', 'Can you take my call?'], ['You', '10:58 am', 'Yes — joining the queue next']].map(([a, t, m]) => `<div style="padding:7px 0"><b class="sm" style="color:var(--brand)">${a}</b> <span class="xs muted">${t}</span><div class="sm">${m}</div></div>`).join('')}
   <div class="row gap8" style="margin-top:8px"><div class="input grow">Say something…</div><span class="btn blue">Send</span></div></div>
 </div>
</div>${footer}`)

// ───────────── 3. REPLAYS ─────────────
const replay = (i, title, show, date, dur, plays, saved) => `<div class="card" style="padding:0;overflow:hidden">
<div class="cover" style="height:130px;border-radius:0;background:${covers[i]}"><div style="width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center">${ic('faPlay', 18, '#1d5fe0')}</div>
<span class="xs" style="position:absolute;right:10px;bottom:10px;background:rgba(0,0,0,.6);padding:2px 7px;border-radius:4px;font-weight:700">${dur}</span></div>
<div style="padding:14px 16px 16px"><div class="row sb" style="align-items:flex-start;gap:10px"><h3 style="font-size:15px;line-height:20px">${title}</h3>${ic('faBookmark', 16, saved ? '#1d5fe0' : '#9aa4b6', saved ? solid : reg)}</div>
<p class="sm muted" style="margin:3px 0 10px">${show}</p><div class="row sb xs muted"><span>${date}</span><span class="row" style="gap:5px">${ic('faHeadphones', 11)} ${plays}</span></div></div></div>`
// regular bookmark exists in free-regular
const replays = shell('Replays', `
<div class="row sb" style="margin-bottom:16px"><div><h1>Replays</h1><p class="muted" style="margin-top:2px">Missed a show? Catch up on past broadcasts any time.</p></div>
<div class="row gap12"><div class="input" style="width:300px">${ic('faMagnifyingGlass', 15)} Search replays…</div><div class="input" style="width:170px;color:var(--ink);justify-content:space-between;font-weight:700">Newest first ${ic('faChevronDown', 12)}</div></div></div>
<div class="row gap8" style="margin-bottom:20px"><span class="chip on">All</span><span class="chip">Talk</span><span class="chip">Music</span><span class="chip">News</span><span class="chip">Community</span><span class="chip">Saved</span></div>
<div class="grid" style="grid-template-columns:1fr 380px;margin-bottom:22px">
 <div class="card" style="padding:0;overflow:hidden"><div class="cover" style="height:320px;border-radius:0;background:#14284b url(${hero}) center/cover;align-items:flex-end;justify-content:flex-start"><div style="position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,20,50,.9),rgba(10,20,50,.15))"></div>
  <div style="position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);width:76px;height:76px;border-radius:50%;background:rgba(255,255,255,.95);display:flex;align-items:center;justify-content:center">${ic('faPlay', 28, '#1d5fe0')}</div>
  <span class="tag" style="position:absolute;left:18px;top:16px;background:var(--gold);color:var(--ink)">REPLAY · LATEST</span>
  <div style="position:relative;padding:22px 26px"><div style="font-size:30px;font-weight:800">Community voices — Ep. 42</div><div style="opacity:.9">Real people. Real conversations. · Mon 23 Nov · 1h 24m</div></div></div>
  <div style="padding:16px 22px" class="row gap16"><span class="sm" style="font-weight:700">24:18</span><div class="bar grow"><i style="width:29%"></i></div><span class="sm muted">1:24:00</span>${ic('faVolumeHigh', 18, '#5b6577')}<span class="btn sm">${ic('faShareNodes', 13)} Share</span><span class="btn sm">${icr('faBookmark', 13)} Save</span></div></div>
 <div class="card"><div class="row gap8" style="margin-bottom:6px">${ic('faClockRotateLeft', 18, '#1d5fe0')}<h2>Continue listening</h2></div>
  ${[['Morning Rise Africa', 'Ep. 118 · 41 min left', 62, 1], ['Youth Voices Roundtable', 'Ep. 9 · 12 min left', 85, 4], ['Sankofa Sounds', 'Ep. 31 · 58 min left', 18, 3]].map(([a, b, p, c]) => `<div class="row gap12" style="padding:12px 0;border-top:1px solid var(--line)"><div class="cover" style="width:52px;height:52px;flex:none;background:${covers[c]}">${ic('faPlay', 14)}</div><div class="grow"><div class="sm" style="font-weight:700">${a}</div><div class="xs muted" style="margin-bottom:6px">${b}</div><div class="bar"><i style="width:${p}%"></i></div></div></div>`).join('')}
 </div>
</div>
<div class="row sb" style="margin-bottom:12px"><h2>All replays</h2><span class="sm muted">128 episodes</span></div>
<div class="grid" style="grid-template-columns:repeat(4,1fr)">
 ${replay(1, 'Morning Rise Africa — Ep. 118', 'Amara Okoye', 'Sun 22 Nov', '58:12', '2.1k', true)}${replay(3, 'The People’s Hour — Land & Housing', 'Kwame Mensah', 'Sat 21 Nov', '1:02:40', '1.4k', false)}${replay(4, 'Sankofa Sounds — Highlife Classics', 'DJ Zuri', 'Fri 20 Nov', '1:30:05', '3.8k', true)}${replay(2, 'Youth Voices Roundtable', 'Nia Adebayo', 'Thu 19 Nov', '47:30', '960', false)}
 ${replay(0, 'Pan-African Business Hour', 'Tunde Bakare', 'Wed 18 Nov', '54:21', '1.1k', false)}${replay(5, 'Faith & Community', 'Pastor Joy', 'Sun 15 Nov', '1:10:00', '780', false)}${replay(1, 'Morning Rise Africa — Ep. 117', 'Amara Okoye', 'Sat 14 Nov', '56:48', '1.9k', false)}${replay(3, 'The People’s Hour — Local Elections', 'Kwame Mensah', 'Fri 13 Nov', '1:05:12', '2.6k', true)}
</div>
<div style="text-align:center;margin-top:22px"><span class="btn" style="padding:10px 28px">Load more replays</span></div>${footer}`)

// ───────────── 4. MEMBERSHIP ─────────────
const perk = (i, t, d) => `<div class="row gap12" style="align-items:flex-start"><div class="icobox" style="width:44px;height:44px">${ic(i, 18)}</div><div><div style="font-weight:700">${t}</div><div class="sm muted">${d}</div></div></div>`
const plan = (name, price, sub, feats, cta, kind) => `<div class="card" style="padding:26px;${kind === 'pop' ? 'border:2px solid var(--gold);box-shadow:0 8px 24px -8px rgba(230,192,0,.45);position:relative' : ''}">
${kind === 'pop' ? '<span class="tag" style="position:absolute;right:18px;top:-12px;background:var(--gold);color:var(--ink);padding:5px 12px">MOST POPULAR</span>' : ''}
<h3>${name}</h3><p class="sm muted" style="margin-bottom:14px">${sub}</p><div style="font-size:38px;font-weight:800;line-height:42px">${price}<span class="sm muted" style="font-weight:400"> /month</span></div><hr style="margin:18px 0">
<div class="grid" style="gap:11px">${feats.map((f) => `<div class="row gap12 sm">${ic('faCheck', 14, '#0f9d74')} ${f}</div>`).join('')}</div>
<div class="btn ${kind === 'pop' ? 'gold' : kind === 'free' ? '' : 'blue'}" style="width:100%;margin-top:22px;padding:12px">${cta}</div></div>`
const membership = shell('Membership', `
<div class="card" style="border-top:5px solid var(--gold);display:flex;align-items:center;justify-content:space-between;padding:30px 34px;margin-bottom:22px;background:linear-gradient(90deg,#fff,#f4f8ff)">
 <div><div class="row gap12" style="margin-bottom:8px">${ic('faCrown', 30, '#e6b800')}<h1 style="font-size:32px">Become a member</h1></div><p class="muted" style="font-size:16px;max-width:620px">Support independent voices and help keep Biko Radio on air — and unlock extras made for our most loyal listeners.</p></div>
 <div class="row gap16"><div style="text-align:center"><b style="font-size:26px;display:block">4,200+</b><span class="xs muted">members</span></div><div style="text-align:center;padding:0 12px"><b style="font-size:26px;display:block">38</b><span class="xs muted">channels funded</span></div><span class="btn gold" style="padding:14px 26px;font-size:15px">Join membership</span></div></div>
<div class="grid" style="grid-template-columns:1fr 1fr 1fr 360px;align-items:start;margin-bottom:22px">
 ${plan('Listener', '$0', 'Free for everyone', ['Listen live to all shows', 'Join the live chat', 'Call-in queue access', 'Browse replays'], 'Current plan', 'free')}
 ${plan('Member', '$5', 'For regular listeners', ['Everything in Listener', 'Member-only chat room', 'Show reminders', 'Saved replays & downloads', 'Supporter badge'], 'Join as Member', 'pop')}
 ${plan('Champion', '$12', 'Power the community', ['Everything in Member', 'Priority call-in queue', 'Ad-free listening', 'Vote on new shows', 'Name on supporters wall'], 'Join as Champion', 'blue')}
 <div class="grid" style="gap:20px"><div class="card"><div class="row gap8" style="margin-bottom:12px">${ic('faIdBadge', 18, '#1d5fe0')}<h2>Your membership</h2></div><div class="row gap12" style="margin-bottom:14px"><div class="icobox" style="width:46px;height:46px;border-radius:50%">${ic('faUser', 18)}</div><div><div style="font-weight:700">Not a member yet</div><div class="xs muted">Listener plan · Free</div></div></div><div class="btn gold" style="width:100%">Join membership</div><p class="xs muted" style="margin-top:10px;text-align:center">Cancel any time. No hidden fees.</p></div>
 <div class="card"><div class="row gap8" style="margin-bottom:8px">${ic('faHeart', 18, '#e5322d')}<h2>Where it goes</h2></div>
  ${[['Equipment & studios', 45], ['Host & producer support', 35], ['Community programmes', 20]].map(([a, p]) => `<div style="margin:10px 0"><div class="row sb xs" style="margin-bottom:4px"><span>${a}</span><b>${p}%</b></div><div class="bar"><i style="width:${p}%"></i></div></div>`).join('')}</div></div>
</div>
<div class="grid" style="grid-template-columns:1fr 360px">
 <div class="card"><h2 style="margin-bottom:18px">What members get</h2><div class="grid" style="grid-template-columns:1fr 1fr 1fr;gap:24px">
  ${perk('faCommentDots', 'Member chat', 'A private room with hosts and fellow members.')}${perk('faBell', 'Show reminders', 'Get notified before your favourite shows start.')}${perk('faBookmark', 'Saved replays', 'Keep a personal library of episodes to revisit.')}
  ${perk('faPhone', 'Priority call-in', 'Skip ahead in the queue to join the conversation.')}${perk('faBan', 'Ad-free listening', 'Uninterrupted shows, supported by you.')}${perk('faStar', 'Supporter badge', 'Stand out in chat and on the supporters wall.')}</div></div>
 <div class="card"><h2 style="margin-bottom:8px">Questions</h2>
  ${['Can I cancel any time?', 'How do I pay?', 'Can I gift a membership?', 'Where does my money go?'].map((q) => `<div class="row sb" style="padding:13px 0;border-top:1px solid var(--line);font-weight:700" ><span class="sm">${q}</span>${ic('faChevronDown', 12, '#5b6577')}</div>`).join('')}</div>
</div>${footer}`)

const pages = { '1-live-shows': [liveShows, 1180], '2-my-channels': [myChannels, 1100], '3-replays': [replays, 1360], '4-membership': [membership, 1130] }
for (const [name, [html]] of Object.entries(pages)) writeFileSync(path.join(here, name + '.html'), html)
console.log(JSON.stringify(Object.fromEntries(Object.entries(pages).map(([k, v]) => [k, v[1]]))))
