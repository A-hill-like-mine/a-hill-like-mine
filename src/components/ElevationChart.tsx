import { ClimbProfile } from "../data/climbs";

interface ElevationChartProps {
  primary: ClimbProfile;
  comparison?: ClimbProfile | null;
}

function buildPolyline(points: number[], maxMeters: number, width: number, height: number, padX: number, padY: number): string {
  const usableW = width - padX * 2;
  const usableH = height - padY * 2;
  return points
    .map((m, idx) => {
      const x = padX + (idx / Math.max(1, points.length - 1)) * usableW;
      const y = height - padY - (m / Math.max(1, maxMeters)) * usableH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

export function ElevationChart({ primary, comparison }: ElevationChartProps) {
  const width = 520;
  const height = 220;
  const padX = 12;
  const padY = 16;

  const maxMeters = Math.max(
    ...primary.profileMeters,
    ...(comparison ? comparison.profileMeters : [0]),
    100
  );

  const primaryLine = buildPolyline(primary.profileMeters, maxMeters, width, height, padX, padY);
  const primaryArea = `${padX},${height - padY} ${primaryLine} ${width - padX},${height - padY}`;
  const comparisonLine = comparison
    ? buildPolyline(comparison.profileMeters, maxMeters, width, height, padX, padY)
    : null;

  return (
    <div className="chart-box">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height="210"
        role="img"
        aria-label={`Elevation profile for ${primary.name}`}
      >
        <line
          x1={padX}
          y1={height - padY}
          x2={width - padX}
          y2={height - padY}
          stroke="var(--border)"
          strokeWidth="1"
        />
        <line
          x1={padX}
          y1={padY + (height - padY * 2) * 0.5}
          x2={width - padX}
          y2={padY + (height - padY * 2) * 0.5}
          stroke="var(--border)"
          strokeDasharray="4 4"
          strokeWidth="1"
        />
        <defs>
          <linearGradient id="hill-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={primaryArea} fill="url(#hill-fill)" />
        <polyline
          points={primaryLine}
          fill="none"
          stroke="var(--ink-line)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {(() => {
          const pts = primaryLine.split(" ");
          const [sx, sy] = pts[0].split(",");
          const [ex, ey] = pts[pts.length - 1].split(",");
          return (
            <>
              <circle cx={sx} cy={sy} r="4" fill="var(--bg)" stroke="var(--ink-line)" strokeWidth="2" />
              <circle cx={ex} cy={ey} r="5" fill="var(--ink-line)" />
            </>
          );
        })()}
        {comparisonLine && (
          <polyline
            points={comparisonLine}
            fill="none"
            stroke="var(--secondary-line)"
            strokeWidth="2.5"
            strokeDasharray="6 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <div className="chart-legend">
        <span className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--ink-line)" }} />
          {primary.name} (+{primary.elevationGainM} m · {primary.distanceKm} km)
        </span>
        {comparison && (
          <span className="legend-item">
            <span className="legend-swatch" style={{ background: "var(--secondary-line)" }} />
            {comparison.name} (+{comparison.elevationGainM} m · {comparison.distanceKm} km)
          </span>
        )}
      </div>
    </div>
  );
}
