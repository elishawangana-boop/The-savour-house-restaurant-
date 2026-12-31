import React from 'react';
import { Lock, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const AuthModal: React.FC = () => {
  const { authModalOpen, setAuthModalOpen, signInWithGoogle, authError } = useApp();

  if (!authModalOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-[#1A1918]/60 backdrop-blur-[2px]"
        onClick={() => setAuthModalOpen(false)}
      />
      <div
        role="dialog"
        aria-label="Sign in"
        className="relative z-10 w-full max-w-md bg-[#FAF7F2] rounded-2xl shadow-2xl border border-[#1A1918]/10 p-6 sm:p-8"
      >
        <button
          onClick={() => setAuthModalOpen(false)}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 w-9 h-9 rounded-lg hover:bg-[#1A1918]/5 flex items-center justify-center cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-2 mb-6">
          <p className="text-xs font-medium text-[#8C6B2D]">Customer & Team Access</p>
          <h2 className="font-serif text-3xl font-semibold text-[#1A1918]">
            Welcome Back
          </h2>
          <p className="text-sm text-[#6B6359] leading-relaxed">
            Sign in with Google via Firebase Authentication to place online orders, manage table reservations, and view your dining history.
          </p>
        </div>

        <button
          onClick={() => void signInWithGoogle()}
          className="w-full py-3 px-4 rounded-xl bg-[#1A1918] text-[#FAF7F2] font-medium text-sm hover:bg-[#2A2724] transition-colors flex items-center justify-center gap-3 cursor-pointer"
        >
          <Lock className="w-4 h-4 text-[#B8924A]" />
          Continue with Google
        </button>

        {authError && (
          <p className="mt-4 text-xs text-[#96412A] bg-[#B85437]/10 px-3 py-2 rounded-lg">
            {authError}
          </p>
        )}

        <div className="mt-6 pt-5 border-t border-[#1A1918]/10 text-xs text-[#6B6359] leading-relaxed space-y-1.5">
          <p className="font-medium text-[#1A1918]">Production Authentication Note</p>
          <p>
            Google Sign-In is active in this environment. To offer email/password registration and password reset in production, enable the Email/Password provider inside Firebase Console → Authentication → Sign-in method.
          </p>
        </div>
      </div>
    </div>
  );
};
