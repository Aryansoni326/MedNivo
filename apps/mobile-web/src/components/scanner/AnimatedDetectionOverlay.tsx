import React, { useState } from 'react';
import { ScannedTextDetection } from '@mednivo/types';
import { Sparkles, CheckCircle2, ShieldCheck, Tag } from 'lucide-react';

interface AnimatedDetectionOverlayProps {
  detections: ScannedTextDetection[];
  activeDetectionId?: string;
  onSelectDetection?: (detection: ScannedTextDetection) => void;
}

export const AnimatedDetectionOverlay: React.FC<AnimatedDetectionOverlayProps> = ({
  detections,
  activeDetectionId,
  onSelectDetection
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const getCategoryTheme = (category: ScannedTextDetection['category']) => {
    switch (category) {
      case 'BRAND':
        return {
          border: 'border-emerald-400',
          bg: 'bg-emerald-500/20',
          pill: 'bg-emerald-500 text-white',
          glow: 'shadow-[0_0_15px_rgba(52,211,153,0.6)]'
        };
      case 'GENERIC':
        return {
          border: 'border-teal-400',
          bg: 'bg-teal-500/20',
          pill: 'bg-teal-500 text-white',
          glow: 'shadow-[0_0_15px_rgba(45,212,191,0.6)]'
        };
      case 'DOSAGE':
        return {
          border: 'border-cyan-400',
          bg: 'bg-cyan-500/20',
          pill: 'bg-cyan-500 text-white',
          glow: 'shadow-[0_0_15px_rgba(6,182,212,0.6)]'
        };
      case 'BARCODE':
        return {
          border: 'border-indigo-400',
          bg: 'bg-indigo-500/20',
          pill: 'bg-indigo-500 text-white',
          glow: 'shadow-[0_0_15px_rgba(129,140,248,0.6)]'
        };
      case 'EXPIRY':
        return {
          border: 'border-amber-400',
          bg: 'bg-amber-500/20',
          pill: 'bg-amber-500 text-white',
          glow: 'shadow-[0_0_15px_rgba(251,191,36,0.6)]'
        };
      default:
        return {
          border: 'border-slate-300',
          bg: 'bg-slate-500/20',
          pill: 'bg-slate-700 text-white',
          glow: 'shadow-[0_0_10px_rgba(255,255,255,0.3)]'
        };
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-auto overflow-hidden">
      {detections.map((det, index) => {
        const theme = getCategoryTheme(det.category);
        const isSelected = activeDetectionId === det.id || hoveredId === det.id;
        const box = det.boundingBox;

        return (
          <div
            key={det.id}
            style={{
              left: `${box.x}%`,
              top: `${box.y}%`,
              width: `${box.width}%`,
              height: `${box.height}%`,
              animationDelay: `${index * 120}ms`
            }}
            onMouseEnter={() => setHoveredId(det.id)}
            onMouseLeave={() => setHoveredId(null)}
            onClick={() => onSelectDetection && onSelectDetection(det)}
            className={`absolute border-2 rounded-lg cursor-pointer transition-all duration-300 transform group ${
              theme.border
            } ${theme.bg} ${isSelected ? `${theme.glow} scale-[1.03] z-30` : 'z-20 opacity-85 hover:opacity-100'} animate-pulse`}
          >
            {/* Corner Accent Dots */}
            <div className={`absolute -top-1 -left-1 w-2 h-2 rounded-full ${theme.pill}`} />
            <div className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${theme.pill}`} />
            <div className={`absolute -bottom-1 -left-1 w-2 h-2 rounded-full ${theme.pill}`} />
            <div className={`absolute -bottom-1 -right-1 w-2 h-2 rounded-full ${theme.pill}`} />

            {/* Floating Tag Pill */}
            <div className="absolute -top-6 left-0 flex items-center space-x-1 whitespace-nowrap">
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wider uppercase shadow-md flex items-center space-x-1 ${theme.pill}`}>
                <span>{box.label || det.category}</span>
                <span className="opacity-80 font-mono">{Math.round(det.confidence * 100)}%</span>
              </span>
            </div>

            {/* Hover Tooltip Preview */}
            {isSelected && (
              <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 bg-slate-900/95 text-white text-[11px] font-medium px-2.5 py-1 rounded-md shadow-xl border border-white/10 whitespace-nowrap z-40 pointer-events-none">
                "{det.text}"
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
