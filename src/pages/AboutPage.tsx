import React from 'react';
import { Flame, HeartHandshake, Leaf } from 'lucide-react';
import { BRAND_IMAGES, TEAM_MEMBERS } from '../data/demoData';
import { useApp } from '../context/AppContext';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="bg-[#FAF7F2]">
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20 space-y-12">
        <div className="max-w-3xl space-y-4">
          <p className="text-xs font-medium text-[#8C6B2D]">About The Savour House</p>
          <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
            Kenyan Warmth Meets Modern Craft
          </h1>
          <p className="text-base text-[#57514A] leading-relaxed">
            Conceived as a flagship restaurant showcase by EW Digital Labs, The Savour House brings together the comfort of charcoal-grilled Kenyan classics, coastal spice traditions, and contemporary international plates in one welcoming space.
          </p>
        </div>

        <div className="rounded-2xl overflow-hidden aspect-[16/9] max-h-[520px] bg-[#24211E]">
          <img
            src={BRAND_IMAGES.interior}
            alt="The Savour House dining room"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pt-4">
          <div className="space-y-3">
            <Flame className="w-6 h-6 text-[#B85437]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Our Story</h2>
            <p className="text-sm text-[#57514A] leading-relaxed">
              Every dish starts with memory — smoky Sunday nyama choma, aromatic Lamu coconut curries, and bright morning coffee shared across long wooden tables.
            </p>
          </div>
          <div className="space-y-3">
            <Leaf className="w-6 h-6 text-[#8C6B2D]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Food Philosophy</h2>
            <p className="text-sm text-[#57514A] leading-relaxed">
              Seasonal produce from Kenyan smallholder farms, wild-caught Lake Victoria fish, and slow-made stocks with zero shortcuts.
            </p>
          </div>
          <div className="space-y-3">
            <HeartHandshake className="w-6 h-6 text-[#B85437]" />
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Mission &amp; Values</h2>
            <p className="text-sm text-[#57514A] leading-relaxed">
              Unpretentious hospitality, transparent pricing, dependable digital ordering, and a warm dining room built for real connection.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#F1ECE3] border-t border-[#1A1918]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#8C6B2D]">Kitchen &amp; Hospitality</p>
              <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918] mt-1">
                Meet the Team
              </h2>
            </div>
            <p className="text-xs text-[#6B6359]">Fictional leadership profiles for demonstration.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TEAM_MEMBERS.map((member) => (
              <div
                key={member.name}
                className="bg-white rounded-2xl p-6 border border-[#1A1918]/8 space-y-4"
              >
                <div className="w-12 h-12 rounded-full bg-[#1A1918] text-[#B8924A] font-serif text-lg font-semibold flex items-center justify-center">
                  {member.initials}
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#1A1918]">{member.name}</h3>
                  <p className="text-xs text-[#8C6B2D] mt-0.5">{member.role}</p>
                </div>
                <p className="text-sm text-[#57514A] leading-relaxed">{member.bio}</p>
              </div>
            ))}
          </div>

          <div className="pt-4">
            <button
              onClick={() => navigate('reservations')}
              className="px-6 py-3 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium hover:bg-[#B85437] transition-colors cursor-pointer"
            >
              Join Us for Dinner
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
