import { useEffect, useState } from 'react'
import { faBookmark, faCirclePlay } from '@fortawesome/free-regular-svg-icons'
import { faBell, faHouse, faRadio, faUsers } from '@fortawesome/free-solid-svg-icons'
import { BikoLogo, LumumbaLogo, SankaraLogo } from '../ui/BrandLogos'
import { HomeIcon, MicStandIcon, ProfileIcon, ReplayIcon, SearchIcon, WavesIcon } from '../ui/ConceptIcons'
import Icon from '../ui/Icon'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useUnread, useUpcoming } from '../../services/notices'
import { formatDayMonth, formatTime } from '../../utils/format'
import { LUMUMBA_URL, PLATFORM_NAME, SANKARA_URL, backToPlatformUrl, platformHomeUrl } from '../../services/auth'
import { usePlatformUser } from '../../services/platformUser'
import { useCountryLogo } from '../../hooks/useCountryLogo'
import LiveNotices from '../live/LiveNotices'
import NowPlayingBar from '../player/NowPlayingBar'
import { usePlayer } from '../player/playerContext'
import FooterNotice from './FooterNotice'
import { useReminderAlerts } from '../../hooks/useReminderAlerts'
import { useZone } from '../../utils/zone'

const nav = [
  { to: '/', label: 'Discover', icon: faHouse },
  { to: '/live', label: 'Live shows', icon: null },
  { to: '/channels', label: 'My channels', icon: faRadio },
  { to: '/replays', label: 'Replays', icon: faCirclePlay },
  { to: '/watch-later', label: 'Watch later', icon: faBookmark },
  { to: '/membership', label: 'Memberships', icon: faUsers },
]

const tabs = [
  { to: '/', label: 'Home', icon: HomeIcon },
  { to: '/channels', label: 'Channels', icon: WavesIcon },
  { to: '/replays', label: 'Replays', icon: ReplayIcon },
  { to: '/membership', label: 'Profile', icon: ProfileIcon },
]

/** Who is listening. Sign-in lives on the main platform (Sumduma), so there is no login or sign-up here. */
function AccountMenu() {
  const user = usePlatformUser()
  // their photo when they have one (and it loads), otherwise their initial
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null)
  const photo = user.image && user.image !== brokenPhoto ? user.image : null
  return (
    <div className="flex items-center gap-2.5" title={`Signed in through ${PLATFORM_NAME}`}>
      {photo ? (
        <img src={photo} alt="" aria-hidden="true" onError={() => setBrokenPhoto(photo)} className="size-8 rounded-full object-cover" />
      ) : (
        <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-brand text-xs font-extrabold text-white">{user.name.charAt(0).toUpperCase()}</span>
      )}
      <span className="hidden text-sm font-bold text-navy sm:block">{user.name}</span>
    </div>
  )
}

/** A small count of the notifications you have not seen. */
function UnreadMark({ count }: { count: number }) {
  if (count <= 0) return null
  return <span aria-label={`${count} new`} className="grid min-w-5 place-items-center rounded-full bg-live px-1.5 text-[11px] font-extrabold leading-5 text-white">{count > 9 ? '9+' : count}</span>
}

/**
 * Side menu: the next shows you asked to be reminded of. "View all" opens every reminder and your notifications
 * (a channel you follow scheduled a show or is live).
 */
