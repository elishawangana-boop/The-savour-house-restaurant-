import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import {
  DEMO_CATEGORIES,
  DEMO_GALLERY,
  DEMO_MENU_ITEMS,
  DEMO_PROMOTIONS,
  DEMO_REVIEWS,
  DEMO_SETTINGS,
} from '../data/demoData';
import {
  getPublicCatalog,
  getUserNotifications,
  markNotificationRead,
  resolveUserStaffRole,
  upsertUserProfile,
} from '../services/firestoreService';
import type {
  AppNotification,
  CartItem,
  GalleryItem,
  MenuCategory,
  MenuCustomizationOption,
  MenuItem,
  PageRoute,
  Promotion,
  RestaurantSettings,
  Review,
  StaffRole,
  UserProfile,
} from '../types';

interface AppContextValue {
  route: PageRoute;
  navigate: (route: PageRoute) => void;
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  staffRole: StaffRole | null;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  authError: string | null;

  settings: RestaurantSettings;
  categories: MenuCategory[];
  menuItems: MenuItem[];
  promotions: Promotion[];
  reviews: Review[];
  gallery: GalleryItem[];
  catalogSeeded: boolean;
  catalogLoading: boolean;
  refreshCatalog: () => Promise<void>;

  cart: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  addToCart: (item: MenuItem, quantity?: number, customization?: MenuCustomizationOption, notes?: string) => void;
  updateCartQuantity: (cartKey: string, quantity: number) => void;
  removeFromCart: (cartKey: string) => void;
  clearCart: () => void;
  cartCount: number;
  cartSubtotal: number;

  notifications: AppNotification[];
  refreshNotifications: () => Promise<void>;
  readNotification: (id: string) => Promise<void>;

  toast: { message: string; type: 'success' | 'error' | 'info' } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  dismissToast: () => void;

  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  checkoutModalOpen: boolean;
  setCheckoutModalOpen: (open: boolean) => void;
}

