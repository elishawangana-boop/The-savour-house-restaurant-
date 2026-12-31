import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  CalendarDays,
  Database,
  Image as ImageIcon,
  LayoutDashboard,
  Mail,
  Plus,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
  UtensilsCrossed,
  UserCog,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKes } from '../data/demoData';
import {
  deleteGalleryItemAdmin,
  deleteMenuItemAdmin,
  deletePromotionAdmin,
  getActivityLogsAdmin,
  getAllOrdersAdmin,
  getAllReservationsAdmin,
  getContactMessagesAdmin,
  getCustomersAdmin,
  getStaffAdmin,
  resolveContactMessage,
  saveCategoryAdmin,
  saveGalleryItemAdmin,
  saveMenuItemAdmin,
  savePromotionAdmin,
  saveSettingsAdmin,
  saveStaffAdmin,
  seedDemoDataToFirestore,
  updateOrderStatusAdmin,
  updateReservationStatusAdmin,
} from '../services/firestoreService';
import type {
  ActivityLog,
  ContactMessage,
  GalleryCategory,
  MenuItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Reservation,
  ReservationStatus,
  RestaurantSettings,
  StaffMember,
  StaffRole,
  UserProfile,
} from '../types';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'reservations'
  | 'menu'
  | 'promotions'
  | 'gallery'
  | 'customers'
  | 'reports'
  | 'messages'
  | 'staff'
  | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: React.ReactNode; roles: StaffRole[] }[] = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" />, roles: ['OWNER', 'MANAGER', 'STAFF'] },
  { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" />, roles: ['OWNER', 'MANAGER', 'STAFF'] },
  { id: 'reservations', label: 'Reservations', icon: <CalendarDays className="w-4 h-4" />, roles: ['OWNER', 'MANAGER', 'STAFF'] },
  { id: 'menu', label: 'Menu', icon: <UtensilsCrossed className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'promotions', label: 'Promotions', icon: <Tag className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'gallery', label: 'Gallery', icon: <ImageIcon className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'reports', label: 'Reports', icon: <BarChart3 className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'messages', label: 'Messages', icon: <Mail className="w-4 h-4" />, roles: ['OWNER', 'MANAGER'] },
  { id: 'staff', label: 'Staff Roles', icon: <UserCog className="w-4 h-4" />, roles: ['OWNER'] },
  { id: 'settings', label: 'Settings', icon: <Settings className="w-4 h-4" />, roles: ['OWNER'] },
];

