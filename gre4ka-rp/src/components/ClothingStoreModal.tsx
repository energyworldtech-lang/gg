import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Check, RotateCw, Shirt, ShoppingBag, Sparkles, Trash2, X } from 'lucide-react';
import {
  CharacterAppearance,
  ClothingCategory,
  ClothingItemDef,
  SavedOutfit,
} from '../shared/types';
import { CLOTHING_CATALOG } from '../shared/trafficAndNav';
import { buildCharacterModel } from '../game/models';

const CATEGORY_TABS: Array<{ id: ClothingCategory; label: string }> = [
  { id: 'outerwear', label: 'Верхняя одежда' },
  { id: 'tshirt', label: 'Футболки' },
  { id: 'pants', label: 'Брюки' },
  { id: 'shoes', label: 'Обувь' },
  { id: 'hat', label: 'Головные уборы' },
  { id: 'glasses', label: 'Очки' },
  { id: 'chain', label: 'Цепи' },
  { id: 'watch', label: 'Часы' },
  { id: 'jewelry', label: 'Украшения' },
  { id: 'accessory', label: 'Аксессуары' },
];

interface ClothingStoreModalProps {
  mode: 'store' | 'wardrobe';
  money: number;
  appearance: CharacterAppearance;
  wardrobe: string[];
  savedOutfits: SavedOutfit[];
  onBuy: (itemId: string) => Promise<void>;
  onEquip: (itemId: string | null, slotKey?: string) => Promise<void>;
  onSaveOutfit: (name: string) => Promise<void>;
  onApplyOutfit: (outfitId: string) => Promise<void>;
  onDeleteOutfit: (outfitId: string) => Promise<void>;
  onClose: () => void;
}

