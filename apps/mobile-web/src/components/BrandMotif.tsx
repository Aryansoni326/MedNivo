import React from 'react';

interface BrandMotifProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
}

export const BrandMotif: React.FC<BrandMotifProps> = ({ size = 'lg', animated = true }) => {
  const sizeMap = {
    sm: 'w-10 h-10',
    md: 'w-16 h-16',
    lg: 'w-24 h-24',
    xl: 'w-32 h-32',
  };

  return (
    <div className={`relative flex items-center justify-center ${sizeMap[size]}`}>
      {/* Outer ambient glow */}
      {animated && (
        <div className="absolute inset-0 rounded-full bg-brand/20 blur-xl animate-pulse-slow" />
      )}
      
      {/* Rotating radial accent circle */}
      <div className={`relative w-full h-full rounded-2xl bg-gradient-to-br from-brand via-[#0A3A46] to-[#06242C] p-[2px] shadow-xl shadow-brand/25 ${animated ? 'animate-float' : ''}`}>
        <div className="w-full h-full rounded-2xl bg-[#090D16] flex items-center justify-center overflow-hidden relative">
          
          {/* Decorative subtle background grid lines */}
          <div className="absolute inset-0 opacity-15 bg-[radial-gradient(#0F4C5C_1px,transparent_1px)] [background-size:8px_8px]" />

          {/* SVG Geometric Cross & Medicinal Leaf Motif */}
          <svg
            viewBox="0 0 100 100"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="w-3/4 h-3/4 transform transition-transform duration-500 hover:scale-105"
          >
            {/* Background Medical Cross Structure */}
            <rect x="42" y="16" width="16" height="68" rx="8" fill="#0F4C5C" />
            <rect x="16" y="42" width="68" height="16" rx="8" fill="#0F4C5C" />

            {/* Glowing Vitality Leaf Curved Path */}
            <path
              d="M32 68C32 46 54 32 68 32C68 54 46 68 32 68Z"
              fill="url(#leafGradient)"
              className={animated ? 'animate-pulse' : ''}
            />

            {/* Precision Center Node */}
            <circle cx="50" cy="50" r="7" fill="#F8FAFC" />
            <circle cx="50" cy="50" r="4" fill="#E36414" />

            {/* Saffron accent connectivity pins */}
            <circle cx="50" cy="22" r="3.5" fill="#FB8B24" />
            <circle cx="78" cy="50" r="3.5" fill="#FB8B24" />
            <circle cx="50" cy="78" r="3.5" fill="#FB8B24" />
            <circle cx="22" cy="50" r="3.5" fill="#FB8B24" />

            {/* Gradients */}
            <defs>
              <linearGradient id="leafGradient" x1="32" y1="32" x2="68" y2="68" gradientUnits="userSpaceOnUse">
                <stop stopColor="#10B981" />
                <stop offset="0.6" stopColor="#0F4C5C" />
                <stop offset="1" stopColor="#E36414" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
    </div>
  );
};
