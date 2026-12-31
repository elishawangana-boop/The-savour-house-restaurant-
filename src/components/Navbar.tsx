import React, { useState } from 'react';
import { Menu, ShoppingBag, User, X, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { PageRoute } from '../types';

const NAV_LINKS: { label: string; route: PageRoute }[] = [
  { label: 'Menu', route: 'menu' },
  { label: 'Reservations', route: 'reservations' },
  { label: 'About', route: 'about' },
  { label: 'Gallery', route: 'gallery' },
  { label: 'Contact', route: 'contact' },
];

export const Navbar: React.FC = () => {
  const {
    route,
    navigate,
    user,
    staffRole,
    cartCount,
    setCartOpen,
    setAuthModalOpen,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (target: PageRoute) => {
    navigate(target);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-sm border-b border-[#1A1918]/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          onClick={() => handleNav('home')}
          className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-[#1A1918] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
        >
          The Savour House
        </button>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#4A453F]"
        >
          {NAV_LINKS.map((link) => {
            const active = route === link.route;
            return (
              <button
                key={link.route}
                onClick={() => handleNav(link.route)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#1A1918] font-semibold'
                    : 'hover:text-[#1A1918]'
                }`}
              >
                {link.label}
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#B85437] transition-opacity duration-200 ${
                    active ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
          {staffRole && (
            <button
              onClick={() => handleNav('admin')}
              className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                route === 'admin'
                  ? 'text-[#96412A] font-semibold'
                  : 'text-[#8C6B2D] hover:text-[#1A1918]'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Dashboard
            </button>
          )}
        </nav>

        {/* Zone 3: Compact action zone */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            onClick={() => setCartOpen(true)}
            aria-label={`Open shopping bag, ${cartCount} items`}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#1A1918] hover:bg-[#1A1918]/5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
            <span className="tabular-nums">{cartCount}</span>
          </button>

          <button
            onClick={() => (user ? handleNav('account') : setAuthModalOpen(true))}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-[#1A1918] text-[#FAF7F2] hover:bg-[#2A2724] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <User className="w-4 h-4 stroke-[1.75]" />
            {user ? 'Account' : 'Sign In'}
          </button>

          <button
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 text-[#1A1918] hover:bg-[#1A1918]/5 rounded-lg cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Sheet */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#1A1918]/10 bg-[#FAF7F2] px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <button
              key={link.route}
              onClick={() => handleNav(link.route)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                route === link.route
                  ? 'bg-[#1A1918] text-[#FAF7F2]'
                  : 'text-[#1A1918] hover:bg-[#1A1918]/5'
              }`}
            >
              {link.label}
            </button>
          ))}
          {staffRole && (
            <button
              onClick={() => handleNav('admin')}
              className={`flex items-center gap-2 w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                route === 'admin'
                  ? 'bg-[#B85437] text-white'
                  : 'text-[#8C6B2D] hover:bg-[#1A1918]/5'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Admin Dashboard
            </button>
          )}
          <div className="pt-2 border-t border-[#1A1918]/10 mt-2">
            <button
              onClick={() => {
                setMobileOpen(false);
                if (user) navigate('account');
                else setAuthModalOpen(true);
              }}
              className="w-full py-2.5 px-4 text-sm font-medium rounded-lg bg-[#1A1918] text-[#FAF7F2] hover:bg-[#2A2724] transition-colors cursor-pointer"
            >
              {user ? 'My Account' : 'Sign In / Create Account'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
