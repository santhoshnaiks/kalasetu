import React, { useEffect, useState } from 'react';
import { ShieldCheck, Award, CheckCircle2, Star, BookOpen, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatINR } from '../lib/api';
import { Artisan, Product, Story } from '../types';

export const AdminPage: React.FC = () => {
  const { user, quickSwitchDemo } = useAuth();
  const [artisans, setArtisans] = useState<Artisan[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stories, setStories] = useState<Story[]>([]);

  const loadAll = () => {
    apiFetch<Artisan[]>('/api/artisans?includePending=1').then(setArtisans);
    apiFetch<Product[]>('/api/products?include_all=1').then(setProducts);
    apiFetch<Story[]>('/api/stories').then(setStories);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const approveArtisan = async (id: number, approved: boolean) => {
    await apiFetch(`/api/artisans/${id}/approve`, {
      method: 'PATCH',
      body: JSON.stringify({ approved }),
    });
    loadAll();
  };

  const setFeaturedArtisan = async (id: number) => {
    await apiFetch(`/api/artisans/${id}/feature`, { method: 'PATCH' });
    loadAll();
  };

  const toggleGiVerified = async (p: Product) => {
    await apiFetch(`/api/products/${p.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ gi_verified: p.gi_verified === 1 ? 0 : 1, gi_tagged: 1 }),
    });
    loadAll();
  };

  const toggleStoryFeatured = async (s: Story) => {
    await apiFetch(`/api/stories/${s.id}/feature`, {
      method: 'PATCH',
      body: JSON.stringify({ featured: s.featured === 1 ? 0 : 1 }),
    });
    loadAll();
  };

  if (!user || user.role !== 'admin') {
    return (
      <div className="bg-heritage-pattern min-h-screen py-16 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-ivory-300 p-8 text-center space-y-4 shadow-heritage">
          <h2 className="font-serif text-3xl font-bold text-indigoHeritage">Admin Curator Portal</h2>
          <p className="text-sm text-charcoal-light">
            Sign in as Admin to approve artisan profiles, verify GI-tagged crafts, and manage featured cultural stories.
          </p>
          <button
            onClick={() => quickSwitchDemo('admin')}
            className="px-6 py-3 rounded-full bg-indigoHeritage text-white font-semibold hover:bg-terracotta transition-colors"
          >
            Enter Admin Portal (Demo)
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-heritage-pattern min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-terracotta font-bold">
            Kalasetu Cultural Council
          </span>
          <h1 className="font-serif text-4xl font-bold text-indigoHeritage mt-1">
            Admin Verification & Curation Portal
          </h1>
        </div>

        {/* 1. ARTISAN APPROVAL & ARTISAN OF THE WEEK */}
        <section className="bg-white rounded-3xl border border-ivory-300 p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-2xl font-bold text-indigoHeritage flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-terracotta" />
            Artisan Profiles & “Artisan of the Week” Spotlight
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {artisans.map((a) => (
              <div
                key={a.id}
                className="p-4 rounded-2xl border border-ivory-300 bg-ivory/40 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={a.avatar_url}
                    alt={a.name}
                    className="w-12 h-12 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-indigoHeritage truncate">{a.name}</span>
                      {a.approved === 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-terracotta text-white">
                          Pending
                        </span>
                      )}
                      {a.featured_week === 1 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-mustard text-indigoHeritage">
                          Featured Week
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-charcoal-muted truncate">
                      {a.craft_specialty} • {a.village}, {a.state}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {a.approved === 0 ? (
                    <button
                      onClick={() => approveArtisan(a.id, true)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                  ) : (
                    <button
                      onClick={() => setFeaturedArtisan(a.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        a.featured_week === 1
                          ? 'bg-mustard text-indigoHeritage'
                          : 'bg-indigoHeritage text-ivory hover:bg-terracotta'
                      }`}
                    >
                      {a.featured_week === 1 ? '★ Spotlighted' : 'Set Spotlight'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. VERIFY GI-TAGGED CRAFTS */}
        <section className="bg-white rounded-3xl border border-ivory-300 p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-2xl font-bold text-indigoHeritage flex items-center gap-2">
            <Award className="w-5 h-5 text-mustard-600" />
            Geographical Indication (GI-Tag) Craft Verification
          </h2>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-ivory-300 text-xs uppercase text-charcoal-muted">
                  <th className="py-2 pr-4">Craft</th>
                  <th className="py-2 pr-4">Origin</th>
                  <th className="py-2 pr-4">Price</th>
                  <th className="py-2 pr-4">GI Registry</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-200">
                {products.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-semibold text-indigoHeritage">{p.title}</td>
                    <td className="py-3 pr-4 text-xs text-charcoal-muted">
                      {p.artisan_name} ({p.state})
                    </td>
                    <td className="py-3 pr-4 font-semibold">{formatINR(p.price_inr)}</td>
                    <td className="py-3 pr-4 text-xs">
                      {p.gi_cert_number || 'Unregistered'}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => toggleGiVerified(p)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                          p.gi_verified === 1
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : 'bg-mustard/20 text-mustard-700 hover:bg-mustard hover:text-indigoHeritage'
                        }`}
                      >
                        {p.gi_verified === 1 ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> GI Verified
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="w-3.5 h-3.5" /> Verify GI
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 3. MANAGE FEATURED STORIES */}
        <section className="bg-white rounded-3xl border border-ivory-300 p-6 shadow-sm space-y-4">
          <h2 className="font-serif text-2xl font-bold text-indigoHeritage flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-terracotta" />
            Manage Featured Cultural Stories
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {stories.map((s) => (
              <div key={s.id} className="p-4 rounded-2xl border border-ivory-300 bg-ivory/40 flex flex-col justify-between gap-3">
                <div>
                  <span className="text-[11px] font-bold uppercase text-terracotta">{s.state}</span>
                  <h3 className="font-serif text-lg font-bold text-indigoHeritage mt-0.5">{s.title}</h3>
                  <p className="text-xs text-charcoal-light mt-1">{s.excerpt}</p>
                </div>
                <button
                  onClick={() => toggleStoryFeatured(s)}
                  className={`w-full py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 ${
                    s.featured === 1
                      ? 'bg-indigoHeritage text-ivory'
                      : 'bg-white border border-ivory-300 text-charcoal-muted'
                  }`}
                >
                  <Star className="w-3.5 h-3.5" />
                  {s.featured === 1 ? 'Featured on Home Page' : 'Hidden from Home'}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
