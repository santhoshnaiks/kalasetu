import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Menu,
  X,
  UserCheck,
  LogOut,
  ShieldCheck,
  Palette,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { getPageLang, PAGE_TRANSLATIONS, PageLang } from '../lib/i18n';

export const Navbar: React.FC = () => {
  const { user, logout, language, setLanguage } = useAuth();
  const { totalItems, setIsOpen } = useCart();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const pageLang = getPageLang(language);
  const t = PAGE_TRANSLATIONS[pageLang];

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors px-2 py-1 rounded-md ${
      isActive
        ? 'text-terracotta bg-terracotta/10 font-semibold'
        : 'text-charcoal hover:text-terracotta'
    }`;

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const isArtisan = user?.role === 'artisan';
  const isBuyer = user?.role === 'buyer';
  const isAdmin = user?.role === 'admin';

  return (
    <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-md border-b border-ivory-300">
      <div className="h-1 w-full border-folk-accent" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to={isArtisan ? '/artisan-dashboard' : '/'} className="flex items-center gap-2.5 group">
            <img
              src="/images/kalasetu-logo.jpg"
              alt="Kalasetu Logo"
              className="w-11 h-11 rounded-xl object-cover border border-ivory-300 shadow-sm group-hover:scale-105 transition-transform"
            />
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-indigoHeritage leading-none block">
                Kalasetu
              </span>
              <span className="text-[11px] uppercase tracking-[0.2em] text-terracotta font-semibold block">
                {isArtisan ? 'Artisan Studio' : 'Bridge of Arts'}
              </span>
            </div>
          </Link>

          {/* Role-Scoped Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-5">
            {isArtisan ? (
              <NavLink to="/artisan-dashboard" className={navClass}>
                <span className="inline-flex items-center gap-1.5">
                  <Palette className="w-4 h-4" /> {t.navMyStudio}
                </span>
              </NavLink>
            ) : (
              <>
                <NavLink to="/marketplace" className={navClass}>
                  {t.navExploreCrafts}
                </NavLink>
                <NavLink to="/artisans" className={navClass}>
                  {t.navMeetArtisans}
                </NavLink>
                <NavLink to="/workshops" className={navClass}>
                  {t.navLiveWorkshops}
                </NavLink>
                {isBuyer && (
                  <NavLink to="/my-account" className={navClass}>
                    <span className="inline-flex items-center gap-1">
                      <UserIcon className="w-3.5 h-3.5" /> {t.navMyProfileOrders}
                    </span>
                  </NavLink>
                )}
                {isAdmin && (
                  <NavLink to="/admin" className={navClass}>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Admin Portal
                    </span>
                  </NavLink>
                )}
              </>
            )}
          </nav>

          {/* Right Actions */}
          <div className="flex items-center gap-2.5">
            <select
              aria-label="Choose language"
              value={pageLang}
              onChange={(e) => setLanguage(e.target.value as PageLang)}
              className="px-2.5 py-1.5 rounded-full bg-white border border-ivory-300 text-xs font-semibold text-indigoHeritage cursor-pointer"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ</option>
              <option value="hi">हिन्दी</option>
              <option value="ta">தமிழ்</option>
            </select>

            {user ? (
              <div className="hidden sm:flex items-center gap-2 bg-white border border-ivory-300 rounded-full pl-3 pr-1.5 py-1 shadow-sm">
                <span className="text-xs font-semibold text-indigoHeritage">
                  {user.name.split(' ')[0]}
                </span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-mustard/20 text-mustard-700 font-bold">
                  {user.role}
                </span>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="p-1 text-charcoal-muted hover:text-terracotta rounded-full"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-indigoHeritage text-ivory hover:bg-terracotta transition-colors shadow-sm"
              >
                <UserCheck className="w-4 h-4" />
                {t.login}
              </Link>
            )}

            {/* Cart shown ONLY for buyers/guests, never inside Artisan Studio */}
            {!isArtisan && (
              <button
                onClick={() => setIsOpen(true)}
                aria-label="Open Cart"
                className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-terracotta/10 text-terracotta hover:bg-terracotta hover:text-white transition-colors font-semibold text-sm"
              >
                <ShoppingBag className="w-4 h-4" />
                <span className="hidden sm:inline">{t.navCart}</span>
                {totalItems > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-[11px] leading-none rounded-full bg-terracotta text-white font-bold">
                    {totalItems}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden p-2 rounded-lg text-indigoHeritage hover:bg-ivory-200"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Role-Scoped Mobile Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t border-ivory-300 bg-ivory px-4 py-4 space-y-2">
          {isArtisan ? (
            <NavLink
              to="/artisan-dashboard"
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-3 rounded-lg text-sm font-semibold text-terracotta bg-terracotta/10"
            >
              {t.navMyStudio}
            </NavLink>
          ) : (
            <>
              <NavLink
                to="/marketplace"
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-lg text-sm font-semibold text-indigoHeritage hover:bg-ivory-200"
              >
                {t.navExploreCrafts}
              </NavLink>
              <NavLink
                to="/artisans"
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-lg text-sm font-semibold text-indigoHeritage hover:bg-ivory-200"
              >
                {t.navMeetArtisans}
              </NavLink>
              <NavLink
                to="/workshops"
                onClick={() => setMobileOpen(false)}
                className="block py-2 px-3 rounded-lg text-sm font-semibold text-indigoHeritage hover:bg-ivory-200"
              >
                {t.navLiveWorkshops}
              </NavLink>
              {isBuyer && (
                <NavLink
                  to="/my-account"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 px-3 rounded-lg text-sm font-semibold text-terracotta bg-terracotta/10"
                >
                  {t.navMyProfileOrders}
                </NavLink>
              )}
              {isAdmin && (
                <NavLink
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 px-3 rounded-lg text-sm font-semibold text-indigoHeritage bg-mustard/20"
                >
                  Admin Verification Portal
                </NavLink>
              )}
            </>
          )}

          <div className="pt-2 border-t border-ivory-300 flex items-center justify-between">
            {user ? (
              <button
                onClick={handleLogout}
                className="w-full py-2.5 rounded-xl bg-terracotta text-white text-sm font-semibold"
              >
                Sign Out ({user.name})
              </button>
            ) : (
              <Link
                to="/login"
                onClick={() => setMobileOpen(false)}
                className="w-full py-2.5 rounded-xl bg-indigoHeritage text-ivory text-sm font-semibold text-center block"
              >
                Login / Register
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
