import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import './index.css'
import { SocketProvider } from './context/SocketProvider.tsx'


const queryClient = new QueryClient()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SocketProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
      </SocketProvider>
    </QueryClientProvider>
  </StrictMode>,
)