export const AdminDashboardPage: React.FC = () => {
  const {
    user,
    staffRole,
    setAuthModalOpen,
    categories,
    menuItems,
    promotions,
    gallery,
    settings,
    catalogSeeded,
    refreshCatalog,
    showToast,
  } = useApp();

  const allowedTabs = useMemo(
    () => (staffRole ? NAV_ITEMS.filter((n) => n.roles.includes(staffRole)) : []),
    [staffRole]
  );

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [orders, setOrders] = useState<Order[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);

  // Order filter
  const [orderSearch, setOrderSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<string>('all');
  const [rejectionDraft, setRejectionDraft] = useState<Record<string, string>>({});

  // Menu form
  const [editingDishId, setEditingDishId] = useState<string | undefined>(undefined);
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('1200');
  const [dishCatSlug, setDishCatSlug] = useState(categories[0]?.slug || 'main-courses');
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [dishAvailable, setDishAvailable] = useState(true);
  const [dishFeatured, setDishFeatured] = useState(false);
  const [dishPopular, setDishPopular] = useState(false);

  // Category quick form
  const [catName, setCatName] = useState('');

  // Promo form
  const [promoCode, setPromoCode] = useState('');
  const [promoTitle, setPromoTitle] = useState('');
  const [promoType, setPromoType] = useState<'percent' | 'fixed'>('percent');
  const [promoVal, setPromoVal] = useState('10');
  const [promoMin, setPromoMin] = useState('1000');
  const [promoExpires, setPromoExpires] = useState('2027-06-30');

  // Gallery form
  const [galTitle, setGalTitle] = useState('');
  const [galCat, setGalCat] = useState<GalleryCategory>('food');
  const [galUrl, setGalUrl] = useState('');
  const [galCaption, setGalCaption] = useState('');

  // Staff form
  const [newStaffUid, setNewStaffUid] = useState('');
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffRole>('STAFF');
  const [newStaffArea, setNewStaffArea] = useState('Kitchen & Dispatch');

  // Settings form
  const [settingsDraft, setSettingsDraft] = useState<RestaurantSettings>(settings);

  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);

  const actor = useMemo(
    () => ({ uid: user?.uid || '', email: user?.email || '' }),
    [user]
  );

  const loadOperationalData = useCallback(async () => {
    if (!user || !staffRole) return;
    setLoadingData(true);
    try {
      const [ordList, resList] = await Promise.all([
        getAllOrdersAdmin(),
        getAllReservationsAdmin(),
      ]);
      setOrders(ordList);
      setReservations(resList);

      if (staffRole === 'OWNER' || staffRole === 'MANAGER') {
        const [custList, logList, msgList] = await Promise.all([
          getCustomersAdmin(),
          getActivityLogsAdmin(),
          getContactMessagesAdmin(),
        ]);
        setCustomers(custList);
        setLogs(logList);
        setMessages(msgList);
      }

      if (staffRole === 'OWNER') {
        const sList = await getStaffAdmin();
        setStaffList(sList);
      }
    } catch (err) {
      console.warn('Admin load warning:', err);
      showToast('Some admin records could not be loaded.', 'error');
    } finally {
      setLoadingData(false);
    }
  }, [user, staffRole, showToast]);

  useEffect(() => {
    void loadOperationalData();
  }, [loadOperationalData]);

  // Metrics derived from real Firestore records
  const totalRevenue = useMemo(
    () =>
      orders
        .filter((o) => o.status !== 'cancelled' && o.status !== 'rejected')
        .reduce((sum, o) => sum + o.totalKes, 0),
    [orders]
  );
  const pendingOrders = orders.filter((o) => o.status === 'pending').length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayReservations = reservations.filter((r) => r.date === todayStr).length;

  const popularDishesStat = useMemo(() => {
    const counts = new Map<string, number>();
    for (const o of orders) {
      if (o.status === 'cancelled' || o.status === 'rejected') continue;
      for (const item of o.items) {
        counts.set(item.name, (counts.get(item.name) || 0) + item.quantity);
      }
    }
    return Array.from(counts.entries())
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 6);
  }, [orders]);

  const revenueChartData = useMemo(() => {
    const buckets: Record<string, number> = {
      pending: 0,
      confirmed: 0,
      preparing: 0,
      ready: 0,
      completed: 0,
    };
    for (const o of orders) {
      if (o.status in buckets) buckets[o.status] += o.totalKes;
    }
    return Object.entries(buckets).map(([status, revenue]) => ({
      status: status.replace(/_/g, ' '),
      revenue,
    }));
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'all' && o.status !== orderFilter) return false;
      if (q) {
        return (
          o.orderRef.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, orderFilter, orderSearch]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-5">
        <h1 className="font-serif text-4xl font-semibold text-[#1A1918]">
          Restaurant Administration
        </h1>
        <p className="text-sm text-[#57514A]">
          Sign in with an authorized team account to access The Savour House management dashboard.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-3 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  if (!staffRole) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-[#1A1918]">Access Restricted</h1>
        <p className="text-sm text-[#57514A]">
          Your account ({user.email}) is registered as a customer. Ask the restaurant OWNER to assign a team role (STAFF, MANAGER, or OWNER) before accessing this dashboard.
        </p>
      </div>
    );
  }

  const handleSeedDatabase = async () => {
    setSeeding(true);
    try {
      await seedDemoDataToFirestore(actor);
      await refreshCatalog();
      await loadOperationalData();
      showToast('Demonstration catalog initialized in Firestore.', 'success');
    } catch {
      showToast('Database seed failed. Check Firestore rules and owner access.', 'error');
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveDish = async (e: React.FormEvent) => {
    e.preventDefault();
    const cat = categories.find((c) => c.slug === dishCatSlug);
    try {
      await saveMenuItemAdmin(
        {
          ...(editingDishId ? { id: editingDishId } : {}),
          name: dishName.trim(),
          description: dishDesc.trim(),
          priceKes: Number(dishPrice),
          categorySlug: dishCatSlug,
          categoryName: cat?.name || dishCatSlug,
          imageUrl: dishImageUrl.trim() || undefined,
          available: dishAvailable,
          featured: dishFeatured,
          popular: dishPopular,
        },
        actor
      );
      setEditingDishId(undefined);
      setDishName('');
      setDishDesc('');
      setDishPrice('1200');
      setDishImageUrl('');
      await refreshCatalog();
      showToast('Dish saved to menu.', 'success');
    } catch {
      showToast('Could not save dish.', 'error');
    }
  };

  const startEditDish = (item: MenuItem) => {
    setEditingDishId(item.id);
    setDishName(item.name);
    setDishDesc(item.description);
    setDishPrice(String(item.priceKes));
    setDishCatSlug(item.categorySlug);
    setDishImageUrl(item.imageUrl || '');
    setDishAvailable(item.available);
    setDishFeatured(item.featured);
    setDishPopular(item.popular);
  };

  return (
    <div className="min-h-[82vh] bg-[#FAF7F2]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <aside className="lg:w-60 shrink-0 space-y-6">
          <div className="pb-4 border-b border-[#1A1918]/10">
            <p className="text-xs font-medium text-[#8C6B2D]">Management Console</p>
            <h1 className="font-serif text-2xl font-semibold text-[#1A1918] mt-0.5">
              Operations
            </h1>
            <p className="text-xs text-[#6B6359] mt-1">Role: {staffRole}</p>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0">
            {allowedTabs.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-[#1A1918] text-[#FAF7F2]'
                    : 'text-[#4A453F] hover:bg-[#1A1918]/5'
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>

          {staffRole === 'OWNER' && !catalogSeeded && (
            <div className="bg-white rounded-xl border border-[#B8924A]/40 p-4 space-y-2.5">
              <p className="text-xs font-semibold text-[#1A1918]">Firestore Setup</p>
              <p className="text-xs text-[#57514A] leading-relaxed">
                Seed the sample Kenyan &amp; international menu, gallery, promotions, and settings into your live database once.
              </p>
              <button
                disabled={seeding}
                onClick={() => void handleSeedDatabase()}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-[#B85437] text-white text-xs font-medium hover:bg-[#96412A] cursor-pointer disabled:opacity-50"
              >
                <Database className="w-3.5 h-3.5" />
                {seeding ? 'Seeding…' : 'Initialize Demo Data'}
              </button>
            </div>
          )}
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          {loadingData && <p className="text-xs text-[#6B6359]">Refreshing database records…</p>}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Orders', value: orders.length },
                  { label: 'Pending Orders', value: pendingOrders },
                  { label: "Today's Bookings", value: todayReservations },
                  { label: 'Revenue (Valid)', value: formatKes(totalRevenue), mono: true },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-1.5"
                  >
                    <p className="text-xs text-[#6B6359]">{stat.label}</p>
                    <p className={`text-2xl font-semibold text-[#1A1918] tabular-nums ${stat.mono ? 'font-mono text-xl' : ''}`}>
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-4">
                  <h2 className="font-serif text-xl font-semibold text-[#1A1918]">
                    Revenue by Order Stage
                  </h2>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={revenueChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5DFD5" />
                        <XAxis dataKey="status" tick={{ fontSize: 11, fill: '#57514A' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#57514A' }} />
                        <Tooltip />
                        <Bar dataKey="revenue" fill="#B85437" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3">
                  <h2 className="font-serif text-xl font-semibold text-[#1A1918]">
                    Recent Activity
                  </h2>
                  {logs.length === 0 ? (
                    <p className="text-sm text-[#6B6359] py-6">
                      No operational logs yet. Actions on orders, menu items, and bookings appear here automatically.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#1A1918]/8 text-sm">
                      {logs.slice(0, 6).map((log) => (
                        <li key={log.id} className="py-2.5">
                          <p className="text-[#1A1918] font-medium text-xs">{log.action}</p>
                          <p className="text-xs text-[#57514A]">{log.summary}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'orders' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  placeholder="Search by ref, name, or phone..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="flex-1 px-3.5 py-2 rounded-lg bg-white border border-[#1A1918]/12 text-sm"
                />
                <select
                  value={orderFilter}
                  onChange={(e) => setOrderFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-lg bg-white border border-[#1A1918]/12 text-sm"
                >
                  <option value="all">All Statuses</option>
                  {['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'rejected', 'cancelled'].map((s) => (
                    <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                  ))}
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-10 text-center text-sm text-[#6B6359]">
                  No orders found yet. Orders placed via checkout appear here immediately.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOrders.map((ord) => (
                    <div key={ord.id} className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#1A1918]/8">
                        <div>
                          <p className="font-mono text-sm font-semibold text-[#1A1918]">{ord.orderRef}</p>
                          <p className="text-xs text-[#6B6359]">
                            {ord.customerName} · {ord.customerPhone} · {ord.fulfillmentType}
                            {ord.deliveryAddress ? ` · ${ord.deliveryAddress}` : ''}
                          </p>
                        </div>
                        <span className="font-mono text-base font-semibold tabular-nums text-[#1A1918]">
                          {formatKes(ord.totalKes)}
                        </span>
                      </div>

                      <div className="text-xs text-[#4A453F] space-y-1">
                        {ord.items.map((it, idx) => (
                          <p key={idx}>
                            {it.quantity}× {it.name} {it.customizationLabel ? `(${it.customizationLabel})` : ''}
                          </p>
                        ))}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <select
                          aria-label={`Order status for ${ord.orderRef}`}
                          value={ord.status}
                          onChange={(e) => {
                            const nextStatus = e.target.value as OrderStatus;
                            void updateOrderStatusAdmin(
                              ord,
                              {
                                status: nextStatus,
                                rejectionReason: nextStatus === 'rejected' ? rejectionDraft[ord.id] || 'Kitchen capacity full' : undefined,
                              },
                              actor
                            ).then(loadOperationalData);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                        >
                          {['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'completed', 'rejected', 'cancelled'].map((s) => (
                            <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>

                        <select
                          aria-label={`Payment status for ${ord.orderRef}`}
                          value={ord.paymentStatus}
                          onChange={(e) => {
                            void updateOrderStatusAdmin(
                              ord,
                              { paymentStatus: e.target.value as PaymentStatus },
                              actor
                            ).then(loadOperationalData);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                        >
                          {['pending', 'awaiting_verification', 'paid', 'failed', 'cash_on_delivery', 'cash_on_collection'].map((s) => (
                            <option key={s} value={s}>Pay: {s.replace(/_/g, ' ')}</option>
                          ))}
                        </select>

                        <input
                          placeholder="Rejection reason (optional)"
                          value={rejectionDraft[ord.id] || ''}
                          onChange={(e) => setRejectionDraft((p) => ({ ...p, [ord.id]: e.target.value }))}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/12 text-xs flex-1 min-w-[160px]"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reservations' && (
            <div className="bg-white rounded-xl border border-[#1A1918]/10 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#1A1918]/10 text-xs text-[#6B6359]">
                  <tr>
                    <th className="py-3 px-4">Ref</th>
                    <th className="py-3 px-4">Guest</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4 text-right">Party</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1918]/8">
                  {reservations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-[#6B6359]">
                        No reservations submitted yet.
                      </td>
                    </tr>
                  ) : (
                    reservations.map((res) => (
                      <tr key={res.id} className="hover:bg-[#FAF7F2]/60">
                        <td className="py-3 px-4 font-mono text-xs">{res.bookingRef}</td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-[#1A1918]">{res.customerName}</p>
                          <p className="text-xs text-[#6B6359]">{res.customerPhone}</p>
                        </td>
                        <td className="py-3 px-4 tabular-nums text-xs">
                          {res.date} · {res.timeSlot}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">{res.guests}</td>
                        <td className="py-3 px-4">
                          <select
                            value={res.status}
                            onChange={(e) => {
                              void updateReservationStatusAdmin(
                                res,
                                e.target.value as ReservationStatus,
                                actor
                              ).then(loadOperationalData);
                            }}
                            className="px-2.5 py-1 rounded bg-[#FAF7F2] border border-[#1A1918]/15 text-xs"
                          >
                            {['pending', 'confirmed', 'rejected', 'cancelled', 'completed'].map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'menu' && (
            <div className="space-y-6">
              <form onSubmit={handleSaveDish} className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-4">
                <h2 className="font-serif text-xl font-semibold text-[#1A1918]">
                  {editingDishId ? 'Edit Menu Dish' : 'Add New Menu Dish'}
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input required placeholder="Dish name" value={dishName} onChange={(e) => setDishName(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                  <input required type="number" min="0" placeholder="Price (KSh)" value={dishPrice} onChange={(e) => setDishPrice(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums" />
                  <select value={dishCatSlug} onChange={(e) => setDishCatSlug(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm">
                    {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                  </select>
                </div>
                <textarea required rows={2} placeholder="Description" value={dishDesc} onChange={(e) => setDishDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm resize-none" />
                <input placeholder="Image URL (optional)" value={dishImageUrl} onChange={(e) => setDishImageUrl(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                <div className="flex flex-wrap gap-5 text-xs">
                  <label className="flex items-center gap-2"><input type="checkbox" checked={dishAvailable} onChange={(e) => setDishAvailable(e.target.checked)} /> Available</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={dishFeatured} onChange={(e) => setDishFeatured(e.target.checked)} /> Featured</label>
                  <label className="flex items-center gap-2"><input type="checkbox" checked={dishPopular} onChange={(e) => setDishPopular(e.target.checked)} /> Popular</label>
                </div>
                <div className="flex gap-2">
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium cursor-pointer">
                    {editingDishId ? 'Update Dish' : 'Save Dish'}
                  </button>
                  {editingDishId && (
                    <button type="button" onClick={() => setEditingDishId(undefined)} className="px-4 py-2 rounded-lg border border-[#1A1918]/20 text-xs cursor-pointer">
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5 flex gap-2 items-center">
                <input placeholder="Quick add category name..." value={catName} onChange={(e) => setCatName(e.target.value)} className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                <button
                  onClick={() => {
                    if (!catName.trim()) return;
                    const slug = catName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
                    void saveCategoryAdmin({ name: catName.trim(), slug, sortOrder: categories.length + 1, active: true }, actor).then(async () => {
                      setCatName('');
                      await refreshCatalog();
                      showToast('Category added.', 'success');
                    });
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#EFE9DD] text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>

              <div className="bg-white rounded-xl border border-[#1A1918]/10 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="border-b border-[#1A1918]/10 text-xs text-[#6B6359]">
                    <tr>
                      <th className="py-3 px-4">Dish</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4 text-right">Price</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1918]/8">
                    {menuItems.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 px-4 font-medium">{item.name}</td>
                        <td className="py-3 px-4 text-xs text-[#6B6359]">{item.categoryName}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs">{formatKes(item.priceKes)}</td>
                        <td className="py-3 px-4 text-xs">{item.available ? 'Available' : 'Sold out'}</td>
                        <td className="py-3 px-4 text-right space-x-3 text-xs">
                          <button onClick={() => startEditDish(item)} className="text-[#8C6B2D] hover:underline cursor-pointer">Edit</button>
                          <button
                            onClick={() => void deleteMenuItemAdmin(item.id, item.name, actor).then(refreshCatalog)}
                            className="text-[#96412A] hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'promotions' && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void savePromotionAdmin({
                    code: promoCode,
                    title: promoTitle,
                    discountType: promoType,
                    discountValue: Number(promoVal),
                    minOrderKes: Number(promoMin),
                    expiresAt: promoExpires,
                    active: true,
                  }, actor).then(async () => {
                    setPromoCode('');
                    setPromoTitle('');
                    await refreshCatalog();
                    showToast('Promotion saved.', 'success');
                  });
                }}
                className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3"
              >
                <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Create Offer</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <input required placeholder="CODE (e.g. DINNER15)" value={promoCode} onChange={(e) => setPromoCode(e.target.value.toUpperCase())} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm font-mono uppercase" />
                  <input required placeholder="Offer title" value={promoTitle} onChange={(e) => setPromoTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                  <input required type="date" value={promoExpires} onChange={(e) => setPromoExpires(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <select value={promoType} onChange={(e) => setPromoType(e.target.value as 'percent' | 'fixed')} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm">
                    <option value="percent">Percentage (%)</option>
                    <option value="fixed">Fixed (KSh)</option>
                  </select>
                  <input required type="number" min="1" placeholder="Value" value={promoVal} onChange={(e) => setPromoVal(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums" />
                  <input required type="number" min="0" placeholder="Min order (KSh)" value={promoMin} onChange={(e) => setPromoMin(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums" />
                </div>
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium cursor-pointer">
                  Save Promotion
                </button>
              </form>

              <div className="space-y-3">
                {promotions.map((p) => (
                  <div key={p.id} className="bg-white rounded-xl border border-[#1A1918]/10 p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-sm font-semibold text-[#B85437]">{p.code}</p>
                      <p className="text-sm text-[#1A1918]">{p.title}</p>
                      <p className="text-xs text-[#6B6359]">
                        {p.discountType === 'percent' ? `${p.discountValue}% off` : formatKes(p.discountValue)} · Min {formatKes(p.minOrderKes)} · Expires {p.expiresAt}
                      </p>
                    </div>
                    <button onClick={() => void deletePromotionAdmin(p.id).then(refreshCatalog)} className="text-[#96412A] cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'gallery' && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveGalleryItemAdmin({ title: galTitle, category: galCat, imageUrl: galUrl, caption: galCaption, featured: false }, actor).then(async () => {
                    setGalTitle('');
                    setGalUrl('');
                    setGalCaption('');
                    await refreshCatalog();
                    showToast('Gallery photo added.', 'success');
                  });
                }}
                className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3"
              >
                <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Add Gallery Image</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Title" value={galTitle} onChange={(e) => setGalTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                  <select value={galCat} onChange={(e) => setGalCat(e.target.value as GalleryCategory)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm">
                    {['food', 'drinks', 'interior', 'exterior', 'events', 'dining'].map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <input required placeholder="Image URL" value={galUrl} onChange={(e) => setGalUrl(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                <input placeholder="Caption" value={galCaption} onChange={(e) => setGalCaption(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium cursor-pointer">
                  Save Image
                </button>
              </form>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {gallery.map((g) => (
                  <div key={g.id} className="bg-white rounded-xl border border-[#1A1918]/10 overflow-hidden">
                    <img src={g.imageUrl} alt={g.title} referrerPolicy="no-referrer" className="w-full h-36 object-cover" />
                    <div className="p-3 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{g.title}</p>
                        <p className="text-xs text-[#6B6359] capitalize">{g.category}</p>
                      </div>
                      <button onClick={() => void deleteGalleryItemAdmin(g.id).then(refreshCatalog)} className="text-[#96412A] cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'customers' && (
            <div className="bg-white rounded-xl border border-[#1A1918]/10 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="border-b border-[#1A1918]/10 text-xs text-[#6B6359]">
                  <tr>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4 text-right">Orders</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1A1918]/8">
                  {customers.length === 0 ? (
                    <tr><td colSpan={4} className="py-8 text-center text-[#6B6359]">No registered customers loaded yet.</td></tr>
                  ) : (
                    customers.map((c) => (
                      <tr key={c.uid}>
                        <td className="py-3 px-4 font-medium">{c.displayName}</td>
                        <td className="py-3 px-4 text-xs text-[#57514A]">{c.email}</td>
                        <td className="py-3 px-4 text-xs tabular-nums">{c.phone || '—'}</td>
                        <td className="py-3 px-4 text-right tabular-nums">{orders.filter((o) => o.userId === c.uid).length}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5">
                  <p className="text-xs text-[#6B6359]">Gross Order Revenue</p>
                  <p className="font-mono text-2xl font-semibold text-[#1A1918] mt-1 tabular-nums">{formatKes(totalRevenue)}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5">
                  <p className="text-xs text-[#6B6359]">Total Reservations</p>
                  <p className="text-2xl font-semibold text-[#1A1918] mt-1 tabular-nums">{reservations.length}</p>
                </div>
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5">
                  <p className="text-xs text-[#6B6359]">Registered Diners</p>
                  <p className="text-2xl font-semibold text-[#1A1918] mt-1 tabular-nums">{customers.length}</p>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3">
                <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Best-Selling Dishes</h2>
                {popularDishesStat.length === 0 ? (
                  <p className="text-sm text-[#6B6359]">Place orders to see dish performance rankings.</p>
                ) : (
                  <ul className="divide-y divide-[#1A1918]/8 text-sm">
                    {popularDishesStat.map((d) => (
                      <li key={d.name} className="py-2.5 flex justify-between tabular-nums">
                        <span>{d.name}</span>
                        <span className="font-mono text-xs font-semibold">{d.qty} sold</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="space-y-3">
              {messages.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#1A1918]/10 p-10 text-center text-sm text-[#6B6359]">
                  No contact inquiries received yet.
                </div>
              ) : (
                messages.map((m) => (
                  <div key={m.id} className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-2">
                    <div className="flex justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm text-[#1A1918]">{m.subject}</p>
                        <p className="text-xs text-[#6B6359]">{m.name} · {m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
                      </div>
                      <span className="text-xs capitalize text-[#8C6B2D]">{m.status}</span>
                    </div>
                    <p className="text-sm text-[#4A453F]">{m.message}</p>
                    {m.status === 'new' && (
                      <button
                        onClick={() => void resolveContactMessage(m.id).then(loadOperationalData)}
                        className="text-xs font-medium text-[#2E6B46] hover:underline cursor-pointer"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'staff' && staffRole === 'OWNER' && (
            <div className="space-y-6">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void saveStaffAdmin({
                    uid: newStaffUid.trim(),
                    displayName: newStaffName.trim(),
                    email: newStaffEmail.trim(),
                    role: newStaffRole,
                    active: true,
                    assignedArea: newStaffArea.trim(),
                  }, actor).then(async () => {
                    setNewStaffUid('');
                    setNewStaffName('');
                    setNewStaffEmail('');
                    await loadOperationalData();
                    showToast('Team member saved.', 'success');
                  });
                }}
                className="bg-white rounded-xl border border-[#1A1918]/10 p-5 space-y-3"
              >
                <h2 className="font-serif text-xl font-semibold text-[#1A1918]">Assign Staff Role</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input required placeholder="Firebase User UID" value={newStaffUid} onChange={(e) => setNewStaffUid(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm font-mono" />
                  <input required placeholder="Display Name" value={newStaffName} onChange={(e) => setNewStaffName(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                  <input required type="email" placeholder="Email" value={newStaffEmail} onChange={(e) => setNewStaffEmail(e.target.value)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                  <select value={newStaffRole} onChange={(e) => setNewStaffRole(e.target.value as StaffRole)} className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm">
                    <option value="STAFF">STAFF</option>
                    <option value="MANAGER">MANAGER</option>
                    <option value="OWNER">OWNER</option>
                  </select>
                </div>
                <input placeholder="Assigned Area" value={newStaffArea} onChange={(e) => setNewStaffArea(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium cursor-pointer">
                  Save Team Member
                </button>
              </form>

              <div className="bg-white rounded-xl border border-[#1A1918]/10 divide-y divide-[#1A1918]/8">
                {staffList.length === 0 ? (
                  <p className="p-6 text-sm text-[#6B6359]">Bootstrapped Owner ({user.email}) is active.</p>
                ) : (
                  staffList.map((s) => (
                    <div key={s.uid} className="p-4 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-medium text-[#1A1918]">{s.displayName}</p>
                        <p className="text-xs text-[#6B6359]">{s.email} · {s.assignedArea}</p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#8C6B2D]">{s.role}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'settings' && staffRole === 'OWNER' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void saveSettingsAdmin(settingsDraft, actor).then(async () => {
                  await refreshCatalog();
                  showToast('Restaurant settings updated.', 'success');
                });
              }}
              className="bg-white rounded-xl border border-[#1A1918]/10 p-6 space-y-4 max-w-2xl"
            >
              <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Restaurant Settings</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#4A453F] mb-1">Restaurant Name</label>
                  <input value={settingsDraft.name} onChange={(e) => setSettingsDraft({ ...settingsDraft, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#4A453F] mb-1">Phone</label>
                  <input value={settingsDraft.phone} onChange={(e) => setSettingsDraft({ ...settingsDraft, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
                </div>
                <div>
                  <label className="block text-xs text-[#4A453F] mb-1">Delivery Fee (KSh)</label>
                  <input type="number" value={settingsDraft.deliveryFeeKes} onChange={(e) => setSettingsDraft({ ...settingsDraft, deliveryFeeKes: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs text-[#4A453F] mb-1">Seating Capacity</label>
                  <input type="number" value={settingsDraft.seatingCapacity} onChange={(e) => setSettingsDraft({ ...settingsDraft, seatingCapacity: Number(e.target.value) })} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#4A453F] mb-1">Address</label>
                <input value={settingsDraft.address} onChange={(e) => setSettingsDraft({ ...settingsDraft, address: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#1A1918]/15 text-sm" />
              </div>
              <div className="flex flex-wrap gap-5 text-xs pt-2">
                <label className="flex items-center gap-2"><input type="checkbox" checked={settingsDraft.mpesaEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, mpesaEnabled: e.target.checked })} /> M-Pesa Enabled</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={settingsDraft.codEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, codEnabled: e.target.checked })} /> Cash on Delivery</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={settingsDraft.cocEnabled} onChange={(e) => setSettingsDraft({ ...settingsDraft, cocEnabled: e.target.checked })} /> Cash on Collection</label>
              </div>
              <button type="submit" className="px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer">
                Save Settings
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
