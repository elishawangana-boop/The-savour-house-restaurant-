import React, { useMemo, useState } from 'react';
import { Plus, Search, SlidersHorizontal, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKes } from '../data/demoData';
import { DishVisual } from '../components/DishVisual';
import type { MenuCustomizationOption, MenuItem } from '../types';

type SortOption = 'featured' | 'price-asc' | 'price-desc' | 'name';

export const MenuPage: React.FC = () => {
  const { categories, menuItems, addToCart } = useApp();
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [customizingItem, setCustomizingItem] = useState<MenuItem | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<MenuCustomizationOption | undefined>(undefined);
  const [itemNotes, setItemNotes] = useState('');

  const activeCategories = useMemo(
    () => categories.filter((c) => c.active).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredItems = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const list = menuItems.filter((item) => {
      if (selectedCategory !== 'all' && item.categorySlug !== selectedCategory) return false;
      if (query) {
        return (
          item.name.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.categoryName.toLowerCase().includes(query)
        );
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceKes - b.priceKes;
      if (sortBy === 'price-desc') return b.priceKes - a.priceKes;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return Number(b.featured) - Number(a.featured) || Number(b.popular) - Number(a.popular);
    });
  }, [menuItems, selectedCategory, searchTerm, sortBy]);

  const handleOpenItem = (item: MenuItem) => {
    if (!item.available) return;
    if (item.customizations && item.customizations.length > 0) {
      setCustomizingItem(item);
      setSelectedOpt(item.customizations[0]);
      setItemNotes('');
    } else {
      addToCart(item, 1);
    }
  };

  const handleConfirmCustom = () => {
    if (!customizingItem) return;
    addToCart(customizingItem, 1, selectedOpt, itemNotes.trim() || undefined);
    setCustomizingItem(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10">
      <div className="max-w-2xl space-y-3">
        <p className="text-xs font-medium text-[#8C6B2D]">Digital Menu · Prices in KSh</p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1A1918]">
          Seasonal Plates &amp; Classics
        </h1>
        <p className="text-sm sm:text-base text-[#57514A] leading-relaxed">
          All dishes are dynamically managed from the restaurant dashboard. Filter by category, customize your preparation, and add directly to your order bag.
        </p>
      </div>

      {/* Controls */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6B6359] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              placeholder="Search dishes, ingredients, or cuisine..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#1A1918]/12 text-sm focus:border-[#B8924A] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#6B6359]" />
            <select
              aria-label="Sort menu items"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/12 text-sm focus:border-[#B8924A] focus:outline-none cursor-pointer"
            >
              <option value="featured">Featured First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name">Alphabetical</option>
            </select>
          </div>
        </div>

        <div
          className="flex items-center gap-2 overflow-x-auto pb-2"
          role="tablist"
          aria-label="Menu categories"
        >
          <button
            role="tab"
            aria-selected={selectedCategory === 'all'}
            onClick={() => setSelectedCategory('all')}
            className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-[#1A1918] text-[#FAF7F2]'
                : 'bg-white text-[#4A453F] border border-[#1A1918]/10 hover:border-[#1A1918]/30'
            }`}
          >
            All Categories ({menuItems.length})
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat.id}
              role="tab"
              aria-selected={selectedCategory === cat.slug}
              onClick={() => setSelectedCategory(cat.slug)}
              className={`px-4 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedCategory === cat.slug
                  ? 'bg-[#1A1918] text-[#FAF7F2]'
                  : 'bg-white text-[#4A453F] border border-[#1A1918]/10 hover:border-[#1A1918]/30'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Dish Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#1A1918]/10 p-12 text-center space-y-3">
          <h2 className="font-serif text-2xl text-[#1A1918]">No dishes match your filter</h2>
          <p className="text-sm text-[#6B6359]">Try clearing your search term or selecting another category.</p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearchTerm('');
            }}
            className="mt-2 px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className={`group bg-white rounded-2xl overflow-hidden border border-[#1A1918]/8 flex flex-col transition-transform duration-200 hover:-translate-y-0.5 ${
                !item.available ? 'opacity-65' : ''
              }`}
            >
              <DishVisual src={item.imageUrl} alt={item.name} categoryName={item.categoryName} />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#6B6359]">
                    {item.categoryName}
                    {item.featured ? ' · Featured' : item.popular ? ' · Popular' : ''}
                    {item.dietary && item.dietary.length > 0 ? ` · ${item.dietary[0]}` : ''}
                  </p>
                  <h2 className="font-serif text-xl font-semibold text-[#1A1918] leading-snug">
                    {item.name}
                  </h2>
                  <p className="text-sm text-[#57514A] leading-relaxed">{item.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#1A1918]/8">
                  <span className="font-mono text-base font-semibold text-[#1A1918] tabular-nums">
                    {formatKes(item.priceKes)}
                  </span>
                  {item.available ? (
                    <button
                      onClick={() => handleOpenItem(item)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium hover:bg-[#B85437] transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      {item.customizations?.length ? 'Customize' : 'Add to Bag'}
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-[#96412A]">Unavailable</span>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Customization Modal */}
      {customizingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-[#1A1918]/60 backdrop-blur-[2px]"
            onClick={() => setCustomizingItem(null)}
          />
          <div
            role="dialog"
            aria-label={`Customize ${customizingItem.name}`}
            className="relative z-10 w-full max-w-md bg-[#FAF7F2] rounded-2xl border border-[#1A1918]/10 shadow-2xl p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-[#6B6359]">{customizingItem.categoryName}</p>
                <h2 className="font-serif text-2xl font-semibold text-[#1A1918] mt-0.5">
                  {customizingItem.name}
                </h2>
              </div>
              <button
                onClick={() => setCustomizingItem(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-lg hover:bg-[#1A1918]/5 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#4A453F]">Select Preparation / Add-on</p>
              <div className="space-y-2">
                {customizingItem.customizations?.map((opt) => (
                  <button
                    key={opt.label}
                    onClick={() => setSelectedOpt(opt)}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-xl border text-sm transition-colors cursor-pointer ${
                      selectedOpt?.label === opt.label
                        ? 'bg-white border-[#B85437] ring-1 ring-[#B85437] font-medium'
                        : 'bg-white border-[#1A1918]/10 hover:border-[#1A1918]/30'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="font-mono text-xs tabular-nums text-[#57514A]">
                      {opt.extraKes > 0 ? `+${formatKes(opt.extraKes)}` : 'Included'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#4A453F] mb-1.5">
                Kitchen Notes (Optional)
              </label>
              <input
                value={itemNotes}
                onChange={(e) => setItemNotes(e.target.value)}
                placeholder="e.g. No onions, sauce on the side"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-[#1A1918]/15 text-sm focus:border-[#B8924A] focus:outline-none"
              />
            </div>

            <button
              onClick={handleConfirmCustom}
              className="w-full py-3 rounded-xl bg-[#B85437] text-white text-sm font-medium hover:bg-[#96412A] transition-colors cursor-pointer tabular-nums"
            >
              Add to Bag · {formatKes(customizingItem.priceKes + (selectedOpt?.extraKes || 0))}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
