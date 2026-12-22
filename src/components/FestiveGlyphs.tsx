import React from 'react';
import type { FestiveItemId } from '../data/gamesCatalog';

interface GlyphProps {
  id: FestiveItemId;
  className?: string;
}

export const FestiveGlyph: React.FC<GlyphProps> = ({ id, className = 'w-12 h-12' }) => {
  switch (id) {
    case 'bota':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Hanging loop */}
          <path d="M22 14 C16 6, 26 2, 28 11" fill="none" stroke="#B88627" strokeWidth="3.5" strokeLinecap="round" />
          {/* Main stocking leg & foot pointing right */}
          <path
            d="M21 18 H40 V39 C44 40, 50 40, 53 45 C56 50, 52 57, 44 58 H25 C19 58, 17 52, 20 45 L21 38 Z"
            fill="#C82D3B"
            stroke="#8B1C27"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          {/* Gold toe cap */}
          <path d="M46 41 C50 42, 54 44, 54 49 C54 53, 50 56, 46 57 Z" fill="#E5B34A" />
          {/* Gold heel patch */}
          <path d="M20 44 C26 44, 29 48, 28 57 H24 C20 57, 17 52, 20 44 Z" fill="#E5B34A" />
          {/* Deep pine cuff band so it stands out sharply on ivory tiles */}
          <rect x="17" y="13" width="27" height="10" rx="5" fill="#1B7A54" />
          <rect x="19" y="15" width="23" height="6" rx="3" fill="#2EB67D" opacity="0.45" />
          {/* Tiny gold trim dots on cuff */}
          <circle cx="24" cy="18" r="1.7" fill="#F4CB6E" />
          <circle cx="30.5" cy="18" r="1.7" fill="#F4CB6E" />
          <circle cx="37" cy="18" r="1.7" fill="#F4CB6E" />
        </svg>
      );
    case 'pinata':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Hanging cord */}
          <path d="M32 3 V12" stroke="#8A6F3B" strokeWidth="2.5" strokeLinecap="round" />
          {/* Three clear colored cones forming classic star piñata silhouette */}
          <polygon points="32,7 25,21 39,21" fill="#E5B34A" />
          <polygon points="7,31 20,24 20,38" fill="#2EB67D" />
          <polygon points="57,31 44,24 44,38" fill="#2EB67D" />
          {/* Hanging paper streamers (tassels) */}
          <path d="M23 47 L20 59 M29 48 L28 60 M35 48 L36 60 M41 47 L44 59" stroke="#E5B34A" strokeWidth="3" strokeLinecap="round" />
          <path d="M12 37 L9 47 M52 37 L55 47" stroke="#C82D3B" strokeWidth="2.8" strokeLinecap="round" />
          {/* Clean circular body with bold horizontal crepe stripes */}
          <circle cx="32" cy="32" r="16" fill="#C82D3B" />
          <path d="M18 26 H46" stroke="#E5B34A" strokeWidth="5" />
          <path d="M17 34 H47" stroke="#FBF7EE" strokeWidth="4.5" />
          <path d="M21 42 H43" stroke="#2EB67D" strokeWidth="4" />
          <circle cx="32" cy="32" r="16" fill="none" stroke="#0B241C" strokeWidth="2" opacity="0.25" />
        </svg>
      );
    case 'ponche':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M44 28 C53 28, 55 34, 53 40 C51 45, 46 46, 43 45"
            fill="none"
            stroke="#9E3235"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="14" y="22" width="32" height="30" rx="8" fill="#B54935" />
          <rect x="18" y="26" width="24" height="6" rx="3" fill="#6F1A22" />
          <rect x="20" y="13" width="4" height="15" rx="2" fill="#7D4927" transform="rotate(-14 22 20)" />
          <circle cx="33" cy="24" r="4" fill="#E5B34A" />
          <circle cx="25" cy="40" r="3" fill="#FBF7EE" opacity="0.28" />
          <path d="M22 10 Q24 6 22 3 M32 10 Q34 6 32 3" stroke="#D9C7A7" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'campana':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="52" r="6" fill="#9E6E16" />
          <path
            d="M12 46 C16 38, 17 26, 19 20 C21 12, 43 12, 45 20 C47 26, 48 38, 52 46 Z"
            fill="#E5B34A"
          />
          <rect x="10" y="44" width="44" height="6" rx="3" fill="#C9962B" />
          <path d="M25 14 C25 7, 39 7, 39 14" fill="none" stroke="#C82D3B" strokeWidth="5" strokeLinecap="round" />
          <circle cx="32" cy="14" r="4" fill="#C82D3B" />
          <path d="M24 22 C23 28, 22 34, 20 40" stroke="#FBF7EE" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    case 'estrella':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <polygon
            points="32,5 39,23 58,24 43,36 48,55 32,44 16,55 21,36 6,24 25,23"
            fill="#E5B34A"
            stroke="#B88627"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="32,14 36,26 48,27 38,34 41,45 32,39 23,45 26,34 16,27 28,26" fill="#F4CB6E" />
        </svg>
      );
    case 'regalo':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <rect x="10" y="25" width="44" height="31" rx="4" fill="#1F7A54" />
          <rect x="7" y="19" width="50" height="10" rx="3" fill="#2EB67D" />
          <rect x="28" y="19" width="8" height="37" fill="#C82D3B" />
          <rect x="10" y="37" width="44" height="7" fill="#C82D3B" />
          <path d="M32 19 C22 19, 17 9, 25 9 C29 9, 31 15, 32 19 Z" fill="#E5B34A" />
          <path d="M32 19 C42 19, 47 9, 39 9 C35 9, 33 15, 32 19 Z" fill="#E5B34A" />
        </svg>
      );
    case 'tamal':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 34 C14 20, 26 16, 32 16 C40 16, 51 21, 54 34 L50 47 L14 47 Z" fill="#C7A667" />
          <path d="M14 47 L6 52 L16 54 L26 48 Z" fill="#A98648" />
          <path d="M50 47 L58 52 L48 54 L38 48 Z" fill="#A98648" />
          <rect x="16" y="31" width="32" height="5" rx="2.5" fill="#9E3235" />
          <path d="M32 16 V47" stroke="#A98648" strokeWidth="2" />
          <path d="M22 21 Q25 32 22 44 M42 21 Q39 32 42 44" stroke="#A98648" strokeWidth="2" fill="none" />
        </svg>
      );
    case 'vela':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <ellipse cx="32" cy="14" rx="8" ry="11" fill="#F4CB6E" opacity="0.35" />
          <path d="M32 6 C37 13, 38 19, 32 22 C26 19, 27 13, 32 6 Z" fill="#E5B34A" />
          <path d="M32 11 C34.5 15, 34.5 18, 32 20 C29.5 18, 29.5 15, 32 11 Z" fill="#C82D3B" />
          <rect x="21" y="24" width="22" height="29" rx="4" fill="#C82D3B" />
          <path d="M21 28 C25 33, 28 29, 32 34 C36 29, 39 32, 43 27 L43 24 L21 24 Z" fill="#F5ECD8" />
          <rect x="15" y="51" width="34" height="6" rx="3" fill="#B88627" />
        </svg>
      );
    case 'esfera':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M28 11 C28 5, 36 5, 36 11" fill="none" stroke="#B88627" strokeWidth="2.5" />
          <rect x="26" y="10" width="12" height="7" rx="2" fill="#E5B34A" />
          <circle cx="32" cy="37" r="20" fill="#C82D3B" />
          <path d="M13 33 Q32 26 51 33" fill="none" stroke="#E5B34A" strokeWidth="4" />
          <path d="M13 41 Q32 48 51 41" fill="none" stroke="#F4CB6E" strokeWidth="3" />
          <ellipse cx="23" cy="27" rx="4" ry="7" fill="#FBF7EE" opacity="0.35" transform="rotate(28 23 27)" />
        </svg>
      );
    case 'baston':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M36 55 V20 C36 11, 20 11, 20 22"
            fill="none"
            stroke="#FBF7EE"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M36 55 V20 C36 11, 20 11, 20 22"
            fill="none"
            stroke="#C82D3B"
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray="6 9"
          />
          <path
            d="M36 55 V20 C36 11, 20 11, 20 22"
            fill="none"
            stroke="#0B241C"
            strokeWidth="1"
            opacity="0.12"
          />
        </svg>
      );
    case 'bunuelo':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Diagonal cinnamon stick behind top-right for unmistakable silhouette */}
          <rect
            x="38"
            y="6"
            width="8"
            height="34"
            rx="3.5"
            fill="#6E3B16"
            transform="rotate(28 42 23)"
          />
          {/* Small saucer shadow */}
          <ellipse cx="30" cy="54" rx="22" ry="5" fill="#7D4927" opacity="0.35" />
          {/* Golden crispy buñuelo with bold asymmetric scalloped shape & bite mark */}
          <path
            d="M12 36 C10 24, 18 16, 29 15 C35 15, 39 18, 41 22 C37 24, 37 31, 43 32 C45 32, 48 30, 50 31 C52 41, 44 50, 31 51 C19 52, 13 45, 12 36 Z"
            fill="#C48238"
            stroke="#7A4418"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          {/* Crisp inner ridge */}
          <path
            d="M18 36 C17 28, 22 22, 30 22 C34 22, 36 27, 36 31 C36 37, 41 39, 44 38 C43 43, 38 45, 31 45 C23 45, 19 42, 18 36 Z"
            fill="#D99B52"
          />
          {/* Bright honey/piloncillo drizzle glaze on top-left */}
          <path
            d="M17 26 Q25 22 28 30 Q21 32 17 34"
            fill="none"
            stroke="#F4CB6E"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          {/* Bold powdered sugar dots */}
          <circle cx="22" cy="40" r="2.2" fill="#FBF7EE" />
          <circle cx="29" cy="36" r="2" fill="#FBF7EE" />
          <circle cx="34" cy="42" r="2" fill="#FBF7EE" />
          <circle cx="26" cy="28" r="1.8" fill="#FBF7EE" />
        </svg>
      );
    case 'corona':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="18" fill="none" stroke="#1F7A54" strokeWidth="11" />
          <circle cx="32" cy="34" r="18" fill="none" stroke="#2EB67D" strokeWidth="5" strokeDasharray="7 8" />
          <circle cx="19" cy="24" r="3" fill="#C82D3B" />
          <circle cx="46" cy="25" r="3" fill="#C82D3B" />
          <circle cx="17" cy="43" r="3" fill="#E5B34A" />
          <circle cx="47" cy="42" r="3" fill="#E5B34A" />
          <circle cx="32" cy="52" r="3" fill="#C82D3B" />
          <path d="M32 16 C23 14, 20 6, 26 7 C29 8, 31 12, 32 16 Z" fill="#C82D3B" />
          <path d="M32 16 C41 14, 44 6, 38 7 C35 8, 33 12, 32 16 Z" fill="#C82D3B" />
          <circle cx="32" cy="15" r="3.5" fill="#E5B34A" />
        </svg>
      );
    case 'arbol':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          {/* Trunk */}
          <rect x="27" y="48" width="10" height="10" rx="2" fill="#7D4927" />
          {/* Three layered evergreen tiers */}
          <polygon points="32,27 10,50 54,50" fill="#186043" />
          <polygon points="32,19 15,39 49,39" fill="#1F7A54" />
          <polygon points="32,11 20,28 44,28" fill="#2EB67D" />
          {/* Gold topper star */}
          <polygon
            points="32,3 34.4,9 40.5,9.3 35.6,13.2 37.2,19.2 32,15.8 26.8,19.2 28.4,13.2 23.5,9.3 29.6,9"
            fill="#E5B34A"
          />
          {/* Minimal crisp ornaments */}
          <circle cx="27" cy="24" r="2.6" fill="#C82D3B" />
          <circle cx="38" cy="33" r="2.8" fill="#E5B34A" />
          <circle cx="23" cy="36" r="2.6" fill="#C82D3B" />
          <circle cx="31" cy="44" r="2.8" fill="#FBF7EE" />
          <circle cx="42" cy="45" r="2.6" fill="#C82D3B" />
          <circle cx="21" cy="46" r="2.5" fill="#E5B34A" />
        </svg>
      );
  }
};
