import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGE_TRANSLATIONS, PageLang } from '../lib/i18n';
import '../styles/kalasetu-pages.css';

export const RegisterPage: React.FC = () => {
  const { language, setLanguage, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const pageLang: PageLang =
    language === 'kn' || language === 'hi' || language === 'ta' ? language : 'en';
  const t = PAGE_TRANSLATIONS[pageLang];

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'seller' | 'buyer' | ''>('');
  const [message, setMessage] = useState<{ text: string; type: 'error' | 'success' | '' }>({
    text: '',
    type: '',
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const paramRole = searchParams.get('role') || localStorage.getItem('kalasetu_selected_role');
    if (paramRole === 'seller' || paramRole === 'buyer') {
      setRole(paramRole);
    }
  }, [searchParams]);

  // Live password rules matching the exact checklist
  const checks = {
    len: password.length >= 8 && password.length <= 16,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    num: /[0-9]/.test(password),
    spec: /[@#$!%*?&]/.test(password),
  };
  const passwordValid = Object.values(checks).every(Boolean);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage({ text: '', type: '' });

    if (name.trim().length < 2) {
      setMessage({ text: 'Please enter your full name (at least 2 characters).', type: 'error' });
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone.trim())) {
      setMessage({ text: 'Please enter a valid 10-digit Indian mobile number.', type: 'error' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setMessage({ text: 'Please enter a valid email address.', type: 'error' });
      return;
    }
    if (!passwordValid) {
      setMessage({ text: 'Please satisfy all password requirements.', type: 'error' });
      return;
    }
    if (password !== confirmPassword) {
      setMessage({ text: 'Passwords do not match.', type: 'error' });
      return;
    }
    if (!role) {
      setMessage({ text: 'Please choose whether you are registering as an Artisan or Buyer.', type: 'error' });
      return;
    }

    setLoading(true);
    try {
      await register({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        role: role === 'seller' ? 'artisan' : 'buyer',
        language: pageLang,
      });
      setMessage({ text: 'Account created! Redirecting...', type: 'success' });
      navigate(role === 'seller' ? '/artisan-dashboard' : '/marketplace');
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : 'Registration failed.',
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
        <span className="eyebrow">{t.joinEyebrow}</span>
        <h1>{t.regTitle}</h1>
        <p className="muted">{t.regSub}</p>

        <form id="registerForm" noValidate onSubmit={handleSubmit}>
          <label>
            <span>{t.fullNameLabel}</span>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label>
            <span>{t.mobileLabel}</span>
            <input
              id="phone"
              type="tel"
              required
              inputMode="numeric"
              maxLength={10}
              placeholder="e.g. 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
            />
          </label>

          <label>
            <span>{t.emailLabel}</span>
            <input
              id="email"
              type="email"
              required
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            <span>{t.passLabel}</span>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              maxLength={16}
              placeholder="Create a strong password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>

          <ul className="pwd-checklist" id="pwdChecklist">
            <li id="chk-len" className={checks.len ? 'valid' : ''}>
              {t.chkLen}
            </li>
            <li id="chk-upper" className={checks.upper ? 'valid' : ''}>
              {t.chkUpper}
            </li>
            <li id="chk-lower" className={checks.lower ? 'valid' : ''}>
              {t.chkLower}
            </li>
            <li id="chk-num" className={checks.num ? 'valid' : ''}>
              {t.chkNum}
            </li>
            <li id="chk-spec" className={checks.spec ? 'valid' : ''}>
              {t.chkSpec}
            </li>
          </ul>

          <label>
            <span>{t.confirmPassLabel}</span>
            <input
              id="confirmPassword"
              type="password"
              required
              minLength={8}
              maxLength={16}
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>

          <label>
            <span>{t.roleSelectLabel}</span>
            <select
              id="role"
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
            {loading ? 'Creating account...' : t.createAccBtn}
          </button>
          <p id="formMessage" className={`message ${message.type}`} role="status">
            {message.text}
          </p>
        </form>

        <p className="auth-switch">
          <span>{t.alreadyReg}</span> <Link to="/login">{t.login}</Link>
        </p>
      </main>
    </div>
  );
};
