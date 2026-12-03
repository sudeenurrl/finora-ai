import { ArrowUpRight, LockKeyhole, Sparkles } from 'lucide-react'
import './App.css'

function App() {
  return (
    <main className="welcome">
      <div className="ambient ambient-violet" aria-hidden="true" />
      <div className="ambient ambient-cyan" aria-hidden="true" />

      <header className="site-header">
        <a className="wordmark" href="/" aria-label="Finora AI home">
          <span className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
          <span>finora<span className="wordmark-ai">.ai</span></span>
        </a>
        <span className="header-note">
          <span className="status-dot" />
          EARLY PREVIEW
        </span>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow"><Sparkles size={14} aria-hidden="true" /> YOUR MONEY, IN A NEW LIGHT</p>
          <h1 id="hero-title">
            Clarity for your
            <br />
            <span>financial future.</span>
          </h1>
          <p className="hero-description">
            A more thoughtful way to understand your money, find your next move,
            and feel good about what comes next.
          </p>
          <div className="preview-pill">
            <span className="preview-pill-icon"><LockKeyhole size={15} aria-hidden="true" /></span>
            <span>Private by design. Built with fictional demo data.</span>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="orbit orbit-outer" />
          <div className="orbit orbit-inner" />
          <div className="orbit-node node-top" />
          <div className="orbit-node node-bottom" />
          <div className="logo-aura" />
          <div className="hero-logo">
            <span className="hero-logo-bar bar-one" />
            <span className="hero-logo-bar bar-two" />
            <span className="hero-logo-bar bar-three" />
          </div>
          <div className="art-caption">
            <span className="caption-line" />
            <span>FINANCE, IN FLOW</span>
          </div>
        </div>
      </section>

      <section className="roadmap" aria-label="Planned features">
        <div className="roadmap-heading">
          <span>THE ROAD AHEAD</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </div>
        <div className="roadmap-items">
          <span>Personal dashboard</span>
          <i />
          <span>Budgets &amp; goals</span>
          <i />
          <span>AI financial copilot</span>
        </div>
        <span className="roadmap-note">Coming in future builds</span>
      </section>

      <footer className="site-footer">
        <span>© 2026 FINORA AI</span>
        <span>MADE FOR A BRIGHTER BALANCE</span>
      </footer>
    </main>
  )
}

export default App