function SidebarReminders() {
  const reminded = useUpcoming()?.filter((s) => s.reminded) ?? null
  const unread = useUnread()
  return (
    <section aria-labelledby="side-reminders" className="border-t border-line px-1 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="side-reminders" className="flex items-center gap-2 text-sm font-bold">
          <Icon icon={faBell} size={14} className="text-brand" /> Reminders <UnreadMark count={unread} />
        </h2>
        <Link to="/notifications" className="rounded text-xs font-bold text-brand hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">View all</Link>
      </div>
      {reminded === null ? null : reminded.length === 0 ? (
        <p className="mt-1.5 text-xs text-muted">{unread > 0 ? 'You have new notifications.' : 'Press “Remind me” on an upcoming show.'}</p>
      ) : (
        <ul className="mt-1.5 space-y-1.5">
          {reminded.slice(0, 3).map((s) => (
            <li key={s.id} className="min-w-0">
              <Link to="/notifications" className="block rounded px-1 py-0.5 hover:bg-surface">
                <span className="block truncate text-[13px] font-bold">{s.title}</span>
                <span className="block text-[11px] text-muted">{formatDayMonth(s.startsAt)} · {formatTime(s.startsAt)}</span>
              </Link>
            </li>
          ))}
          {reminded.length > 3 && <li className="px-1 text-[11px] text-muted">+{reminded.length - 3} more</li>}
        </ul>
      )}
    </section>
  )
}

/** The phone search bar: it opens Discover with what you typed, which lists the live shows and recordings that match. */
function PhoneSearch() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  return (
    <form role="search" className="bg-navy px-3 py-2.5 lg:hidden" onSubmit={(e) => { e.preventDefault(); navigate(text.trim() ? `/?q=${encodeURIComponent(text.trim())}` : '/') }}>
      <label className="flex items-center gap-3 rounded-xl border border-search-border bg-white px-3 py-2.5 text-base text-faint">
        <SearchIcon size={22} className="text-subtle" />
        <input type="search" enterKeyHint="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="Search shows and channels" aria-label="Search shows and channels" className="min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-subtle" />
      </label>
    </form>
  )
}

/** Phones have no side menu: a bell in the header opens the same page. */
function HeaderBell() {
  const unread = useUnread()
  return (
    <Link to="/notifications" aria-label={unread > 0 ? `Reminders and notifications, ${unread} new` : 'Reminders and notifications'} className="relative grid size-9 place-items-center rounded-full text-white hover:bg-white/10 lg:hidden">
      <Icon icon={faBell} size={18} />
      {unread > 0 && <span aria-hidden="true" className="absolute right-1 top-1 size-2.5 rounded-full bg-live ring-2 ring-header-blue" />}
    </Link>
  )
}