const CART_STORAGE_KEY = 'savour_house_cart_v1';

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<PageRoute>('home');
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [staffRole, setStaffRole] = useState<StaffRole | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  const [settings, setSettings] = useState<RestaurantSettings>(DEMO_SETTINGS);
  const [categories, setCategories] = useState<MenuCategory[]>(DEMO_CATEGORIES);
  const [menuItems, setMenuItems] = useState<MenuItem[]>(DEMO_MENU_ITEMS);
  const [promotions, setPromotions] = useState<Promotion[]>(DEMO_PROMOTIONS);
  const [reviews, setReviews] = useState<Review[]>(DEMO_REVIEWS);
  const [gallery, setGallery] = useState<GalleryItem[]>(DEMO_GALLERY);
  const [catalogSeeded, setCatalogSeeded] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as CartItem[];
    } catch {
      // Ignore corrupt storage
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota issues
    }
  }, [cart]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((next: PageRoute) => {
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const data = await getPublicCatalog();
      if (data.settings) {
        setSettings({ ...DEMO_SETTINGS, ...data.settings });
        setCatalogSeeded(Boolean(data.settings.seeded));
      }
      if (data.categories.length > 0) setCategories(data.categories);
      if (data.menuItems.length > 0) setMenuItems(data.menuItems);
      if (data.promotions.length > 0) setPromotions(data.promotions);
      if (data.reviews.length > 0) setReviews(data.reviews);
      if (data.gallery.length > 0) setGallery(data.gallery);
    } catch (err) {
      // Public site gracefully displays bundled demonstration catalog if Firestore is not yet seeded or unreachable.
      console.warn('Using bundled demo catalog:', err);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  const refreshNotifications = useCallback(async () => {
    if (!auth.currentUser) {
      setNotifications([]);
      return;
    }
    try {
      const list = await getUserNotifications(auth.currentUser.uid);
      setNotifications(list);
    } catch {
      setNotifications([]);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!auth.currentUser) {
      setProfile(null);
      setStaffRole(null);
      return;
    }
    const u = auth.currentUser;
    try {
      const prof = await upsertUserProfile({
        uid: u.uid,
        displayName: u.displayName,
        email: u.email,
        photoURL: u.photoURL,
      });
      setProfile(prof);
      const role = await resolveUserStaffRole(u.uid, u.email, u.emailVerified);
      setStaffRole(role);
      await refreshNotifications();
    } catch (err) {
      console.warn('Profile sync warning:', err);
    }
  }, [refreshNotifications]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          const prof = await upsertUserProfile({
            uid: nextUser.uid,
            displayName: nextUser.displayName,
            email: nextUser.email,
            photoURL: nextUser.photoURL,
          });
          setProfile(prof);
          const role = await resolveUserStaffRole(
            nextUser.uid,
            nextUser.email,
            nextUser.emailVerified
          );
          setStaffRole(role);
          const notifs = await getUserNotifications(nextUser.uid);
          setNotifications(notifs);
        } catch (err) {
          console.warn('Auth profile hydration warning:', err);
        }
      } else {
        setProfile(null);
        setStaffRole(null);
        setNotifications([]);
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setAuthModalOpen(false);
      showToast('Signed in successfully.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      setAuthError(msg);
      showToast('Sign-in was cancelled or blocked.', 'error');
    }
  }, [showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setStaffRole(null);
    setNotifications([]);
    if (route === 'admin' || route === 'account') {
      navigate('home');
    }
    showToast('Signed out.', 'info');
  }, [navigate, route, showToast]);

  const readNotification = useCallback(async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const addToCart = useCallback(
    (
      item: MenuItem,
      quantity = 1,
      customization?: MenuCustomizationOption,
      notes?: string
    ) => {
      if (!item.available) {
        showToast(`${item.name} is currently unavailable.`, 'error');
        return;
      }
      const key = `${item.id}::${customization?.label || 'default'}::${(notes || '').trim()}`;
      setCart((prev) => {
        const existing = prev.find((c) => c.cartKey === key);
        if (existing) {
          return prev.map((c) =>
            c.cartKey === key ? { ...c, quantity: Math.min(20, c.quantity + quantity) } : c
          );
        }
        return [
          ...prev,
          { cartKey: key, item, quantity: Math.min(20, quantity), selectedCustomization: customization, notes },
        ];
      });
      showToast(`Added ${item.name} to bag.`, 'success');
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((cartKey: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
      return;
    }
    setCart((prev) =>
      prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: Math.min(20, quantity) } : c))
    );
  }, []);

  const removeFromCart = useCallback((cartKey: string) => {
    setCart((prev) => prev.filter((c) => c.cartKey !== cartKey));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartCount = useMemo(() => cart.reduce((sum, c) => sum + c.quantity, 0), [cart]);
  const cartSubtotal = useMemo(
    () =>
      cart.reduce(
        (sum, c) =>
          sum + (c.item.priceKes + (c.selectedCustomization?.extraKes || 0)) * c.quantity,
        0
      ),
    [cart]
  );

  const value = useMemo<AppContextValue>(
    () => ({
      route,
      navigate,
      authReady,
      user,
      profile,
      staffRole,
      signInWithGoogle,
      logout,
      refreshProfile,
      authError,
      settings,
      categories,
      menuItems,
      promotions,
      reviews,
      gallery,
      catalogSeeded,
      catalogLoading,
      refreshCatalog,
      cart,
      cartOpen,
      setCartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      cartSubtotal,
      notifications,
      refreshNotifications,
      readNotification,
      toast,
      showToast,
      dismissToast: () => setToast(null),
      authModalOpen,
      setAuthModalOpen,
      checkoutModalOpen,
      setCheckoutModalOpen,
    }),
    [
      route,
      navigate,
      authReady,
      user,
      profile,
      staffRole,
      signInWithGoogle,
      logout,
      refreshProfile,
      authError,
      settings,
      categories,
      menuItems,
      promotions,
      reviews,
      gallery,
      catalogSeeded,
      catalogLoading,
      refreshCatalog,
      cart,
      cartOpen,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      cartCount,
      cartSubtotal,
      notifications,
      refreshNotifications,
      readNotification,
      toast,
      showToast,
      authModalOpen,
      checkoutModalOpen,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
