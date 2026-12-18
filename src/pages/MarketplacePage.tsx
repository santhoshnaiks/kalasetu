import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, Award, SlidersHorizontal, RotateCcw, Map } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Product } from '../types';
import { ProductCard } from '../components/ProductCard';
import { CraftMapIndia } from '../components/CraftMapIndia';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { useAuth } from '../context/AuthContext';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

const STATES = ['All', 'Karnataka', 'Bihar', 'Telangana', 'Rajasthan', 'Maharashtra', 'West Bengal', 'Uttar Pradesh'];
const CRAFT_FORMS = [
  'All',
  'Lacquerware Woodcraft',
  'Madhubani Painting',
  'Ikat Handloom',
  'Blue Pottery',
  'Warli Tribal Art',
  'Terracotta Sculpture',
  'Block Printing',
  'Handwoven & Painted Textile',
];

export const MarketplacePage: React.FC = () => {
  const { language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];
  const [searchParams, setSearchParams] = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [stateFilter, setStateFilter] = useState(searchParams.get('state') || 'All');
  const [craftFilter, setCraftFilter] = useState('All');
  const [maxPrice, setMaxPrice] = useState(16000);
  const [giOnly, setGiOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [voiceReadyHint, setVoiceReadyHint] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [allProducts, setAllProducts] = useState<Product[]>([]);

  useEffect(() => {
    apiFetch<Product[]>('/api/products').then(setAllProducts);
  }, []);

  useEffect(() => {
    const paramState = searchParams.get('state');
    if (paramState) setStateFilter(paramState);
  }, [searchParams]);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (stateFilter !== 'All') params.set('state', stateFilter);
    if (craftFilter !== 'All') params.set('craft_form', craftFilter);
    if (maxPrice < 16000) params.set('maxPrice', String(maxPrice));
    if (giOnly) params.set('gi_only', 'true');
    if (appliedSearch.trim()) params.set('search', appliedSearch.trim());

    apiFetch<Product[]>(`/api/products?${params.toString()}`)
      .then(setProducts)
      .finally(() => setLoading(false));
  }, [stateFilter, craftFilter, maxPrice, giOnly, appliedSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setVoiceReadyHint(false);
    setAppliedSearch(search);
  };

  const resetFilters = () => {
    setStateFilter('All');
    setCraftFilter('All');
    setMaxPrice(16000);
    setGiOnly(false);
    setSearch('');
    setAppliedSearch('');
    setVoiceReadyHint(false);
    setSearchParams({});
  };

  return (
    <div className="bg-heritage-pattern min-h-screen py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-terracotta font-bold">
              {t.mpEyebrow}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-indigoHeritage mt-1">
              {t.mpTitle}
            </h1>
            <p className="text-sm text-charcoal-light mt-1 max-w-2xl">
              {t.mpSubtitle}
            </p>
          </div>
          <button
            onClick={() => setShowMap((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-indigoHeritage text-ivory text-xs font-semibold hover:bg-terracotta transition-colors self-start"
          >
            <Map className="w-4 h-4" />
            {showMap ? t.mpHideMap : t.mpCraftMap}
          </button>
        </div>

        {showMap && (
          <div className="mb-8">
            <CraftMapIndia
              selectedState={stateFilter === 'All' ? 'Karnataka' : stateFilter}
              onSelectState={(st) => setStateFilter(st)}
              products={allProducts}
            />
          </div>
        )}

        {/* Filter Bar */}
        <div className="bg-white rounded-2xl border border-ivory-300 p-4 sm:p-5 shadow-sm mb-8 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start md:items-center">
            <form onSubmit={handleSearchSubmit} className="md:col-span-5 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSearch(val);
                      setVoiceReadyHint(false);
                      if (!val.trim()) setAppliedSearch('');
                    }}
                    placeholder={t.mpSearchPlaceholder}
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm focus:outline-none focus:border-terracotta"
                  />
                </div>
                <VoiceInputButton
                  defaultLang={language}
                  compact
                  onInterim={(interim) => setSearch(interim)}
                  onTranscript={(spoken) => {
                    setSearch(spoken);
                    setVoiceReadyHint(true);
                  }}
                />
                <button
                  type="submit"
                  className="px-3.5 py-2.5 rounded-xl bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-600 transition-colors shrink-0"
                >
                  Search
                </button>
              </div>
              {voiceReadyHint && (
                <span className="text-[11px] text-indigoHeritage font-medium pl-1">
                  Recognized text placed in search box — edit if needed and click Search.
                </span>
              )}
            </form>

            <div className="md:col-span-2">
              <select
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm font-medium"
              >
                {STATES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'All' ? t.mpAllStates : s}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={craftFilter}
                onChange={(e) => setCraftFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm font-medium"
              >
                {CRAFT_FORMS.map((c) => (
                  <option key={c} value={c}>
                    {c === 'All' ? t.mpAllCrafts : c}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex justify-end">
              <button
                onClick={resetFilters}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-ivory-300 text-xs font-semibold text-charcoal-light hover:border-terracotta hover:text-terracotta"
              >
                <RotateCcw className="w-3.5 h-3.5" /> {t.mpReset}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-ivory-200">
            <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-md">
              <SlidersHorizontal className="w-4 h-4 text-terracotta shrink-0" />
              <span className="text-xs font-semibold text-indigoHeritage whitespace-nowrap">
                {t.mpMaxPrice}: {formatINR(maxPrice)}
              </span>
              <input
                type="range"
                min={1500}
                max={16000}
                step={500}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-terracotta"
              />
            </div>

            <label className="inline-flex items-center gap-2 cursor-pointer select-none px-3.5 py-1.5 rounded-full bg-mustard/15 border border-mustard/40">
              <input
                type="checkbox"
                checked={giOnly}
                onChange={(e) => setGiOnly(e.target.checked)}
                className="accent-terracotta w-4 h-4"
              />
              <Award className="w-4 h-4 text-mustard-700" />
              <span className="text-xs font-bold text-indigoHeritage">{t.mpGiOnly}</span>
            </label>
          </div>
        </div>

        {/* Results */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-80 rounded-2xl bg-ivory-200 animate-pulse" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white rounded-3xl border border-ivory-300 p-12 text-center space-y-3">
            <h3 className="font-serif text-2xl font-bold text-indigoHeritage">
              {t.mpEmptyTitle}
            </h3>
            <p className="text-sm text-charcoal-muted">
              Try widening your price range or clearing the state filter.
            </p>
            <button
              onClick={resetFilters}
              className="px-5 py-2.5 rounded-full bg-terracotta text-white text-sm font-semibold"
            >
              {t.mpShowAll}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
