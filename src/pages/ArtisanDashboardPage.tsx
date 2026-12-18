import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IndianRupee,
  PackagePlus,
  Boxes,
  Truck,
  Camera,
  Award,
  Globe,
  CheckCircle2,
  Trash2,
  Wallet,
  UserCog,
  Mail,
  Phone,
  Search,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatINR, getEffectivePrice } from '../lib/api';
import { Artisan, LanguageCode, Order, Product } from '../types';
import { VoiceInputButton } from '../components/VoiceInputButton';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

const UI_COPY: Record<
  LanguageCode,
  {
    studioTitle: string;
    earnings: string;
    pendingUpi: string;
    addCraft: string;
    myInventory: string;
    ordersLabel: string;
    profileLabel: string;
    publishBtn: string;
  }
> = {
  en: {
    studioTitle: 'My Artisan Studio',
    earnings: 'Total Earnings',
    pendingUpi: 'Ready for UPI Payout',
    addCraft: 'Add New Craft',
    myInventory: 'My Inventory',
    ordersLabel: 'My Orders',
    profileLabel: 'My Profile',
    publishBtn: 'Publish Craft Listing',
  },
  hi: {
    studioTitle: 'मेरा कारीगर स्टूडियो',
    earnings: 'कुल कमाई',
    pendingUpi: 'UPI भुगतान शेष',
    addCraft: 'नया शिल्प जोड़ें',
    myInventory: 'मेरा स्टॉक',
    ordersLabel: 'मेरे ऑर्डर',
    profileLabel: 'मेरी प्रोफ़ाइल',
    publishBtn: 'शिल्प प्रकाशित करें',
  },
  kn: {
    studioTitle: 'ನನ್ನ ಕುಶಲಕರ್ಮಿ ಸ್ಟುಡಿಯೋ',
    earnings: 'ಒಟ್ಟು ಗಳಿಕೆ',
    pendingUpi: 'UPI ಪಾವತಿ ಬಾಕಿ',
    addCraft: 'ಹೊಸ ಕಲೆ ಸೇರಿಸಿ',
    myInventory: 'ನನ್ನ ಸಂಗ್ರಹ',
    ordersLabel: 'ನನ್ನ ಆರ್ಡರ್‌ಗಳು',
    profileLabel: 'ನನ್ನ ಪ್ರೊಫೈಲ್',
    publishBtn: 'ಕಲೆಯನ್ನು ಪ್ರಕಟಿಸಿ',
  },
  te: {
    studioTitle: 'నా కళాకారుల స్టూడియో',
    earnings: 'మొత్తం ఆదాయం',
    pendingUpi: 'UPI చెల్లింపు సిద్ధం',
    addCraft: 'కొత్త కళను జోడించండి',
    myInventory: 'నా స్టాక్',
    ordersLabel: 'నా ఆర్డర్లు',
    profileLabel: 'నా ప్రొఫైల్',
    publishBtn: 'కళను ప్రచురించండి',
  },
  ta: {
    studioTitle: 'என் கைவினைஞர் ஸ்டுடியோ',
    earnings: 'மொத்த வருவாய்',
    pendingUpi: 'UPI கட்டணம் தயார்',
    addCraft: 'புதிய கைவினை சேர்க்கவும்',
    myInventory: 'என் இருப்பு',
    ordersLabel: 'என் ஆர்டர்கள்',
    profileLabel: 'என் சுயவிவரம்',
    publishBtn: 'படைப்பை வெளியிடுங்கள்',
  },
};

