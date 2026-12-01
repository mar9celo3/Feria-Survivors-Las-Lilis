import React from 'react';
import type { PassiveId, WeaponId } from '../game/types';

export function WeaponIcon({ id, evolved = false, size = 24 }: { id: WeaponId; evolved?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0 pixelated" aria-hidden="true">
      {evolved && <circle cx="12" cy="12" r="11" fill="#f2b705" opacity="0.28" />}
      {id === 'tomate' && (
        <>
          <circle cx="12" cy="13" r="8" fill="#7f1d1d" />
          <circle cx="12" cy="13" r="6.5" fill={evolved ? '#ff3d00' : '#e53935'} />
          <rect x="9" y="4" width="6" height="3" fill="#43a047" />
          <rect x="9" y="9" width="3" height="3" fill="#ff8a80" />
        </>
      )}
      {id === 'lechuga' && (
        <>
          <circle cx="12" cy="12" r="8.5" fill="#1b5e20" />
          <circle cx="12" cy="12" r="6.5" fill={evolved ? '#00e676' : '#66bb6a'} />
          <rect x="8" y="9" width="8" height="2" fill="#c8e6c9" />
          <rect x="9" y="13" width="6" height="2" fill="#a5d6a7" />
        </>
      )}
      {id === 'ajo' && (
        <>
          <circle cx="12" cy="13.5" r="7.5" fill="#8d6e63" />
          <circle cx="12" cy="13.5" r="6" fill={evolved ? '#b9f6ca' : '#f5efe0'} />
          <rect x="10.5" y="4" width="3" height="5" fill="#d7ccc8" />
          <rect x="11.5" y="8" width="1" height="10" fill="#bcaaa4" />
        </>
      )}
      {id === 'limon' && (
        <>
          <ellipse cx="12" cy="12" rx="9" ry="6.5" fill="#8d7800" />
          <ellipse cx="12" cy="12" rx="7.5" ry="5" fill={evolved ? '#c6ff00' : '#fdd835'} />
          <rect x="8" y="9" width="5" height="2" fill="#fff9c4" />
        </>
      )}
      {id === 'papa' && (
        <>
          <ellipse cx="12" cy="12" rx="8.5" ry="6.5" fill={evolved ? '#d84315' : '#6d4c41'} />
          <ellipse cx="12" cy="12" rx="7" ry="5" fill={evolved ? '#ff9100' : '#c68b59'} />
          <rect x="8" y="10" width="2" height="2" fill="#4e342e" />
          <rect x="14" y="12" width="2" height="2" fill="#4e342e" />
        </>
      )}
      {id === 'zanahoria' && (
        <>
          <polygon points="21,12 7,6 7,18" fill="#bf360c" />
          <polygon points="19,12 8,8 8,16" fill={evolved ? '#ffab00' : '#fb8c00'} />
          <rect x="3" y="8" width="5" height="8" fill="#43a047" />
        </>
      )}
      {id === 'pimenton' && (
        <>
          <rect x="5" y="7" width="14" height="13" rx="3" fill="#8e1b18" />
          <rect x="6.5" y="8.5" width="11" height="10" rx="2" fill={evolved ? '#ffea00' : '#f4511e'} />
          <rect x="10" y="3" width="4" height="5" fill="#2e7d32" />
        </>
      )}
      {id === 'cilantro' && (
        <>
          <rect x="11" y="5" width="2" height="15" fill="#1b5e20" />
          <rect x="5" y="6" width="6" height="5" fill={evolved ? '#69f0ae' : '#43a047'} />
          <rect x="13" y="7" width="6" height="5" fill={evolved ? '#00e676' : '#2e7d32'} />
          <rect x="6" y="13" width="6" height="5" fill="#66bb6a" />
          <rect x="12" y="13" width="6" height="5" fill="#43a047" />
        </>
      )}
      {id === 'champinon' && (
        <>
          <rect x="9" y="12" width="6" height="9" fill="#ede7f6" />
          <path d="M4,13 A8,8 0 0,1 20,13 Z" fill={evolved ? '#e040fb' : '#8e24aa'} />
          <rect x="7" y="8" width="3" height="3" fill="#f3e5f5" />
          <rect x="14" y="7" width="3" height="3" fill="#f3e5f5" />
        </>
      )}
      {id === 'brocoli' && (
        <>
          <rect x="9.5" y="12" width="5" height="9" fill="#8bc34a" />
          <circle cx="8" cy="10" r="4.5" fill="#2e7d32" />
          <circle cx="16" cy="10" r="4.5" fill="#2e7d32" />
          <circle cx="12" cy="7.5" r="4.5" fill={evolved ? '#76ff03' : '#558b2f'} />
        </>
      )}
      {id === 'alcachofa' && (
        <>
          <circle cx="12" cy="12" r="8.5" fill="#33691e" />
          <circle cx="12" cy="12" r="6.5" fill={evolved ? '#b2ff59' : '#7cb342'} />
          <rect x="8" y="8" width="3" height="3" fill="#dcedc8" />
          <rect x="13" y="8" width="3" height="3" fill="#dcedc8" />
          <rect x="10" y="13" width="4" height="3" fill="#aed581" />
        </>
      )}
      {id === 'bolsa' && (
        <>
          <rect x="5" y="7" width="14" height="14" fill="#0277bd" />
          <rect x="6.5" y="8.5" width="11" height="11" fill={evolved ? '#00e5ff' : '#29b6f6'} />
          <rect x="7" y="3" width="2.5" height="5" fill="#0288d1" />
          <rect x="14.5" y="3" width="2.5" height="5" fill="#0288d1" />
          <rect x="10" y="11" width="4" height="4" fill="#2e7d32" />
        </>
      )}
    </svg>
  );
}

