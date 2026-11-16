import React from 'react';

interface MountainHeroProps {
  className?: string;
}

export const MountainHero: React.FC<MountainHeroProps> = ({ className = '' }) => {
  return (
    <div className={`relative w-full overflow-hidden select-none ${className}`}>
      {/* SVG Misty Mountain Illustration (Sabana Outdoor Signature) */}
      <svg
        viewBox="0 0 400 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full object-cover"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          {/* Langit Pagi Berkabut */}
          <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#12382b" />
            <stop offset="50%" stopColor="#1e4e3d" />
            <stop offset="100%" stopColor="#2b6b54" />
          </linearGradient>

          {/* Sinar Matahari / Kabut Pagi */}
          <radialGradient id="sunGlow" cx="65%" cy="35%" r="45%">
            <stop offset="0%" stopColor="#e9f2ed" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#b4d7c5" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#1e4e3d" stopOpacity="0" />
          </radialGradient>

          {/* Pegunungan Jauh (Merbabu / Merapi Silhouette) */}
          <linearGradient id="farMountain" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#285a48" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#184334" stopOpacity="0.95" />
          </linearGradient>

          {/* Pegunungan Tengah */}
          <linearGradient id="midMountain" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1e4d3c" />
            <stop offset="100%" stopColor="#123528" />
          </linearGradient>

          {/* Pegunungan Depan & Kabut Tebal */}
          <linearGradient id="foreMountain" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#143b2d" />
            <stop offset="100%" stopColor="#0a2118" />
          </linearGradient>

          {/* Gradien Fade Bawah ke Kontainer Form */}
          <linearGradient id="fadeDown" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#0a2118" stopOpacity="0" />
            <stop offset="70%" stopColor="#0a2118" stopOpacity="0.75" />
            <stop offset="100%" stopColor="#0a2118" stopOpacity="1" />
          </linearGradient>

          {/* Lapisan Kabut Horizontal */}
          <linearGradient id="mistGrad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="40%" stopColor="#e9f2ed" stopOpacity="0.28" />
            <stop offset="70%" stopColor="#e9f2ed" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* 1. Latar Belakang Langit & Glow Kabut */}
        <rect width="400" height="240" fill="url(#skyGrad)" />
        <rect width="400" height="240" fill="url(#sunGlow)" />

        {/* Matahari Pagi Tipis (Pathfinders Style) */}
        <circle cx="260" cy="80" r="28" fill="#ffffff" fillOpacity="0.2" />
        <circle cx="260" cy="80" r="14" fill="#ffffff" fillOpacity="0.4" />

        {/* 2. Pegunungan Lapis 1 (Jauh - Puncak Lancip) */}
        <path
          d="M-20 160 L50 95 L95 130 L150 70 L220 135 L290 85 L350 130 L420 80 L420 240 L-20 240 Z"
          fill="url(#farMountain)"
        />

        {/* Lapisan Kabut 1 */}
        <path
          d="M0 120 Q120 95 240 125 T400 115 L400 155 L0 155 Z"
          fill="url(#mistGrad)"
        />

        {/* 3. Pegunungan Lapis 2 (Tengah - Lembah Hijau) */}
        <path
          d="M-20 180 L40 135 L110 165 L190 115 L260 160 L330 120 L420 170 L420 240 L-20 240 Z"
          fill="url(#midMountain)"
        />

        {/* Lapisan Kabut 2 */}
        <ellipse cx="200" cy="155" rx="220" ry="25" fill="url(#mistGrad)" />

        {/* 4. Pegunungan Lapis 3 (Paling Depan - Hutan Lebat) */}
        <path
          d="M-20 200 L60 155 L140 185 L220 145 L300 175 L380 150 L420 180 L420 240 L-20 240 Z"
          fill="url(#foreMountain)"
        />

        {/* Hiasan Siluet Pohon Pinus di Lereng Depan */}
        <g fill="#071811" opacity="0.7">
          <polygon points="45,158 50,148 55,158" />
          <polygon points="47,152 50,144 53,152" />
          <polygon points="56,162 60,150 64,162" />
          <polygon points="135,188 140,178 145,188" />
          <polygon points="215,148 220,136 225,148" />
          <polygon points="223,152 227,142 231,152" />
          <polygon points="295,178 300,166 305,178" />
          <polygon points="375,153 380,141 385,153" />
        </g>

        {/* 5. Gradient Fade Out Bawah (Transisi Lembut ke Konten) */}
        <rect x="0" y="140" width="400" height="100" fill="url(#fadeDown)" />
      </svg>
    </div>
  );
};
