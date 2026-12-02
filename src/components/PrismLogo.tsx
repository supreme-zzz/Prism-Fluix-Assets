import React from 'react';

interface PrismLogoProps {
  className?: string;
}

export const PrismLogo: React.FC<PrismLogoProps> = ({ className = 'w-6 h-6' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="prism-facet-left" x1="16" y1="3" x2="5" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.92" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.28" />
        </linearGradient>
        <linearGradient id="prism-facet-right" x1="16" y1="3" x2="27" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.55" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.1" />
        </linearGradient>
      </defs>
      {/* Left faceted plane */}
      <polygon points="16,3 4.5,24.5 16,28.5" fill="url(#prism-facet-left)" />
      {/* Right faceted plane */}
      <polygon points="16,3 27.5,24.5 16,28.5" fill="url(#prism-facet-right)" />
      {/* Crisp crystal wireframe */}
      <polygon
        points="16,3 27.5,24.5 16,28.5 4.5,24.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <line x1="16" y1="3" x2="16" y2="28.5" stroke="currentColor" strokeWidth="1.25" />
      <line x1="4.5" y1="24.5" x2="27.5" y2="24.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
    </svg>
  );
};
