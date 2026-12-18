import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  Clock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Hammer,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import { apiFetch, formatINR, getEffectivePrice } from '../lib/api';
import { Product } from '../types';
import { useCart } from '../context/CartContext';

export const ProductDetailPage: React.FC = () => {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [activeImage, setActiveImage] = useState('');

  useEffect(() => {
    setLoading(true);
    apiFetch<Product>(`/api/products/${id}`)
      .then((p) => {
        setProduct(p);
        setActiveImage(p.image_url);
      })
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16">
        <div className="h-96 rounded-3xl bg-ivory-200 animate-pulse" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-3">
        <h2 className="font-serif text-3xl font-bold text-indigoHeritage">Craft not found</h2>
        <Link to="/marketplace" className="text-terracotta font-semibold underline">
          Return to Marketplace
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-heritage-pattern min-h-screen py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigoHeritage hover:text-terracotta"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Marketplace
        </Link>

        {/* Main Product Section */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Image & Multi-Image Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="rounded-3xl overflow-hidden bg-white border border-ivory-300 shadow-heritage aspect-[4/3]">
              <img
                src={activeImage || product.image_url}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </div>

            {(() => {
              let gallery: string[] = [];
              try {
                gallery = product.images_json ? JSON.parse(product.images_json) : [];
              } catch {
                gallery = [];
              }
              if (gallery.length <= 1) return null;
              return (
                <div className="flex flex-wrap gap-2">
                  {gallery.map((imgUrl, idx) => (
                    <button
                      type="button"
                      key={idx}
                      onClick={() => setActiveImage(imgUrl)}
                      className={`w-20 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                        (activeImage || product.image_url) === imgUrl
                          ? 'border-terracotta'
                          : 'border-ivory-300'
                      }`}
                    >
                      <img src={imgUrl} alt={`View ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              );
            })()}

            {/* Behind the Craft Photo Snippet */}
            <div className="bg-white rounded-2xl border border-ivory-300 p-4 flex items-center gap-4 shadow-sm">
              <div className="relative w-24 h-24 rounded-xl overflow-hidden shrink-0 bg-ivory-200">
                <img
                  src={product.behind_craft_image_url}
                  alt="Behind the Craft"
                  className="w-full h-full object-cover"
                />
                <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-indigoHeritage/85 text-white text-[9px] font-bold flex items-center gap-1">
                  <Camera className="w-2.5 h-2.5" /> Studio
                </span>
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                  Behind the Craft • Studio Snippet
                </span>
                <p className="text-xs sm:text-sm text-charcoal-light mt-1 leading-relaxed">
                  “{product.behind_craft_note}”
                </p>
              </div>
            </div>
          </div>

          {/* Right Info & Authenticity */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-3xl border border-ivory-300 p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-terracotta/10 text-terracotta">
                  {product.craft_form}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-ivory-200 text-indigoHeritage">
                  {product.district}, {product.state}
                </span>
                {product.gi_tagged === 1 && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-mustard text-indigoHeritage">
                    <Award className="w-3.5 h-3.5" />
                    {product.gi_verified ? 'GI Verified Authentic' : 'GI Tagged Craft'}
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-indigoHeritage leading-tight">
                {product.title}
              </h1>

              <p className="text-sm sm:text-base text-charcoal-light leading-relaxed">
                {product.description}
              </p>

              <div className="flex flex-wrap items-baseline gap-3 pt-2">
                <span className="text-3xl font-bold text-indigoHeritage">
                  {formatINR(getEffectivePrice(product.price_inr, product.discount_percent))}
                </span>
                {(product.discount_percent || 0) > 0 && (
                  <>
                    <span className="text-base text-charcoal-muted line-through">
                      {formatINR(product.price_inr)}
                    </span>
                    <span className="text-xs font-bold text-white bg-emerald-600 px-2.5 py-0.5 rounded-full">
                      {product.discount_percent}% OFF
                    </span>
                  </>
                )}
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                  Zero Middlemen • 100% Direct to {product.artisan_name}
                </span>
              </div>

              {(product.size_weight || product.shipping_details || product.artisan_location) && (
                <div className="rounded-2xl bg-ivory p-4 border border-ivory-200 space-y-1.5 text-xs text-charcoal-light">
                  {product.artisan_location && (
                    <div>
                      <strong className="text-indigoHeritage">Artisan Location:</strong> {product.artisan_location}
                    </div>
                  )}
                  {product.size_weight && (
                    <div>
                      <strong className="text-indigoHeritage">Size & Weight:</strong> {product.size_weight}
                    </div>
                  )}
                  {product.shipping_details && (
                    <div>
                      <strong className="text-indigoHeritage">Shipping Details:</strong> {product.shipping_details}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs text-charcoal-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-terracotta" />
                  Dispatches in <strong>{product.dispatch_days} days</strong>
                </span>
                <span>•</span>
                <span>
                  Stock: <strong className="text-indigoHeritage">{product.stock} available</strong>
                </span>
              </div>

              {/* Quantity & Add */}
              <div className="flex items-center gap-3 pt-2">
                <div className="flex items-center border border-ivory-300 rounded-xl bg-ivory">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="px-3.5 py-2.5 font-bold text-indigoHeritage"
                  >
                    -
                  </button>
                  <span className="px-3 font-bold text-sm">{qty}</span>
                  <button
                    onClick={() => setQty(Math.min(product.stock, qty + 1))}
                    className="px-3.5 py-2.5 font-bold text-indigoHeritage"
                  >
                    +
                  </button>
                </div>

                <button
                  disabled={product.stock <= 0}
                  onClick={() => addItem(product, qty)}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-xl bg-terracotta text-white font-semibold hover:bg-terracotta-600 disabled:opacity-40 transition-colors shadow-warm"
                >
                  <ShoppingBag className="w-4 h-4" />
                  {product.stock > 0 ? 'Add to Craft Bag' : 'Currently Sold Out'}
                </button>
              </div>
            </div>

            {/* DIGITAL AUTHENTICITY & STORY CARD */}
            <div className="bg-indigoHeritage text-ivory rounded-3xl p-6 sm:p-7 shadow-heritage border border-mustard/40 space-y-5">
              <div className="flex items-start justify-between gap-4 border-b border-white/15 pb-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-mustard font-bold">
                    <ShieldCheck className="w-4 h-4" /> Digital Authenticity & Story Card
                  </span>
                  <h2 className="font-serif text-2xl font-bold mt-1">
                    Crafted by {product.artisan_name}
                  </h2>
                </div>
                {product.gi_cert_number && (
                  <div className="text-right">
                    <span className="text-[10px] uppercase text-ivory/60 block">GI Registry ID</span>
                    <code className="text-xs font-bold text-mustard">{product.gi_cert_number}</code>
                  </div>
                )}
              </div>

              {/* Artisan Bio Row */}
              <div className="flex items-center gap-4">
                <img
                  src={product.artisan_avatar}
                  alt={product.artisan_name}
                  className="w-16 h-16 rounded-2xl object-cover border-2 border-mustard shrink-0"
                />
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-1.5 text-mustard font-semibold">
                    <MapPin className="w-3.5 h-3.5" />
                    {product.artisan_village}, {product.artisan_district}, {product.artisan_state}
                  </div>
                  <p className="text-ivory/85 leading-relaxed">{product.artisan_bio}</p>
                </div>
              </div>

              {/* Craft Specs Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
                  <span className="text-[10px] uppercase tracking-wider text-mustard font-bold flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> Raw Materials Used
                  </span>
                  <p className="text-xs text-ivory/95 mt-1 leading-relaxed">{product.materials}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-white/10 border border-white/10">
                  <span className="text-[10px] uppercase tracking-wider text-mustard font-bold flex items-center gap-1">
                    <Hammer className="w-3 h-3" /> Time & Lineage
                  </span>
                  <p className="text-xs text-ivory/95 mt-1">
                    <strong>{product.hours_to_craft} artisan hours</strong> invested •{' '}
                    {product.heritage_years || 20}+ years family tradition
                  </p>
                  <p className="text-[11px] text-emerald-300 mt-1 flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" />
                    {product.gi_verified ? 'Verified by Kalasetu Craft Council' : 'Cluster Origin Authenticated'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
