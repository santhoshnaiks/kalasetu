import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGE_TRANSLATIONS, PageLang } from '../lib/i18n';
import '../styles/kalasetu-pages.css';

export const HomePage: React.FC = () => {
  const { user, language, setLanguage } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const pageLang: PageLang =
    language === 'kn' || language === 'hi' || language === 'ta' ? language : 'en';
  const t = PAGE_TRANSLATIONS[pageLang];

  const selectRole = (role: 'seller' | 'buyer') => {
    localStorage.setItem('kalasetu_selected_role', role);
    if (role === 'seller') {
      if (user?.role === 'artisan') {
        navigate('/artisan-dashboard');
      } else {
        navigate('/register?role=seller');
      }
    } else {
      navigate('/marketplace');
    }
  };

  return (
    <div className="ks-page">
      <header className="site-header">
        <Link className="brand" to="/">
          <span className="brand-mark">
            <img src="/images/kalasetu-logo.jpg" alt="Kalasetu Logo" />
          </span>
          <span className="brand-text">
            KalaSetu <small>AI</small>
          </span>
        </Link>

        <button
          className="menu-toggle"
          id="menuToggle"
          aria-label="Open menu"
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          ☰
        </button>

        <nav id="mainNav" className={menuOpen ? 'open' : ''}>
          <a href="#home" onClick={() => setMenuOpen(false)}>
            {t.navHome}
          </a>
          <a href="#features" onClick={() => setMenuOpen(false)}>
            {t.navFeatures}
          </a>
          <a href="#about" onClick={() => setMenuOpen(false)}>
            {t.navAbout}
          </a>

          <div className="lang-wrap">
            <select
              id="language"
              aria-label="Choose language"
              value={pageLang}
              onChange={(e) => setLanguage(e.target.value as PageLang)}
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
              <option value="ta">தமிழ்</option>
            </select>
          </div>

          <Link className="nav-login" to="/login" onClick={() => setMenuOpen(false)}>
            {t.login}
          </Link>
        </nav>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-inner">
            <div className="hero-copy">
              <span className="eyebrow">{t.eyebrow}</span>
              <h1>{t.heroTitle}</h1>
              <p className="hero-desc">{t.heroText}</p>

              <div className="hero-actions">
                <button className="btn btn-primary" onClick={() => selectRole('seller')}>
                  {t.joinArtisan}
                </button>
                <button className="btn btn-outline" onClick={() => selectRole('buyer')}>
                  {t.exploreBuyer}
                </button>
              </div>

              <div className="trust-line">
                <span className="trust-star">✦</span>
                <span>{t.trust}</span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="arch-frame">
                <img
                  src="/images/artisan-hero.png"
                  alt="Indian artisan weaving a traditional textile"
                  onError={(e) => {
                    const img = e.currentTarget;
                    img.onerror = null;
                    img.src =
                      'data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 800 620%22><rect width=%22800%22 height=%22620%22 fill=%22%23f5e2cd%22/><circle cx=%22400%22 cy=%22280%22 r=%22210%22 fill=%22none%22 stroke=%22%23d9a87e%22 stroke-width=%222%22 stroke-dasharray=%228 8%22/><path d=%22M170 470 Q210 310 250 470 Z%22 fill=%22%23b85b2c%22/><ellipse cx=%22210%22 cy=%22475%22 rx=%2265%22 ry=%2280%22 fill=%22%23a44a20%22/><rect x=%22470%22 y=%22190%22 width=%22220%22 height=%22320%22 rx=%2212%22 fill=%22none%22 stroke=%22%237a3e1d%22 stroke-width=%2214%22/><text x=%22400%22 y=%22575%22 font-family=%22Georgia,serif%22 font-size=%2224%22 fill=%22%23432616%22 text-anchor=%22middle%22>Place artisan-hero.png in images/ folder</text></svg>';
                  }}
                />
              </div>

              <div className="image-note">
                <span className="note-flower">✿</span>
                <div>
                  <strong>{t.badgeTitle}</strong>
                  <small>{t.badgeSub}</small>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features section" id="features">
          <div className="section-heading">
            <span className="eyebrow">{t.offerEyebrow}</span>
            <h2>{t.featuresTitle}</h2>
            <p>{t.featuresText}</p>
          </div>

          <div className="feature-grid">
            <article className="feature-card">
              <div className="feature-icon">🎙️</div>
              <h3>{t.f1}</h3>
              <p>{t.f1t}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">✧</div>
              <h3>{t.f2}</h3>
              <p>{t.f2t}</p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">♡</div>
              <h3>{t.f3}</h3>
              <p>{t.f3t}</p>
            </article>
          </div>
        </section>

        <section className="about section" id="about">
          <div className="about-inner">
            <div className="about-symbol">❋</div>
            <div>
              <span className="eyebrow">{t.purposeEyebrow}</span>
              <h2>{t.aboutTitle}</h2>
              <p>{t.aboutText}</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="ks-footer">
        <Link className="brand footer-brand" to="/">
          <span className="brand-mark">
            <img src="/images/kalasetu-logo.jpg" alt="Kalasetu Logo" />
          </span>
          <span className="brand-text">
            KalaSetu <small>AI</small>
          </span>
        </Link>
        <p>{t.footerCopy}</p>
      </footer>
    </div>
  );
};
