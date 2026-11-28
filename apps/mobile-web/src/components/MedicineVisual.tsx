import React from 'react';
import { DosageForm } from '@mednivo/types';

interface MedicineVisualProps {
  form: DosageForm;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const MedicineVisual: React.FC<MedicineVisualProps> = ({
  form,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'w-10 h-10',
    md: 'w-14 h-14',
    lg: 'w-20 h-20',
  };

  const renderVisual = () => {
    switch (form) {
      case 'TABLET':
        // Stylized Blister Strip with 4 Pills
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <rect x="8" y="10" width="48" height="44" rx="8" fill="#F1F5F9" stroke="#94A3B8" strokeWidth="2" />
            <line x1="8" y1="32" x2="56" y2="32" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="2 2" />
            <line x1="32" y1="10" x2="32" y2="54" stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="2 2" />
            {/* 4 Tablets */}
            <circle cx="20" cy="21" r="7" fill="#0F4C5C" />
            <circle cx="44" cy="21" r="7" fill="#0F4C5C" />
            <circle cx="20" cy="43" r="7" fill="#0F4C5C" />
            <circle cx="44" cy="43" r="7" fill="#0F4C5C" />
            {/* Tablet score lines */}
            <line x1="16" y1="21" x2="24" y2="21" stroke="#E6F4F1" strokeWidth="1.5" />
            <line x1="40" y1="21" x2="48" y2="21" stroke="#E6F4F1" strokeWidth="1.5" />
            <line x1="16" y1="43" x2="24" y2="43" stroke="#E6F4F1" strokeWidth="1.5" />
            <line x1="40" y1="43" x2="48" y2="43" stroke="#E6F4F1" strokeWidth="1.5" />
          </svg>
        );

      case 'CAPSULE':
        // Dual-Tone Gel Capsule
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <g transform="rotate(45 32 32)">
              {/* Left half (Teal) */}
              <path d="M16 24 C16 17.37 21.37 12 28 12 L32 12 L32 36 L28 36 C21.37 36 16 30.63 16 24 Z" fill="#0F4C5C" />
              {/* Right half (Terracotta) */}
              <path d="M32 12 L36 12 C42.63 12 48 17.37 48 24 C48 30.63 42.63 36 36 36 L32 36 Z" fill="#E36414" />
              {/* Join band */}
              <line x1="32" y1="12" x2="32" y2="36" stroke="#FFFFFF" strokeWidth="2" />
              {/* Gloss highlight */}
              <path d="M22 17 C25 15 39 15 42 17" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.6" />
            </g>
          </svg>
        );

      case 'SYRUP':
        // Apothecary Bottle with Measurement Spoon
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            {/* Bottle cap */}
            <rect x="26" y="8" width="12" height="6" rx="2" fill="#E36414" />
            {/* Bottle neck */}
            <rect x="28" y="14" width="8" height="6" fill="#CBD5E1" />
            {/* Bottle body */}
            <rect x="18" y="20" width="28" height="36" rx="6" fill="#F1F5F9" stroke="#0F4C5C" strokeWidth="2" />
            {/* Amber liquid level */}
            <path d="M20 36 C24 35 40 37 44 36 L44 50 C44 53.3 41.3 56 38 56 L26 56 C22.7 56 20 53.3 20 50 Z" fill="#FB8B24" fillOpacity="0.4" />
            {/* Liquid cross */}
            <circle cx="32" cy="42" r="5" fill="#0F4C5C" />
            <path d="M32 39 L32 45 M29 42 L35 42" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
        );

      case 'INJECTION':
        // Clinical Glass Vial
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            {/* Rubber stopper & crimp cap */}
            <rect x="25" y="8" width="14" height="6" rx="2" fill="#0F4C5C" />
            <rect x="27" y="14" width="10" height="4" fill="#94A3B8" />
            {/* Glass vial */}
            <rect x="20" y="18" width="24" height="38" rx="6" fill="#F8FAFC" stroke="#0F4C5C" strokeWidth="2" />
            {/* Liquid with cold chain badge */}
            <rect x="22" y="32" width="20" height="22" rx="4" fill="#0284C7" fillOpacity="0.25" />
            <line x1="24" y1="40" x2="32" y2="40" stroke="#0284C7" strokeWidth="1.5" />
            <line x1="24" y1="46" x2="28" y2="46" stroke="#0284C7" strokeWidth="1.5" />
          </svg>
        );

      case 'INHALER':
        // MDI Inhaler
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            {/* Canister top */}
            <rect x="24" y="8" width="16" height="26" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.5" />
            {/* Plastic casing & mouthpiece */}
            <path d="M22 22 L42 22 L42 44 L54 44 C56.2 44 58 45.8 58 48 L58 54 L34 54 C27.4 54 22 48.6 22 42 Z" fill="#0F4C5C" />
            {/* Spray aerosol puff */}
            <circle cx="56" cy="49" r="1.5" fill="#38BDF8" />
            <circle cx="59" cy="46" r="1" fill="#38BDF8" />
            <circle cx="61" cy="51" r="1.5" fill="#38BDF8" />
          </svg>
        );

      case 'RESPULES':
        // Plastic Nebulizer Respule Ampoule
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            {/* Twist-off top */}
            <rect x="28" y="10" width="8" height="6" rx="2" fill="#E36414" />
            {/* Neck */}
            <rect x="30" y="16" width="4" height="6" fill="#CBD5E1" />
            {/* Ampoule body */}
            <rect x="24" y="22" width="16" height="34" rx="5" fill="#F1F5F9" stroke="#64748B" strokeWidth="2" />
            <rect x="26" y="32" width="12" height="22" rx="3" fill="#38BDF8" fillOpacity="0.3" />
          </svg>
        );

      default:
        // Generic Tablet
        return (
          <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
            <circle cx="32" cy="32" r="22" fill="#F1F5F9" stroke="#0F4C5C" strokeWidth="2.5" />
            <line x1="16" y1="32" x2="48" y2="32" stroke="#0F4C5C" strokeWidth="2" />
          </svg>
        );
    }
  };

  return (
    <div className={`relative flex items-center justify-center p-2 rounded-2xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 shadow-xs ${sizeClasses[size]} ${className}`}>
      {renderVisual()}
    </div>
  );
};
