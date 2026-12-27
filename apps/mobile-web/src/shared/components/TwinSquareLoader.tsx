import React from 'react';

interface TwinSquareLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  fullScreen?: boolean;
  light?: boolean;
  className?: string;
}

export const TwinSquareLoader: React.FC<TwinSquareLoaderProps> = ({
  size = 'md',
  label,
  fullScreen = false,
  light = false,
  className = '',
}) => {
  const boxSize =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-11 h-11' : 'w-7 h-7';
  const sqSize =
    size === 'sm' ? 'w-2 h-2 rounded-[3px]' : size === 'lg' ? 'w-5 h-5 rounded-md' : 'w-3.5 h-3.5 rounded-[4px]';

  const sq1Color = light ? 'bg-white' : 'bg-purple-600';
  const sq2Color = light ? 'bg-purple-200' : 'bg-violet-400';

  const loaderNode = (
    <div className={`inline-flex items-center justify-center gap-2.5 ${className}`}>
      <div className={`relative ${boxSize} shrink-0`} aria-label="Loading" role="status">
        <span className={`absolute top-0 left-0 ${sqSize} ${sq1Color} animate-twin-square-a shadow-xs`} />
        <span className={`absolute bottom-0 right-0 ${sqSize} ${sq2Color} animate-twin-square-b shadow-xs`} />
      </div>
      {label && (
        <span
          className={`font-extrabold tracking-tight ${
            size === 'sm' ? 'text-xs' : size === 'lg' ? 'text-sm' : 'text-xs'
          } ${light ? 'text-white' : 'text-slate-700'}`}
        >
          {label}
        </span>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="fixed inset-0 z-[100] bg-white/75 backdrop-blur-xs flex flex-col items-center justify-center p-4">
        <div className="p-6 rounded-3xl bg-white border border-purple-100 shadow-xl flex flex-col items-center space-y-3">
          {loaderNode}
        </div>
      </div>
    );
  }

  return loaderNode;
};
