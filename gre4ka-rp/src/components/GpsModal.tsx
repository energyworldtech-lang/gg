import { useMemo, useState } from 'react';
import { Car, Footprints, MapPin, Navigation, Search, X } from 'lucide-react';
import { POINTS_OF_INTEREST, PointOfInterest } from '../shared/worldData';
import { ComputedRoute, computeGpsRoute, isPointInWater, ROAD_COORDS } from '../shared/trafficAndNav';
import { SpeedCamera } from '../shared/types';

export interface GpsTarget {
  x: number;
  z: number;
  label: string;
  mode: 'drive' | 'walk';
}

interface GpsModalProps {
  playerX: number;
  playerZ: number;
  playerRotY: number;
  currentTarget: GpsTarget | null;
  currentRoute: ComputedRoute | null;
  speedCameras: SpeedCamera[];
  onSetTarget: (target: GpsTarget) => void;
  onClearTarget: () => void;
  onClose: () => void;
}

const CATEGORIES: Array<{ id: string; label: string; types: Array<PointOfInterest['type']> }> = [
  { id: 'all', label: 'Все', types: [] },
  { id: 'gov', label: 'Гос. структуры', types: ['police', 'hospital', 'cityhall', 'faction_hq'] },
  { id: 'services', label: 'Сервисы', types: ['bank', 'atm', 'shop', 'cafe', 'electronics', 'clothing', 'dealership', 'sto'] },
  { id: 'work', label: 'Работы и досуг', types: ['jobs', 'warehouse', 'gas', 'drivingschool', 'fishing', 'entertainment'] },
];