export const ArtisanDashboardPage: React.FC = () => {
  const { user, artisanProfile, language, setLanguage, updateArtisanProfileState } = useAuth();
  const t = UI_COPY[language] || UI_COPY.en;
  const pt = PAGE_TRANSLATIONS[getPageLang(language)];

  const [myStudio, setMyStudio] = useState<Artisan | null>(artisanProfile);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<'add' | 'inventory' | 'orders' | 'profile'>('add');
  const [loadingStudio, setLoadingStudio] = useState(true);

  // Add Product Form State
  const [title, setTitle] = useState('');
  const [craftForm, setCraftForm] = useState('Lacquerware Woodcraft');
  const [description, setDescription] = useState('');
  const [productImages, setProductImages] = useState<string[]>([]);
  const [priceInr, setPriceInr] = useState('');
  const [stock, setStock] = useState('');
  const [materials, setMaterials] = useState('');
  const [artisanLocation, setArtisanLocation] = useState('');
  const [stateName, setStateName] = useState('');
  const [district, setDistrict] = useState('');
  const [sizeWeight, setSizeWeight] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [shippingDetails, setShippingDetails] = useState('');
  const [giTagged, setGiTagged] = useState(false);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [inventorySearch, setInventorySearch] = useState('');

  // Studio Profile Edit State
  const [profName, setProfName] = useState('');
  const [profCraft, setProfCraft] = useState('');
  const [profState, setProfState] = useState('');
  const [profDistrict, setProfDistrict] = useState('');
  const [profVillage, setProfVillage] = useState('');
  const [profUpi, setProfUpi] = useState('');
  const [profBio, setProfBio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  const loadOwnStudio = async (userId: number) => {
    setLoadingStudio(true);
    try {
      const studio = await apiFetch<Artisan>(`/api/artisans/me?user_id=${userId}`);
      setMyStudio(studio);
      updateArtisanProfileState(studio);

      const cleanState = studio.state && studio.state !== 'India' ? studio.state : '';
      const cleanDistrict = studio.district && studio.district !== 'Your District' ? studio.district : '';
      const cleanVillage = studio.village && studio.village !== 'Your Village' ? studio.village : '';
      setStateName(cleanState);
      setDistrict(cleanDistrict);
      setArtisanLocation([cleanVillage, cleanDistrict, cleanState].filter(Boolean).join(', '));

      setProfName(studio.name);
      setProfCraft(studio.craft_specialty);
      setProfState(studio.state);
      setProfDistrict(studio.district);
      setProfVillage(studio.village);
      setProfUpi(studio.payout_upi || '');
      setProfBio(studio.bio);

      const [ownProducts, ownOrders] = await Promise.all([
        apiFetch<Product[]>(`/api/products?artisan_id=${studio.id}&include_all=1`),
        apiFetch<Order[]>(`/api/orders?artisan_id=${studio.id}`),
      ]);
      setProducts(ownProducts);
      setOrders(ownOrders);
    } finally {
      setLoadingStudio(false);
    }
  };

  useEffect(() => {
    if (user && user.role === 'artisan') {
      loadOwnStudio(user.id);
    } else {
      setMyStudio(null);
      setProducts([]);
      setOrders([]);
      setLoadingStudio(false);
    }
  }, [user?.id, user?.role]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setProductImages((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const addPresetImage = (url: string) => {
    setProductImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
  };

  const removeImageAt = (index: number) => {
    setProductImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!myStudio) return;
    setFormError('');
    setSuccessMsg('');

    if (
      !title.trim() ||
      !craftForm.trim() ||
      !description.trim() ||
      productImages.length === 0 ||
      !priceInr ||
      Number(priceInr) <= 0 ||
      stock === '' ||
      Number(stock) < 0 ||
      !materials.trim() ||
      !artisanLocation.trim()
    ) {
      setFormError(
        'Please complete all required fields: Name, Category, Description, Product Images (at least 1), Price, Available Quantity, Materials Used, and Artisan Location.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiFetch<Product>('/api/products', {
        method: 'POST',
        body: JSON.stringify({
          artisan_id: myStudio.id,
          title: title.trim(),
          craft_form: craftForm,
          description: description.trim(),
          images: productImages,
          image_url: productImages[0],
          price_inr: Number(priceInr),
          stock: Number(stock),
          materials: materials.trim(),
          artisan_location: artisanLocation.trim(),
          state: stateName || myStudio.state,
          district: district || myStudio.district,
          size_weight: sizeWeight.trim(),
          discount_percent: discountPercent ? Number(discountPercent) : 0,
          shipping_details: shippingDetails.trim(),
          gi_tagged: giTagged,
          behind_craft_image_url: myStudio.avatar_url || '/images/artisan-lakshmi.svg',
        }),
      });
      setTitle('');
      setDescription('');
      setProductImages([]);
      setPriceInr('');
      setStock('');
      setMaterials('');
      setSizeWeight('');
      setDiscountPercent('');
      setShippingDetails('');
      setSuccessMsg('Craft listed live! Buyers can now discover and purchase directly from your studio.');
      await loadOwnStudio(user!.id);
      setActiveTab('inventory');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not publish product.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setSuccessMsg('');
    try {
      const updated = await apiFetch<Artisan>('/api/artisans/me', {
        method: 'PATCH',
        body: JSON.stringify({
          user_id: user.id,
          name: profName,
          craft_specialty: profCraft,
          state: profState,
          district: profDistrict,
          village: profVillage,
          payout_upi: profUpi,
          bio: profBio,
        }),
      });
      setMyStudio(updated);
      updateArtisanProfileState(updated);
      setSuccessMsg('Your studio profile has been updated.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleOrderStatus = async (orderId: number, status: Order['status']) => {
    const updated = await apiFetch<Order>(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? { ...o, status: updated.status } : o)));
  };

  const handleDeleteProduct = async (id: number) => {
    await apiFetch(`/api/products/${id}`, { method: 'DELETE' });
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  if (!user || user.role !== 'artisan') {
    return (
      <div className="bg-heritage-pattern min-h-screen py-16 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-ivory-300 p-8 text-center space-y-4 shadow-heritage">
          <h2 className="font-serif text-3xl font-bold text-indigoHeritage">Artisan Studio Access</h2>
          <p className="text-sm text-charcoal-light">
            Please sign in or register with an <strong>Artisan / Seller</strong> account to view your personal studio, crafts, and earnings.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/login"
              className="px-6 py-3 rounded-full bg-terracotta text-white font-semibold hover:bg-terracotta-600 transition-colors"
            >
              Artisan Login
            </Link>
            <Link
              to="/register?role=seller"
              className="px-6 py-3 rounded-full border border-indigoHeritage text-indigoHeritage font-semibold hover:bg-indigoHeritage hover:text-ivory transition-colors"
            >
              Join as Artisan
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-heritage-pattern min-h-screen py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        {/* Logged-in Artisan's Personal Studio Header */}
        <div className="bg-indigoHeritage text-ivory rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-heritage">
          <div className="flex items-center gap-4">
            <img
              src={myStudio?.avatar_url || user.avatar_url || '/images/artisan-lakshmi.svg'}
              alt={myStudio?.name || user.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-mustard"
            />
            <div>
              <span className="text-[11px] uppercase tracking-widest text-mustard font-bold">
                {t.studioTitle}
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl font-bold">
                {myStudio?.name || user.name}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ivory/80 mt-0.5">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-mustard" /> {user.email}
                </span>
                {user.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-mustard" /> {user.phone}
                  </span>
                )}
                <span>
                  {myStudio?.village}, {myStudio?.state} • UPI: {myStudio?.payout_upi || 'Not set'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1.5 rounded-xl self-start sm:self-center">
            <Globe className="w-4 h-4 text-mustard" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as LanguageCode)}
              className="bg-transparent text-xs font-semibold text-ivory focus:outline-none"
            >
              <option value="en" className="text-charcoal">English</option>
              <option value="hi" className="text-charcoal">हिन्दी</option>
              <option value="kn" className="text-charcoal">ಕನ್ನಡ</option>
              <option value="te" className="text-charcoal">తెలుగు</option>
              <option value="ta" className="text-charcoal">தமிழ்</option>
            </select>
          </div>
        </div>

        {/* Visual Icon-Driven KPI Cards (Strictly Own Data) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-ivory-300 p-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-2">
              <IndianRupee className="w-5 h-5" />
            </div>
            <div className="text-xs text-charcoal-muted font-semibold">{t.earnings}</div>
            <div className="text-2xl font-bold text-indigoHeritage mt-0.5">
              {formatINR(myStudio?.total_earnings || 0)}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-ivory-300 p-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-mustard/20 text-mustard-700 flex items-center justify-center mb-2">
              <Wallet className="w-5 h-5" />
            </div>
            <div className="text-xs text-charcoal-muted font-semibold">{t.pendingUpi}</div>
            <div className="text-2xl font-bold text-terracotta mt-0.5">
              {formatINR(myStudio?.pending_payout || 0)}
            </div>
            <span className="text-[10px] text-emerald-700 font-semibold">Auto-settles every Friday</span>
          </div>

          <div className="bg-white rounded-2xl border border-ivory-300 p-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-terracotta/10 text-terracotta flex items-center justify-center mb-2">
              <Boxes className="w-5 h-5" />
            </div>
            <div className="text-xs text-charcoal-muted font-semibold">{t.myInventory}</div>
            <div className="text-2xl font-bold text-indigoHeritage mt-0.5">{products.length} Crafts</div>
          </div>

          <div className="bg-white rounded-2xl border border-ivory-300 p-4 shadow-sm">
            <div className="w-10 h-10 rounded-xl bg-indigoHeritage/10 text-indigoHeritage flex items-center justify-center mb-2">
              <Truck className="w-5 h-5" />
            </div>
            <div className="text-xs text-charcoal-muted font-semibold">{t.ordersLabel}</div>
            <div className="text-2xl font-bold text-indigoHeritage mt-0.5">{orders.length} Orders</div>
          </div>
        </div>

        {/* Mobile-First Large Icon Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
          <button
            onClick={() => setActiveTab('add')}
            className={`p-3 sm:p-4 rounded-2xl border font-semibold text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-2 transition-all ${activeTab === 'add'
                ? 'bg-terracotta text-white border-terracotta shadow-warm'
                : 'bg-white text-indigoHeritage border-ivory-300'
              }`}
          >
            <PackagePlus className="w-5 h-5" />
            <span>{t.addCraft}</span>
          </button>

          <button
            onClick={() => setActiveTab('inventory')}
            className={`p-3 sm:p-4 rounded-2xl border font-semibold text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-2 transition-all ${activeTab === 'inventory'
                ? 'bg-terracotta text-white border-terracotta shadow-warm'
                : 'bg-white text-indigoHeritage border-ivory-300'
              }`}
          >
            <Boxes className="w-5 h-5" />
            <span>{t.myInventory} ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('orders')}
            className={`p-3 sm:p-4 rounded-2xl border font-semibold text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-2 transition-all ${activeTab === 'orders'
                ? 'bg-terracotta text-white border-terracotta shadow-warm'
                : 'bg-white text-indigoHeritage border-ivory-300'
              }`}
          >
            <Truck className="w-5 h-5" />
            <span>{t.ordersLabel} ({orders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`p-3 sm:p-4 rounded-2xl border font-semibold text-xs sm:text-sm flex flex-col sm:flex-row items-center justify-center gap-2 transition-all ${activeTab === 'profile'
                ? 'bg-terracotta text-white border-terracotta shadow-warm'
                : 'bg-white text-indigoHeritage border-ivory-300'
              }`}
          >
            <UserCog className="w-5 h-5" />
            <span>{t.profileLabel}</span>
          </button>
        </div>

        {successMsg && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5" /> {successMsg}
          </div>
        )}

        {loadingStudio ? (
          <div className="h-64 rounded-3xl bg-ivory-200 animate-pulse" />
        ) : (
          <>
            {/* TAB 1: ADD PRODUCT */}
            {activeTab === 'add' && (
              <form
                onSubmit={handleCreateProduct}
                noValidate
                className="bg-white rounded-3xl border border-ivory-300 p-6 sm:p-8 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-6"
              >
                {formError && (
                  <div className="lg:col-span-12 p-3.5 rounded-xl bg-terracotta/10 border border-terracotta/30 text-terracotta text-xs font-semibold">
                    {formError}
                  </div>
                )}

                {/* Product Images (Required) */}
                <div className="lg:col-span-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                      {pt.studioImages} <span className="text-terracotta">*</span>
                    </label>
                    <span className="text-[11px] font-semibold text-indigoHeritage">
                      {productImages.length} added
                    </span>
                  </div>

                  <div className="relative rounded-2xl overflow-hidden border-2 border-dashed border-terracotta/40 bg-ivory aspect-[4/3] flex items-center justify-center">
                    {productImages.length > 0 ? (
                      <img src={productImages[0]} alt="Primary product" className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-center px-6 space-y-1">
                        <Camera className="w-10 h-10 text-terracotta/60 mx-auto" />
                        <p className="text-xs font-semibold text-indigoHeritage">
                          Upload 1 or more product photos
                        </p>
                        <p className="text-[11px] text-charcoal-muted">
                          Or tap a studio sample below
                        </p>
                      </div>
                    )}
                    <label className="absolute inset-x-3 bottom-3 py-2.5 px-4 rounded-xl bg-indigoHeritage/90 text-ivory text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer hover:bg-terracotta transition-colors">
                      <Camera className="w-4 h-4" /> Upload Product Images
                      <input type="file" accept="image/*" multiple onChange={handlePhotoUpload} className="hidden" />
                    </label>
                  </div>

                  {productImages.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {productImages.map((img, idx) => (
                        <div key={idx} className="relative w-16 h-14 rounded-lg overflow-hidden border border-ivory-300">
                          <img src={img} alt={`Upload ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => removeImageAt(idx)}
                            className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-terracotta text-white flex items-center justify-center"
                            title="Remove image"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-1">
                    <span className="text-[11px] text-charcoal-muted font-medium block">Quick Studio Samples:</span>
                    <div className="flex gap-2">
                      {['/images/craft-channapatna.jpg', '/images/craft-madhubani.jpg', '/images/craft-bluepottery.svg', '/images/craft-pochampally.jpg'].map(
                        (preset) => (
                          <button
                            type="button"
                            key={preset}
                            onClick={() => addPresetImage(preset)}
                            className="w-14 h-11 rounded-lg overflow-hidden border border-ivory-300 hover:border-terracotta"
                          >
                            <img src={preset} alt="Preset" className="w-full h-full object-cover" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                </div>

                {/* Required & Optional Fields */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioProductName} <span className="text-terracotta">*</span>
                      </label>
                      <input
                        required
                        placeholder="e.g., Hand-Turned Lacquerware Peacock Set"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioCategory} <span className="text-terracotta">*</span>
                      </label>
                      <select
                        required
                        value={craftForm}
                        onChange={(e) => setCraftForm(e.target.value)}
                        className="w-full px-3 py-3 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      >
                        <option>Lacquerware Woodcraft</option>
                        <option>Madhubani Painting</option>
                        <option>Ikat Handloom</option>
                        <option>Blue Pottery</option>
                        <option>Warli Tribal Art</option>
                        <option>Terracotta Sculpture</option>
                        <option>Block Printing</option>
                        <option>Handwoven & Painted Textile</option>
                      </select>
                    </div>
                  </div>

                  {/* Description with 4-Language Voice Recognition */}
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted">
                        {pt.studioDescription} <span className="text-terracotta">*</span>{' '}
                        <span className="normal-case font-medium text-charcoal-muted">(4-Language AI Voice)</span>
                      </label>
                      <VoiceInputButton
                        defaultLang={language}
                        continuous
                        onTranscript={(spoken) =>
                          setDescription((prev) => (prev.trim() ? `${prev.trim()} ${spoken}` : spoken))
                        }
                      />
                    </div>
                    <textarea
                      required
                      rows={3}
                      placeholder="Describe motifs, natural pigments, and heritage technique—or tap Speak to dictate in English, ಕನ್ನಡ, हिन्दी, or தமிழ்..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioPrice} <span className="text-terracotta">*</span>
                      </label>
                      <input
                        required
                        type="number"
                        min={1}
                        placeholder="e.g., 1800"
                        value={priceInr}
                        onChange={(e) => setPriceInr(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm font-bold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioQty} <span className="text-terracotta">*</span>
                      </label>
                      <input
                        required
                        type="number"
                        min={0}
                        placeholder="e.g., 5"
                        value={stock}
                        onChange={(e) => setStock(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioMaterials} <span className="text-terracotta">*</span>
                      </label>
                      <input
                        required
                        placeholder="e.g., Ivory Wood, Turmeric & Lac"
                        value={materials}
                        onChange={(e) => setMaterials(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                        {pt.studioLocation} <span className="text-terracotta">*</span>
                      </label>
                      <input
                        required
                        placeholder="Village, District, State"
                        value={artisanLocation}
                        onChange={(e) => setArtisanLocation(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>
                  </div>

                  {/* Optional Fields */}
                  <div className="pt-2 border-t border-ivory-200 space-y-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-indigoHeritage block">
                      {pt.studioOptional}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                          {pt.studioSizeWeight}
                        </label>
                        <input
                          placeholder="e.g., 12 × 8 inches • 650 g"
                          value={sizeWeight}
                          onChange={(e) => setSizeWeight(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                          {pt.studioDiscount}
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={90}
                          placeholder="e.g., 10"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-charcoal-muted mb-1">
                        {pt.studioShipping}
                      </label>
                      <input
                        placeholder="e.g., Eco-friendly craft box • Dispatches within 3 days across India"
                        value={shippingDetails}
                        onChange={(e) => setShippingDetails(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>
                  </div>

                  <label className="inline-flex items-center gap-2 cursor-pointer px-4 py-2.5 rounded-xl bg-mustard/15 border border-mustard/40">
                    <input
                      type="checkbox"
                      checked={giTagged}
                      onChange={(e) => setGiTagged(e.target.checked)}
                      className="accent-terracotta w-4 h-4"
                    />
                    <Award className="w-4 h-4 text-mustard-700" />
                    <span className="text-xs font-bold text-indigoHeritage">
                      Request GI-Tag Verification Badge
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-terracotta text-white font-semibold hover:bg-terracotta-600 transition-colors shadow-warm"
                  >
                    {submitting ? 'Publishing...' : t.publishBtn}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 2: OWN INVENTORY (with 4-Language Voice Search) */}
            {activeTab === 'inventory' && (
              products.length === 0 ? (
                <div className="bg-white rounded-2xl border border-ivory-300 p-10 text-center space-y-3">
                  <h3 className="font-serif text-2xl font-bold text-indigoHeritage">
                    No crafts listed in your studio yet
                  </h3>
                  <p className="text-sm text-charcoal-muted">
                    Use <strong>{t.addCraft}</strong> to publish your first handmade creation directly to buyers.
                  </p>
                  <button
                    onClick={() => setActiveTab('add')}
                    className="px-5 py-2.5 rounded-full bg-terracotta text-white text-xs font-semibold"
                  >
                    + {t.addCraft}
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-ivory-300 p-3 flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={inventorySearch}
                        onChange={(e) => setInventorySearch(e.target.value)}
                        placeholder="Search your inventory by name or voice..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-ivory border border-ivory-300 text-sm"
                      />
                    </div>
                    <VoiceInputButton
                      defaultLang={language}
                      compact
                      onInterim={(interim) => setInventorySearch(interim)}
                      onTranscript={(spoken) => setInventorySearch(spoken)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {products
                      .filter((p) => {
                        if (!inventorySearch.trim()) return true;
                        const q = inventorySearch.toLowerCase();
                        return (
                          p.title.toLowerCase().includes(q) ||
                          p.craft_form.toLowerCase().includes(q) ||
                          p.materials.toLowerCase().includes(q)
                        );
                      })
                      .map((p) => {
                        const finalPrice = getEffectivePrice(p.price_inr, p.discount_percent);
                        return (
                          <div
                            key={p.id}
                            className="bg-white rounded-2xl border border-ivory-300 p-4 flex items-center gap-4 shadow-sm"
                          >
                            <img
                              src={p.image_url}
                              alt={p.title}
                              className="w-20 h-20 rounded-xl object-cover shrink-0 bg-ivory-200"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[11px] font-bold text-terracotta uppercase">{p.craft_form}</span>
                                {p.gi_verified === 1 && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-mustard text-indigoHeritage font-bold">
                                    GI Verified
                                  </span>
                                )}
                                {p.discount_percent ? (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold">
                                    {p.discount_percent}% OFF
                                  </span>
                                ) : null}
                              </div>
                              <h3 className="font-serif text-lg font-bold text-indigoHeritage truncate">{p.title}</h3>
                              <div className="text-xs text-charcoal-muted mt-1">
                                <strong>{formatINR(finalPrice)}</strong> • Qty: <strong>{p.stock}</strong> •{' '}
                                {p.artisan_location || `${p.district}, ${p.state}`}
                              </div>
                            </div>
                            <button
                              onClick={() => handleDeleteProduct(p.id)}
                              className="p-2 text-charcoal-muted hover:text-terracotta rounded-xl hover:bg-terracotta/10"
                              title="Remove listing"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )
            )}

            {/* TAB 3: OWN ORDER TRACKING */}
            {activeTab === 'orders' && (
              <div className="space-y-4">
                {orders.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-ivory-300 p-10 text-center text-sm text-charcoal-muted">
                    No incoming orders for your studio yet.
                  </div>
                ) : (
                  orders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white rounded-2xl border border-ivory-300 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-indigoHeritage">{order.order_code}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-mustard/20 text-mustard-700">
                            {order.status}
                          </span>
                        </div>
                        <p className="text-xs text-charcoal-light">
                          Buyer: <strong>{order.buyer_name}</strong> • {order.city}, {order.state} ({order.pin_code})
                        </p>
                        <p className="text-xs font-semibold text-terracotta">
                          Your Payout: {formatINR(order.subtotal_inr)} ({order.items.length} item(s))
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          value={order.status}
                          onChange={(e) => handleOrderStatus(order.id, e.target.value as Order['status'])}
                          className="px-3.5 py-2 rounded-xl bg-ivory border border-ivory-300 text-xs font-semibold text-indigoHeritage"
                        >
                          <option value="Confirmed">Confirmed</option>
                          <option value="Crafting">Crafting</option>
                          <option value="Dispatched">Dispatched</option>
                          <option value="Delivered">Delivered</option>
                        </select>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: OWN STUDIO PROFILE */}
            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-3xl border border-ivory-300 p-6 sm:p-8 shadow-sm space-y-4"
              >
                <h2 className="font-serif text-2xl font-bold text-indigoHeritage">
                  Your Personal Artisan Details
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      Studio / Artisan Name
                    </label>
                    <input
                      required
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      Craft Specialty
                    </label>
                    <input
                      required
                      value={profCraft}
                      onChange={(e) => setProfCraft(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      Village / Town
                    </label>
                    <input
                      required
                      value={profVillage}
                      onChange={(e) => setProfVillage(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      District
                    </label>
                    <input
                      required
                      value={profDistrict}
                      onChange={(e) => setProfDistrict(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      State
                    </label>
                    <input
                      required
                      value={profState}
                      onChange={(e) => setProfState(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                      UPI ID (For Direct Payouts)
                    </label>
                    <input
                      placeholder="yourname@upi"
                      value={profUpi}
                      onChange={(e) => setProfUpi(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-muted mb-1">
                    Craft Lineage & Bio
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={profBio}
                    onChange={(e) => setProfBio(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-ivory border border-ivory-300 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-3 rounded-xl bg-indigoHeritage text-ivory font-semibold hover:bg-terracotta transition-colors"
                >
                  {savingProfile ? 'Saving...' : 'Save My Studio Details'}
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
};
