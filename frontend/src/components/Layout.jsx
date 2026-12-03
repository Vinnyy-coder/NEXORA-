import {useState} from 'react'
import {ArrowUpRight, Menu, X, Sparkles} from 'lucide-react'

export function Logo() {
  return <a className="logo" href="/" aria-label="Nexora AI home"><span className="logo-mark"><Sparkles size={19}/></span><span>Nexora <b>AI</b></span></a>
}

export function Header() {
  const [open, setOpen] = useState(false)
  return <header className="header"><div className="wrap nav">
    <Logo/>
    <button className="menu-toggle icon-btn" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>
    <nav id="main-navigation" className={open ? 'nav-links open' : 'nav-links'} aria-label="Main">
      <a href="/" onClick={() => setOpen(false)}>Home</a><a href="/#features" onClick={() => setOpen(false)}>Features</a><a href="/#about" onClick={() => setOpen(false)}>About</a><a href="/#contact" onClick={() => setOpen(false)}>Contact</a>
      <a href="/academy" aria-current={location.pathname.startsWith("/academy") ? "page" : undefined}>Academy</a>
      <a className="button mobile-start" href="/assistant">Get Started <ArrowUpRight size={16}/></a>
    </nav>
    <a className="button nav-cta" href="/assistant">Get Started <ArrowUpRight size={16}/></a>
  </div></header>
}

export function Footer() {
  return <footer className="footer"><div className="wrap footer-content">
    <div><Logo/><p>Your Intelligent Business Assistant.</p></div>
    <nav aria-label="Footer"><a href="/#features">Features</a><a href="/#contact">Contact</a><a href="/admin">Admin dashboard</a></nav>
  </div></footer>
}