export function PassiveIcon({ id, size = 22 }: { id: PassiveId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0 pixelated" aria-hidden="true">
      {id === 'delantal_reforzado' && (
        <>
          <rect x="6" y="7" width="12" height="13" fill="#263238" />
          <rect x="7.5" y="8.5" width="9" height="10" fill="#4e6e58" />
          <rect x="9" y="12" width="6" height="4" fill="#2f8ee6" />
          <rect x="8" y="4" width="8" height="3" fill="#4e6e58" />
        </>
      )}
      {id === 'zapatillas_feriante' && (
        <>
          <rect x="4" y="12" width="16" height="6" fill="#1c3b3d" />
          <rect x="5" y="9" width="9" height="6" fill="#2b8a8f" />
          <rect x="4" y="17" width="16" height="2.5" fill="#f5f1e1" />
        </>
      )}
      {id === 'guantes_carga' && (
        <>
          <rect x="6" y="6" width="12" height="13" rx="2" fill="#8e1b18" />
          <rect x="7.5" y="7.5" width="9" height="9" fill="#d93829" />
          <rect x="6" y="16" width="12" height="3" fill="#f2b705" />
        </>
      )}
      {id === 'bolsa_grande' && (
        <>
          <rect x="4" y="7" width="16" height="13" fill="#8d6219" />
          <rect x="5.5" y="8.5" width="13" height="10" fill="#d4a84f" />
          <rect x="8" y="4" width="8" height="3" fill="#f2b705" />
        </>
      )}
      {id === 'termo_te' && (
        <>
          <rect x="8" y="5" width="8" height="15" fill="#2e7d32" />
          <rect x="9.5" y="7" width="5" height="11" fill="#8bc34a" />
          <rect x="9" y="3" width="6" height="3" fill="#cfd8dc" />
        </>
      )}
      {id === 'parlante_portatil' && (
        <>
          <rect x="4" y="5" width="16" height="14" fill="#1c1c24" />
          <circle cx="9" cy="12" r="3.5" fill="#ab47bc" />
          <circle cx="15.5" cy="12" r="3.5" fill="#00e5ff" />
        </>
      )}
      {id === 'monedero_lili' && (
        <>
          <rect x="5" y="7" width="14" height="12" rx="2" fill="#b27a00" />
          <rect x="6.5" y="8.5" width="11" height="9" fill="#f2b705" />
          <rect x="10" y="11" width="4" height="4" fill="#fff9c4" />
        </>
      )}
      {id === 'cajon_madera' && (
        <>
          <rect x="4" y="6" width="16" height="13" fill="#5c3a21" />
          <rect x="5.5" y="7.5" width="13" height="4" fill="#9c6644" />
          <rect x="5.5" y="13" width="13" height="4.5" fill="#9c6644" />
        </>
      )}
    </svg>
  );
}

