import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import WelcomeNav from '../components/welcome/WelcomeNav'
import Hero from '../components/welcome/Hero'
import Features from '../components/welcome/Features'
import HowItWorks from '../components/welcome/HowItWorks'
import Plans from '../components/welcome/Plans'
import Facilities from '../components/welcome/Facilities'
import Faq from '../components/welcome/Faq'
import CtaBanner from '../components/welcome/CtaBanner'
import WelcomeFooter from '../components/welcome/WelcomeFooter'
import './Welcome.css'

function Counter({ value, suffix = '' }) {
  const ref = useRef(null)
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    const node = ref.current
    if (!node) return undefined
    let frame
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      const start = performance.now()
      const tick = (time) => {
        const progress = Math.min((time - start) / 1100, 1)
        setDisplay(Math.floor((1 - (1 - progress) ** 3) * value))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
      observer.disconnect()
    }, { threshold: 0.4 })
    observer.observe(node)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value])
  return <strong ref={ref}>{display.toLocaleString()}{suffix}</strong>
}

export default function Welcome() {
  const { token } = useAuth()
  const [activeSection, setActiveSection] = useState('home')
  useEffect(() => {
    const sections = ['home', 'features', 'how', 'plans', 'facilities', 'about', 'contact'].map((id) => document.getElementById(id)).filter(Boolean)
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
      if (visible) setActiveSection(visible.target.id)
    }, { rootMargin: '-20% 0px -65% 0px', threshold: [0.1, 0.4] })
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [])

  return <div className="wl-page"><a className="wl-skip" href="#main-content">Skip to content</a><WelcomeNav activeSection={activeSection} authenticated={Boolean(token)} /><main id="main-content"><Hero authenticated={Boolean(token)} /><section className="wl-stats" aria-label="PulseFit platform statistics"><div><Counter value={2400} suffix="+" /><span>members managed</span></div><div><Counter value={850} suffix="+" /><span>daily check-ins</span></div><div><Counter value={3} /><span>fitness centers</span></div><div><Counter value={99} suffix=".9%" /><span>platform uptime</span></div></section><Features /><HowItWorks /><Plans /><Facilities /><Faq /><CtaBanner authenticated={Boolean(token)} /></main><WelcomeFooter /></div>
}
