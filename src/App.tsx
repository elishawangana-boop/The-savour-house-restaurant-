import { useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { MenuPage } from './pages/MenuPage';
import { ReservationsPage } from './pages/ReservationsPage';
import { AboutPage } from './pages/AboutPage';
import { GalleryPage } from './pages/GalleryPage';
import { ContactPage } from './pages/ContactPage';
import { AccountPage } from './pages/AccountPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';

function AppShell() {
  const { route, toast, dismissToast } = useApp();
  const [mapQuotaExceeded, setMapQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setMapQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#1A1918]">
      {mapQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Navbar />

      <main className="flex-1">
        {route === 'home' && <HomePage />}
        {route === 'menu' && <MenuPage />}
        {route === 'reservations' && <ReservationsPage />}
        {route === 'about' && <AboutPage />}
        {route === 'gallery' && <GalleryPage />}
        {route === 'contact' && <ContactPage mapQuotaExceeded={mapQuotaExceeded} />}
        {route === 'account' && <AccountPage />}
        {route === 'admin' && <AdminDashboardPage />}
      </main>

      <Footer />

      <CartDrawer />
      <CheckoutModal />
      <AuthModal />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 max-w-sm px-4 py-3 rounded-xl shadow-lg bg-[#1A1918] text-[#FAF7F2] text-sm flex items-center justify-between gap-4 border border-white/10"
        >
          <span>{toast.message}</span>
          <button
            onClick={dismissToast}
            aria-label="Dismiss message"
            className="text-xs text-[#D6CFC2] hover:text-white cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
