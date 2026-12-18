import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, Calendar, Mail, Phone, User as UserIcon, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiFetch, formatINR } from '../lib/api';
import { Order } from '../types';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

interface WorkshopBookingRow {
  id: number;
  workshop_id: number;
  workshop_title: string;
  workshop_mode: string;
  schedule_date: string;
  location: string;
  artisan_name: string;
  seats: number;
  total_inr: number;
  status: string;
  created_at: string;
}

export const BuyerAccountPage: React.FC = () => {
  const { user, language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];
  const [orders, setOrders] = useState<Order[]>([]);
  const [bookings, setBookings] = useState<WorkshopBookingRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setBookings([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    Promise.all([
      apiFetch<Order[]>(`/api/orders?user_id=${user.id}`),
      apiFetch<WorkshopBookingRow[]>(`/api/workshop-bookings?user_id=${user.id}`),
    ])
      .then(([ownOrders, ownBookings]) => {
        setOrders(ownOrders);
        setBookings(ownBookings);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  if (!user || user.role !== 'buyer') {
    return (
      <div className="bg-heritage-pattern min-h-screen py-16 px-4">
        <div className="max-w-lg mx-auto bg-white rounded-3xl border border-ivory-300 p-8 text-center space-y-4 shadow-heritage">
          <h2 className="font-serif text-3xl font-bold text-indigoHeritage">Buyer Profile & Orders</h2>
          <p className="text-sm text-charcoal-light">
            Sign in or register as a <strong>Buyer</strong> to view your personal profile, orders, and workshop bookings.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              to="/login"
              className="px-6 py-3 rounded-full bg-terracotta text-white font-semibold hover:bg-terracotta-600"
            >
              Buyer Login
            </Link>
            <Link
              to="/register?role=buyer"
              className="px-6 py-3 rounded-full border border-indigoHeritage text-indigoHeritage font-semibold"
            >
              Create Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-heritage-pattern min-h-screen py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Buyer Profile Card (Strictly Logged-In User's Details) */}
        <div className="bg-indigoHeritage text-ivory rounded-3xl p-6 sm:p-8 shadow-heritage flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-mustard text-indigoHeritage flex items-center justify-center shrink-0">
              <UserIcon className="w-8 h-8" />
            </div>
            <div>
              <span className="text-[11px] uppercase tracking-widest text-mustard font-bold">
                {t.buyerProfileEyebrow}
              </span>
              <h1 className="font-serif text-3xl font-bold">{user.name}</h1>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ivory/80 mt-1">
                <span className="inline-flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-mustard" /> {user.email}
                </span>
                {user.phone && (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-mustard" /> {user.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <Link
            to="/marketplace"
            className="px-5 py-2.5 rounded-full bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-600 self-start sm:self-center"
          >
            Browse Marketplace
          </Link>
        </div>

        {/* Orders & Bookings */}
        {loading ? (
          <div className="h-48 rounded-3xl bg-ivory-200 animate-pulse" />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* My Craft Orders */}
            <section className="bg-white rounded-3xl border border-ivory-300 p-6 shadow-sm space-y-4">
              <h2 className="font-serif text-2xl font-bold text-indigoHeritage flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-terracotta" />
                {t.buyerOrdersTitle} ({orders.length})
              </h2>

              {orders.length === 0 ? (
                <div className="p-6 rounded-2xl bg-ivory/70 border border-ivory-200 text-center space-y-2">
                  <Package className="w-8 h-8 text-charcoal-muted mx-auto" />
                  <p className="text-sm font-semibold text-indigoHeritage">No orders placed yet</p>
                  <p className="text-xs text-charcoal-muted">
                    When you purchase handmade crafts, your order tracking and GST receipts will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {orders.map((o) => (
                    <div key={o.id} className="p-4 rounded-2xl border border-ivory-300 bg-ivory/40 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-indigoHeritage">{o.order_code}</span>
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-mustard/20 text-mustard-700">
                          {o.status}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-light">
                        {o.items.map((i) => `${i.title} ×${i.quantity}`).join(', ')}
                      </p>
                      <div className="flex justify-between text-xs pt-1 border-t border-ivory-200">
                        <span className="text-charcoal-muted">{o.payment_method}</span>
                        <span className="font-bold text-terracotta">{formatINR(o.total_inr)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* My Workshop Bookings */}
            <section className="bg-white rounded-3xl border border-ivory-300 p-6 shadow-sm space-y-4">
              <h2 className="font-serif text-2xl font-bold text-indigoHeritage flex items-center gap-2">
                <Calendar className="w-5 h-5 text-terracotta" />
                {t.buyerBookingsTitle} ({bookings.length})
              </h2>

              {bookings.length === 0 ? (
                <div className="p-6 rounded-2xl bg-ivory/70 border border-ivory-200 text-center space-y-2">
                  <Calendar className="w-8 h-8 text-charcoal-muted mx-auto" />
                  <p className="text-sm font-semibold text-indigoHeritage">No workshop bookings yet</p>
                  <p className="text-xs text-charcoal-muted">
                    Reserve a live online or studio session with master artisans to see your passes here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {bookings.map((b) => (
                    <div key={b.id} className="p-4 rounded-2xl border border-ivory-300 bg-ivory/40 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-serif text-base font-bold text-indigoHeritage">
                          {b.workshop_title}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                          {b.status}
                        </span>
                      </div>
                      <p className="text-xs text-charcoal-light">
                        With {b.artisan_name} • {b.schedule_date}
                      </p>
                      <p className="text-xs font-semibold text-terracotta">
                        {b.seats} seat(s) • {formatINR(b.total_inr)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  );
};
