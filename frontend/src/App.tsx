import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/Toast'
import Discover from './pages/Discover'
import LiveShows from './pages/LiveShows'
import Membership from './pages/Membership'
import MyChannels from './pages/MyChannels'
import NotFound from './pages/NotFound'
import Replays from './pages/Replays'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<Discover />} />
          <Route path="live" element={<LiveShows />} />
          <Route path="channels" element={<MyChannels />} />
          <Route path="replays" element={<Replays />} />
          <Route path="membership" element={<Membership />} />
          {/* old paths keep working */}
          <Route path="live-shows" element={<Navigate to="/live" replace />} />
          <Route path="my-channels" element={<Navigate to="/channels" replace />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </ToastProvider>
  )
}
