import { useEffect, useState } from 'react'
import { Dumbbell, Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'

const links = [['home', 'Home'], ['features', 'Features'], ['plans', 'Plans'], ['facilities', 'Facilities'], ['about', 'About'], ['contact', 'Contact']]
export default function WelcomeNav({ activeSection, authenticated }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 40)
    handleScroll()
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  const destination = authenticated ? '/dashboard' : '/login'
  return <header className={`wl-nav ${open ? 'is-open' : ''} ${scrolled ? 'is-scrolled' : ''}`}><div className="wl-nav-inner"><a href="#home" className="wl-logo" onClick={() => setOpen(false)}><span className="wl-logo-mark"><Dumbbell size={18} /></span><strong>PULSE<span>FIT</span></strong></a><nav className="wl-nav-links" aria-label="Main navigation">{links.map(([id, label]) => <a key={id} className={activeSection === id ? 'is-active' : ''} href={`#${id}`} onClick={() => setOpen(false)}>{label}</a>)}</nav><div className="wl-nav-actions"><Link to={destination} className="wl-nav-signin" onClick={() => setOpen(false)}>{authenticated ? 'Go to dashboard' : 'Sign in'}</Link><Link to={destination} className="wl-button wl-button-small" onClick={() => setOpen(false)}>{authenticated ? 'Dashboard' : 'Get started'}</Link></div><button className="wl-menu-button" type="button" onClick={() => setOpen((value) => !value)} aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open}>{open ? <X size={20} /> : <Menu size={20} />}</button></div></header>
}
