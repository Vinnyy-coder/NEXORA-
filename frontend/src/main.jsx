import React, {useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import {Landing} from './pages/Landing'
import {Assistant} from './pages/Assistant'
import {Admin} from './pages/Admin'
import {Academy} from './pages/Academy'
import './style.css'
import './academy.css'

const Page = /^\/academy(?:\/|$)/.test(location.pathname) ? Academy : {'/assistant': Assistant, '/admin': Admin}[location.pathname] || Landing
const startup = document.getElementById('startup')

function App() {
  useEffect(() => {
    startup.hidden = true
    const url = new URL(location.href)
    if (url.searchParams.has('_nexora_retry')) {
      url.searchParams.delete('_nexora_retry')
      history.replaceState(history.state, '', url)
    }
  }, [])

  return <Page />
}

createRoot(document.getElementById('root'), {
  onUncaughtError(error) {
    console.error(error)
    document.getElementById('startup-status').textContent = 'Nexora couldn’t start. Try opening the page again.'
    document.getElementById('startup-retry').hidden = false
    startup.hidden = false
  },
}).render(<App />)