function Sidebar({ country }: { country: ReturnType<typeof useCountryLogo> }) {
  return (
    <nav className="flex min-h-full flex-col gap-2.5 p-3 max-[780px]:gap-1.5" aria-label="Main">
      {nav.map(({ to, label, icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-md px-4 py-3.5 text-base [@media(max-height:880px)]:py-2.5 [@media(max-height:780px)]:py-2 font-semibold transition ${isActive ? 'btn-blue' : 'text-ink hover:bg-surface'}`
          }
        >
          {icon ? <Icon icon={icon} size={18} /> : <MicStandIcon size={20} />} {label}
        </NavLink>
      ))}
      <SidebarReminders />
      <div className="mt-1 space-y-1 border-t border-line pt-3 text-sm font-bold">
        <a href={LUMUMBA_URL} aria-label="Lumumba" className="flex items-center rounded-md px-1 hover:bg-surface"><LumumbaLogo /></a>
        <a href={SANKARA_URL} aria-label="Sankara Television" className="flex items-center rounded-md px-1 hover:bg-surface"><SankaraLogo /></a>
        {/* the main site: the visitor's country logo, or its name while the logo is not known */}
        {!country && <a href={platformHomeUrl()} target="_blank" rel="noopener" className="flex h-11 w-fit items-center rounded-lg bg-navy px-4 text-base font-extrabold text-white hover:opacity-90">{PLATFORM_NAME}</a>}
        {country && (
          <a href={platformHomeUrl()} target="_blank" rel="noopener" title={country.name} className="flex items-center px-1 pt-1">
            {/* navy box behind the logo, as on Lumumba */}
            <img src={country.src} alt={country.name} className="box-border h-[58px] w-auto max-w-full rounded-lg bg-navy object-contain px-3 py-[9px] [@media(max-height:780px)]:h-11 [@media(max-height:780px)]:py-1.5" />
          </a>
        )}
      </div>
      <div className="relative mt-auto hidden px-3 pb-2 pt-[64px] lg:block [@media(max-height:880px)]:pt-[40px] [@media(max-height:780px)]:pt-[24px] [@media(max-height:680px)]:lg:hidden">
        <img
          src="/images/africa-map.svg"
          alt=""
          aria-hidden="true"
          onError={(e) => (e.currentTarget.style.display = 'none')}
          className="pointer-events-none absolute left-3 top-0 w-40 select-none [@media(max-height:880px)]:w-32 [@media(max-height:780px)]:w-24"
        />
        <div className="relative pl-12">
          <p className="text-sm font-bold uppercase leading-6 tracking-[0.18em] text-slate">
            Radio<br />People<br />Community<br />Change
          </p>
          <div className="mt-2 h-0.5 w-9 bg-gold" />
        </div>
        <p className="relative mt-3 text-sm font-bold italic leading-5 text-ink">“Different voices.<br />A stronger tomorrow.”</p>
        <p className="relative mt-2 text-sm font-bold text-muted">Biko Radio</p>
      </div>
    </nav>
  )
}

export default function AppLayout() {
  useZone() // times follow the flag: draw again when it is switched
  const { pathname } = useLocation()
  const { track } = usePlayer()
  const country = useCountryLogo()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname]) // opening another page starts at the top
  const isDiscover = pathname === '/home' // the old dashboard draws its own edge-to-edge layout
  useReminderAlerts()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 flex h-14 shrink-0 items-center justify-between border-b border-transparent bg-header-blue lg:border-line px-4 lg:h-[76px] lg:bg-white">
        <BikoLogo className="h-11 lg:h-[72px]" />
        <div className="flex items-center gap-4">
          <HeaderBell />
          <AccountMenu />
          <a href={backToPlatformUrl()} className="hidden text-base font-medium text-navy hover:underline lg:block">Back to {PLATFORM_NAME}</a>
        </div>
      </header>

      {/* Mobile search bar (the sidebar and header search are desktop-only). */}
      {isDiscover && <PhoneSearch />}

      <div className="flex flex-1">
        <aside className="hidden w-56 shrink-0 self-start overflow-y-auto overflow-x-hidden border-r border-line bg-white lg:sticky lg:top-[76px] lg:block lg:h-[calc(100vh-76px)] [scrollbar-width:thin]"><Sidebar country={country} /></aside>
        <main className={`flex min-w-0 flex-1 flex-col lg:p-6 lg:pb-6 ${isDiscover ? 'bg-white pb-20 lg:bg-transparent' : 'p-4 pb-24'}`}>
          <div className="flex-1"><Outlet /></div>
          {/* Discover draws its own copy inside its fit-to-screen grid; every other page gets it here. */}
          {!isDiscover && <FooterNotice className="mt-5" />}
          {track && pathname !== track.to && <div aria-hidden="true" className="h-20 shrink-0 lg:h-16" />}
        </main>
      </div>

      <NowPlayingBar />
      <LiveNotices />

      {/* Mobile bottom tab bar. */}
      <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-50 flex items-center border-t border-white/10 bg-navy px-2 pb-2 pt-2 lg:hidden">
        {/* the visitor's country logo sits first, as on Lumumba's phone menu */}
        {country && (
          <a href={platformHomeUrl()} target="_blank" rel="noopener" title={country.name} className="flex w-24 shrink-0 items-center justify-center">
            <img src={country.src} alt={country.name} className="h-10 max-w-full object-contain" />
          </a>
        )}
        {tabs.map(({ to, label, icon: TabIcon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => `flex min-w-0 flex-1 flex-col items-center gap-1 py-1 text-xs font-medium ${isActive ? 'text-gold' : 'text-white'}`}>
            <TabIcon size={26} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
