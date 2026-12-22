import React, { useEffect, useState } from 'react';
import type { Player } from '../types/tournament';

interface SmartImageProps {
  primarySrc: string;
  fallbackSrc?: string;
  alt: string;
  className?: string;
  fallbackNode?: React.ReactNode;
}

export const SmartImage: React.FC<SmartImageProps> = ({
  primarySrc,
  fallbackSrc,
  alt,
  className = '',
  fallbackNode,
}) => {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'empty'>('primary');

  useEffect(() => {
    setStage('primary');
  }, [primarySrc, fallbackSrc]);

  if (stage === 'empty') {
    return <>{fallbackNode ?? null}</>;
  }

  const src = stage === 'primary' ? primarySrc : fallbackSrc;
  if (!src) {
    return <>{fallbackNode ?? null}</>;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className={className}
      onError={() => {
        if (stage === 'primary' && fallbackSrc) {
          setStage('fallback');
        } else {
          setStage('empty');
        }
      }}
    />
  );
};

interface PlayerAvatarProps {
  player: Player;
  sizeClass?: string;
  textClass?: string;
  className?: string;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  sizeClass = 'w-14 h-14',
  textClass = 'text-xl',
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [player.slug]);

  const photoUrl = `/media/03_jugadores/${player.slug}.jpg`;

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center font-display font-bold text-[#FBF7EE] ring-2 ring-[#E5B34A]/50 ${sizeClass} ${className}`}
      style={{ backgroundColor: player.accentHex }}
      aria-hidden="true"
    >
      {!imgFailed ? (
        <img
          src={photoUrl}
          alt={player.name}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <span className={textClass}>{player.initial}</span>
      )}
    </div>
  );
};
