import React from 'react';
import { MapPin, ArrowRight, Award } from 'lucide-react';
import { Product } from '../types';
import { formatINR } from '../lib/api';
import { Link } from 'react-router-dom';

export interface StateCraftRegion {
  state: string;
  craftHighlight: string;
  cluster: string;
  x: number; // % coordinate on India SVG
  y: number; // % coordinate on India SVG
}

export const INDIA_REGIONS: StateCraftRegion[] = [
  { state: 'Rajasthan', craftHighlight: 'Jaipur Blue Pottery & Bagru Block Print', cluster: 'Sanganer & Bagru', x: 26, y: 36 },
  { state: 'Uttar Pradesh', craftHighlight: 'Banarasi Silk Brocade & Zari', cluster: 'Varanasi', x: 52, y: 37 },
  { state: 'Bihar', craftHighlight: 'Mithila Madhubani Natural-Dye Art', cluster: 'Jitwarpur, Madhubani', x: 67, y: 40 },
  { state: 'West Bengal', craftHighlight: 'Bankura Panchmura Terracotta', cluster: 'Panchmura, Bankura', x: 74, y: 49 },
  { state: 'Maharashtra', craftHighlight: 'Warli Tribal Rice-Paste Art', cluster: 'Ganjad, Palghar', x: 30, y: 60 },
  { state: 'Telangana', craftHighlight: 'Pochampally Double Ikat & Telia Rumal', cluster: 'Bhoodan Pochampally', x: 46, y: 66 },
  { state: 'Karnataka', craftHighlight: 'Channapatna Natural Lacquerware', cluster: 'Ramanagara District', x: 36, y: 78 },
];

interface Props {
  selectedState: string;
  onSelectState: (state: string) => void;
  products: Product[];
}

