import { COLOR_GROUPS } from '../data/board';

export function TokenArtwork({ tokenId, size = 18 }) {
  switch (tokenId) {
    case 'azul':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 3v12l7-3.5L12 3Z"
            fill="currentColor"
            opacity="0.95"
          />
          <path
            d="M11 5.5L5.5 14.5H11V5.5Z"
            fill="currentColor"
            opacity="0.72"
          />
          <path
            d="M3.5 16.5h17l-2.2 3.5H5.7l-2.2-3.5Z"
            fill="currentColor"
            stroke="#1D1A16"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'dorado':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6.5 5.5h11l-1 9.5h-9l-1-9.5Z"
            fill="currentColor"
            stroke="#1D1A16"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="7.3" y="12.2" width="9.4" height="2.4" fill="#1D1A16" opacity="0.4" />
          <rect
            x="3.5"
            y="15"
            width="17"
            height="3"
            rx="1.5"
            fill="currentColor"
            stroke="#1D1A16"
            strokeWidth="1.4"
          />
        </svg>
      );

    case 'esmeralda':
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 12.5l2-3.5 2 1.8h5.5l2.5-4.3 1.8 1.3v3l2 1.2-.8 2.2-2.2.2v4.6h-2.5v-3.2H9.5V19H7v-4.2l-2-2.3Z"
            fill="currentColor"
            stroke="#1D1A16"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <circle cx="17.2" cy="9.2" r="0.9" fill="#1D1A16" />
        </svg>
      );

    case 'bermellon':
    default:
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5.5 11.5L7.8 7h7.8l2.6 4.5H20a1.5 1.5 0 0 1 1.5 1.5v3h-19v-3A1.5 1.5 0 0 1 4 11.5h1.5Z"
            fill="currentColor"
            stroke="#1D1A16"
            strokeWidth="1.35"
            strokeLinejoin="round"
          />
          <path
            d="M8.8 8.3h5.7l1.6 3.2H7.2l1.6-3.2Z"
            fill="#FAF6EE"
            opacity="0.85"
          />
          <circle cx="7.2" cy="16.5" r="2.1" fill="#1D1A16" stroke="#FAF6EE" strokeWidth="1" />
          <circle cx="16.8" cy="16.5" r="2.1" fill="#1D1A16" stroke="#FAF6EE" strokeWidth="1" />
        </svg>
      );
  }
}

