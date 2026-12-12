"use client";


export type AsporeaLoaderSize = "sm" | "md" | "lg";

interface AsporeaLoaderProps {
  size?: AsporeaLoaderSize;
  fullScreen?: boolean;
  className?: string;
}

const SIZE_CONFIG: Record<
  AsporeaLoaderSize,
  { ringPx: number; dotPx: number; gapPx: number; dotGapPx: number }
> = {
  sm: { ringPx: 52, dotPx: 6, gapPx: 14, dotGapPx: 7 },
  md: { ringPx: 76, dotPx: 8, gapPx: 20, dotGapPx: 9 },
  lg: { ringPx: 96, dotPx: 9, gapPx: 24, dotGapPx: 10 },
};

export function AsporeaLoader({
  size = "md",
  fullScreen = false,
  className = "",
}: AsporeaLoaderProps) {
  const dims = SIZE_CONFIG[size];

  return (
    <>
      <style>{`
        @keyframes asporeaRingRotate {
          0% {
            transform: rotate(0deg);
          }
          100% {
            transform: rotate(360deg);
          }
        }

        @keyframes asporeaRingBreath {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.025);
          }
        }

        @keyframes asporeaDotWave {
          0%, 80%, 100% {
            transform: translateY(0) scale(0.88);
            opacity: 0.55;
          }
          40% {
            transform: translateY(-5px) scale(1.12);
            opacity: 1;
          }
        }

        .asporea-ring-spin {
          animation: asporeaRingRotate 1.45s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
          transform-origin: 60px 60px;
        }

        .asporea-ring-shell {
          animation: asporeaRingBreath 2.4s ease-in-out infinite;
        }

        .asporea-dot-1 {
          animation: asporeaDotWave 1.35s ease-in-out infinite 0s;
        }
        .asporea-dot-2 {
          animation: asporeaDotWave 1.35s ease-in-out infinite 0.18s;
        }
        .asporea-dot-3 {
          animation: asporeaDotWave 1.35s ease-in-out infinite 0.36s;
        }
      `}</style>

      <div
        role="status"
        aria-label="Loading"
        className={`bg-white flex flex-col items-center justify-center select-none ${
          fullScreen ? "fixed inset-0 z-50 min-h-screen w-full" : ""
        } ${className}`}
      >
        {/* Circular Multi-Segment Ring with Rounded Caps */}
        <div
          className="asporea-ring-shell flex items-center justify-center"
          style={{ width: `${dims.ringPx}px`, height: `${dims.ringPx}px` }}
        >
          <svg
            viewBox="0 0 120 120"
            width={dims.ringPx}
            height={dims.ringPx}
            className="overflow-visible"
          >
            <defs>
              {/* Soft Translucent Mist Track */}
              <linearGradient
                id="asporea-mist-grad"
                x1="60"
                y1="14"
                x2="104"
                y2="68"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#0866C6" stopOpacity="0.32" />
                <stop offset="55%" stopColor="#0866C6" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#FFC400" stopOpacity="0.06" />
              </linearGradient>

              {/* Royal Blue Arc Gradient (Top-Center to Bottom-Left fade) */}
              <linearGradient
                id="asporea-blue-grad"
                x1="68"
                y1="16"
                x2="24"
                y2="92"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#0866C6" stopOpacity="0.35" />
                <stop offset="30%" stopColor="#0866C6" stopOpacity="1" />
                <stop offset="82%" stopColor="#0866C6" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#0866C6" stopOpacity="0.18" />
              </linearGradient>

              {/* Red to Yellow Smooth Rounded Segment (Bottom-Left to Right) */}
              <linearGradient
                id="asporea-red-yellow-grad"
                x1="28"
                y1="94"
                x2="102"
                y2="54"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#E53945" stopOpacity="0.35" />
                <stop offset="22%" stopColor="#E53945" stopOpacity="1" />
                <stop offset="48%" stopColor="#E53945" stopOpacity="0.92" />
                <stop offset="66%" stopColor="#FFC400" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#FFC400" stopOpacity="1" />
              </linearGradient>
            </defs>

            {/* Subtle Base Ring */}
            <circle
              cx="60"
              cy="60"
              r="44"
              fill="none"
              stroke="url(#asporea-mist-grad)"
              strokeWidth="11"
            />

            {/* Smoothly Rotating Brand Segments */}
            <g className="asporea-ring-spin">
              {/* Royal Blue Rounded Segment */}
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="url(#asporea-blue-grad)"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray="124 277"
                strokeDashoffset="-168"
              />

              {/* Red -> Yellow Blended Rounded Segment */}
              <circle
                cx="60"
                cy="60"
                r="44"
                fill="none"
                stroke="url(#asporea-red-yellow-grad)"
                strokeWidth="11"
                strokeLinecap="round"
                strokeDasharray="112 277"
                strokeDashoffset="-52"
              />
            </g>
          </svg>
        </div>

        {/* Three Horizontally Aligned Brand Dots (Blue, Yellow, Red) */}
        <div
          style={{
            marginTop: `${dims.gapPx}px`,
            gap: `${dims.dotGapPx}px`,
          }}
          className="flex items-center justify-center"
        >
          <span
            style={{
              width: `${dims.dotPx}px`,
              height: `${dims.dotPx}px`,
              backgroundColor: "#0866C6",
            }}
            className="asporea-dot-1 rounded-full block"
          />
          <span
            style={{
              width: `${dims.dotPx}px`,
              height: `${dims.dotPx}px`,
              backgroundColor: "#FFC400",
            }}
            className="asporea-dot-2 rounded-full block"
          />
          <span
            style={{
              width: `${dims.dotPx}px`,
              height: `${dims.dotPx}px`,
              backgroundColor: "#E53945",
            }}
            className="asporea-dot-3 rounded-full block"
          />
        </div>
      </div>
    </>
  );
}