export const CraftMapIndia: React.FC<Props> = ({ selectedState, onSelectState, products }) => {
  const activeRegion = INDIA_REGIONS.find((r) => r.state === selectedState) || INDIA_REGIONS[6];
  const stateProducts = products.filter(
    (p) => selectedState === 'All' || p.state.toLowerCase() === activeRegion.state.toLowerCase()
  );

  return (
    <div className="bg-white rounded-3xl border border-ivory-300 shadow-heritage overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left: Stylized Interactive Map of India */}
        <div className="lg:col-span-6 bg-indigoHeritage-900 text-ivory p-6 sm:p-8 relative overflow-hidden flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-mustard font-semibold">
              <MapPin className="w-3.5 h-3.5" /> Interactive Craft Atlas
            </span>
            <h3 className="font-serif text-3xl font-bold mt-1">Craft Map of India</h3>
            <p className="text-xs sm:text-sm text-ivory/75 mt-1">
              Click any heritage cluster pin to explore living traditions by state.
            </p>
          </div>

          <div className="relative w-full max-w-[380px] aspect-[4/4.4] mx-auto my-5">
            {/* Stylized India Map Silhouette SVG */}
            <svg viewBox="0 0 400 440" className="w-full h-full drop-shadow-xl">
              <defs>
                <linearGradient id="indiaGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2A3B66" />
                  <stop offset="100%" stopColor="#1B2644" />
                </linearGradient>
              </defs>
              {/* Crisp Stylized Mainland India Outline */}
              <path
                d="M148,22 L176,18 L202,38 L194,65 L218,86 L210,110 L238,125 L268,148 L302,155 L322,140 L345,148 L368,136 L382,154 L362,175 L344,190 L330,178 L306,182 L318,215 L292,235 L265,248 L244,282 L218,312 L196,356 L174,398 L158,424 L144,405 L128,365 L118,325 L108,282 L94,242 L68,224 L42,216 L36,195 L62,184 L48,164 L68,145 L92,126 L110,94 L126,64 L138,38 Z"
                fill="url(#indiaGrad)"
                stroke="#D99B26"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              {/* Subtle Latitude / Cultural Lines */}
              <line x1="60" y1="160" x2="330" y2="160" stroke="#D99B26" strokeOpacity="0.14" strokeDasharray="4 6" />
              <line x1="90" y1="260" x2="270" y2="260" stroke="#D99B26" strokeOpacity="0.14" strokeDasharray="4 6" />
            </svg>

            {/* Interactive State Pins */}
            {INDIA_REGIONS.map((region) => {
              const isSelected = activeRegion.state === region.state;
              return (
                <button
                  key={region.state}
                  onClick={() => onSelectState(region.state)}
                  style={{ left: `${region.x}%`, top: `${region.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 group transition-all ${
                    isSelected ? 'z-20 scale-110' : 'z-10 hover:scale-110'
                  }`}
                >
                  <span
                    className={`flex items-center justify-center w-6 h-6 rounded-full border-2 transition-colors shadow-lg ${
                      isSelected
                        ? 'bg-terracotta border-ivory text-white'
                        : 'bg-mustard border-indigoHeritage text-indigoHeritage group-hover:bg-terracotta group-hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-current" />
                  </span>
                  <span
                    className={`mt-1 px-2 py-0.5 rounded-md text-[10px] font-bold whitespace-nowrap block shadow transition-colors ${
                      isSelected
                        ? 'bg-terracotta text-white'
                        : 'bg-indigoHeritage-800/90 text-ivory border border-white/15'
                    }`}
                  >
                    {region.state}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Quick State Pills */}
          <div className="flex flex-wrap gap-1.5">
            {INDIA_REGIONS.map((r) => (
              <button
                key={r.state}
                onClick={() => onSelectState(r.state)}
                className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  activeRegion.state === r.state
                    ? 'bg-terracotta text-white'
                    : 'bg-white/10 text-ivory/80 hover:bg-white/20'
                }`}
              >
                {r.state}
              </button>
            ))}
          </div>
        </div>

        {/* Right: Selected State Craft Preview */}
        <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between bg-ivory/40">
          <div>
            <div className="flex items-center justify-between flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-terracotta/10 text-terracotta">
                {activeRegion.cluster}
              </span>
              <span className="text-xs font-semibold text-charcoal-muted">
                {stateProducts.length} Authentic Craft{stateProducts.length === 1 ? '' : 's'} Available
              </span>
            </div>

            <h4 className="font-serif text-3xl font-bold text-indigoHeritage mt-3">
              {activeRegion.state} Heritage Crafts
            </h4>
            <p className="text-sm text-charcoal-light mt-1">{activeRegion.craftHighlight}</p>

            <div className="mt-6 space-y-3">
              {stateProducts.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  to={`/craft/${item.id}`}
                  className="flex items-center gap-4 p-3 rounded-2xl bg-white border border-ivory-300 hover:border-terracotta hover:shadow-sm transition-all group"
                >
                  <img
                    src={item.image_url}
                    alt={item.title}
                    className="w-16 h-16 rounded-xl object-cover shrink-0 bg-ivory-200"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-semibold text-terracotta uppercase tracking-wider">
                        {item.craft_form}
                      </span>
                      {item.gi_tagged === 1 && (
                        <Award className="w-3.5 h-3.5 text-mustard-600 shrink-0" />
                      )}
                    </div>
                    <h5 className="font-serif text-lg font-bold text-indigoHeritage group-hover:text-terracotta truncate">
                      {item.title}
                    </h5>
                    <p className="text-xs text-charcoal-muted truncate">
                      {item.artisan_name} • {item.artisan_village || item.district}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-bold text-indigoHeritage block">{formatINR(item.price_inr)}</span>
                    <span className="text-[10px] text-charcoal-muted">{item.dispatch_days}d dispatch</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-ivory-300 flex items-center justify-between">
            <span className="text-xs text-charcoal-muted">
              Verified directly with regional artisan clusters
            </span>
            <Link
              to={`/marketplace?state=${encodeURIComponent(activeRegion.state)}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigoHeritage text-ivory hover:bg-terracotta transition-colors text-xs font-semibold"
            >
              View All in {activeRegion.state}
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
