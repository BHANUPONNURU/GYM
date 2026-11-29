import { Suspense } from 'react'
import { BrowserRouter, useRoutes } from 'react-router-dom'
import { AppProvider } from '../context/AppContext'
import { AuthProvider } from '../features/auth/AuthContext'
import { routes } from './routes'
import './app.css'
import '../App.css'

function RouteView() { return useRoutes(routes) }
export default function App() {
  return <BrowserRouter><AuthProvider><AppProvider><Suspense fallback={<div className="app-loading">Loading PulseFit…</div>}><RouteView /></Suspense></AppProvider></AuthProvider></BrowserRouter>
}
