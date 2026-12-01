const HeroBackground = ({ h = 620 }: { h?: number }) => {
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full"
      viewBox={`0 0 1440 ${h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* Mörkblå bakgrund */}
      <rect width="1440" height={h} fill="#13224A" />

      {/* Ytterkanten runt banan */}
      <polygon
        points={`40,${h} 1400,${h} 1060,${h * 0.44} 380,${h * 0.44}`}
        fill="#1C3566"
      />

      {/* Själva spelytan */}
      <polygon
        points={`160,${h} 1280,${h} 990,${h * 0.5} 450,${h * 0.5}`}
        fill="#2B5C99"
      />

      {/* Linjerna på banan */}
      <g fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3">
        <polygon
          points={`160,${h} 1280,${h} 990,${h * 0.5} 450,${h * 0.5}`}
        />
        <line x1="300" y1={h * 0.7} x2="1140" y2={h * 0.7} />
        <line x1="720" y1={h * 0.7} x2="720" y2={h} />
      </g>

      {/* Nätet */}
      <line
        x1="280"
        y1={h * 0.65}
        x2="1160"
        y2={h * 0.65}
        stroke="#FFFFFF"
        strokeOpacity="0.3"
        strokeWidth="4"
      />

      {/* Den gula bollen */}
      <circle cx="1120" cy={h * 0.45} r="16" fill="#D9F24B" />

      {/* Mörkt lager över allt, så att texten syns tydligt */}
      <rect width="1440" height={h} fill="#13224A" opacity="0.45" />
    </svg>
  );
};

export default HeroBackground;