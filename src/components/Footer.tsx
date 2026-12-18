import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

export const Footer: React.FC = () => {
  const { language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];

  return (
    <footer className="bg-indigoHeritage text-ivory border-t border-mustard/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/kalasetu-logo.jpg"
              alt="Kalasetu Logo"
              className="w-12 h-12 rounded-xl object-cover border border-mustard/40 bg-ivory"
            />
            <span className="font-serif text-2xl font-bold">Kalasetu — Bridge of Arts</span>
          </div>
          <p className="text-xs sm:text-sm text-ivory/75 max-w-md leading-relaxed">
            {t.footerTagline}
          </p>
          <div className="inline-flex items-center gap-1.5 text-xs text-mustard font-semibold">
            <ShieldCheck className="w-4 h-4" /> 100% Craft Value Credited Directly to Makers
          </div>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-mustard">Explore</div>
          <Link to="/marketplace" className="block text-ivory/80 hover:text-white">{t.navExploreCrafts}</Link>
          <Link to="/artisans" className="block text-ivory/80 hover:text-white">{t.navMeetArtisans}</Link>
          <Link to="/workshops" className="block text-ivory/80 hover:text-white">{t.navLiveWorkshops}</Link>
        </div>

        <div className="space-y-2 text-xs">
          <div className="font-bold uppercase tracking-wider text-mustard">Portals</div>
          <Link to="/artisan-dashboard" className="block text-ivory/80 hover:text-white">Artisan Studio</Link>
          <Link to="/admin" className="block text-ivory/80 hover:text-white">Admin Verification</Link>
          <p className="text-ivory/50 pt-2">© {new Date().getFullYear()} Kalasetu Heritage Collective</p>
        </div>
      </div>
    </footer>
  );
};