export function SpaceArtwork({ space, size = 22 }) {
  if (!space) return null;

  if (space.type === 'go') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="11" fill="#FDF2D6" stroke="#1D1A16" strokeWidth="1.6" />
        <path
          d="M20 14H8.5m0 0l4.2-4.2M8.5 14l4.2 4.2"
          stroke="#D94E2A"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (space.type === 'jail') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="20" height="20" rx="3" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
        <path d="M9 5v18M14 5v18M19 5v18" stroke="#1D1A16" strokeWidth="1.6" />
        <rect x="10.5" y="13" width="7" height="6" rx="1.2" fill="#E3A524" stroke="#1D1A16" strokeWidth="1.3" />
        <path d="M12 13v-2a2 2 0 1 1 4 0v2" stroke="#1D1A16" strokeWidth="1.3" />
      </svg>
    );
  }

  if (space.type === 'free_parking') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="20" height="20" rx="5" fill="#E1F3EB" stroke="#1D1A16" strokeWidth="1.6" />
        <path
          d="M7 15.5l1.5-3.2h5.2l1.8 3.2h2.2a1.2 1.2 0 0 1 1.2 1.2v2H6v-2a1.2 1.2 0 0 1 1-1.2Z"
          fill="#D94E2A"
          stroke="#1D1A16"
          strokeWidth="1.2"
        />
        <circle cx="9.2" cy="19" r="1.5" fill="#1D1A16" />
        <circle cx="16.2" cy="19" r="1.5" fill="#1D1A16" />
        <rect x="16.5" y="6.2" width="5.5" height="5.5" rx="1.2" fill="#E3A524" stroke="#1D1A16" strokeWidth="1.1" />
        <path d="M18.3 10.3V7.6h2m-2 1.3h1.6m-1.6 1.4h2" stroke="#1D1A16" strokeWidth="1" strokeLinecap="round" />
      </svg>
    );
  }

  if (space.type === 'go_to_jail') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="11" fill="#FCE8E6" stroke="#1D1A16" strokeWidth="1.6" />
        <path
          d="M6.5 12l7.5-3.5 7.5 3.5-2 4.5h-11l-2-4.5Z"
          fill="#1E3A6D"
          stroke="#1D1A16"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <rect x="8.5" y="16.5" width="11" height="2.4" rx="1" fill="#1D1A16" />
        <circle cx="14" cy="12.5" r="1.6" fill="#E3A524" />
      </svg>
    );
  }

  if (space.type === 'station') {
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="7" y="6" width="14" height="13" rx="3" fill="#183A30" stroke="#1D1A16" strokeWidth="1.5" />
        <rect x="9.5" y="8.5" width="9" height="4.5" rx="1" fill="#FAF6EE" />
        <circle cx="14" cy="15.8" r="1.5" fill="#E3A524" />
        <path d="M9 19l-2 4M19 19l2 4M7 22h14" stroke="#1D1A16" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  if (space.type === 'utility') {
    if (space.id === 20) {
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M14 5.5c3.5 5 6 8.1 6 11.4a6 6 0 1 1-12 0c0-3.3 2.5-6.4 6-11.4Z"
            fill="#56B4E9"
            stroke="#1D1A16"
            strokeWidth="1.5"
          />
          <path d="M11.5 17.5a2.5 2.5 0 0 0 2.5 2.5" stroke="#FAF6EE" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <path
          d="M14 5a6.2 6.2 0 0 0-3.6 11.2c.7.5 1.1 1.2 1.2 2h4.8c.1-.8.5-1.5 1.2-2A6.2 6.2 0 0 0 14 5Z"
          fill="#E3A524"
          stroke="#1D1A16"
          strokeWidth="1.5"
        />
        <rect x="11.2" y="19" width="5.6" height="3.2" rx="1" fill="#DDD3BE" stroke="#1D1A16" strokeWidth="1.3" />
        <path d="M14 1.8v1.6M5.4 6l1.1 1.1M22.6 6l-1.1 1.1" stroke="#D94E2A" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (space.type === 'tax') {
    if (space.id === 26) {
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <path
            d="M8.5 7h11l4 5.5L14 22.5 4.5 12.5 8.5 7Z"
            fill="#9BD4F5"
            stroke="#1D1A16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M4.5 12.5h19M10 7l-1.5 5.5L14 22.5l5.5-10L18 7" stroke="#1D1A16" strokeWidth="1.1" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <ellipse cx="14" cy="18.5" rx="7.5" ry="3.2" fill="#E3A524" stroke="#1D1A16" strokeWidth="1.4" />
        <ellipse cx="14" cy="14" rx="7.5" ry="3.2" fill="#F4C54F" stroke="#1D1A16" strokeWidth="1.4" />
        <ellipse cx="14" cy="9.5" rx="7.5" ry="3.2" fill="#FDF2D6" stroke="#1D1A16" strokeWidth="1.4" />
      </svg>
    );
  }

  if (space.type === 'chance') {
    if (space.deck === 'suerte') {
      return (
        <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="4.5" y="4.5" width="19" height="19" rx="4" fill="#D94E2A" stroke="#1D1A16" strokeWidth="1.5" />
          <path
            d="M11.3 10.6a2.8 2.8 0 1 1 4.6 2.1c-.9.7-1.9 1.2-1.9 2.6v.6"
            stroke="#FAF6EE"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
          <circle cx="14" cy="19.3" r="1.4" fill="#FAF6EE" />
        </svg>
      );
    }
    return (
      <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
        <rect x="4.5" y="8" width="19" height="14" rx="2.5" fill="#2458A6" stroke="#1D1A16" strokeWidth="1.5" />
        <path d="M4.5 13h19" stroke="#1D1A16" strokeWidth="1.5" />
        <rect x="11.5" y="10.8" width="5" height="4.4" rx="1" fill="#E3A524" stroke="#1D1A16" strokeWidth="1.2" />
      </svg>
    );
  }

  return null;
}

export function BuildingIcons({ houses = 0 }) {
  if (!houses || houses <= 0) return null;

  if (houses >= 5) {
    return (
      <span className="mp-buildings-row" title="1 Hotel">
        <svg
          className="mp-building-icon mp-building-icon--hotel"
          width="15"
          height="15"
          viewBox="0 0 20 20"
          fill="none"
          aria-label="Hotel"
        >
          <path
            d="M3 8.5L10 3l7 5.5V17H3V8.5Z"
            fill="#D94E2A"
            stroke="#1D1A16"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <rect x="6.2" y="9.5" width="2.4" height="2.4" fill="#FDF2D6" />
          <rect x="11.4" y="9.5" width="2.4" height="2.4" fill="#FDF2D6" />
          <rect x="8.6" y="13.2" width="2.8" height="3.8" fill="#E3A524" />
        </svg>
      </span>
    );
  }

  return (
    <span className="mp-buildings-row" title={`${houses} ${houses === 1 ? 'casa' : 'casas'}`}>
      {Array.from({ length: houses }).map((_, idx) => (
        <svg
          key={idx}
          className="mp-building-icon mp-building-icon--house"
          width="11"
          height="11"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 7.5L8 2.5l6 5V14H2V7.5Z"
            fill="#246A4F"
            stroke="#1D1A16"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="6.5" y="9.5" width="3" height="4.5" fill="#FAF6EE" />
        </svg>
      ))}
    </span>
  );
}

export function CityCenterBackdrop() {
  return (
    <svg
      className="mp-board-center__art"
      viewBox="0 0 420 420"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="mpCityGlow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stopColor="#E3A524" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#E3A524" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="12" y="12" width="396" height="396" rx="14" stroke="#E3A524" strokeOpacity="0.24" strokeWidth="1.5" />
      <rect x="20" y="20" width="380" height="380" rx="10" stroke="#FAF6EE" strokeOpacity="0.1" strokeWidth="1" strokeDasharray="6 6" />

      <circle cx="210" cy="165" r="145" fill="url(#mpCityGlow)" />

      {/* Skyline arquitectónico estilizado de La Gran Ciudad */}
      <g fill="#102821" fillOpacity="0.55" stroke="#E3A524" strokeOpacity="0.18" strokeWidth="1">
        <rect x="28" y="295" width="36" height="105" />
        <rect x="70" y="268" width="42" height="132" />
        <path d="M75 268c0-14 16-22 16-22s16 8 16 22H75Z" />
        <rect x="118" y="305" width="34" height="95" />
        {/* Obelisco central */}
        <path d="M196 400l6-220 8-22 8 22 6 220h-28Z" fill="#102821" fillOpacity="0.7" stroke="#E3A524" strokeOpacity="0.32" />
        <rect x="242" y="290" width="46" height="110" />
        <rect x="296" y="262" width="40" height="138" />
        <rect x="342" y="310" width="48" height="90" />
      </g>

      {/* Silueta sutil tipo Puente de la Mujer */}
      <path
        d="M250 385l88-96M282 385l42-62M310 385l14-42"
        stroke="#FAF6EE"
        strokeOpacity="0.12"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CityCrest({ size = 48 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" fill="none" aria-hidden="true">
      <circle cx="28" cy="28" r="25" fill="#183A30" stroke="#1D1A16" strokeWidth="2.4" />
      <circle cx="28" cy="28" r="20.5" stroke="#E3A524" strokeWidth="1.5" strokeDasharray="3 3" />
      <path d="M23.5 44L26 16l2-5 2 5 2.5 28h-9Z" fill="#FAF6EE" stroke="#1D1A16" strokeWidth="1.4" />
      <rect x="14" y="34" width="7" height="10" rx="1" fill="#E3A524" />
      <rect x="35" y="31" width="7" height="13" rx="1" fill="#D94E2A" />
      <path d="M11 44h34" stroke="#E3A524" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function PropertyDeedArt({ space }) {
  if (!space) return null;

  if (space.type !== 'street') {
    return (
      <div className="mp-deed-art mp-deed-art--special">
        <div className="mp-deed-art__badge">
          <SpaceArtwork space={space} size={46} />
        </div>
      </div>
    );
  }

  const groupColor = COLOR_GROUPS[space.group]?.hex || '#183A30';

  return (
    <div className="mp-deed-art" style={{ '--deed-accent': groupColor }}>
      <svg viewBox="0 0 360 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="360" height="92" fill="#FAF6EE" />
        <rect width="360" height="58" fill={groupColor} fillOpacity="0.18" />
        <circle cx="298" cy="28" r="16" fill="#E3A524" fillOpacity="0.35" />

        {space.group === 'red' ? (
          <g>
            <rect x="44" y="42" width="44" height="50" fill="#DDD3BE" stroke="#1D1A16" strokeWidth="1.6" />
            <path d="M168 92l8-66 4-12 4 12 8 66h-24Z" fill="#FAF6EE" stroke="#1D1A16" strokeWidth="1.8" />
            <rect x="236" y="48" width="52" height="44" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
          </g>
        ) : space.group === 'green' ? (
          <g>
            <rect x="30" y="32" width="38" height="60" fill="#183A30" fillOpacity="0.2" stroke="#1D1A16" strokeWidth="1.6" />
            <rect x="78" y="22" width="32" height="70" fill="#246A4F" fillOpacity="0.25" stroke="#1D1A16" strokeWidth="1.6" />
            <path d="M150 76h160M190 76l58-52M210 76l38-34" stroke="#1D1A16" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="130" y="78" width="210" height="14" fill="#2B8EAD" fillOpacity="0.25" />
          </g>
        ) : space.group === 'magenta' ? (
          <g>
            <rect x="52" y="28" width="90" height="64" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
            <rect x="64" y="42" width="66" height="16" rx="2" fill="#D94E2A" stroke="#1D1A16" strokeWidth="1.4" />
            <circle cx="72" cy="50" r="2" fill="#FDF2D6" />
            <circle cx="96" cy="50" r="2" fill="#FDF2D6" />
            <circle cx="120" cy="50" r="2" fill="#FDF2D6" />
            <rect x="164" y="36" width="54" height="56" fill="#DDD3BE" stroke="#1D1A16" strokeWidth="1.6" />
            <rect x="236" y="24" width="64" height="68" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
          </g>
        ) : (
          <g>
            <rect x="38" y="38" width="54" height="54" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
            <path d="M114 42c0-14 22-22 22-22s22 8 22 22v50h-44V42Z" fill="#DDD3BE" stroke="#1D1A16" strokeWidth="1.6" />
            <rect x="180" y="46" width="62" height="46" fill="#F2EBD9" stroke="#1D1A16" strokeWidth="1.6" />
            <circle cx="282" cy="58" r="18" fill="#246A4F" fillOpacity="0.3" stroke="#1D1A16" strokeWidth="1.5" />
            <rect x="280" y="68" width="4" height="24" fill="#1D1A16" />
          </g>
        )}

        <line x1="0" y1="88" x2="360" y2="88" stroke="#1D1A16" strokeWidth="2" />
      </svg>
    </div>
  );
}
