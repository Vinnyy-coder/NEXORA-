import React from 'react'
import {createRoot} from 'react-dom/client'
import {Landing} from './pages/Landing'
import {Assistant} from './pages/Assistant'
import {Admin} from './pages/Admin'
import {Academy} from './pages/Academy'
import './style.css'
import './academy.css'

const Page = /^\/academy(?:\/|$)/.test(location.pathname) ? Academy : {'/assistant': Assistant, '/admin': Admin}[location.pathname] || Landing
createRoot(document.querySelector('#root')).render(<Page />)
