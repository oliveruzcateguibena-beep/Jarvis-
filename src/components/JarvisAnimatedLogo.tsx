import React, { useEffect } from 'react';

interface JarvisAnimatedLogoProps {
  size?: number;
  active?: boolean;
}

export const JarvisAnimatedLogo: React.FC<JarvisAnimatedLogoProps> = ({
  size = 28,
  active = true,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 drop-shadow-[0_0_8px_rgba(34,211,238,0.65)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="jarvisCoreGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="45%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#0891b2" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle
        cx="32"
        cy="32"
        r="27"
        fill="none"
        stroke="#22d3ee"
        strokeWidth="2.5"
        strokeDasharray="16 8"
        opacity="0.85"
      >
        {active && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="0 32 32"
            to="360 32 32"
            dur="7s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle
        cx="32"
        cy="32"
        r="19"
        fill="none"
        stroke="#38bdf8"
        strokeWidth="2"
        strokeDasharray="8 6"
        opacity="0.9"
      >
        {active && (
          <animateTransform
            attributeName="transform"
            type="rotate"
            from="360 32 32"
            to="0 32 32"
            dur="4.5s"
            repeatCount="indefinite"
          />
        )}
      </circle>
      <circle cx="32" cy="32" r="10" fill="url(#jarvisCoreGlow)">
        {active && (
          <animate
            attributeName="r"
            values="9;11.5;9"
            dur="2s"
            repeatCount="indefinite"
          />
        )}
      </circle>
    </svg>
  );
};

interface JarvisInstalledSplashProps {
  isVisible: boolean;
  onFinish: () => void;
}

export const JarvisInstalledSplash: React.FC<JarvisInstalledSplashProps> = ({
  isVisible,
  onFinish,
}) => {
  useEffect(() => {
    if (!isVisible) return;
    const timer = setTimeout(onFinish, 1250);
    return () => clearTimeout(timer);
  }, [isVisible, onFinish]);

  if (!isVisible) return null;

  return (
    <div
      onClick={onFinish}
      className="fixed inset-0 z-[120] bg-[#020617] flex flex-col items-center justify-center gap-4 animate-in fade-in duration-200 cursor-pointer"
    >
      <div className="relative flex items-center justify-center">
        <div className="absolute w-36 h-36 rounded-full bg-cyan-500/20 blur-2xl animate-pulse" />
        <JarvisAnimatedLogo size={96} active={true} />
      </div>
      <div className="text-center space-y-1">
        <p className="text-lg font-extrabold tracking-[0.35em] text-cyan-300">
          J.A.R.V.I.S.
        </p>
        <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-cyan-400/80">
          Núcleo Holográfico Iniciado
        </p>
      </div>
    </div>
  );
};
