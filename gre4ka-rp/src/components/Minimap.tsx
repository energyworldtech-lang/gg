import { POINTS_OF_INTEREST, WORLD_HALF_SIZE, getDistrictAt } from '../shared/worldData';
import { ComputedRoute } from '../shared/trafficAndNav';
import { SpeedCamera } from '../shared/types';

interface MinimapProps {
  x: number;
  z: number;
  rotY: number;
  waypoint: { x: number; z: number; label: string } | null;
  route?: ComputedRoute | null;
  speedCameras?: SpeedCamera[];
  speedLimitKmh?: number;
  inVehicle?: boolean;
  onOpenMap: () => void;
}

export function Minimap({
  x,
  z,
  rotY,
  waypoint,
  route,
  speedCameras = [],
  speedLimitKmh = 60,
  inVehicle = false,
  onOpenMap,
}: MinimapProps) {
  const w = 186;
  const h = 124;
  const scale = 1.45; // pixels per world meter

  const toMapX = (wx: number) => w / 2 + (wx - x) * scale;
  const toMapY = (wz: number) => h / 2 + (wz - z) * scale;

  const district = getDistrictAt(x, z);
  const blockCenters = [-90, -30, 30, 90];
  const blockSize = 46;

  // Actual A* road/sidewalk polyline — NEVER straight line across buildings!
  let routePoints = '';
  if (route && route.points.length >= 2) {
    routePoints = route.points
      .map((pt) => `${toMapX(pt.x).toFixed(1)},${toMapY(pt.z).toFixed(1)}`)
      .join(' ');
  }

  const distToGoal = route ? route.distanceMeters : waypoint ? Math.round(Math.hypot(waypoint.x - x, waypoint.z - z)) : 0;
  const isWalk = route?.mode === 'walk';

  return (
    <button
      type="button"
      onClick={onOpenMap}
      title="Открыть полную карту GPS (M)"
      className="group relative block rounded-lg overflow-hidden border-[3px] border-[#1d1c24] shadow-[0_10px_28px_rgba(0,0,0,0.5)] bg-[#4f4e59] text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-violet-400"
      style={{ width: w, height: h }}
    >
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block">
        {/* Asphalt base */}
        <rect width={w} height={h} fill="#464552" />

        {/* Water lake */}
        <rect
          x={toMapX(106)}
          y={toMapY(-152)}
          width={98 * scale}
          height={120 * scale}
          fill="#22416f"
        />

        {/* Subtle outer bounds */}
        <rect
          x={toMapX(-WORLD_HALF_SIZE)}
          y={toMapY(-WORLD_HALF_SIZE)}
          width={WORLD_HALF_SIZE * 2 * scale}
          height={WORLD_HALF_SIZE * 2 * scale}
          fill="none"
          stroke="#2c2b35"
          strokeWidth="2"
        />

        {/* Raised city blocks */}
        {blockCenters.map((bx) =>
          blockCenters.map((bz) => (
            <rect
              key={`${bx}_${bz}`}
              x={toMapX(bx - blockSize / 2)}
              y={toMapY(bz - blockSize / 2)}
              width={blockSize * scale}
              height={blockSize * scale}
              rx={3}
              fill="#7c7b87"
            />
          )),
        )}

        {/* Real A* GPS route */}
        {routePoints && (
          <polyline
            points={routePoints}
            fill="none"
            stroke={isWalk ? '#a855f7' : '#22c55e'}
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={isWalk ? '6,5' : undefined}
          />
        )}

        {/* Active DPS Speed Cameras */}
        {speedCameras.filter((c) => c.active).map((cam) => {
          const cx = toMapX(cam.x);
          const cy = toMapY(cam.z);
          if (cx < -10 || cx > w + 10 || cy < -10 || cy > h + 10) return null;
          return (
            <circle
              key={cam.id}
              cx={cx}
              cy={cy}
              r={4}
              fill="#f97316"
              stroke="#fff"
              strokeWidth="1.2"
            />
          );
        })}

        {/* POI dots */}
        {POINTS_OF_INTEREST.map((poi) => {
          const px = toMapX(poi.x);
          const py = toMapY(poi.z);
          if (px < -10 || px > w + 10 || py < -10 || py > h + 10) return null;
          return (
            <circle
              key={poi.id}
              cx={px}
              cy={py}
              r={3.5}
              fill={poi.color}
              stroke="#14131c"
              strokeWidth="1"
            />
          );
        })}

        {/* Waypoint pin */}
        {waypoint && (
          <circle
            cx={Math.max(8, Math.min(w - 8, toMapX(waypoint.x)))}
            cy={Math.max(8, Math.min(h - 8, toMapY(waypoint.z)))}
            r={5}
            fill="#fde047"
            stroke="#15803d"
            strokeWidth="2"
          />
        )}

        {/* Player directional blue arrow */}
        <g transform={`translate(${w / 2}, ${h / 2}) rotate(${(-rotY * 180) / Math.PI + 180})`}>
          <path
            d="M 0 -10 L 8 8 L 0 4 L -8 8 Z"
            fill="#22a8ff"
            stroke="#f8fafc"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </g>

        {/* Right edge diagonal blue signal markers */}
        <g transform={`translate(${w - 18}, 0)`}>
          <path d="M 6 6 L 14 14 L 14 22 L 6 14 Z" fill="#1ea7ff" />
          <path d="M 6 28 L 14 36 L 14 44 L 6 36 Z" fill="#1ea7ff" />
          <path d="M 6 50 L 14 58 L 14 66 L 6 58 Z" fill="#1ea7ff" />
          <path d="M 6 72 L 14 80 L 14 88 L 6 80 Z" fill="#1ea7ff" />
        </g>
      </svg>

      {/* Speed Limit Badge while driving */}
      {inVehicle && (
        <div className="absolute top-1.5 left-1.5 w-7 h-7 rounded-full bg-white border-[3px] border-red-600 flex items-center justify-center text-[10px] font-black text-slate-900 shadow">
          {speedLimitKmh}
        </div>
      )}

      {/* Quiet district readout on bottom edge */}
      <div className="absolute bottom-0 inset-x-0 px-2 py-0.5 bg-gradient-to-t from-black/85 to-transparent flex items-center justify-between text-[10px] font-medium text-white/95">
        <span className="truncate">{district.name}</span>
        {waypoint && <span className="font-mono-num text-emerald-300 shrink-0 ml-1">{distToGoal}m</span>}
      </div>
    </button>
  );
}
