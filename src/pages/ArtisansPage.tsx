import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Award, Languages, ShieldCheck, Palette } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Artisan } from '../types';
import { useAuth } from '../context/AuthContext';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

export const ArtisansPage: React.FC = () => {
  const { language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<Artisan[]>('/api/artisans')
      .then(setArtisans)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="bg-heritage-pattern min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-terracotta font-bold">
              {t.artEyebrow}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-indigoHeritage mt-1">
              {t.artTitle}
            </h1>
            <p className="text-sm text-charcoal-light mt-1 max-w-2xl">
              {t.artSubtitle}
            </p>
          </div>
          <Link
            to="/register?role=seller"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-terracotta text-white text-sm font-semibold hover:bg-terracotta-600 transition-colors shadow-warm self-start"
          >
            <Palette className="w-4 h-4" /> {t.joinArtisan}
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-96 rounded-3xl bg-ivory-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {artisans.map((artisan) => (
              <div
                key={artisan.id}
                className="bg-white rounded-3xl border border-ivory-300 overflow-hidden shadow-sm hover:shadow-heritage transition-all flex flex-col"
              >
                <div className="relative h-60 bg-ivory-200">
                  <img
                    src={artisan.avatar_url}
                    alt={artisan.name}
                    className="w-full h-full object-cover"
                  />
                  {artisan.featured_week === 1 && (
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-mustard text-indigoHeritage text-xs font-bold flex items-center gap-1 shadow">
                      <Award className="w-3.5 h-3.5" /> Artisan of the Week
                    </span>
                  )}
                  <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-indigoHeritage/90 text-ivory text-xs font-semibold">
                    {artisan.heritage_years} yrs heritage
                  </span>
                </div>

                <div className="p-6 flex-1 flex flex-col space-y-3">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-terracotta">
                      {artisan.craft_specialty}
                    </span>
                    <h2 className="font-serif text-2xl font-bold text-indigoHeritage mt-0.5">
                      {artisan.name}
                    </h2>
                  </div>

                  <div className="text-xs text-charcoal-muted space-y-1">
                    <div className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-terracotta" />
                      {artisan.village}, {artisan.district}, {artisan.state}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Languages className="w-3.5 h-3.5 text-indigoHeritage" />
                      {artisan.languages}
                    </div>
                  </div>

                  <p className="text-sm text-charcoal-light leading-relaxed flex-1">
                    {artisan.bio}
                  </p>

                  <div className="pt-4 border-t border-ivory-200 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <ShieldCheck className="w-4 h-4" /> Verified Cluster
                    </span>
                    <Link
                      to={`/marketplace?state=${encodeURIComponent(artisan.state)}`}
                      className="text-xs font-bold text-terracotta hover:text-indigoHeritage"
                    >
                      {t.artExploreCrafts}
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
