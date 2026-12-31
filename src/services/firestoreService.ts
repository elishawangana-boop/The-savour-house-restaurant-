import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_OWNER_EMAIL,
  OperationType,
  db,
  handleFirestoreError,
} from '../lib/firebase';
import {
  DEMO_CATEGORIES,
  DEMO_GALLERY,
  DEMO_MENU_ITEMS,
  DEMO_PROMOTIONS,
  DEMO_REVIEWS,
  DEMO_SETTINGS,
} from '../data/demoData';
import type {
  ActivityLog,
  AppNotification,
  ContactMessage,
  GalleryItem,
  MenuCategory,
  MenuItem,
  Order,
  OrderStatus,
  PaymentStatus,
  Promotion,
  Reservation,
  ReservationStatus,
  RestaurantSettings,
  Review,
  StaffMember,
  StaffRole,
  UserProfile,
} from '../types';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export async function getPublicCatalog() {
  try {
    const [settingsSnap, catSnap, itemSnap, promoSnap, reviewSnap, gallerySnap] =
      await Promise.all([
        getDoc(doc(db, 'restaurantSettings', 'main')),
        getDocs(query(collection(db, 'menuCategories'), orderBy('sortOrder', 'asc'), limit(30))),
        getDocs(query(collection(db, 'menuItems'), limit(100))),
        getDocs(query(collection(db, 'promotions'), limit(30))),
        getDocs(query(collection(db, 'reviews'), limit(40))),
        getDocs(query(collection(db, 'gallery'), limit(40))),
      ]);

    return {
      settings: settingsSnap.exists() ? (settingsSnap.data() as RestaurantSettings) : null,
      categories: catSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuCategory, 'id'>) })),
      menuItems: itemSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MenuItem, 'id'>) })),
      promotions: promoSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Promotion, 'id'>) })),
      reviews: reviewSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) })),
      gallery: gallerySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) })),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'publicCatalog');
  }
}

