import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { PlatformUserProvider } from './components/auth/PlatformUserProvider'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <PlatformUserProvider>
        <App />
      </PlatformUserProvider>
    </BrowserRouter>
  </StrictMode>,
)
