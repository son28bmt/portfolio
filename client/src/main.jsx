import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './styles/global.css'
import App from './App.jsx'
import ToastViewport from '../../shared/notifications/ToastViewport.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HelmetProvider>
      <App />
      <ToastViewport />
    </HelmetProvider>
  </StrictMode>,
)
