import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  variant?: 'light' | 'dark';
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showSubtitle = false,
  variant = 'light',
}) => {
  const iconSizes = {
    sm: 'w-8 h-8 rounded-xl',
    md: 'w-9 h-9 rounded-xl',
    lg: 'w-12 h-12 rounded-2xl',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  const isDark = variant === 'dark';

  return (
    <div className="inline-flex items-center gap-2.5 select-none group">
      <div
        className={`${iconSizes[size]} ${
          isDark
            ? 'bg-white/15 border border-white/25 shadow-md shadow-black/15'
            : 'bg-gradient-to-br from-[#5249F5] to-[#4338CA] shadow-sm shadow-indigo-500/25'
        } flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-105`}
      >
        <svg
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[64%] h-[64%]"
        >
          <path
            d="M8 26.5L15.5 19L21.5 23.5L30.5 12.5"
            stroke="white"
            strokeWidth="3.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="31" cy="12" r="3" fill={isDark ? '#A5B4FC' : '#C7D2FE'} />
        </svg>
      </div>

      <div className="leading-tight">
        <div className={`font-display font-extrabold tracking-tight ${textSizes[size]}`}>
          <span className={isDark ? 'text-white' : 'text-slate-900'}>Xtra</span>
          <span className={isDark ? 'text-amber-300' : 'text-[#4F46E5]'}>Reply</span>
        </div>
        {showSubtitle && (
          <div
            className={`text-[11px] font-medium ${
              isDark ? 'text-indigo-200' : 'text-slate-500'
            }`}
          >
            Team Support Quick-Reply Desk
          </div>
        )}
      </div>
    </div>
  );
};
