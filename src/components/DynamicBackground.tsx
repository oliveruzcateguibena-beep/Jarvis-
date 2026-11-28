import React from 'react';

export type TimeOfDayMode = 'auto' | 'day' | 'sunset' | 'night';

interface DynamicBackgroundProps {
  mode: TimeOfDayMode;
  currentHour?: number;
}

export const DynamicBackground: React.FC<DynamicBackgroundProps> = ({
  mode,
  currentHour = new Date().getHours(),
}) => {
  // Determine effective period
  let period: 'day' | 'sunset' | 'night' = 'night';

  if (mode === 'day') {
    period = 'day';
  } else if (mode === 'sunset') {
    period = 'sunset';
  } else if (mode === 'night') {
    period = 'night';
  } else {
    // Auto based on hour
    if (currentHour >= 6 && currentHour < 18) {
      period = 'day';
    } else if (currentHour >= 18 && currentHour < 21) {
      period = 'sunset';
    } else {
      period = 'night';
    }
  }

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden transition-all duration-1000">
      {/* 1. DAYTIME (DÍA CON SOL RADIANTE) */}
      {period === 'day' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#0284c7] via-[#0369a1] to-[#0f172a] animate-in fade-in duration-700">
          {/* Luminous Sun & Corona Bloom */}
          <div className="absolute -top-12 -right-8 w-72 h-72 rounded-full bg-gradient-to-br from-amber-100 via-amber-300 to-amber-500 blur-2xl opacity-80" />

          {/* Core Sun Disc */}
          <div className="absolute top-8 right-10 w-24 h-24 rounded-full bg-white shadow-[0_0_60px_#fde047,0_0_120px_#fbbf24] flex items-center justify-center">
            {/* Sun Rays / Corona Flares */}
            <div className="w-32 h-32 rounded-full border border-amber-300/40 animate-[spin_40s_linear_infinite]" />
            <div className="w-40 h-40 rounded-full border border-amber-400/25 animate-[spin_25s_linear_infinite_reverse]" />
          </div>

          {/* Lens Flare Orbs */}
          <div className="absolute top-28 right-32 w-8 h-8 rounded-full bg-amber-200/40 blur-sm" />
          <div className="absolute top-44 right-48 w-14 h-14 rounded-full bg-cyan-300/25 blur-md" />
          <div className="absolute top-64 right-64 w-6 h-6 rounded-full bg-amber-400/30 blur-xs" />

          {/* Stark Tower & Skyline Silhouette in Daytime */}
          <div className="absolute bottom-12 inset-x-0 h-40 opacity-30">
            <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="w-full h-full fill-slate-900">
              {/* Skyline buildings */}
              <rect x="20" y="50" width="30" height="70" />
              <rect x="55" y="30" width="25" height="90" />
              {/* Stark Tower with iconic landing pad curve */}
              <path d="M 120 120 L 120 15 L 140 10 L 160 20 L 175 40 L 195 40 L 180 55 L 175 120 Z" />
              {/* Antenna */}
              <line x1="140" y1="10" x2="140" y2="2" stroke="#ffffff" strokeWidth="2" />
              <rect x="210" y="60" width="40" height="60" />
              <rect x="260" y="40" width="35" height="80" />
              <rect x="310" y="55" width="45" height="65" />
            </svg>
          </div>

          {/* Atmospheric light haze */}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent" />
        </div>
      )}

      {/* 2. SUNSET (ATARDECER DORADO) */}
      {period === 'sunset' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#4a044e] via-[#9d174d] via-60%-[#ea580c] to-[#0c0a09] animate-in fade-in duration-700">
          {/* Sunset Horizon Sun */}
          <div className="absolute top-36 right-16 w-28 h-28 rounded-full bg-gradient-to-b from-amber-200 via-orange-400 to-rose-600 blur-sm shadow-[0_0_80px_#ea580c]" />

          {/* Twilight Horizon Glow */}
          <div className="absolute bottom-24 inset-x-0 h-32 bg-gradient-to-t from-orange-500/30 to-transparent blur-xl" />

          {/* Stark Tower Silhouette in Sunset */}
          <div className="absolute bottom-12 inset-x-0 h-44 opacity-40">
            <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="w-full h-full fill-black">
              <path d="M 120 120 L 120 15 L 140 10 L 160 20 L 175 40 L 195 40 L 180 55 L 175 120 Z" />
              <rect x="30" y="40" width="35" height="80" />
              <rect x="240" y="35" width="45" height="85" />
            </svg>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
        </div>
      )}

      {/* 3. NIGHT (NOCHE ESTELAR & HOLOGRÁFICA) */}
      {period === 'night' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#020617] via-[#050b18] to-[#02040a] animate-in fade-in duration-700">
          {/* Subtle Nebula Clouds */}
          <div className="absolute -top-10 left-10 w-96 h-96 rounded-full bg-cyan-900/20 blur-3xl" />
          <div className="absolute top-40 right-0 w-80 h-80 rounded-full bg-blue-900/15 blur-3xl" />

          {/* Twinkling Stars */}
          <div className="absolute inset-0 opacity-70">
            {[
              { top: '12%', left: '20%', size: 'w-1 h-1' },
              { top: '18%', left: '75%', size: 'w-1.5 h-1.5' },
              { top: '25%', left: '45%', size: 'w-1 h-1' },
              { top: '35%', left: '85%', size: 'w-1 h-1' },
              { top: '42%', left: '15%', size: 'w-1.5 h-1.5' },
              { top: '55%', left: '60%', size: 'w-1 h-1' },
              { top: '68%', left: '30%', size: 'w-1 h-1' },
            ].map((star, i) => (
              <div
                key={i}
                className={`absolute ${star.size} rounded-full bg-white animate-pulse`}
                style={{ top: star.top, left: star.left, animationDelay: `${i * 400}ms` }}
              />
            ))}
          </div>

          {/* Stark Tower Night Silhouette with beacon light */}
          <div className="absolute bottom-12 inset-x-0 h-40 opacity-40">
            <svg viewBox="0 0 400 120" preserveAspectRatio="none" className="w-full h-full fill-black">
              <path d="M 120 120 L 120 15 L 140 10 L 160 20 L 175 40 L 195 40 L 180 55 L 175 120 Z" />
              <circle cx="140" cy="8" r="3" fill="#00e5ff" className="animate-ping" />
              <rect x="50" y="50" width="30" height="70" />
              <rect x="250" y="45" width="40" height="75" />
            </svg>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-transparent to-transparent" />
        </div>
      )}

      {/* Cybernetic HUD Scanline Grid Overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent_50%,rgba(0,0,0,0.25)_51%)] bg-[length:100%_4px] opacity-40 pointer-events-none" />
    </div>
  );
};
