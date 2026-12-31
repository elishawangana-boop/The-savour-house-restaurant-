import React from 'react';
import { ArrowRight, Clock, MapPin, Phone, Star, UtensilsCrossed, ShieldCheck, Truck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BRAND_IMAGES, formatKes } from '../data/demoData';
import { DishVisual } from '../components/DishVisual';

export const HomePage: React.FC = () => {
  const {
    navigate,
    menuItems,
    promotions,
    reviews,
    settings,
    addToCart,
    setCartOpen,
  } = useApp();

  const featuredDishes = menuItems.filter((i) => i.featured && i.available).slice(0, 4);
  const popularDishes = menuItems.filter((i) => i.popular && i.available).slice(0, 6);
  const activePromos = promotions.filter((p) => p.active).slice(0, 2);

  return (
    <div className="bg-[#FAF7F2]">
      {/* Hero Section */}
      <section className="relative min-h-[78vh] flex items-end overflow-hidden bg-[#1A1918]">
        <img
          src={BRAND_IMAGES.heroDining}
          alt="The Savour House dining table spread at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#1A1918]/95 via-[#1A1918]/55 to-[#1A1918]/25"
        />

        <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-2xl space-y-6">
            <p className="text-sm font-medium text-[#E5C98E] tracking-wide">
              Westlands, Nairobi · Kenyan &amp; International Kitchen
            </p>
            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#FAF7F2] leading-[1.08] tracking-tight">
              Good Food. Great Moments.
            </h1>
            <p className="text-base sm:text-lg text-[#E6DFD3] leading-relaxed max-w-xl">
              Fire-kissed Kenyan heritage plates alongside modern international cooking. Order fresh for delivery or collection, or reserve an evening table in our dining room.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                onClick={() => navigate('menu')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#B85437] text-white text-sm font-medium hover:bg-[#96412A] transition-colors cursor-pointer"
              >
                Order Online
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('reservations')}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#FAF7F2] text-[#1A1918] text-sm font-medium hover:bg-[#EFE9DD] transition-colors cursor-pointer"
              >
                Book a Table
              </button>
              <button
                onClick={() => navigate('menu')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/30 text-[#FAF7F2] text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
              >
                View Menu
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Dishes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-medium text-[#8C6B2D]">From the Open Fire</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1A1918]">
              Featured Signatures
            </h2>
          </div>
          <button
            onClick={() => navigate('menu')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1A1918] hover:text-[#B85437] transition-colors cursor-pointer self-start sm:self-auto"
          >
            Explore full menu
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {featuredDishes.map((dish) => (
            <article
              key={dish.id}
              className="group bg-white rounded-2xl overflow-hidden border border-[#1A1918]/8 flex flex-col transition-transform duration-200 hover:-translate-y-0.5"
            >
              <DishVisual src={dish.imageUrl} alt={dish.name} categoryName={dish.categoryName} />
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs text-[#6B6359]">
                    {dish.categoryName}
                    {dish.prepMinutes ? ` · ${dish.prepMinutes} min` : ''}
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-[#1A1918] leading-snug">
                    {dish.name}
                  </h3>
                  <p className="text-sm text-[#57514A] leading-relaxed line-clamp-2">
                    {dish.description}
                  </p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#1A1918]/8">
                  <span className="font-mono text-sm font-semibold text-[#1A1918] tabular-nums">
                    {formatKes(dish.priceKes)}
                  </span>
                  <button
                    onClick={() => {
                      addToCart(dish);
                      setCartOpen(true);
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-xs font-medium hover:bg-[#B85437] transition-colors cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Dining Room Atmosphere & Why Choose Us */}
      <section className="bg-[#1A1918] text-[#FAF7F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-stretch">
            <div className="rounded-2xl overflow-hidden bg-[#24211E] min-h-[340px]">
              <img
                src={BRAND_IMAGES.interior}
                alt="The Savour House main dining room interior"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex flex-col justify-center space-y-8">
              <div className="space-y-3">
                <p className="text-xs font-medium text-[#E5C98E]">The Experience</p>
                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#FAF7F2]">
                  Crafted for Gatherings, Built for Everyday Ease
                </h2>
                <p className="text-sm sm:text-base text-[#D6CFC2] leading-relaxed">
                  Whether you join us beneath the brass lights in Westlands or order warm dishes straight to your door, every plate is prepared to order using locally sourced ingredients.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/10">
                <div className="space-y-2">
                  <UtensilsCrossed className="w-5 h-5 text-[#B8924A]" />
                  <h3 className="text-sm font-semibold text-[#FAF7F2]">Fresh Local Sourcing</h3>
                  <p className="text-xs text-[#C7BFAF] leading-relaxed">
                    Daily produce, Highland beef, and Lake Victoria fish prepared from scratch.
                  </p>
                </div>
                <div className="space-y-2">
                  <Truck className="w-5 h-5 text-[#B8924A]" />
                  <h3 className="text-sm font-semibold text-[#FAF7F2]">Reliable Ordering</h3>
                  <p className="text-xs text-[#C7BFAF] leading-relaxed">
                    Server-verified pricing, M-Pesa sandbox readiness, and live order tracking.
                  </p>
                </div>
                <div className="space-y-2">
                  <ShieldCheck className="w-5 h-5 text-[#B8924A]" />
                  <h3 className="text-sm font-semibold text-[#FAF7F2]">Seamless Booking</h3>
                  <p className="text-xs text-[#C7BFAF] leading-relaxed">
                    Real capacity validation prevents double-booked dinner tables.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => navigate('about')}
                  className="px-5 py-2.5 rounded-lg bg-[#B8924A] text-[#1A1918] text-sm font-semibold hover:bg-[#c8a258] transition-colors cursor-pointer"
                >
                  Read Our Story
                </button>
                <button
                  onClick={() => navigate('reservations')}
                  className="px-5 py-2.5 rounded-lg border border-white/25 text-[#FAF7F2] text-sm font-medium hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Reserve a Table
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Meals + Special Offers */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#8C6B2D]">Guest Favorites</p>
              <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">Popular Meals</h2>
            </div>

            <div className="divide-y divide-[#1A1918]/10 border-t border-b border-[#1A1918]/10">
              {popularDishes.map((dish) => (
                <div key={dish.id} className="py-5 flex items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <h3 className="font-serif text-lg font-semibold text-[#1A1918]">
                        {dish.name}
                      </h3>
                      <span className="text-xs text-[#6B6359]">· {dish.categoryName}</span>
                    </div>
                    <p className="text-sm text-[#57514A] leading-relaxed line-clamp-2 max-w-2xl">
                      {dish.description}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <span className="font-mono text-sm font-semibold text-[#1A1918] tabular-nums">
                      {formatKes(dish.priceKes)}
                    </span>
                    <button
                      onClick={() => addToCart(dish)}
                      className="text-xs font-medium text-[#B85437] hover:text-[#96412A] underline underline-offset-4 cursor-pointer"
                    >
                      Add to bag
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-6">
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#8C6B2D]">Current Promotions</p>
              <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">Special Offers</h2>
            </div>

            <div className="space-y-4">
              {activePromos.map((promo) => (
                <div
                  key={promo.id}
                  className="bg-white rounded-2xl p-6 border border-[#1A1918]/10 space-y-3"
                >
                  <p className="font-mono text-xs font-semibold text-[#B85437] tracking-wide">
                    CODE: {promo.code}
                  </p>
                  <h3 className="font-serif text-xl font-semibold text-[#1A1918]">
                    {promo.title}
                  </h3>
                  <p className="text-sm text-[#57514A] leading-relaxed">{promo.description}</p>
                  <p className="text-xs text-[#6B6359] tabular-nums pt-2 border-t border-[#1A1918]/8">
                    Min order {formatKes(promo.minOrderKes)} · Valid until {promo.expiresAt}
                  </p>
                </div>
              ))}
            </div>

            {/* Hours & Location Snapshot */}
            <div className="bg-[#EFE9DD] rounded-2xl p-6 space-y-4">
              <h3 className="font-serif text-xl font-semibold text-[#1A1918]">Visit Us</h3>
              <div className="space-y-2.5 text-sm text-[#3F3A34]">
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-[#8C6B2D] mt-0.5 shrink-0" />
                  <span>{settings.address}</span>
                </p>
                <p className="flex items-center gap-2.5 tabular-nums">
                  <Clock className="w-4 h-4 text-[#8C6B2D] shrink-0" />
                  <span>Mon–Sun · {settings.openingHours[0]?.open} – {settings.openingHours[4]?.close}</span>
                </p>
                <p className="flex items-center gap-2.5 tabular-nums">
                  <Phone className="w-4 h-4 text-[#8C6B2D] shrink-0" />
                  <span>{settings.phone}</span>
                </p>
              </div>
              <button
                onClick={() => navigate('contact')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1A1918] hover:text-[#B85437] cursor-pointer"
              >
                Map &amp; directions
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      </section>

      {/* Testimonials (Demo Attribution) */}
      <section className="bg-[#F1ECE3] border-t border-[#1A1918]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#8C6B2D]">Guest Reflections</p>
              <h2 className="font-serif text-3xl font-semibold text-[#1A1918] mt-1">
                What Diners Say
              </h2>
            </div>
            <p className="text-xs text-[#6B6359]">
              Sample testimonials displayed for demonstration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {reviews.slice(0, 3).map((review) => (
              <figure
                key={review.id}
                className="bg-white rounded-2xl p-6 border border-[#1A1918]/8 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-0.5 text-[#B8924A]" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: review.rating }).map((_, idx) => (
                      <Star key={idx} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <blockquote className="text-sm text-[#3F3A34] leading-relaxed">
                    “{review.comment}”
                  </blockquote>
                </div>
                <figcaption className="pt-4 border-t border-[#1A1918]/8">
                  <p className="text-sm font-semibold text-[#1A1918]">{review.authorName}</p>
                  <p className="text-xs text-[#6B6359] mt-0.5">
                    {review.authorRole || (review.isDemo ? 'Demo Testimonial' : 'Verified Guest')}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
