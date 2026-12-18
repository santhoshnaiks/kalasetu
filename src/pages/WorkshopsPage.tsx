import React, { useEffect, useState } from 'react';
import { Calendar, Clock, MapPin, Video, Users, Sparkles, CheckCircle2, X } from 'lucide-react';
import { apiFetch, formatINR } from '../lib/api';
import { Workshop } from '../types';
import { useAuth } from '../context/AuthContext';
import { getPageLang, PAGE_TRANSLATIONS } from '../lib/i18n';

export const WorkshopsPage: React.FC = () => {
  const { user, language } = useAuth();
  const t = PAGE_TRANSLATIONS[getPageLang(language)];
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [modeFilter, setModeFilter] = useState<'All' | 'Online Live' | 'In-Person Studio'>('All');
  const [loading, setLoading] = useState(true);

  const [selectedWorkshop, setSelectedWorkshop] = useState<Workshop | null>(null);
  const [attendeeName, setAttendeeName] = useState(user?.name || '');
  const [attendeeEmail, setAttendeeEmail] = useState(user?.email || '');
  const [attendeePhone, setAttendeePhone] = useState('');
  const [seats, setSeats] = useState(1);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadWorkshops = () => {
    setLoading(true);
    apiFetch<Workshop[]>('/api/workshops')
      .then(setWorkshops)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadWorkshops();
  }, []);

  const openBooking = (w: Workshop) => {
    setSelectedWorkshop(w);
    setAttendeeName(user?.name || '');
    setAttendeeEmail(user?.email || '');
    setBookingError('');
    setBookingSuccess(false);
    setSeats(1);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkshop) return;
    setBookingError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ workshop: Workshop }>(`/api/workshops/${selectedWorkshop.id}/book`, {
        method: 'POST',
        body: JSON.stringify({
          user_id: user?.id || null,
          attendee_name: attendeeName,
          attendee_email: attendeeEmail,
          attendee_phone: attendeePhone,
          seats,
        }),
      });
      setWorkshops((prev) => prev.map((w) => (w.id === res.workshop.id ? { ...w, seats_booked: res.workshop.seats_booked } : w)));
      setBookingSuccess(true);
    } catch (err: unknown) {
      setBookingError(err instanceof Error ? err.message : 'Booking failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = workshops.filter((w) => modeFilter === 'All' || w.mode === modeFilter);

  return (
    <div className="bg-heritage-pattern min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-terracotta font-bold">
              {t.wkEyebrow}
            </span>
            <h1 className="font-serif text-4xl sm:text-5xl font-bold text-indigoHeritage mt-1">
              {t.wkTitle}
            </h1>
            <p className="text-sm text-charcoal-light mt-1 max-w-2xl">
              {t.wkSubtitle}
            </p>
          </div>

          <div className="flex bg-white p-1 rounded-full border border-ivory-300 self-start">
            {(['All', 'Online Live', 'In-Person Studio'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setModeFilter(m)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  modeFilter === m ? 'bg-indigoHeritage text-ivory' : 'text-charcoal-light hover:text-terracotta'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2].map((n) => (
              <div key={n} className="h-80 rounded-3xl bg-ivory-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {filtered.map((w) => {
              const seatsLeft = w.seats_total - w.seats_booked;
              return (
                <div
                  key={w.id}
                  className="bg-white rounded-3xl border border-ivory-300 overflow-hidden shadow-sm hover:shadow-heritage transition-all flex flex-col sm:flex-row"
                >
                  <div className="sm:w-52 h-56 sm:h-auto relative shrink-0 bg-ivory-200">
                    <img src={w.image_url} alt={w.title} className="w-full h-full object-cover" />
                    <span
                      className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shadow ${
                        w.mode === 'Online Live'
                          ? 'bg-indigoHeritage text-ivory'
                          : 'bg-mustard text-indigoHeritage'
                      }`}
                    >
                      {w.mode === 'Online Live' ? <Video className="w-3 h-3" /> : <MapPin className="w-3 h-3" />}
                      {w.mode}
                    </span>
                  </div>

                  <div className="p-6 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                        {w.craft_form} • Hosted by {w.artisan_name}
                      </span>
                      <h2 className="font-serif text-2xl font-bold text-indigoHeritage mt-1 leading-snug">
                        {w.title}
                      </h2>
                      <p className="text-xs text-charcoal-light mt-2 leading-relaxed">{w.description}</p>
                    </div>

                    <div className="space-y-1.5 text-xs text-charcoal-muted bg-ivory/70 p-3 rounded-xl border border-ivory-200">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-terracotta shrink-0" />
                        <span>{w.schedule_date}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="w-3.5 h-3.5 text-indigoHeritage shrink-0" />
                        <span>{w.duration_hours} hours • {w.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-mustard-600 shrink-0" />
                        <span>Includes: {w.materials_included}</span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between gap-3">
                      <div>
                        <span className="text-xl font-bold text-indigoHeritage">{formatINR(w.price_inr)}</span>
                        <span className="flex items-center gap-1 text-[11px] font-semibold text-terracotta">
                          <Users className="w-3 h-3" /> {seatsLeft} of {w.seats_total} seats left
                        </span>
                      </div>
                      <button
                        disabled={seatsLeft <= 0}
                        onClick={() => openBooking(w)}
                        className="px-5 py-2.5 rounded-xl bg-terracotta text-white text-xs font-semibold hover:bg-terracotta-600 disabled:opacity-40 transition-colors"
                      >
                        {seatsLeft > 0 ? t.wkBookSeat : t.wkFull}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {selectedWorkshop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigoHeritage/60 backdrop-blur-sm p-4">
          <div className="bg-ivory w-full max-w-md rounded-2xl shadow-2xl border border-ivory-300 overflow-hidden">
            <div className="bg-indigoHeritage text-ivory px-6 py-4 flex items-center justify-between">
              <div>
                <h3 className="font-serif text-xl font-bold">Reserve Workshop Seat</h3>
                <p className="text-xs text-ivory/75 truncate max-w-[280px]">{selectedWorkshop.title}</p>
              </div>
              <button onClick={() => setSelectedWorkshop(null)} className="p-1 rounded-full hover:bg-white/10">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6">
              {bookingSuccess ? (
                <div className="text-center py-4 space-y-3">
                  <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                  <h4 className="font-serif text-2xl font-bold text-indigoHeritage">Seat Confirmed!</h4>
                  <p className="text-xs text-charcoal-light">
                    Your booking for <strong>{seats} seat(s)</strong> with {selectedWorkshop.artisan_name} is confirmed. Joining link & kit tracking have been sent to {attendeeEmail}.
                  </p>
                  <button
                    onClick={() => setSelectedWorkshop(null)}
                    className="w-full py-2.5 rounded-xl bg-indigoHeritage text-ivory text-sm font-semibold"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleBook} className="space-y-3">
                  {bookingError && (
                    <div className="p-2.5 rounded-xl bg-terracotta/10 text-terracotta text-xs font-semibold">
                      {bookingError}
                    </div>
                  )}
                  <input
                    required
                    placeholder="Full Name"
                    value={attendeeName}
                    onChange={(e) => setAttendeeName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                  />
                  <input
                    required
                    type="email"
                    placeholder="Email Address"
                    value={attendeeEmail}
                    onChange={(e) => setAttendeeEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                  />
                  <input
                    required
                    placeholder="10-Digit WhatsApp / Mobile"
                    value={attendeePhone}
                    onChange={(e) => setAttendeePhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-ivory-300 text-sm"
                  />
                  <div className="flex items-center justify-between bg-white px-3.5 py-2.5 rounded-xl border border-ivory-300">
                    <span className="text-xs font-semibold text-indigoHeritage">Number of Seats</span>
                    <input
                      type="number"
                      min={1}
                      max={selectedWorkshop.seats_total - selectedWorkshop.seats_booked}
                      value={seats}
                      onChange={(e) => setSeats(Math.max(1, Number(e.target.value)))}
                      className="w-16 text-center border border-ivory-300 rounded-lg py-1 text-sm font-bold"
                    />
                  </div>
                  <div className="flex justify-between text-sm font-bold text-indigoHeritage pt-2">
                    <span>Total Fee (Direct to Artisan)</span>
                    <span className="text-terracotta">{formatINR(selectedWorkshop.price_inr * seats)}</span>
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-terracotta text-white font-semibold hover:bg-terracotta-600 transition-colors"
                  >
                    {submitting ? 'Booking...' : 'Confirm & Pay'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
