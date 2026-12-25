import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { PlayerProvider } from './components/player/PlayerProvider'
import { ToastProvider } from './components/ui/Toast'
import Channel from './pages/Channel'
import Discover from './pages/Discover'
import Home from './pages/Home'
import Host from './pages/Host'
import Listen from './pages/Listen'
import LiveShows from './pages/LiveShows'
import Membership from './pages/Membership'
import MyChannels from './pages/MyChannels'
import NotFound from './pages/NotFound'
import Notifications from './pages/Notifications'
import Replays from './pages/Replays'
import WatchLater from './pages/WatchLater'
import Schedule from './pages/Schedule'
import SignIn from './pages/SignIn'
import Studio from './pages/Studio'

export default function App() {
  return (
    <ToastProvider>
      <PlayerProvider>
      <Routes>
        {/* the backend sends the browser here when signing in needs another go */}
        <Route path="login" element={<SignIn />} />
        <Route element={<AppLayout />}>
          <Route index element={<Discover />} />
          <Route path="listen/:kind/:id" element={<Listen />} />
          <Route path="channel/:id" element={<Channel />} />
          <Route path="host/:id" element={<Host />} />
          <Route path="home" element={<Home />} />
          <Route path="live" element={<LiveShows />} />
          <Route path="schedule" element={<Schedule />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="channels" element={<MyChannels />} />
          <Route path="replays" element={<Replays />} />
          <Route path="watch-later" element={<WatchLater />} />
          <Route path="studio" element={<Studio />} />
          <Route path="membership" element={<Membership />} />
          {/* old paths keep working */}
          <Route path="live-shows" element={<Navigate to="/live" replace />} />
          <Route path="my-channels" element={<Navigate to="/channels" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </PlayerProvider>
    </ToastProvider>
  )
}
