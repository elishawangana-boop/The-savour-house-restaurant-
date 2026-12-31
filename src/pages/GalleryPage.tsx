import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DishVisual } from '../components/DishVisual';
import type { GalleryItem } from '../types';

const GALLERY_FILTERS = ['all', 'food', 'drinks', 'interior', 'exterior', 'events', 'dining'] as const;

export const GalleryPage: React.FC = () => {
  const { gallery } = useApp();
  const [filter, setFilter] = useState<(typeof GALLERY_FILTERS)[number]>('all');
  const [activePhoto, setActivePhoto] = useState<GalleryItem | null>(null);

  const items = useMemo(
    () => (filter === 'all' ? gallery : gallery.filter((g) => g.category === filter)),
    [gallery, filter]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium text-[#8C6B2D]">Atmosphere &amp; Plates</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
          Gallery
        </h1>
        <p className="text-sm sm:text-base text-[#57514A] leading-relaxed">
          A glimpse into our kitchen, warm dining room, and evening table spreads. Administrators can add or update gallery photography from the dashboard.
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {GALLERY_FILTERS.map((cat) => (
          <button
            key={cat}
            onClick={() => setFilter(cat)}
            className={`px-4 py-2 rounded-lg text-xs font-medium capitalize whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === cat
                ? 'bg-[#1A1918] text-[#FAF7F2]'
                : 'bg-white text-[#4A453F] border border-[#1A1918]/10 hover:border-[#1A1918]/30'
            }`}
          >
            {cat === 'all' ? 'All Photos' : cat}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-12 text-center space-y-2">
          <h2 className="font-serif text-2xl text-[#1A1918]">No photos in this category yet</h2>
          <p className="text-sm text-[#6B6359]">Switch back to All Photos or add images via the Admin Dashboard.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => setActivePhoto(item)}
              className="group text-left bg-white rounded-2xl overflow-hidden border border-[#1A1918]/8 cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
            >
              <DishVisual src={item.imageUrl} alt={item.title} categoryName={item.category} />
              <div className="p-4 space-y-1">
                <p className="text-xs text-[#6B6359] capitalize">{item.category}</p>
                <h2 className="font-serif text-lg font-semibold text-[#1A1918]">{item.title}</h2>
                {item.caption && (
                  <p className="text-xs text-[#57514A] line-clamp-2">{item.caption}</p>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {activePhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1A1918]/85 backdrop-blur-sm"
          onClick={() => setActivePhoto(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-[#1A1918] rounded-2xl overflow-hidden border border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActivePhoto(null)}
              aria-label="Close lightbox"
              className="absolute top-3 right-3 z-10 w-10 h-10 rounded-full bg-[#1A1918]/70 text-white hover:bg-[#1A1918] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={activePhoto.imageUrl}
              alt={activePhoto.title}
              referrerPolicy="no-referrer"
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            <div className="p-5 text-[#FAF7F2]">
              <h3 className="font-serif text-xl font-semibold">{activePhoto.title}</h3>
              {activePhoto.caption && (
                <p className="text-sm text-[#D6CFC2] mt-1">{activePhoto.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
