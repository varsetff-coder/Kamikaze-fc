import React, { useEffect, useState } from 'react';
import { getInitials } from '../utils/storage';

interface AvatarProps {
  name: string;
  photoDataUrl?: string;
  jerseyNumber?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: 'none' | 'gold' | 'crimson' | 'navy';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-7 w-7 text-[11px]',
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-14 w-14 text-base',
  xl: 'h-20 w-20 text-xl',
};

const RING_CLASSES: Record<NonNullable<AvatarProps['ring']>, string> = {
  none: 'ring-1 ring-[#1E315C]',
  gold: 'ring-2 ring-[#A855F7]',
  crimson: 'ring-2 ring-[#C42838]',
  navy: 'ring-2 ring-[#2B4680]',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  photoDataUrl,
  jerseyNumber,
  size = 'md',
  ring = 'none',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [photoDataUrl]);

  const showImage = Boolean(photoDataUrl) && !failed;
  const displayFallback =
    typeof jerseyNumber === 'number' && jerseyNumber > 0
      ? `#${jerseyNumber}`
      : getInitials(name) || 'FC';

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#162952] to-[#0A1328] font-semibold text-[#F1F5F9] tabular-nums select-none ${SIZE_CLASSES[size]} ${RING_CLASSES[ring]} ${className}`}
    >
      {showImage ? (
        <img
          src={photoDataUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-mono tracking-tight text-white">{displayFallback}</span>
      )}
    </div>
  );
};
