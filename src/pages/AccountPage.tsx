import React, { useCallback, useEffect, useState } from 'react';
import { Bell, LogOut, MapPin, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKes } from '../data/demoData';
import {
  cancelOrderByCustomer,
  cancelReservationByCustomer,
  getUserOrders,
  getUserReservations,
  updateUserProfile,
} from '../services/firestoreService';
import type { Order, Reservation, SavedAddress } from '../types';

type Tab = 'orders' | 'reservations' | 'profile' | 'notifications';

const ORDER_STEPS = ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed'];

export const AccountPage: React.FC = () => {
  const {
    user,
    profile,
    staffRole,
    logout,
    navigate,
    setAuthModalOpen,
    refreshProfile,
    notifications,
    readNotification,
    showToast,
  } = useApp();

  const [tab, setTab] = useState<Tab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(false);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [addresses, setAddresses] = useState<SavedAddress[]>(profile?.savedAddresses || []);
  const [newLabel, setNewLabel] = useState('');
  const [newStreet, setNewStreet] = useState('');
  const [newArea, setNewArea] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setDisplayName(profile?.displayName || user?.displayName || '');
    setPhone(profile?.phone || '');
    setAddresses(profile?.savedAddresses || []);
  }, [profile, user]);

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [ordList, resList] = await Promise.all([
        getUserOrders(user.uid),
        getUserReservations(user.uid),
      ]);
      setOrders(ordList);
      setReservations(resList);
    } catch (err) {
      console.warn('Account fetch warning:', err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-serif text-4xl font-semibold text-[#1A1918]">Your Account</h1>
        <p className="text-sm text-[#57514A]">
          Sign in to track your orders, view table reservations, save delivery addresses, and manage notifications.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateUserProfile(user.uid, { displayName, phone, savedAddresses: addresses });
      await refreshProfile();
      showToast('Profile saved.', 'success');
    } catch {
      showToast('Could not update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = () => {
    if (!newLabel.trim() || !newStreet.trim() || !newArea.trim()) return;
    if (addresses.length >= 5) {
      showToast('You can save up to 5 addresses.', 'info');
      return;
    }
    setAddresses((prev) => [
      ...prev,
      { id: `addr-${Date.now()}`, label: newLabel.trim(), street: newStreet.trim(), area: newArea.trim() },
    ]);
    setNewLabel('');
    setNewStreet('');
    setNewArea('');
  };

  const handleCancelOrder = async (orderId: string) => {
    await cancelOrderByCustomer(orderId);
    showToast('Order cancelled.', 'info');
    await loadAccountData();
  };

  const handleCancelReservation = async (id: string) => {
    await cancelReservationByCustomer(id);
    showToast('Reservation cancelled.', 'info');
    await loadAccountData();
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#1A1918]/10">
        <div>
          <p className="text-xs text-[#6B6359]">
            {staffRole ? `Team Role: ${staffRole}` : 'Customer Account'}
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918] mt-0.5">
            {profile?.displayName || user.displayName || 'Welcome'}
          </h1>
          <p className="text-sm text-[#57514A]">{user.email}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {staffRole && (
            <button
              onClick={() => navigate('admin')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#B85437] text-white text-sm font-medium cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Dashboard
            </button>
          )}
          <button
            onClick={() => void logout()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#1A1918]/20 text-sm font-medium hover:bg-white cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'orders', label: `Orders (${orders.length})` },
            { id: 'reservations', label: `Reservations (${reservations.length})` },
            { id: 'profile', label: 'Profile & Addresses' },
            { id: 'notifications', label: `Notifications${unreadCount ? ` (${unreadCount})` : ''}` },
          ] as { id: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              tab === t.id
                ? 'bg-[#1A1918] text-[#FAF7F2]'
                : 'bg-white text-[#4A453F] border border-[#1A1918]/10 hover:border-[#1A1918]/30'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && <p className="text-sm text-[#6B6359]">Loading account records…</p>}

      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-10 text-center space-y-3">
              <h2 className="font-serif text-2xl text-[#1A1918]">No orders yet</h2>
              <p className="text-sm text-[#6B6359]">Browse the menu to place your first online order.</p>
              <button
                onClick={() => navigate('menu')}
                className="px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            orders.map((order) => {
              const stepIdx = ORDER_STEPS.indexOf(order.status);
              return (
                <div key={order.id} className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#1A1918]/8">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#1A1918]">{order.orderRef}</p>
                      <p className="text-xs text-[#6B6359] capitalize mt-0.5">
                        {order.fulfillmentType} · Payment: {order.paymentStatus.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="font-mono text-base font-semibold text-[#1A1918] tabular-nums">
                        {formatKes(order.totalKes)}
                      </p>
                      <p className="text-xs font-medium capitalize text-[#8C6B2D]">
                        Status: {order.status.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  {/* Step Tracker */}
                  {stepIdx >= 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-[11px]">
                      {ORDER_STEPS.map((st, idx) => (
                        <div key={st} className="space-y-1">
                          <div className={`h-1.5 rounded-full ${idx <= stepIdx ? 'bg-[#B85437]' : 'bg-[#EAE3D6]'}`} />
                          <p className={`capitalize truncate ${idx <= stepIdx ? 'text-[#1A1918] font-medium' : 'text-[#8A8176]'}`}>
                            {st.replace(/_/g, ' ')}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <ul className="space-y-1 text-sm text-[#4A453F]">
                    {order.items.map((item, idx) => (
                      <li key={`${item.itemId}-${idx}`} className="flex justify-between gap-4 tabular-nums">
                        <span>
                          {item.quantity}× {item.name}
                          {item.customizationLabel ? ` (${item.customizationLabel})` : ''}
                        </span>
                        <span className="font-mono text-xs">{formatKes(item.lineTotalKes)}</span>
                      </li>
                    ))}
                  </ul>

                  {order.status === 'pending' && (
                    <button
                      onClick={() => void handleCancelOrder(order.id)}
                      className="text-xs font-medium text-[#96412A] hover:underline cursor-pointer"
                    >
                      Cancel Pending Order
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'reservations' && (
        <div className="space-y-4">
          {reservations.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-10 text-center space-y-3">
              <h2 className="font-serif text-2xl text-[#1A1918]">No table bookings yet</h2>
              <button
                onClick={() => navigate('reservations')}
                className="px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
              >
                Book a Table
              </button>
            </div>
          ) : (
            reservations.map((res) => (
              <div key={res.id} className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-mono text-sm font-semibold text-[#1A1918]">{res.bookingRef}</p>
                  <p className="text-sm text-[#4A453F] tabular-nums">
                    {res.date} at {res.timeSlot} · {res.guests} Guest(s)
                  </p>
                  {res.specialRequests && (
                    <p className="text-xs text-[#6B6359]">Note: {res.specialRequests}</p>
                  )}
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-medium capitalize text-[#8C6B2D]">{res.status}</span>
                  {(res.status === 'pending' || res.status === 'confirmed') && (
                    <button
                      onClick={() => void handleCancelReservation(res.id)}
                      className="text-xs font-medium text-[#96412A] hover:underline cursor-pointer"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-[#1A1918]/10 p-6 sm:p-8 space-y-6 max-w-2xl">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Display Name</label>
              <input
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#4A453F] mb-1.5">Phone Number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0712 345 678"
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#1A1918]/10">
            <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Saved Delivery Addresses</h2>
            {addresses.map((addr) => (
              <div key={addr.id} className="flex items-center justify-between gap-3 bg-[#FAF7F2] rounded-lg px-4 py-3 text-sm">
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#8C6B2D]" />
                  <strong>{addr.label}:</strong> {addr.street}, {addr.area}
                </span>
                <button
                  type="button"
                  onClick={() => setAddresses((prev) => prev.filter((a) => a.id !== addr.id))}
                  className="text-[#8A8176] hover:text-[#96412A] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}

            {addresses.length < 5 && (
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
                <input
                  placeholder="Label (Home)"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                />
                <input
                  placeholder="Street / Apt"
                  value={newStreet}
                  onChange={(e) => setNewStreet(e.target.value)}
                  className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Area"
                    value={newArea}
                    onChange={(e) => setNewArea(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddAddress}
                    aria-label="Add address"
                    className="px-3 rounded-lg bg-[#EFE9DD] hover:bg-[#E4DCCD] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="px-6 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium hover:bg-[#B85437] transition-colors cursor-pointer"
          >
            {savingProfile ? 'Saving…' : 'Save Profile'}
          </button>
        </form>
      )}

      {tab === 'notifications' && (
        <div className="space-y-3 max-w-2xl">
          {notifications.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-10 text-center text-sm text-[#6B6359]">
              No notifications yet.
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                  n.read ? 'bg-white border-[#1A1918]/8' : 'bg-[#EFE9DD]/70 border-[#B8924A]/40'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Bell className={`w-4 h-4 mt-0.5 shrink-0 ${n.read ? 'text-[#8A8176]' : 'text-[#B85437]'}`} />
                  <div>
                    <p className="text-sm font-semibold text-[#1A1918]">{n.title}</p>
                    <p className="text-xs text-[#57514A] mt-0.5">{n.message}</p>
                  </div>
                </div>
                {!n.read && (
                  <button
                    onClick={() => void readNotification(n.id)}
                    className="text-xs font-medium text-[#8C6B2D] hover:underline shrink-0 cursor-pointer"
                  >
                    Mark read
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