export async function upsertUserProfile(user: {
  uid: string;
  displayName: string | null;
  email: string | null;
  photoURL: string | null;
}): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  try {
    const ref = doc(db, 'users', user.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const profile: Record<string, unknown> = {
      uid: user.uid,
      displayName: (user.displayName || 'Guest Diner').slice(0, 120),
      email: (user.email || '').slice(0, 160),
      role: 'customer',
      savedAddresses: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (user.photoURL && user.photoURL.length <= 500) {
      profile.photoURL = user.photoURL;
    }
    await setDoc(ref, profile);

    await createNotification({
      userId: user.uid,
      title: 'Welcome to The Savour House',
      message: 'Your account is ready. Browse our menu, order online, or reserve a table anytime.',
      type: 'account',
    });

    return {
      uid: user.uid,
      displayName: String(profile.displayName),
      email: String(profile.email),
      role: 'customer',
      photoURL: user.photoURL ?? undefined,
      savedAddresses: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Pick<UserProfile, 'displayName' | 'phone' | 'savedAddresses'>
) {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      displayName: updates.displayName.slice(0, 120),
      phone: (updates.phone || '').slice(0, 32),
      savedAddresses: (updates.savedAddresses || []).slice(0, 5),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function resolveUserStaffRole(
  uid: string,
  email: string | null,
  emailVerified: boolean
): Promise<StaffRole | null> {
  if (emailVerified && email === BOOTSTRAPPED_OWNER_EMAIL) {
    return 'OWNER';
  }
  const path = `staff/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'staff', uid));
    if (!snap.exists()) return null;
    const data = snap.data() as StaffMember;
    return data.active ? data.role : null;
  } catch {
    return null;
  }
}

export async function createNotification(payload: {
  userId: string;
  title: string;
  message: string;
  type: AppNotification['type'];
  referenceId?: string;
}) {
  const id = makeSafeId('notif');
  const path = `notifications/${id}`;
  try {
    await setDoc(doc(db, 'notifications', id), {
      userId: payload.userId,
      title: payload.title.slice(0, 140),
      message: payload.message.slice(0, 500),
      type: payload.type,
      ...(payload.referenceId ? { referenceId: payload.referenceId.slice(0, 80) } : {}),
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUserNotifications(uid: string): Promise<AppNotification[]> {
  try {
    const q = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AppNotification, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'notifications');
  }
}

export async function markNotificationRead(id: string) {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function createOrder(
  orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('ord');
  const path = `orders/${id}`;
  try {
    await setDoc(doc(db, 'orders', id), {
      ...orderData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: orderData.userId,
      title: `Order ${orderData.orderRef} submitted`,
      message: `We received your ${orderData.fulfillmentType} order for KSh ${orderData.totalKes.toLocaleString('en-KE')}.`,
      type: 'order',
      referenceId: orderData.orderRef,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUserOrders(uid: string): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function getAllOrdersAdmin(): Promise<Order[]> {
  try {
    const q = query(collection(db, 'orders'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'orders');
  }
}

export async function updateOrderStatusAdmin(
  order: Order,
  updates: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    mpesaReference?: string;
    rejectionReason?: string;
  },
  actor: { uid: string; email: string }
) {
  const path = `orders/${order.id}`;
  try {
    const patch: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (updates.status) patch.status = updates.status;
    if (updates.paymentStatus) patch.paymentStatus = updates.paymentStatus;
    if (updates.mpesaReference !== undefined) patch.mpesaReference = updates.mpesaReference.slice(0, 80);
    if (updates.rejectionReason !== undefined) patch.rejectionReason = updates.rejectionReason.slice(0, 300);

    await updateDoc(doc(db, 'orders', order.id), patch);

    if (updates.status) {
      await createNotification({
        userId: order.userId,
        title: `Order ${order.orderRef} updated`,
        message: `Status changed to ${updates.status.replace(/_/g, ' ')}.${updates.rejectionReason ? ` Reason: ${updates.rejectionReason}` : ''}`,
        type: 'order',
        referenceId: order.orderRef,
      });
    }

    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_ORDER',
      entityType: 'order',
      entityId: order.id,
      summary: `Order ${order.orderRef} updated${updates.status ? ` to ${updates.status}` : ''}${updates.paymentStatus ? ` (payment: ${updates.paymentStatus})` : ''}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelOrderByCustomer(orderId: string) {
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
  }
}

export async function createReservation(
  resData: Omit<Reservation, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = makeSafeId('res');
  const path = `reservations/${id}`;
  try {
    await setDoc(doc(db, 'reservations', id), {
      ...resData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: resData.userId,
      title: `Reservation ${resData.bookingRef} submitted`,
      message: `Table request for ${resData.guests} guest(s) on ${resData.date} at ${resData.timeSlot}.`,
      type: 'reservation',
      referenceId: resData.bookingRef,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function getUserReservations(uid: string): Promise<Reservation[]> {
  try {
    const q = query(collection(db, 'reservations'), where('userId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Reservation, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export async function getAllReservationsAdmin(): Promise<Reservation[]> {
  try {
    const q = query(collection(db, 'reservations'), limit(150));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Reservation, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reservations');
  }
}

export async function updateReservationStatusAdmin(
  reservation: Reservation,
  status: ReservationStatus,
  actor: { uid: string; email: string }
) {
  const path = `reservations/${reservation.id}`;
  try {
    await updateDoc(doc(db, 'reservations', reservation.id), {
      status,
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: reservation.userId,
      title: `Reservation ${reservation.bookingRef} ${status}`,
      message: `Your table booking for ${reservation.date} at ${reservation.timeSlot} is now ${status}.`,
      type: 'reservation',
      referenceId: reservation.bookingRef,
    });
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_RESERVATION',
      entityType: 'reservation',
      entityId: reservation.id,
      summary: `Reservation ${reservation.bookingRef} marked ${status}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelReservationByCustomer(reservationId: string) {
  try {
    await updateDoc(doc(db, 'reservations', reservationId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reservations/${reservationId}`);
  }
}

export async function submitContactMessage(msg: Omit<ContactMessage, 'id' | 'status' | 'createdAt'>) {
  const id = makeSafeId('msg');
  try {
    await setDoc(doc(db, 'contactMessages', id), {
      name: msg.name.slice(0, 120),
      email: msg.email.slice(0, 160),
      ...(msg.phone ? { phone: msg.phone.slice(0, 32) } : {}),
      subject: msg.subject.slice(0, 140),
      message: msg.message.slice(0, 1500),
      status: 'new',
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contactMessages/${id}`);
  }
}

export async function getContactMessagesAdmin(): Promise<ContactMessage[]> {
  try {
    const snap = await getDocs(query(collection(db, 'contactMessages'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ContactMessage, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'contactMessages');
  }
}

export async function resolveContactMessage(id: string) {
  try {
    await updateDoc(doc(db, 'contactMessages', id), { status: 'resolved' });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contactMessages/${id}`);
  }
}

export async function saveMenuItemAdmin(
  item: Omit<MenuItem, 'id'> & { id?: string },
  actor: { uid: string; email: string }
) {
  const id = item.id ? item.id.replace(/[^a-zA-Z0-9_-]/g, '') : makeSafeId('dish');
  const path = `menuItems/${id}`;
  try {
    const payload: Record<string, unknown> = {
      name: item.name.slice(0, 120),
      description: item.description.slice(0, 600),
      priceKes: Number(item.priceKes),
      categorySlug: item.categorySlug.slice(0, 80),
      categoryName: item.categoryName.slice(0, 80),
      available: Boolean(item.available),
      featured: Boolean(item.featured),
      popular: Boolean(item.popular),
      updatedAt: serverTimestamp(),
    };
    if (item.imageUrl) payload.imageUrl = item.imageUrl.slice(0, 600);
    if (item.prepMinutes !== undefined) payload.prepMinutes = Number(item.prepMinutes);
    if (item.dietary) payload.dietary = item.dietary.slice(0, 5);
    if (item.customizations) payload.customizations = item.customizations.slice(0, 6);

    if (item.id) {
      await updateDoc(doc(db, 'menuItems', id), payload);
    } else {
      await setDoc(doc(db, 'menuItems', id), { ...payload, createdAt: serverTimestamp() });
    }
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: item.id ? 'EDIT_MENU_ITEM' : 'ADD_MENU_ITEM',
      entityType: 'menuItem',
      entityId: id,
      summary: `${item.id ? 'Updated' : 'Created'} dish "${item.name}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteMenuItemAdmin(id: string, name: string, actor: { uid: string; email: string }) {
  try {
    await deleteDoc(doc(db, 'menuItems', id));
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'DELETE_MENU_ITEM',
      entityType: 'menuItem',
      entityId: id,
      summary: `Removed dish "${name}".`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
  }
}

export async function saveCategoryAdmin(
  cat: Omit<MenuCategory, 'id'> & { id?: string },
  actor: { uid: string; email: string }
) {
  const id = cat.id || cat.slug.replace(/[^a-z0-9-]/g, '');
  try {
    await setDoc(doc(db, 'menuCategories', id), {
      name: cat.name.slice(0, 80),
      slug: cat.slug.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 80),
      description: (cat.description || '').slice(0, 300),
      sortOrder: Number(cat.sortOrder),
      active: Boolean(cat.active),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'SAVE_CATEGORY',
      entityType: 'menuCategory',
      entityId: id,
      summary: `Saved menu category "${cat.name}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `menuCategories/${id}`);
  }
}

export async function savePromotionAdmin(
  promo: Omit<Promotion, 'id'> & { id?: string },
  actor: { uid: string; email: string }
) {
  const id = promo.id || makeSafeId('promo');
  try {
    await setDoc(doc(db, 'promotions', id), {
      code: promo.code.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 40),
      title: promo.title.slice(0, 120),
      description: (promo.description || '').slice(0, 400),
      discountType: promo.discountType,
      discountValue: Number(promo.discountValue),
      minOrderKes: Number(promo.minOrderKes),
      expiresAt: promo.expiresAt.slice(0, 32),
      active: Boolean(promo.active),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'SAVE_PROMOTION',
      entityType: 'promotion',
      entityId: id,
      summary: `Saved promotion code ${promo.code.toUpperCase()}.`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `promotions/${id}`);
  }
}

export async function deletePromotionAdmin(id: string) {
  try {
    await deleteDoc(doc(db, 'promotions', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `promotions/${id}`);
  }
}

export async function saveGalleryItemAdmin(
  item: Omit<GalleryItem, 'id'> & { id?: string },
  actor: { uid: string; email: string }
) {
  const id = item.id || makeSafeId('gal');
  try {
    await setDoc(doc(db, 'gallery', id), {
      title: item.title.slice(0, 120),
      category: item.category,
      imageUrl: item.imageUrl.slice(0, 600),
      caption: (item.caption || '').slice(0, 300),
      featured: Boolean(item.featured),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'SAVE_GALLERY',
      entityType: 'gallery',
      entityId: id,
      summary: `Saved gallery image "${item.title}".`,
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `gallery/${id}`);
  }
}

export async function deleteGalleryItemAdmin(id: string) {
  try {
    await deleteDoc(doc(db, 'gallery', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `gallery/${id}`);
  }
}

export async function saveSettingsAdmin(
  settings: RestaurantSettings,
  actor: { uid: string; email: string }
) {
  try {
    await setDoc(doc(db, 'restaurantSettings', 'main'), {
      ...settings,
      openingHours: settings.openingHours.slice(0, 7),
      bookingSlots: settings.bookingSlots.slice(0, 20),
      updatedAt: serverTimestamp(),
    });
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      entityId: 'main',
      summary: 'Updated restaurant operational settings.',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'restaurantSettings/main');
  }
}

export async function getCustomersAdmin(): Promise<UserProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function getStaffAdmin(): Promise<StaffMember[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staff'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StaffMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'staff');
  }
}

export async function saveStaffAdmin(
  staff: Omit<StaffMember, 'createdAt' | 'updatedAt'>,
  actor: { uid: string; email: string }
) {
  const id = staff.uid.replace(/[^a-zA-Z0-9_-]/g, '');
  try {
    const ref = doc(db, 'staff', id);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        displayName: staff.displayName.slice(0, 120),
        email: staff.email.slice(0, 160),
        role: staff.role,
        active: staff.active,
        assignedArea: (staff.assignedArea || '').slice(0, 120),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        uid: id,
        displayName: staff.displayName.slice(0, 120),
        email: staff.email.slice(0, 160),
        role: staff.role,
        active: staff.active,
        assignedArea: (staff.assignedArea || '').slice(0, 120),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'SAVE_STAFF',
      entityType: 'staff',
      entityId: id,
      summary: `Assigned role ${staff.role} to ${staff.displayName}.`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `staff/${id}`);
  }
}

export async function getActivityLogsAdmin(): Promise<ActivityLog[]> {
  try {
    const snap = await getDocs(query(collection(db, 'activityLogs'), limit(80)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ActivityLog, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'activityLogs');
  }
}

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'createdAt'>) {
  const id = makeSafeId('log');
  try {
    await setDoc(doc(db, 'activityLogs', id), {
      actorUid: entry.actorUid,
      ...(entry.actorEmail ? { actorEmail: entry.actorEmail.slice(0, 160) } : {}),
      action: entry.action.slice(0, 120),
      entityType: entry.entityType.slice(0, 60),
      ...(entry.entityId ? { entityId: entry.entityId.slice(0, 128) } : {}),
      summary: entry.summary.slice(0, 400),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Activity log skipped:', error);
  }
}

export async function submitReview(review: {
  userId: string;
  authorName: string;
  authorRole?: string;
  rating: number;
  comment: string;
}) {
  const id = makeSafeId('rev');
  try {
    await setDoc(doc(db, 'reviews', id), {
      userId: review.userId,
      authorName: review.authorName.slice(0, 100),
      ...(review.authorRole ? { authorRole: review.authorRole.slice(0, 100) } : {}),
      rating: Math.min(5, Math.max(1, Math.round(review.rating))),
      comment: review.comment.slice(0, 600),
      isDemo: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

// Explicit one-time seed action triggered from Admin Dashboard (guarded by persisted flag).
export async function seedDemoDataToFirestore(actor: { uid: string; email: string }) {
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'restaurantSettings', 'main'), {
      ...DEMO_SETTINGS,
      seeded: true,
      updatedAt: serverTimestamp(),
    });

    for (const cat of DEMO_CATEGORIES) {
      batch.set(doc(db, 'menuCategories', cat.id), {
        name: cat.name,
        slug: cat.slug,
        description: cat.description || '',
        sortOrder: cat.sortOrder,
        active: cat.active,
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of DEMO_MENU_ITEMS) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'menuItems', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const promo of DEMO_PROMOTIONS) {
      const { id, ...rest } = promo;
      batch.set(doc(db, 'promotions', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    for (const rev of DEMO_REVIEWS) {
      const { id, ...rest } = rev;
      batch.set(doc(db, 'reviews', id), {
        ...rest,
        createdAt: serverTimestamp(),
      });
    }

    for (const gal of DEMO_GALLERY) {
      const { id, ...rest } = gal;
      batch.set(doc(db, 'gallery', id), {
        ...rest,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    await logActivity({
      actorUid: actor.uid,
      actorEmail: actor.email,
      action: 'SEED_DEMO_DATA',
      entityType: 'system',
      summary: 'Initialized Firestore with demonstration menu, categories, promotions, gallery, and reviews.',
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'seedDemoData');
  }
}
