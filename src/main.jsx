import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { afterLoad, loadFirebase } from './afterLoad.js'
import { initClarity } from './clarity.js'
import { startSiteEvents } from './siteEvents.js'
import { startVisitTracking } from './visitTracker.js'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

initClarity()
startVisitTracking()
startSiteEvents()

// Always fetched once the page is idle, so the contact form is ready before anyone sends it.
afterLoad.then(loadFirebase).catch(() => {})
