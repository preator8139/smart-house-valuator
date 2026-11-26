import { PropertyInput } from '../types';
import { formatNumber } from '../utils/valuationEngine';

interface ArchitecturalVisualProps {
  input: PropertyInput;
  compact?: boolean;
}

/**
 * Minimal architectural drafting-paper elevation diagram in white & ink tones
 * that updates live with story style, living area, basement, garage bays, and bedrooms.
 */
export function ArchitecturalVisual({ input, compact = false }: ArchitecturalVisualProps) {
  const isTwoStory = input.HouseStyle === '2Story' || input.HouseStyle === '1.5Fin';
  const isSplit = input.HouseStyle === 'SLvl' || input.HouseStyle === 'SFoyer';
  const hasBasement = input.TotalBsmtSF > 0;
  const garageBays = Math.min(Math.max(input.GarageCars, 0), 4);
  const windowCount = Math.min(Math.max(input.BedroomAbvGr, 2), 5);
  const hasFireplace = input.Fireplaces > 0;
  const hasDeck = input.WoodDeckSF > 0 || input.OpenPorchSF > 0;

  return (
    <div className="relative overflow-hidden rounded-xl border border-neutral-200 bg-[#FAF9F7]">
      <svg
        viewBox="0 0 640 280"
        className={`w-full ${compact ? 'h-44' : 'h-56'} block`}
        role="img"
        aria-label={`Architectural elevation diagram for ${input.HouseStyle} residence with ${input.BedroomAbvGr} bedrooms and ${input.GarageCars}-car garage`}
      >
        <defs>
          <pattern id="archGridLight" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(17, 19, 24, 0.045)"
              strokeWidth="1"
            />
          </pattern>
          <linearGradient id="windowTint" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F3E5C3" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#E6D2A2" stopOpacity="0.3" />
          </linearGradient>
          <linearGradient id="roofLight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#262932" />
            <stop offset="100%" stopColor="#14171F" />
          </linearGradient>
        </defs>

        <rect width="640" height="280" fill="#FAF9F7" />
        <rect width="640" height="280" fill="url(#archGridLight)" />

        {/* Ground line */}
        <line x1="28" y1="212" x2="612" y2="212" stroke="#D1D5DB" strokeWidth="1.25" />

        {/* Subterranean basement section */}
        {hasBasement && (
          <g>
            <rect
              x="126"
              y="212"
              width="256"
              height="38"
              fill="rgba(154, 116, 48, 0.07)"
              stroke="#B58E44"
              strokeWidth="1"
              strokeDasharray="4 3"
            />
            <text
              x="254"
              y="235"
              textAnchor="middle"
              fill="#8B6828"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              BASEMENT · {formatNumber(input.TotalBsmtSF)} SQ FT
            </text>
          </g>
        )}

        {/* Chimney */}
        {hasFireplace && (
          <rect
            x="336"
            y={isTwoStory ? 50 : 94}
            width="18"
            height={isTwoStory ? 50 : 48}
            fill="#E5E7EB"
            stroke="#374151"
            strokeWidth="1"
          />
        )}

        {/* Main residence structure */}
        {isTwoStory ? (
          <g>
            <rect
              x="126"
              y="92"
              width="256"
              height="58"
              fill="#FFFFFF"
              stroke="#1F2937"
              strokeWidth="1.2"
            />
            <rect
              x="126"
              y="150"
              width="256"
              height="62"
              fill="#FFFFFF"
              stroke="#1F2937"
              strokeWidth="1.2"
            />
            <polygon
              points="110,92 254,46 398,92"
              fill="url(#roofLight)"
              stroke="#111318"
              strokeWidth="1.2"
            />
            {Array.from({ length: windowCount }).map((_, idx) => {
              const spacing = 224 / windowCount;
              const wx = 142 + idx * spacing + (spacing - 26) / 2;
              return (
                <rect
                  key={`up-${idx}`}
                  x={wx}
                  y="108"
                  width="26"
                  height="26"
                  rx="2"
                  fill="url(#windowTint)"
                  stroke="#9A7430"
                  strokeWidth="1"
                />
              );
            })}
          </g>
        ) : (
          <g>
            <rect
              x="126"
              y={isSplit ? 132 : 144}
              width="256"
              height={isSplit ? 80 : 68}
              fill="#FFFFFF"
              stroke="#1F2937"
              strokeWidth="1.2"
            />
            <polygon
              points={isSplit ? '112,132 254,84 398,132' : '112,144 254,96 398,144'}
              fill="url(#roofLight)"
              stroke="#111318"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Entry door + ground floor windows */}
        <rect
          x="238"
          y="168"
          width="32"
          height="44"
          rx="1.5"
          fill="#1F242E"
          stroke="#111318"
          strokeWidth="1.1"
        />
        <circle cx="264" cy="191" r="2" fill="#D4AF63" />

        <rect
          x="148"
          y="168"
          width="66"
          height="28"
          rx="2"
          fill="url(#windowTint)"
          stroke="#9A7430"
          strokeWidth="1"
        />
        <rect
          x="294"
          y="168"
          width="66"
          height="28"
          rx="2"
          fill="url(#windowTint)"
          stroke="#9A7430"
          strokeWidth="1"
        />

        {/* Wood deck / porch wing */}
        {hasDeck && (
          <g>
            <rect
              x="66"
              y="196"
              width="60"
              height="16"
              fill="#F5EFE2"
              stroke="#9A7430"
              strokeWidth="1"
            />
            <line x1="66" y1="186" x2="126" y2="186" stroke="#9A7430" strokeWidth="1" />
            <line x1="76" y1="186" x2="76" y2="196" stroke="#9A7430" strokeWidth="0.9" />
            <line x1="96" y1="186" x2="96" y2="196" stroke="#9A7430" strokeWidth="0.9" />
            <line x1="116" y1="186" x2="116" y2="196" stroke="#9A7430" strokeWidth="0.9" />
          </g>
        )}

        {/* Attached Garage Wing */}
        {garageBays > 0 && (
          <g>
            <rect
              x="382"
              y="152"
              width={40 + garageBays * 34}
              height="60"
              fill="#F9FAFB"
              stroke="#1F2937"
              strokeWidth="1.2"
            />
            <polygon
              points={`382,152 ${382 + (40 + garageBays * 34) / 2},126 ${382 + 40 + garageBays * 34},152`}
              fill="url(#roofLight)"
              stroke="#111318"
              strokeWidth="1.1"
            />
            {Array.from({ length: garageBays }).map((_, idx) => (
              <g key={`bay-${idx}`}>
                <rect
                  x={396 + idx * 34}
                  y="172"
                  width="26"
                  height="40"
                  rx="1"
                  fill="#EFECE6"
                  stroke="#6B7280"
                  strokeWidth="1"
                />
                <line
                  x1={398 + idx * 34}
                  y1="182"
                  x2={420 + idx * 34}
                  y2="182"
                  stroke="#9CA3AF"
                  strokeWidth="0.8"
                />
                <line
                  x1={398 + idx * 34}
                  y1="194"
                  x2={420 + idx * 34}
                  y2="194"
                  stroke="#9CA3AF"
                  strokeWidth="0.8"
                />
              </g>
            ))}
          </g>
        )}

        {/* Architectural drafting labels */}
        <g fontFamily="JetBrains Mono, monospace" fontSize="10" fill="#6B7280">
          <text x="28" y="28" fill="#8B6828" fontWeight="600">
            ELEVATION · {input.Neighborhood.toUpperCase()}
          </text>
          <text x="612" y="28" textAnchor="end">
            QUAL {input.OverallQual}/10 · BUILT {input.YearBuilt}
          </text>
          <text x="28" y="266">
            LIVING {formatNumber(input.GrLivArea)} SQ FT · LOT {formatNumber(input.LotArea)} SQ FT
          </text>
          <text x="612" y="266" textAnchor="end">
            {input.BedroomAbvGr} BD · {input.FullBath} FULL / {input.HalfBath} HALF BA · {input.GarageCars} GARAGE
          </text>
        </g>
      </svg>
    </div>
  );
}
