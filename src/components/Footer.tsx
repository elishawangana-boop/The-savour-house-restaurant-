import React from 'react';
import { Phone, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Footer: React.FC = () => {
  const { settings, navigate, staffRole, setAuthModalOpen, user } = useApp();
  const whatsappUrl = `https://wa.me/${settings.whatsapp.replace(/[^\d]/g, '')}?text=${encodeURIComponent('Hello The Savour House, I would like to inquire about dining or ordering.')}`;

  return (
    <footer className="bg-[#1A1918] text-[#FAF7F2] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-12">
          <div className="space-y-4">
            <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#FAF7F2]">
              {settings.name}
            </h2>
            <p className="text-sm text-[#D6CFC2] leading-relaxed max-w-xs">
              {settings.tagline} Modern Kenyan and international cuisine crafted for unhurried dining, reliable delivery, and memorable gatherings.
            </p>
            <p className="text-xs text-[#A89F91] leading-relaxed pt-1">
              Demonstration platform built by EW Digital Labs. Fictional contact details, sample reviews, and menu prices are editable in the Admin Dashboard.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FAF7F2] mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[#D6CFC2]">
              <li>
                <button onClick={() => navigate('menu')} className="hover:text-[#B8924A] transition-colors cursor-pointer">
                  Digital Menu
                </button>
              </li>
              <li>
                <button onClick={() => navigate('reservations')} className="hover:text-[#B8924A] transition-colors cursor-pointer">
                  Table Reservations
                </button>
              </li>
              <li>
                <button onClick={() => navigate('about')} className="hover:text-[#B8924A] transition-colors cursor-pointer">
                  Our Story & Team
                </button>
              </li>
              <li>
                <button onClick={() => navigate('gallery')} className="hover:text-[#B8924A] transition-colors cursor-pointer">
                  Gallery
                </button>
              </li>
              <li>
                <button onClick={() => navigate('contact')} className="hover:text-[#B8924A] transition-colors cursor-pointer">
                  Contact & Directions
                </button>
              </li>
              <li>
                <button
                  onClick={() => (user ? navigate(staffRole ? 'admin' : 'account') : setAuthModalOpen(true))}
                  className="hover:text-[#B8924A] transition-colors cursor-pointer"
                >
                  {staffRole ? 'Admin Dashboard' : 'Customer Account'}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FAF7F2] mb-4">Opening Hours</h3>
            <ul className="space-y-1.5 text-sm text-[#D6CFC2] tabular-nums">
              {settings.openingHours.map((h) => (
                <li key={h.day} className="flex justify-between gap-4">
                  <span className="text-[#A89F91]">{h.day.slice(0, 3)}</span>
                  <span>{h.closed ? 'Closed' : `${h.open} – ${h.close}`}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#FAF7F2] mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-[#D6CFC2]">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#B8924A] mt-0.5 shrink-0" />
                <span>{settings.address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#B8924A] shrink-0" />
                <a href={`tel:${settings.phone.replace(/\s+/g, '')}`} className="hover:text-[#B8924A] transition-colors tabular-nums">
                  {settings.phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-[#B8924A] shrink-0" />
                <a href={`mailto:${settings.email}`} className="hover:text-[#B8924A] transition-colors break-all">
                  {settings.email}
                </a>
              </li>
              <li className="pt-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2A2724] text-[#FAF7F2] hover:bg-[#3A3530] transition-colors text-xs font-medium"
                >
                  <MessageCircle className="w-4 h-4 text-[#B8924A]" />
                  Chat on WhatsApp
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A89F91]">
          <p>© {new Date().getFullYear()} {settings.name}. Designed by EW Digital Labs.</p>
          <p>Demo Showcase · M-Pesa Daraja Sandbox Enabled</p>
        </div>
      </div>
    </footer>
  );
};
