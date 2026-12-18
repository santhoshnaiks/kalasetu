import React from 'react';
import { Link } from 'react-router-dom';
import { Award, MapPin, Clock, ShoppingBag, Star } from 'lucide-react';
import { Product } from '../types';
import { formatINR, getEffectivePrice } from '../lib/api';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

export const ProductCard: React.FC<{ product: Product }> = ({ product }) => {
  const { addItem } = useCart();
  const { language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];
  const discount = Number(product.discount_percent) || 0;
  const effectivePrice = getEffectivePrice(product.price_inr, discount);

  return (
    <div className="group bg-white rounded-2xl border border-ivory-300 overflow-hidden shadow-sm hover:shadow-heritage transition-all duration-300 flex flex-col">
      <Link to={`/craft/${product.id}`} className="relative aspect-[4/3] overflow-hidden bg-ivory-200 block">
        <img
          src={product.image_url}
          alt={product.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-ivory/95 text-indigoHeritage shadow-sm">
            {product.state}
          </span>
            {product.gi_tagged === 1 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-mustard text-indigoHeritage shadow-sm">
              <Award className="w-3 h-3" />
              {product.gi_verified ? 'GI Verified' : 'GI Tagged'}
            </span>
          )}
          {discount > 0 && (
            <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-600 text-white shadow-sm">
              {discount}% OFF
            </span>
          )}
        </div>
        {product.stock <= 3 && product.stock > 0 && (
          <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold bg-terracotta text-white">
            Only {product.stock} left
          </span>
        )}
      </Link>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-center justify-between text-xs text-charcoal-muted mb-1">
          <span className="uppercase tracking-wider font-semibold text-terracotta">
            {product.craft_form}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-indigoHeritage">
            <Star className="w-3.5 h-3.5 fill-mustard text-mustard" />
            {product.rating.toFixed(1)}
          </span>
        </div>

        <Link
          to={`/craft/${product.id}`}
          className="font-serif text-xl font-bold text-indigoHeritage group-hover:text-terracotta transition-colors line-clamp-2 leading-snug mb-2"
        >
          {product.title}
        </Link>

        <div className="text-xs text-charcoal-light space-y-1 mb-4">
          <div className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-terracotta shrink-0" />
            <span className="truncate">
              by <strong className="text-indigoHeritage">{product.artisan_name}</strong> •{' '}
              {product.artisan_village || product.district}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-mustard-600 shrink-0" />
            <span>Dispatches in {product.dispatch_days} days • {product.hours_to_craft} hrs craft</span>
          </div>
        </div>

        <div className="mt-auto pt-3 border-t border-ivory-200 flex items-center justify-between">
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-bold text-indigoHeritage">{formatINR(effectivePrice)}</span>
              {discount > 0 && (
                <span className="text-xs text-charcoal-muted line-through">
                  {formatINR(product.price_inr)}
                </span>
              )}
            </div>
            <span className="block text-[10px] text-emerald-700 font-semibold">{t.cardDirect}</span>
          </div>
          <button
            disabled={product.stock <= 0}
            onClick={() => addItem(product, 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigoHeritage text-ivory hover:bg-terracotta disabled:opacity-40 transition-colors text-xs font-semibold"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock > 0 ? t.cardAdd : t.cardSoldOut}
          </button>
        </div>
      </div>
    </div>
  );
};
