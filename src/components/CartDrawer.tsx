import React from 'react';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatKes } from '../data/demoData';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    cartSubtotal,
    settings,
    setCheckoutModalOpen,
    user,
    setAuthModalOpen,
    navigate,
  } = useApp();

  if (!cartOpen) return null;

  const remainingForFreeDelivery = Math.max(0, settings.freeDeliveryThresholdKes - cartSubtotal);

  const handleCheckout = () => {
    setCartOpen(false);
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setCheckoutModalOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="absolute inset-0 bg-[#1A1918]/50 backdrop-blur-[1px]"
        onClick={() => setCartOpen(false)}
        aria-hidden="true"
      />
      <aside
        role="dialog"
        aria-label="Shopping bag"
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-l border-[#1A1918]/10"
      >
        <div className="px-6 py-5 border-b border-[#1A1918]/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#1A1918]">Your Order</h2>
            <p className="text-xs text-[#6B6359] tabular-nums mt-0.5">
              {cart.reduce((sum, c) => sum + c.quantity, 0)} item(s) selected
            </p>
          </div>
          <button
            onClick={() => setCartOpen(false)}
            aria-label="Close bag"
            className="w-10 h-10 rounded-lg hover:bg-[#1A1918]/5 flex items-center justify-center text-[#1A1918] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <div className="w-14 h-14 rounded-full bg-[#EFE9DD] flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 text-[#8C6B2D]" />
              </div>
              <h3 className="font-serif text-xl text-[#1A1918]">Your bag is empty</h3>
              <p className="text-sm text-[#6B6359] mt-2 max-w-xs">
                Explore our Kenyan classics and international signatures to start your order.
              </p>
              <button
                onClick={() => {
                  setCartOpen(false);
                  navigate('menu');
                }}
                className="mt-6 px-5 py-2.5 rounded-lg bg-[#1A1918] text-[#FAF7F2] text-sm font-medium hover:bg-[#2A2724] transition-colors cursor-pointer"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            cart.map((entry) => {
              const unitPrice = entry.item.priceKes + (entry.selectedCustomization?.extraKes || 0);
              return (
                <div
                  key={entry.cartKey}
                  className="bg-white rounded-xl p-4 border border-[#1A1918]/8 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-medium text-sm text-[#1A1918] leading-snug">
                        {entry.item.name}
                      </h3>
                      <p className="text-xs text-[#6B6359] mt-0.5 tabular-nums">
                        {formatKes(unitPrice)} each
                        {entry.selectedCustomization
                          ? ` · ${entry.selectedCustomization.label}`
                          : ''}
                      </p>
                      {entry.notes && (
                        <p className="text-xs text-[#8C6B2D] mt-1 italic">Note: {entry.notes}</p>
                      )}
                    </div>
                    <button
                      onClick={() => removeFromCart(entry.cartKey)}
                      aria-label={`Remove ${entry.item.name}`}
                      className="text-[#8A8176] hover:text-[#B85437] p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[#1A1918]/8">
                    <div className="inline-flex items-center gap-1 bg-[#FAF7F2] rounded-lg p-1 border border-[#1A1918]/10">
                      <button
                        onClick={() => updateCartQuantity(entry.cartKey, entry.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 rounded flex items-center justify-center hover:bg-white cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-7 text-center text-sm font-medium tabular-nums">
                        {entry.quantity}
                      </span>
                      <button
                        onClick={() => updateCartQuantity(entry.cartKey, entry.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 rounded flex items-center justify-center hover:bg-white cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#1A1918] tabular-nums font-mono">
                      {formatKes(unitPrice * entry.quantity)}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-5 bg-white border-t border-[#1A1918]/10 space-y-4">
            {remainingForFreeDelivery > 0 ? (
              <p className="text-xs text-[#6B6359]">
                Add <span className="font-semibold text-[#1A1918] tabular-nums">{formatKes(remainingForFreeDelivery)}</span> more for complimentary delivery.
              </p>
            ) : (
              <p className="text-xs font-medium text-[#2E6B46]">
                Complimentary delivery unlocked for this order.
              </p>
            )}

            <div className="flex items-baseline justify-between">
              <span className="text-sm text-[#4A453F]">Estimated subtotal</span>
              <span className="text-lg font-semibold text-[#1A1918] font-mono tabular-nums">
                {formatKes(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#6B6359]">
              Final delivery fees and promo discounts are recalculated securely on our server at checkout.
            </p>
            <button
              onClick={handleCheckout}
              className="w-full py-3 px-4 rounded-lg bg-[#B85437] text-white font-medium text-sm hover:bg-[#96412A] transition-colors cursor-pointer"
            >
              {user ? 'Proceed to Checkout' : 'Sign In to Checkout'}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
