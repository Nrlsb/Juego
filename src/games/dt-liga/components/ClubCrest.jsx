import { useEffect, useState } from 'react';

const FLAG_ISO_MAP = {
  arg: 'ar',
  bra: 'br',
  mex: 'mx',
  col: 'co',
  chi: 'cl',
  usa: 'us',
  uru: 'uy',
  ecu: 'ec',
  par: 'py',
  per: 'pe',
  eng: 'gb-eng',
  esp: 'es',
  ita: 'it',
  ger: 'de',
  fra: 'fr',
  por: 'pt',
  ned: 'nl',
  bel: 'be',
  tur: 'tr',
  sco: 'gb-sct',
};

export function CountryFlag({ code, flag = '', size = 20 }) {
  const [failed, setFailed] = useState(false);
  const iso = FLAG_ISO_MAP[String(code || '').toLowerCase()];

  useEffect(() => {
    setFailed(false);
  }, [code]);

  if (!iso || failed) {
    return <span aria-hidden="true">{flag}</span>;
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${iso}.png`}
      alt={code}
      width={size}
      height={Math.round(size * 0.72)}
      className="dt-flag-img"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export function ClubCrest({
  logo = null,
  colors = ['#183A30', '#E3A524'],
  shortName = 'CLB',
  size = 36,
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logo]);

  if (logo && !imgError) {
    return (
      <img
        src={logo}
        alt=""
        width={size}
        height={size}
        className="dt-crest-img"
        loading="lazy"
        onError={() => setImgError(true)}
      />
    );
  }

  const c1 = colors[0] || '#183A30';
  const c2 = colors[1] || '#E3A524';
  const label = String(shortName || 'CLB').slice(0, 4).toUpperCase();
  const clipId = `crest-${label}-${c1.replace('#', '')}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 44"
      className="dt-crest"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M20 2 L36 7 V21 C36 31 28 38 20 42 C12 38 4 31 4 21 V7 Z" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="20" height="44" fill={c1} />
        <rect x="20" y="0" width="20" height="44" fill={c2} />
        <rect x="4" y="15" width="32" height="14" fill="rgba(29, 26, 22, 0.84)" />
      </g>
      <path
        d="M20 2 L36 7 V21 C36 31 28 38 20 42 C12 38 4 31 4 21 V7 Z"
        fill="none"
        stroke="#1D1A16"
        strokeWidth="2.2"
      />
      <text
        x="20"
        y="25.5"
        textAnchor="middle"
        fill="#FAF6EE"
        fontSize={label.length > 3 ? '8.5' : '9.5'}
        fontWeight="800"
        fontFamily="JetBrains Mono, monospace"
      >
        {label}
      </text>
    </svg>
  );
}
