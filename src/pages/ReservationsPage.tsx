import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, Loader2, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_IMAGES } from '../data/demoData';
import { createReservation } from '../services/firestoreService';

export const ReservationsPage: React.FC = () => {
  const { settings, user, profile, setAuthModalOpen, showToast, navigate, refreshNotifications } =
    useApp();

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [date, setDate] = useState(tomorrow);
  const [timeSlot, setTimeSlot] = useState(settings.bookingSlots[5] || '18:30');
  const [guests, setGuests] = useState(2);
  const [customerName, setCustomerName] = useState(profile?.displayName || user?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState(profile?.phone || '');
  const [specialRequests, setSpecialRequests] = useState('');
  const [checking, setChecking] = useState(false);
  const [availabilityNote, setAvailabilityNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setAvailabilityNote(null);

    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    const name = customerName.trim() || profile?.displayName || user.displayName || '';
    if (!name || !customerPhone.trim()) {
      setError('Please enter your name and contact phone number.');
      return;
    }

    setChecking(true);
    try {
      const checkRes = await fetch('/api/reservations/check-availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          date,
          timeSlot,
          guests,
          existingGuestsBooked: 0,
          seatingCapacity: settings.seatingCapacity,
        }),
      });
      const checkData = await checkRes.json();
      if (!checkRes.ok || !checkData.available) {
        setError(checkData.error || checkData.message || 'That slot is fully booked.');
        return;
      }

      setAvailabilityNote(checkData.message);

      await createReservation({
        userId: user.uid,
        bookingRef: checkData.bookingRef,
        customerName: name,
        customerEmail: user.email || '',
        customerPhone: customerPhone.trim(),
        date,
        timeSlot,
        guests,
        ...(specialRequests.trim() ? { specialRequests: specialRequests.trim() } : {}),
        status: 'pending',
      });

      setConfirmedRef(checkData.bookingRef);
      await refreshNotifications();
      showToast(`Reservation ${checkData.bookingRef} submitted.`, 'success');
    } catch {
      setError('Unable to submit reservation right now. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
        {/* Form */}
        <div className="space-y-8">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-[#8C6B2D]">Table Reservations</p>
            <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
              Reserve Your Table
            </h1>
            <p className="text-sm sm:text-base text-[#57514A] leading-relaxed">
              Dining room capacity is {settings.seatingCapacity} seats. Bookings are checked against capacity before saving and can be cancelled up to {settings.cancellationHours} hours prior.
            </p>
          </div>

          {confirmedRef ? (
            <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-8 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-[#2E6B46]/10 text-[#2E6B46] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div>
                <p className="text-xs text-[#6B6359]">Booking Reference</p>
                <p className="font-mono text-2xl font-semibold text-[#1A1918] mt-1">
                  {confirmedRef}
                </p>
              </div>
              <p className="text-sm text-[#4A453F] leading-relaxed">
                Your table request for <span className="font-medium tabular-nums">{guests} guest(s)</span> on{' '}
                <span className="font-medium tabular-nums">{date}</span> at{' '}
                <span className="font-medium tabular-nums">{timeSlot}</span> is pending confirmation from our host desk.
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <button
                  onClick={() => navigate('account')}
                  className="px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
                >
                  View My Reservations
                </button>
                <button
                  onClick={() => setConfirmedRef(null)}
                  className="px-5 py-2.5 rounded-lg border border-[#1A1918]/20 text-sm font-medium cursor-pointer"
                >
                  Book Another Table
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#4A453F] mb-1.5">
                    <CalendarDays className="w-3.5 h-3.5" />
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    min={new Date().toISOString().slice(0, 10)}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#4A453F] mb-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Guests
                  </label>
                  <select
                    value={guests}
                    onChange={(e) => setGuests(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums focus:border-[#B8924A] focus:outline-none cursor-pointer"
                  >
                    {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((num) => (
                      <option key={num} value={num}>
                        {num} {num === 1 ? 'Guest' : 'Guests'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#4A453F]">
                  <Clock className="w-3.5 h-3.5" />
                  Preferred Time Slot
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {settings.bookingSlots.map((slot) => (
                    <button
                      type="button"
                      key={slot}
                      onClick={() => setTimeSlot(slot)}
                      className={`py-2 px-2 rounded-lg text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                        timeSlot === slot
                          ? 'bg-[#1A1918] text-[#FAF7F2] border-[#1A1918]'
                          : 'bg-[#FAF7F2] text-[#1A1918] border-[#1A1918]/12 hover:border-[#B8924A]'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                    Guest Name
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="0712 345 678"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums focus:border-[#B8924A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                  Special Requests (Optional)
                </label>
                <textarea
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Anniversary seating, dietary notes, high chair..."
                  className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none resize-none"
                />
              </div>

              {availabilityNote && (
                <p className="text-xs text-[#2E6B46] bg-[#2E6B46]/10 px-3 py-2 rounded-lg">
                  {availabilityNote}
                </p>
              )}
              {error && (
                <p className="text-xs text-[#96412A] bg-[#B85437]/10 px-3 py-2 rounded-lg">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={checking}
                className="w-full py-3 rounded-xl bg-[#B85437] text-white text-sm font-medium hover:bg-[#96412A] transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {checking && <Loader2 className="w-4 h-4 animate-spin" />}
                {user ? 'Request Reservation' : 'Sign In & Reserve Table'}
              </button>
            </form>
          )}
        </div>

        {/* Visual Companion */}
        <div className="rounded-2xl overflow-hidden bg-[#1A1918] min-h-[380px] relative">
          <img
            src={BRAND_IMAGES.interior}
            alt="Evening ambiance inside The Savour House"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1A1918]/90 via-transparent to-transparent"
          />
          <div className="absolute bottom-0 inset-x-0 p-8 text-[#FAF7F2] space-y-2">
            <h2 className="font-serif text-2xl font-semibold">Evening Dining &amp; Private Groups</h2>
            <p className="text-sm text-[#D6CFC2] leading-relaxed">
              For parties larger than 12 guests or private courtyard events, message our host team directly from the Contact page.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
