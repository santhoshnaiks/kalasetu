import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGE_TRANSLATIONS, PageLang } from '../lib/i18n';
import '../styles/kalasetu-pages.css';

export const LoginPage: React.FC = () => {
  const { language, setLanguage, login } = useAuth();
  const navigate = useNavigate();

  const pageLang: PageLang =
    language === 'kn' || language === 'hi' || language === 'ta' ? language : 'en';
  const t = PAGE_TRANSLATIONS[pageLang];

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'seller' | 'buyer' | ''>('');
  const [message, setMessage] = useState<{ text: string; type: 'error' | 'success' | '' }>({
    text: '',
    type: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || !role) {
      setMessage({ text: 'Please fill in email, password, and account type.', type: 'error' });
      return;
    }

    setLoading(true);
    setMessage({ text: '', type: '' });
    try {
      await login(email, password, role);
      setMessage({ text: 'Login successful! Redirecting...', type: 'success' });
      navigate(role === 'seller' ? '/artisan-dashboard' : '/marketplace');
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : 'Login failed.',
        type: 'error',
      });
    } finally {
      setLoading(false);
    }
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
        <span className="eyebrow">{t.welcomeBack}</span>
        <h1>{t.loginTitle}</h1>
        <p className="muted">{t.loginSub}</p>

        <form id="loginForm" noValidate onSubmit={handleSubmit}>
          <label>
            <span>{t.emailLabel}</span>
            <input
              id="loginEmail"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            <span>{t.passOnlyLabel}</span>
            <input
              id="loginPassword"
              type="password"
              required
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <label>
            <span>{t.loginAsLabel}</span>
            <select
              id="loginRole"
              required
              value={role}
              onChange={(e) => setRole(e.target.value as 'seller' | 'buyer' | '')}
            >
              <option value="">{t.chooseRoleOpt}</option>
              <option value="seller">{t.roleSeller}</option>
              <option value="buyer">{t.roleBuyer}</option>
            </select>
          </label>

          <button className="btn btn-primary full" type="submit" disabled={loading}>
            {loading ? 'Signing in...' : t.login}
          </button>
          <p id="loginMessage" className={`message ${message.type}`} role="status">
            {message.text}
          </p>
        </form>

        <div className="auth-links">
          <Link to="/forgot-password">{t.forgotPassLink}</Link>
          <span>
            <span>{t.newHere}</span> <Link to="/register">{t.createAccLink}</Link>
          </span>
        </div>
      </main>
    </div>
  );
};
