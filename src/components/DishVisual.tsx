import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface DishVisualProps {
  src?: string;
  alt: string;
  categoryName?: string;
  className?: string;
  aspectClass?: string;
}

export const DishVisual: React.FC<DishVisualProps> = ({
  src,
  alt,
  categoryName,
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#24211E] text-[#FAF7F2] flex flex-col items-center justify-center p-6 text-center ${className}`}
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 25%, #B8924A 0%, transparent 55%), radial-gradient(circle at 80% 80%, #B85437 0%, transparent 55%)',
          }}
          aria-hidden="true"
        />
        <UtensilsCrossed className="w-7 h-7 text-[#B8924A] mb-3 relative z-10 stroke-[1.5]" />
        <p className="font-serif text-lg leading-snug text-[#FAF7F2] max-w-[20ch] relative z-10">
          {alt}
        </p>
        {categoryName && (
          <p className="mt-1.5 text-xs tracking-wide text-[#D6CFC2] relative z-10">
            {categoryName}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative w-full ${aspectClass} overflow-hidden bg-[#EAE3D6] ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
    </div>
  );
};
