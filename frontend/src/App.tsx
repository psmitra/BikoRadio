import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/layout/AppLayout'
import { ToastProvider } from './components/ui/Toast'
import Discover from './pages/Discover'
import Home from './pages/Home'
import Listen from './pages/Listen'
import LiveShows from './pages/LiveShows'
import Membership from './pages/Membership'
import MyChannels from './pages/MyChannels'
import NotFound from './pages/NotFound'
import Replays from './pages/Replays'
import Studio from './pages/Studio'
import ForgotPassword from './pages/auth/ForgotPassword'
import Login from './pages/auth/Login'
import ResetPassword from './pages/auth/ResetPassword'
import Signup from './pages/auth/Signup'

export default function App() {
  return (
    <ToastProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="signup" element={<Signup />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />
        <Route element={<AppLayout />}>
          <Route index element={<Discover />} />
          <Route path="listen/:kind/:id" element={<Listen />} />
          <Route path="home" element={<Home />} />
          <Route path="live" element={<LiveShows />} />
          <Route path="channels" element={<MyChannels />} />
          <Route path="replays" element={<Replays />} />
          <Route path="studio" element={<Studio />} />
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
