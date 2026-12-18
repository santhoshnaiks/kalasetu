import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGE_TRANSLATIONS, PageLang } from '../lib/i18n';
import '../styles/kalasetu-pages.css';

export const ForgotPasswordPage: React.FC = () => {
  const { language, setLanguage } = useAuth();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const pageLang: PageLang =
    language === 'kn' || language === 'hi' || language === 'ta' ? language : 'en';
  const t = PAGE_TRANSLATIONS[pageLang];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  };

  return (
    <div className="auth-page">
      <div className="auth-topbar">
        <Link className="back-home" to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.55rem' }}>
          <img
            src="/images/kalasetu-logo.jpg"
            alt="Kalasetu"
            style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover' }}
          />
          {t.backHome}
        </Link>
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
      </div>

      <main className="auth-card">
        <span className="eyebrow">ACCOUNT RECOVERY</span>
        <h1>{t.forgotPassLink}</h1>
        <p className="muted">Enter your registered email to receive a password reset link.</p>

        <form onSubmit={handleSubmit}>
          <label>
            <span>{t.emailLabel}</span>
            <input
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <button className="btn btn-primary full" type="submit">
            Send Reset Link
          </button>

          {sent && (
            <p className="message success" role="status">
              Reset instructions sent to {email} (Demo password: kalasetu123).
            </p>
          )}
        </form>

        <p className="auth-switch">
          <Link to="/login">← Back to {t.login}</Link>
        </p>
      </main>
    </div>
  );
};
