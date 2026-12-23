import React, { useState } from 'react';
import { Shield } from 'lucide-react';
import { CLUB_LOGO_PATH, CLUB_NAME } from '../types';

interface ClubCrestProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<ClubCrestProps['size']>, string> = {
  sm: 'h-9 w-9 p-1 rounded-lg',
  md: 'h-12 w-12 p-1 rounded-xl',
  lg: 'h-20 w-20 p-1.5 rounded-2xl',
  xl: 'h-28 w-28 p-2 rounded-2xl',
};

export const ClubCrest: React.FC<ClubCrestProps> = ({ size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center bg-[#F6F5EF] ring-1 ring-[#A855F7]/50 shadow-sm ${SIZE_MAP[size]} ${className}`}
    >
      {imgError ? (
        <Shield className="h-2/3 w-2/3 text-[#0B152D]" />
      ) : (
        <img
          src={CLUB_LOGO_PATH}
          alt={`${CLUB_NAME} Official Logo`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-contain"
        />
      )}
    </div>
  );
};
