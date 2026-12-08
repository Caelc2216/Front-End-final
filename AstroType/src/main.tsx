import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import './index.css'
import { SocketProvider } from './context/SocketProvider.tsx'
import { PlayerProvider } from './context/PlayerProvider.tsx'
import { GoogleOAuthProvider } from '@react-oauth/google'


const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}>
        <PlayerProvider>
          <SocketProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </SocketProvider>
        </PlayerProvider>
      </GoogleOAuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
