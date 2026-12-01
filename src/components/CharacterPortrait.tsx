import React, { useEffect, useState } from 'react';
import { CHARACTERS } from '../game/data/catalog';
import type { CharacterId } from '../game/types';

interface CharacterPortraitProps {
  characterId: CharacterId;
  variant: 'face' | 'full';
  className?: string;
}

// Cache cropped small pixel-art data URLs so we never scale giant 1024x1024 PNGs via CSS
const cropCache = new Map<string, string>();

const CROP_REGIONS: Record<
  CharacterId,
  Record<'face' | 'full', { sx: number; sy: number; sw: number; sh: number; outW: number; outH: number }>
> = {
  marcelo: {
    // Top-left happy expression inside EXPRESIONES box
    face: { sx: 0.532, sy: 0.044, sw: 0.158, sh: 0.158, outW: 96, outH: 96 },
    // Main standing full-body pixel portrait on left side
    full: { sx: 0.032, sy: 0.118, sw: 0.285, sh: 0.505, outW: 144, outH: 256 },
  },
  lili: {
    face: { sx: 0.542, sy: 0.048, sw: 0.152, sh: 0.152, outW: 96, outH: 96 },
    full: { sx: 0.024, sy: 0.112, sw: 0.28, sh: 0.505, outW: 144, outH: 256 },
  },
};

export function CharacterPortrait({ characterId, variant, className = '' }: CharacterPortraitProps) {
  const cacheKey = `${characterId}:${variant}`;
  const [dataUrl, setDataUrl] = useState<string | null>(() => cropCache.get(cacheKey) || null);
  const [failed, setFailed] = useState(false);
  const char = CHARACTERS[characterId];

  useEffect(() => {
    const cached = cropCache.get(cacheKey);
    if (cached) {
      setDataUrl(cached);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (cancelled) return;
      try {
        const reg = CROP_REGIONS[characterId][variant];
        const canvas = document.createElement('canvas');
        canvas.width = reg.outW;
        canvas.height = reg.outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          img,
          Math.round(img.naturalWidth * reg.sx),
          Math.round(img.naturalHeight * reg.sy),
          Math.round(img.naturalWidth * reg.sw),
          Math.round(img.naturalHeight * reg.sh),
          0,
          0,
          reg.outW,
          reg.outH,
        );
        const url = canvas.toDataURL('image/png');
        cropCache.set(cacheKey, url);
        setDataUrl(url);
      } catch {
        setFailed(true);
      }
    };
    img.onerror = () => {
      if (!cancelled) setFailed(true);
    };
    img.src = char.imagePath;

    return () => {
      cancelled = true;
    };
  }, [cacheKey, characterId, variant, char.imagePath]);

  return (
    <div
      className={`relative overflow-hidden bg-[#13221a] flex items-center justify-center ${
        variant === 'face' ? 'aspect-square' : 'aspect-[3/5]'
      } ${className}`}
    >
      {dataUrl && !failed ? (
        <img
          src={dataUrl}
          alt={`${char.name} — ${char.subtitle}`}
          className="w-full h-full object-cover block pixelated select-none pointer-events-none"
          draggable={false}
        />
      ) : (
        <span className="font-pixel text-sm text-[#f2b705]">{char.name[0]}</span>
      )}
    </div>
  );
}