export function CoinIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="shrink-0 pixelated" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="#8c5a00" />
      <circle cx="12" cy="12" r="7.5" fill="#f2b705" />
      <rect x="10.5" y="7" width="3" height="10" fill="#fff3b0" />
    </svg>
  );
}

export function StallPreviewSvg({ level }: { level: number }) {
  const awningA = level >= 5 ? '#1b8a4e' : '#2d8a4e';
  const awningB = level >= 5 ? '#f2b705' : '#f5f1e1';
  return (
    <svg viewBox="0 0 180 115" className="w-full max-w-[260px] h-auto pixelated" aria-label={`Puesto Las Lilis Nivel ${level}`}>
      {/* Shadow */}
      <rect x="12" y="96" width="156" height="12" fill="rgba(0,0,0,0.35)" />
      {/* Base wooden stall */}
      <rect x={level >= 3 ? 12 : 28} y="44" width={level >= 3 ? 156 : 124} height="54" fill="#4a2c16" />
      <rect x={level >= 3 ? 16 : 32} y="48" width={level >= 3 ? 148 : 116} height="46" fill="#7c4f2b" />

      {/* Vegetable crates */}
      <rect x="34" y="62" width="24" height="20" fill="#3e2723" />
      <rect x="36" y="64" width="20" height="16" fill="#e53935" />
      <rect x="64" y="62" width="24" height="20" fill="#3e2723" />
      <rect x="66" y="64" width="20" height="16" fill="#43a047" />
      {level >= 2 && (
        <>
          <rect x="94" y="62" width="24" height="20" fill="#3e2723" />
          <rect x="96" y="64" width="20" height="16" fill="#fdd835" />
        </>
      )}
      {level >= 3 && (
        <>
          <rect x="124" y="62" width="24" height="20" fill="#3e2723" />
          <rect x="126" y="64" width="20" height="16" fill="#fb8c00" />
          <rect x="18" y="80" width="20" height="14" fill="#c8a165" />
        </>
      )}

      {/* Awning roof */}
      {level >= 2 ? (
        <>
          {Array.from({ length: level >= 3 ? 13 : 10 }).map((_, i) => {
            const x = (level >= 3 ? 10 : 26) + i * 12;
            return (
              <g key={i}>
                <rect x={x} y="24" width="12" height="28" fill={i % 2 === 0 ? awningA : awningB} />
                <rect x={x} y="50" width="12" height="5" fill={i % 2 === 0 ? '#145a32' : '#d4c8a8'} />
              </g>
            );
          })}
        </>
      ) : (
        <rect x="28" y="28" width="124" height="22" fill="#388e3c" />
      )}

      {/* Signboard */}
      <rect x="44" y="8" width="92" height="20" fill="#151d17" />
      <rect x="47" y="11" width="86" height="14" fill={level >= 5 ? '#f2b705' : '#2d8a4e'} />
      <text
        x="90"
        y="21"
        textAnchor="middle"
        fontSize="10"
        fontFamily="Silkscreen, monospace"
        fontWeight="700"
        fill={level >= 5 ? '#151d17' : '#fffef5'}
      >
        LAS LILIS
      </text>

      {/* Level 4+ Festive fairy lights & portable speaker */}
      {level >= 4 && (
        <>
          {[24, 42, 60, 78, 96, 114, 132, 150].map((lx, i) => (
            <rect key={lx} x={lx} y="54" width="5" height="5" fill={i % 2 === 0 ? '#ffeb3b' : '#ff5252'} />
          ))}
          <rect x="148" y="78" width="16" height="14" fill="#1a1a1a" />
          <circle cx="153" cy="85" r="2.5" fill="#00e5ff" />
          <circle cx="160" cy="85" r="2.5" fill="#ff4081" />
        </>
      )}

      {/* Level 5 Legendary golden crown & pillars */}
      {level >= 5 && (
        <>
          <polygon points="82,8 85,2 90,6 95,2 98,8" fill="#f2b705" />
          <rect x="10" y="24" width="4" height="74" fill="#f2b705" />
          <rect x="166" y="24" width="4" height="74" fill="#f2b705" />
        </>
      )}
    </svg>
  );
}