export function ClothingStoreModal({
  mode,
  money,
  appearance,
  wardrobe,
  savedOutfits,
  onBuy,
  onEquip,
  onSaveOutfit,
  onApplyOutfit,
  onDeleteOutfit,
  onClose,
}: ClothingStoreModalProps) {
  const [viewMode, setViewMode] = useState<'store' | 'wardrobe'>(mode);
  const [category, setCategory] = useState<ClothingCategory>('outerwear');
  const [previewItem, setPreviewItem] = useState<ClothingItemDef | null>(null);
  const [outfitName, setOutfitName] = useState('');
  const [busy, setBusy] = useState(false);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const yawRef = useRef(0.3);
  const dragRef = useRef<{ active: boolean; x: number }>({ active: false, x: 0 });

  const previewAppearance = useMemo<CharacterAppearance>(() => {
    if (!previewItem) return appearance;
    return {
      ...appearance,
      [previewItem.slotKey]: previewItem.slotValue,
    } as CharacterAppearance;
  }, [appearance, previewItem]);

  // Lightweight 3D rotating fitting-room preview
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#191229');

    const camera = new THREE.PerspectiveCamera(42, el.clientWidth / Math.max(1, el.clientHeight), 0.1, 30);
    camera.position.set(0, 1.38, 3.65);
    camera.lookAt(0, 1.0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(el.clientWidth, el.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    el.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight('#f5d0fe', '#312e81', 1.15);
    const key = new THREE.DirectionalLight('#fff1e6', 2.0);
    key.position.set(2.5, 4.0, 3.5);
    const rim = new THREE.DirectionalLight('#e879f9', 1.2);
    rim.position.set(-2.5, 2.5, -2.5);
    scene.add(hemi, key, rim);

    // Pedestal
    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.05, 0.14, 28),
      new THREE.MeshStandardMaterial({ color: '#2b1e42', roughness: 0.3, metalness: 0.65 }),
    );
    ped.position.y = -0.07;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.92, 0.99, 32),
      new THREE.MeshBasicMaterial({ color: '#e879f9', side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.01;
    scene.add(ped, ring);

    const rig = buildCharacterModel(previewAppearance);
    scene.add(rig.group);

    let raf = 0;
    const animate = () => {
      if (!dragRef.current.active) {
        yawRef.current += 0.008;
      }
      rig.group.rotation.y = yawRef.current;
      renderer.render(scene, camera);
      raf = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      renderer.dispose();
      if (renderer.domElement.parentNode === el) el.removeChild(renderer.domElement);
    };
  }, [previewAppearance]);

  const items = useMemo(() => {
    const ownedSet = new Set(wardrobe);
    return CLOTHING_CATALOG.filter((it) => {
      if (it.category !== category) return false;
      if (viewMode === 'wardrobe') return ownedSet.has(it.id);
      return true;
    });
  }, [category, viewMode, wardrobe]);

  const handleAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  };

  const unequipSlotForCat = (cat: ClothingCategory): string | null => {
    if (cat === 'hat') return 'hat';
    if (cat === 'glasses') return 'glasses';
    if (cat === 'chain') return 'chain';
    if (cat === 'watch') return 'watch';
    if (cat === 'jewelry') return 'jewelry';
    if (cat === 'accessory') return 'accessory';
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-5xl max-h-[88vh] rounded-2xl border border-fuchsia-400/25 bg-[#120d1f]/95 shadow-2xl overflow-hidden flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-fuchsia-400" />
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                {viewMode === 'store' ? 'Бутик одежды «Стиль» — Примерочная' : 'Личный гардероб и сохранённые образы'}
              </h2>
              <p className="text-[11px] text-zinc-400">
                Баланс: <span className="text-emerald-300 font-semibold">${money.toLocaleString('ru-RU')}</span> · Все аксессуары доступны только здесь
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('store')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                viewMode === 'store'
                  ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" /> Магазин
            </button>
            <button
              type="button"
              onClick={() => setViewMode('wardrobe')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition ${
                viewMode === 'wardrobe'
                  ? 'bg-violet-500/25 border-violet-400 text-violet-200'
                  : 'border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              <Shirt className="w-3.5 h-3.5" /> Гардероб ({wardrobe.length})
            </button>
            <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-zinc-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-[310px_1fr] flex-1 min-h-0">
          {/* Left: Interactive 3D Fitting Room */}
          <div className="border-r border-white/10 flex flex-col bg-[#161026] p-3 gap-2.5">
            <div
              ref={mountRef}
              onPointerDown={(e) => {
                dragRef.current = { active: true, x: e.clientX };
              }}
              onPointerMove={(e) => {
                if (!dragRef.current.active) return;
                const dx = e.clientX - dragRef.current.x;
                dragRef.current.x = e.clientX;
                yawRef.current += dx * 0.015;
              }}
              onPointerUp={() => {
                dragRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragRef.current.active = false;
              }}
              className="w-full h-[330px] rounded-xl overflow-hidden border border-fuchsia-400/20 cursor-grab active:cursor-grabbing relative"
            >
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] text-zinc-300/80 bg-black/50 px-2.5 py-0.5 rounded-full flex items-center gap-1 pointer-events-none">
                <RotateCw className="w-3 h-3" /> Потяните, чтобы повернуть
              </div>
            </div>

            {previewItem ? (
              <div className="rounded-xl border border-fuchsia-400/35 bg-fuchsia-500/10 p-3 text-xs space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="font-bold text-white">{previewItem.name}</div>
                    <div className="text-[11px] text-zinc-300">{previewItem.description}</div>
                  </div>
                  <span className="font-mono font-bold text-emerald-300 shrink-0">${previewItem.price}</span>
                </div>
                <div className="flex gap-2">
                  {wardrobe.includes(previewItem.id) ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleAction(() => onEquip(previewItem.id))}
                      className="flex-1 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold transition"
                    >
                      Надеть
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || money < previewItem.price}
                      onClick={() => handleAction(() => onBuy(previewItem.id))}
                      className="flex-1 py-1.5 rounded-lg bg-fuchsia-600 hover:bg-fuchsia-500 disabled:bg-zinc-700 disabled:text-zinc-400 text-white font-semibold transition"
                    >
                      {money < previewItem.price ? 'Не хватает средств' : `Купить за $${previewItem.price}`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="px-3 py-1.5 rounded-lg border border-white/15 text-zinc-300 hover:text-white transition"
                  >
                    Снять
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-zinc-400 text-center">
                Нажмите на любую вещь справа, чтобы примерить её на 3D-манекене персонажа.
              </div>
            )}

            {/* Saved Outfits Block */}
            <div className="rounded-xl border border-white/10 bg-black/25 p-2.5 space-y-2 mt-auto">
              <div className="text-[11px] font-semibold text-zinc-200">Сохранённые образы ({savedOutfits.length}/6)</div>
              <div className="flex gap-1.5">
                <input
                  value={outfitName}
                  onChange={(e) => setOutfitName(e.target.value)}
                  maxLength={24}
                  placeholder="Название образа..."
                  className="flex-1 px-2.5 py-1 rounded bg-black/40 border border-white/10 text-[11px] text-white outline-none focus:border-violet-400"
                />
                <button
                  type="button"
                  disabled={busy || !outfitName.trim()}
                  onClick={() =>
                    handleAction(async () => {
                      await onSaveOutfit(outfitName.trim());
                      setOutfitName('');
                    })
                  }
                  className="px-2.5 py-1 rounded bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-700 text-[11px] font-semibold text-white"
                >
                  Сохранить
                </button>
              </div>
              <div className="max-h-[82px] overflow-y-auto space-y-1">
                {savedOutfits.map((o) => (
                  <div key={o.id} className="flex items-center justify-between gap-1 text-[11px] bg-white/[0.04] px-2 py-1 rounded">
                    <button
                      type="button"
                      onClick={() => handleAction(() => onApplyOutfit(o.id))}
                      className="text-left text-zinc-200 hover:text-fuchsia-300 truncate flex-1"
                    >
                      {o.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAction(() => onDeleteOutfit(o.id))}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Category Tabs & Grid */}
          <div className="flex flex-col min-h-0 p-4 gap-3">
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setCategory(tab.id);
                    setPreviewItem(null);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition ${
                    category === tab.id
                      ? 'bg-fuchsia-500/25 border-fuchsia-400 text-white'
                      : 'border-white/10 text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              {unequipSlotForCat(category) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(() => onEquip(null, unequipSlotForCat(category)!))}
                  className="ml-auto px-2.5 py-1.5 rounded-lg text-[11px] border border-rose-400/30 text-rose-300 hover:bg-rose-500/15 transition"
                >
                  Снять аксессуар
                </button>
              )}
            </div>

            <div className="flex-1 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 content-start pr-1">
              {items.length === 0 ? (
                <div className="col-span-full py-16 text-center text-zinc-500 text-sm">
                  {viewMode === 'wardrobe'
                    ? 'В этой категории пока нет купленных вещей. Загляните в магазин.'
                    : 'Категория пуста.'}
                </div>
              ) : (
                items.map((it) => {
                  const owned = wardrobe.includes(it.id);
                  const equipped = (appearance as unknown as Record<string, unknown>)[it.slotKey] === it.slotValue;
                  const selected = previewItem?.id === it.id;
                  return (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => setPreviewItem(it)}
                      className={`text-left rounded-xl p-3 border transition flex flex-col gap-2 ${
                        selected
                          ? 'bg-fuchsia-500/20 border-fuchsia-400 shadow-lg'
                          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="w-7 h-7 rounded-lg border border-white/25 shadow-inner shrink-0" style={{ backgroundColor: it.color }} />
                        {equipped ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center gap-1">
                            <Check className="w-3 h-3" /> Надето
                          </span>
                        ) : owned ? (
                          <span className="text-[10px] px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-400/30">
                            Куплено
                          </span>
                        ) : (
                          <span className="font-mono text-xs font-bold text-emerald-300">${it.price}</span>
                        )}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white leading-tight">{it.name}</div>
                        <div className="text-[10px] text-zinc-400 mt-0.5">{it.description}</div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
