import React from 'react';

interface BrandMotifProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
}

export const BrandMotif: React.FC<BrandMotifProps> = ({ size = 'lg', animated = true }) => {
  const sizeMap = {
    sm: 'h-9 px-2.5 py-1.5',
    md: 'h-12 px-3 py-2',
    lg: 'h-16 px-4 py-2.5',
    xl: 'h-20 px-5 py-3',
  };

  return (
    <div className={`relative inline-flex items-center justify-center rounded-2xl bg-white/95 border border-purple-100 shadow-lg shadow-purple-500/10 ${sizeMap[size]} ${animated ? 'animate-float' : ''}`}>
      <img
        src="/mednivo-logo.png"
        alt="MedNivo - Medicine Near You"
        className="h-full w-auto object-contain select-none"
      />
    </div>
  );
};