export function GpsModal({
  playerX,
  playerZ,
  playerRotY,
  currentTarget,
  currentRoute,
  speedCameras,
  onSetTarget,
  onClearTarget,
  onClose,
}: GpsModalProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [mode, setMode] = useState<'drive' | 'walk'>(currentTarget?.mode || 'drive');
  const [notice, setNotice] = useState<string | null>(null);

  const worldMin = -155;
  const worldSpan = 310;
  const toSvg = (wx: number, wz: number) => ({
    sx: ((wx - worldMin) / worldSpan) * 100,
    sy: ((wz - worldMin) / worldSpan) * 100,
  });

  const filteredPois = useMemo(() => {
    const cat = CATEGORIES.find((c) => c.id === category);
    const q = search.trim().toLowerCase();
    return POINTS_OF_INTEREST.filter((poi) => {
      if (cat && cat.types.length > 0 && !cat.types.includes(poi.type)) return false;
      if (q && !poi.name.toLowerCase().includes(q) && !poi.district.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [category, search]);

  const handleMapClick = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const rz = (e.clientY - rect.top) / rect.height;
    const wx = Math.round(worldMin + rx * worldSpan);
    const wz = Math.round(worldMin + rz * worldSpan);
    if (isPointInWater(wx, wz)) {
      setNotice('Нельзя поставить метку прямо в воду.');
      setTimeout(() => setNotice(null), 2500);
      return;
    }
    onSetTarget({ x: wx, z: wz, label: `Точка (${wx}, ${wz})`, mode });
  };

  const routeSvgPoints = useMemo(() => {
    if (!currentRoute || currentRoute.points.length < 2) return '';
    return currentRoute.points
      .map((pt) => {
        const { sx, sy } = toSvg(pt.x, pt.z);
        return `${sx.toFixed(2)},${sy.toFixed(2)}`;
      })
      .join(' ');
  }, [currentRoute]);

  const playerSvg = toSvg(playerX, playerZ);
  const blockCenters = [-90, -30, 30, 90];

  const formatEta = (sec: number) => {
    if (sec < 60) return `${sec} сек.`;
    return `${Math.floor(sec / 60)} мин. ${sec % 60} сек.`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[88vh] rounded-2xl border border-white/15 bg-[#120e1e]/95 shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-2.5">
            <Navigation className="w-5 h-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-white leading-tight">GPS-навигатор GRE4KA RP</h2>
              <p className="text-[11px] text-zinc-400">Маршруты строятся строго по дорожной сети и тротуарам города</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('drive');
                if (currentTarget) onSetTarget({ ...currentTarget, mode: 'drive' });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                mode === 'drive'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Car className="w-3.5 h-3.5" /> На авто
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('walk');
                if (currentTarget) onSetTarget({ ...currentTarget, mode: 'walk' });
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                mode === 'walk'
                  ? 'bg-violet-500/20 border-violet-400 text-violet-300'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" /> Пешком
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] flex-1 min-h-0">
          {/* Left Panel: Search, Categories & Destinations */}
          <div className="border-r border-white/10 flex flex-col min-h-0 p-3.5 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск места или здания..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-black/40 border border-white/10 text-xs text-white placeholder-zinc-500 outline-none focus:border-violet-400"
              />
            </div>

            <div className="flex flex-wrap gap-1">
              {CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className={`px-2 py-1 rounded text-[11px] font-medium border transition ${
                    category === c.id
                      ? 'bg-violet-600/35 border-violet-400 text-white'
                      : 'border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {currentTarget && currentRoute && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-emerald-300 truncate">{currentTarget.label}</span>
                  <button
                    type="button"
                    onClick={onClearTarget}
                    className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/30 hover:bg-rose-500/30"
                  >
                    Сбросить
                  </button>
                </div>
                <div className="flex justify-between text-zinc-300 text-[11px]">
                  <span>Дистанция: <strong className="text-white">{currentRoute.distanceMeters} м</strong></span>
                  <span>Время: <strong className="text-white">~{formatEta(currentRoute.etaSeconds)}</strong></span>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-y-auto space-y-1 pr-1">
              {filteredPois.map((poi) => {
                const preview = computeGpsRoute(playerX, playerZ, poi.x, poi.z, mode);
                const selected = currentTarget?.label === poi.name;
                return (
                  <button
                    key={poi.id}
                    type="button"
                    onClick={() => onSetTarget({ x: poi.x, z: poi.z, label: poi.name, mode })}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition flex items-center justify-between gap-2 ${
                      selected
                        ? 'bg-emerald-500/15 border-emerald-400/50 text-white'
                        : 'bg-white/[0.03] border-white/5 hover:border-violet-400/40 text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: poi.color }} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{poi.name}</div>
                        <div className="text-[10px] text-zinc-400 truncate">{poi.district} · {poi.actionLabel}</div>
                      </div>
                    </div>
                    <span className="text-[10px] text-zinc-400 shrink-0 font-mono">{preview.distanceMeters}м</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Panel: Interactive City Map */}
          <div className="relative p-4 flex flex-col items-center justify-center bg-[#090712]">
            {notice && (
              <div className="absolute top-6 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full bg-rose-600/90 text-white text-xs font-medium shadow">
                {notice}
              </div>
            )}
            <svg
              viewBox="0 0 100 100"
              onClick={handleMapClick}
              className="w-full max-w-[540px] aspect-square rounded-xl border border-white/15 bg-[#1b221e] cursor-crosshair shadow-inner"
            >
              {/* Water Lake */}
              <rect
                x={((106 - worldMin) / worldSpan) * 100}
                y={((-152 - worldMin) / worldSpan) * 100}
                width={(98 / worldSpan) * 100}
                height={(120 / worldSpan) * 100}
                fill="#1f3b66"
                rx="1.5"
              />
              {/* City Blocks */}
              {blockCenters.map((bx) =>
                blockCenters.map((bz) => {
                  const p = toSvg(bx - 23, bz - 23);
                  const w = (46 / worldSpan) * 100;
                  return (
                    <rect
                      key={`${bx}_${bz}`}
                      x={p.sx}
                      y={p.sy}
                      width={w}
                      height={w}
                      fill="#2b2738"
                      stroke="#3c374c"
                      strokeWidth="0.2"
                      rx="0.6"
                    />
                  );
                }),
              )}
              {/* Roads */}
              {ROAD_COORDS.map((rc) => {
                const v = toSvg(rc, 0).sx;
                const h = toSvg(0, rc).sy;
                return (
                  <g key={rc}>
                    <line x1={v} y1={0} x2={v} y2={100} stroke="#474354" strokeWidth="4.2" />
                    <line x1={v} y1={0} x2={v} y2={100} stroke="#d4d4d8" strokeWidth="0.22" strokeDasharray="1.5,1.5" />
                    <line x1={0} y1={h} x2={100} y2={h} stroke="#474354" strokeWidth="4.2" />
                    <line x1={0} y1={h} x2={100} y2={h} stroke="#d4d4d8" strokeWidth="0.22" strokeDasharray="1.5,1.5" />
                  </g>
                );
              })}

              {/* Active A* Road Route Polyline */}
              {routeSvgPoints && (
                <>
                  <polyline
                    points={routeSvgPoints}
                    fill="none"
                    stroke={mode === 'drive' ? '#10b981' : '#a855f7'}
                    strokeWidth="2.0"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                  <polyline
                    points={routeSvgPoints}
                    fill="none"
                    stroke={mode === 'drive' ? '#34d399' : '#c084fc'}
                    strokeWidth="1.05"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    strokeDasharray={mode === 'walk' ? '1.5,1.2' : undefined}
                  />
                </>
              )}

              {/* Active Speed Cameras */}
              {speedCameras.filter((c) => c.active).map((cam) => {
                const p = toSvg(cam.x, cam.z);
                return (
                  <g key={cam.id}>
                    <circle cx={p.sx} cy={p.sy} r="1.4" fill="#f97316" stroke="#fff" strokeWidth="0.25" />
                  </g>
                );
              })}

              {/* POI Pins */}
              {POINTS_OF_INTEREST.map((poi) => {
                const p = toSvg(poi.x, poi.z);
                const active = currentTarget?.label === poi.name;
                return (
                  <g
                    key={poi.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSetTarget({ x: poi.x, z: poi.z, label: poi.name, mode });
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={p.sx}
                      cy={p.sy}
                      r={active ? 2.1 : 1.35}
                      fill={poi.color}
                      stroke="#fff"
                      strokeWidth={active ? 0.5 : 0.25}
                    />
                  </g>
                );
              })}

              {/* Custom Goal Pin */}
              {currentTarget && (
                (() => {
                  const tp = toSvg(currentTarget.x, currentTarget.z);
                  return (
                    <g>
                      <circle cx={tp.sx} cy={tp.sy} r="2.8" fill="none" stroke="#34d399" strokeWidth="0.55" opacity="0.85" />
                      <circle cx={tp.sx} cy={tp.sy} r="1.1" fill="#34d399" />
                    </g>
                  );
                })()
              )}

              {/* Player Arrow */}
              <g transform={`translate(${playerSvg.sx}, ${playerSvg.sy}) rotate(${(-playerRotY * 180) / Math.PI + 180})`}>
                <polygon points="0,-2.4 1.6,1.8 0,0.8 -1.6,1.8" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.35" />
              </g>
            </svg>
            <div className="mt-2.5 flex items-center gap-4 text-[11px] text-zinc-400">
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-400" /> Клик по карте — своя метка</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-orange-500 inline-block" /> Камеры скорости ДПС</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
