import { useMemo, useState } from 'react';
import { Camera, MapPin, Power, ShieldCheck, Trash2, Wrench, X } from 'lucide-react';
import { FIXED_CAMERA_SPOTS } from '../shared/trafficAndNav';
import { DpsStats, PromotionCriteria, SpeedCamera } from '../shared/types';

interface SpeedCameraModalProps {
  playerX: number;
  playerZ: number;
  canManage: boolean;
  speedCameras: SpeedCamera[];
  selectedSpotId: string | null;
  dpsStats: DpsStats;
  promotionCriteria?: PromotionCriteria;
  hasCameraItem: boolean;
  onPlace: (payload: { spotId: string; speedLimit: number }) => Promise<void>;
  onUpdate: (cameraId: string, patch: { speedLimit?: number; active?: boolean; action?: 'maintain' }) => Promise<void>;
  onRemove: (cameraId: string) => Promise<void>;
  onSetWaypoint?: (x: number, z: number, label: string) => void;
  onClose: () => void;
}

const ACTION_LABELS: Record<string, string> = {
  place: 'Установка',
  maintain: 'Обслуживание',
  toggle: 'Статус',
  remove: 'Демонтаж',
  violation: 'Фиксация',
};

export function SpeedCameraModal({
  playerX,
  playerZ,
  canManage,
  speedCameras,
  selectedSpotId,
  dpsStats,
  promotionCriteria,
  hasCameraItem,
  onPlace,
  onUpdate,
  onRemove,
  onSetWaypoint,
  onClose,
}: SpeedCameraModalProps) {
  const initialSpot = useMemo(
    () => FIXED_CAMERA_SPOTS.find((s) => s.id === selectedSpotId) || FIXED_CAMERA_SPOTS[0],
    [selectedSpotId],
  );
  const [focusedSpotId, setFocusedSpotId] = useState<string>(initialSpot.id);
  const [busy, setBusy] = useState(false);

  const focusedSpot = FIXED_CAMERA_SPOTS.find((s) => s.id === focusedSpotId) || FIXED_CAMERA_SPOTS[0];
  const focusedCam = speedCameras.find((c) => c.spotId === focusedSpot.id) || null;
  const [speedLimit, setSpeedLimit] = useState<number>(focusedCam?.speedLimit || focusedSpot.speedLimit);

  const req: PromotionCriteria = promotionCriteria || {
    minCamerasPlaced: 2,
    minViolationsDetected: 5,
    minWorkMinutes: 15,
  };

  const uniqueSpotsCount = dpsStats.placedSpotIds?.length ?? dpsStats.camerasPlaced;
  const history = dpsStats.actionHistory || [];

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const pct = (val: number, max: number) => Math.min(100, Math.round((val / Math.max(1, max)) * 100));

  const handleSelectSpot = (spotId: string) => {
    setFocusedSpotId(spotId);
    const sp = FIXED_CAMERA_SPOTS.find((s) => s.id === spotId);
    const cm = speedCameras.find((c) => c.spotId === spotId);
    if (cm) setSpeedLimit(cm.speedLimit);
    else if (sp) setSpeedLimit(sp.speedLimit);
  };

  const distToFocused = Math.round(Math.hypot(playerX - focusedSpot.x, playerZ - focusedSpot.z));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-sky-400/25 bg-[#0f1320]/96 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <Camera className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                Стационарные посты камер ДПС ({speedCameras.length}/{FIXED_CAMERA_SPOTS.length})
              </h2>
              <p className="text-[11px] text-zinc-400">
                Фиксация скорости работает строго на 3 подготовленных участках дорог
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Promotion stats */}
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-sky-300">
                <ShieldCheck className="w-4 h-4" /> Показатели службы для повышения
              </span>
              <span className="text-[10px] text-zinc-400">
                Обслуживаний: <strong className="text-zinc-200">{dpsStats.maintenanceCount || 0}</strong>
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-[11px]">
              <div>
                <div className="flex justify-between text-zinc-300 mb-1">
                  <span>Уникальные посты</span>
                  <span className="font-mono text-white">{uniqueSpotsCount}/{req.minCamerasPlaced}</span>
                </div>
                <div className="h-1.5 rounded bg-white/10 overflow-hidden">
                  <div className="h-full bg-sky-400" style={{ width: `${pct(uniqueSpotsCount, req.minCamerasPlaced)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-zinc-300 mb-1">
                  <span>Фиксации</span>
                  <span className="font-mono text-white">{dpsStats.violationsDetected}/{req.minViolationsDetected}</span>
                </div>
                <div className="h-1.5 rounded bg-white/10 overflow-hidden">
                  <div className="h-full bg-emerald-400" style={{ width: `${pct(dpsStats.violationsDetected, req.minViolationsDetected)}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-zinc-300 mb-1">
                  <span>Дежурство</span>
                  <span className="font-mono text-white">{dpsStats.workMinutes}/{req.minWorkMinutes} мин</span>
                </div>
                <div className="h-1.5 rounded bg-white/10 overflow-hidden">
                  <div className="h-full bg-amber-400" style={{ width: `${pct(dpsStats.workMinutes, req.minWorkMinutes)}%` }} />
                </div>
              </div>
            </div>
          </div>

          {/* Exactly 3 Fixed Spots Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {FIXED_CAMERA_SPOTS.map((spot) => {
              const cam = speedCameras.find((c) => c.spotId === spot.id);
              const dist = Math.round(Math.hypot(playerX - spot.x, playerZ - spot.z));
              const isSelected = spot.id === focusedSpot.id;
              const statusLabel = !cam
                ? 'Свободна'
                : cam.faulty
                  ? 'Неисправна'
                  : cam.active
                    ? 'Активна'
                    : 'Выключена';
              const statusColor = !cam
                ? 'text-zinc-400 border-white/15 bg-white/[0.04]'
                : cam.faulty
                  ? 'text-amber-300 border-amber-400/35 bg-amber-500/10'
                  : cam.active
                    ? 'text-emerald-300 border-emerald-400/35 bg-emerald-500/10'
                    : 'text-rose-300 border-rose-400/35 bg-rose-500/10';
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => handleSelectSpot(spot.id)}
                  className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-sky-400/70 bg-sky-500/12'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-bold text-white">Пост №{spot.number}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${statusColor}`}>
                      {statusLabel}
                    </span>
                  </div>
                  <div className="text-xs font-medium text-zinc-200 truncate">{spot.roadLabel}</div>
                  <div className="text-[10px] text-zinc-400 mt-0.5">{spot.laneDesc}</div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-400 mt-2">
                    <span>Лимит: <strong className="text-white">{cam?.speedLimit || spot.speedLimit}</strong> км/ч</span>
                    <span>{dist} м</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Focused Spot Controls */}
          <div className="rounded-xl border border-sky-400/25 bg-sky-500/8 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-sm font-bold text-white">{focusedSpot.name}</div>
                <div className="text-[11px] text-zinc-400">
                  {focusedSpot.laneDesc} · Радиус контроля {focusedSpot.radius} м · Расстояние: {distToFocused} м
                  {focusedCam ? ` · Нарушений: ${focusedCam.totalViolations}` : ''}
                </div>
              </div>
              {onSetWaypoint && (
                <button
                  type="button"
                  onClick={() => {
                    onSetWaypoint(focusedSpot.x, focusedSpot.z, focusedSpot.name);
                    onClose();
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-sky-400/35 text-[11px] text-sky-200 hover:bg-sky-500/20 flex items-center gap-1 shrink-0"
                >
                  <MapPin className="w-3.5 h-3.5" /> GPS
                </button>
              )}
            </div>

            {canManage ? (
              <>
                <label className="block space-y-1 text-xs">
                  <div className="flex justify-between text-zinc-300">
                    <span>Порог фиксации скорости</span>
                    <strong className="text-white">{speedLimit} км/ч</strong>
                  </div>
                  <input
                    type="range"
                    min={40}
                    max={120}
                    step={10}
                    value={speedLimit}
                    onChange={(e) => setSpeedLimit(Number(e.target.value))}
                    className="w-full accent-sky-400"
                  />
                </label>

                {focusedCam ? (
                  <div className="space-y-2">
                    <div className="text-[11px] text-zinc-400">
                      Установил(а): <span className="text-zinc-200">{focusedCam.placedByName}</span>
                      {focusedCam.lastMaintainedBy ? ` · Проверил(а): ${focusedCam.lastMaintainedBy}` : ''}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => onUpdate(focusedCam.id, { action: 'maintain' }))}
                        className="flex-1 min-w-[140px] py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                      >
                        <Wrench className="w-3.5 h-3.5" /> Обслужить и проверить
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => onUpdate(focusedCam.id, { speedLimit }))}
                        className="py-2 px-3 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold"
                      >
                        Сохранить лимит
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => onUpdate(focusedCam.id, { active: !focusedCam.active }))}
                        className="py-2 px-3 rounded-lg border border-white/15 text-xs text-zinc-200 hover:bg-white/10 flex items-center gap-1"
                      >
                        <Power className="w-3.5 h-3.5" /> {focusedCam.active ? 'Пауза' : 'Вкл'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => onRemove(focusedCam.id))}
                        className="py-2 px-3 rounded-lg border border-rose-400/35 text-xs text-rose-300 hover:bg-rose-500/20 flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Снять
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={busy || !hasCameraItem || distToFocused > 12}
                      onClick={() => run(() => onPlace({ spotId: focusedSpot.id, speedLimit }))}
                      className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-zinc-700 disabled:text-zinc-400 text-white text-xs font-semibold"
                    >
                      {!hasCameraItem
                        ? 'Возьмите камеру на складе ДПС / Полиции'
                        : distToFocused > 12
                          ? `Подойдите к посту №${focusedSpot.number} (сейчас ${distToFocused} м, нужно ≤ 12 м)`
                          : `Установить камеру на пост №${focusedSpot.number} (${speedLimit} км/ч)`}
                    </button>
                    <div className="text-[10px] text-zinc-400">
                      Повторная установка на уже зачтённом посту не даёт дополнительных очков повышения.
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-zinc-400">
                Управление постами доступно сотрудникам ДПС, полиции, МВД и ППС со 2-го ранга.
              </div>
            )}
          </div>

          {/* Service Action History */}
          {history.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-zinc-300">История действий</div>
              <div className="max-h-[130px] overflow-y-auto space-y-1">
                {history.slice(0, 12).map((h) => (
                  <div key={h.id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-[11px]">
                    <div className="truncate text-zinc-200">
                      <span className="text-sky-300 font-semibold mr-1.5">[{ACTION_LABELS[h.action] || h.action}]</span>
                      {h.details}
                    </div>
                    <span className="text-[10px] text-zinc-500 shrink-0 font-mono">
                      {new Date(h.timestamp).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
