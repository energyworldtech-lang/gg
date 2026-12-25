import { useState } from 'react';
import {
  Award,
  Backpack,
  Coffee,
  DollarSign,
  Droplet,
  Dumbbell,
  Fish,
  Fuel,
  Heart,
  HeartPulse,
  HelpCircle,
  IdCard,
  KeyRound,
  Layers,
  MessageCircle,
  Package,
  Pizza,
  Search,
  Shirt,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
  Utensils,
  Wrench,
  X,
  Percent,
} from 'lucide-react';
import { CharacterData, InventoryItem } from '../shared/types';
import { ITEM_CATALOG } from '../shared/worldData';

interface InventoryOverlayProps {
  character: CharacterData;
  onClose: () => void;
  onMoveItem: (fromSlot: number, toSlot: number) => void;
  onUseItem: (uid: string) => void;
  onSplitItem: (uid: string) => void;
  onDropItem: (uid: string) => void;
  onOpenSection: (section: 'quests' | 'bank' | 'orgs' | 'docs' | 'chat') => void;
}

function renderItemIcon(iconName: string, className = 'w-6 h-6') {
  switch (iconName) {
    case 'utensils':
      return <Utensils className={className} />;
    case 'pizza':
      return <Pizza className={className} />;
    case 'droplet':
      return <Droplet className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'heart-pulse':
      return <HeartPulse className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'dumbbell':
      return <Dumbbell className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'fuel':
      return <Fuel className={className} />;
    case 'id-card':
      return <IdCard className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'package':
      return <Package className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'fish':
      return <Fish className={className} />;
    case 'shirt':
      return <Shirt className={className} />;
    case 'key-round':
      return <KeyRound className={className} />;
    case 'award':
      return <Award className={className} />;
    default:
      return <Package className={className} />;
  }
}

const RARITY_COLOR: Record<string, string> = {
  common: 'rgba(255,255,255,0.16)',
  uncommon: 'rgba(74,222,128,0.52)',
  rare: 'rgba(56,189,248,0.58)',
  epic: 'rgba(192,132,252,0.72)',
};

const RARITY_LABEL: Record<string, string> = {
  common: 'Обычный',
  uncommon: 'Необычный',
  rare: 'Редкий',
  epic: 'Особый',
};

function StatCircle({
  value,
  color,
  label,
  children,
}: {
  value: number;
  color: string;
  label: string;
  children: React.ReactNode;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const r = 23;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  return (
    <div className="relative group flex items-center justify-center w-14 h-14" title={`${label}: ${pct}%`}>
      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
        <circle cx="28" cy="28" r={r} fill="rgba(18,17,24,0.8)" stroke="rgba(255,255,255,0.12)" strokeWidth="4" />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center" style={{ color }}>
        {children}
      </div>
      <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-16 whitespace-nowrap px-2 py-1 rounded bg-[#111018] border border-white/15 text-[11px] font-medium text-white z-20">
        {label}: <span className="font-mono-num">{pct}%</span>
      </div>
    </div>
  );
}

/** Stylized vector character preview synced to appearance — only rendered when character model is loaded */
function CharacterPreviewCard({ character }: { character: CharacterData }) {
  const app = character.appearance;
  return (
    <div className="w-full h-full flex flex-col items-center justify-between py-4 px-3">
      <div className="text-center">
        <div className="font-display text-sm font-semibold text-white truncate max-w-[145px]">
          {character.firstName} {character.lastName}
        </div>
        <div className="text-[11px] text-white/55 font-mono-num">
          Уровень {character.level} · {character.reputation} реп.
        </div>
      </div>

      {/* Stylized character silhouette figure */}
      <svg viewBox="0 0 120 200" className="w-32 h-52 my-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]">
        {/* Soft shadow */}
        <ellipse cx="60" cy="188" rx="34" ry="8" fill="rgba(0,0,0,0.45)" />
        {/* Shoes */}
        <rect x="38" y="172" width="18" height="12" rx="4" fill={app.shoeColor} />
        <rect x="64" y="172" width="18" height="12" rx="4" fill={app.shoeColor} />
        {/* Pants */}
        <rect x="40" y="118" width="16" height="58" rx="5" fill={app.pantsColor} />
        <rect x="64" y="118" width="16" height="58" rx="5" fill={app.pantsColor} />
        {/* Jacket/Torso */}
        <rect
          x={app.build === 'athletic' ? 28 : app.build === 'slim' ? 35 : 32}
          y="64"
          width={app.build === 'athletic' ? 64 : app.build === 'slim' ? 50 : 56}
          height="58"
          rx="12"
          fill={app.jacketColor}
        />
        {/* Arms */}
        <rect x="18" y="68" width="13" height="48" rx="6" fill={app.jacketColor} />
        <rect x="89" y="68" width="13" height="48" rx="6" fill={app.jacketColor} />
        <circle cx="24.5" cy="120" r="6" fill={app.skinColor} />
        <circle cx="95.5" cy="120" r="6" fill={app.skinColor} />
        {/* Neck */}
        <rect x="53" y="54" width="14" height="14" rx="4" fill={app.skinColor} />
        {/* Head */}
        <rect x="42" y="20" width="36" height="38" rx="14" fill={app.skinColor} />
        {/* Hair */}
        <path d="M 40 34 Q 40 13 60 13 Q 80 13 80 34 L 78 26 Q 60 22 42 26 Z" fill={app.hairColor} />
        {app.gender === 'female' && (
          <>
            <rect x="38" y="28" width="7" height="34" rx="3" fill={app.hairColor} />
            <rect x="75" y="28" width="7" height="34" rx="3" fill={app.hairColor} />
          </>
        )}
        {/* Eyes */}
        <circle cx="52" cy="40" r="2.8" fill={app.eyeColor} />
        <circle cx="68" cy="40" r="2.8" fill={app.eyeColor} />
        {/* Glasses / Cap */}
        {app.accessory === 'glasses' && (
          <g fill="none" stroke="#111827" strokeWidth="2.5">
            <rect x="46" y="36" width="12" height="8" rx="2" />
            <rect x="62" y="36" width="12" height="8" rx="2" />
            <line x1="58" y1="40" x2="62" y2="40" />
          </g>
        )}
        {app.accessory === 'cap' && (
          <g>
            <path d="M 40 28 Q 60 11 80 28 Z" fill="#8b5cf6" />
            <rect x="40" y="25" width="46" height="5" rx="2" fill="#7c3aed" />
          </g>
        )}
      </svg>

      <div className="w-full pt-2 border-t border-white/10 text-[11px] text-white/60 flex items-center justify-between gap-2">
        <span>Паспорт</span>
        <span className={`font-mono-num ${character.docs.passportId ? 'text-white/90' : 'text-amber-300'}`}>
          {character.docs.passportId || 'Не оформлен'}
        </span>
      </div>
    </div>
  );
}

export function InventoryOverlay({
  character,
  onClose,
  onMoveItem,
  onUseItem,
  onSplitItem,
  onDropItem,
  onOpenSection,
}: InventoryOverlayProps) {
  const [selectedUid, setSelectedUid] = useState<string | null>(character.inventory[0]?.uid || null);
  const [dragFromSlot, setDragFromSlot] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const slotMap = new Map<number, InventoryItem>();
  let totalWeight = 0;
  for (const item of character.inventory) {
    slotMap.set(item.slot, item);
    const def = ITEM_CATALOG[item.defId];
    if (def) totalWeight += def.weight * item.qty;
  }

  const selectedItem = character.inventory.find((i) => i.uid === selectedUid) || null;
  const selectedDef = selectedItem ? ITEM_CATALOG[selectedItem.defId] : null;

  const railButtons: Array<{
    key: string;
    label: string;
    active?: boolean;
    onClick: () => void;
    icon: React.ReactNode;
  }> = [
    {
      key: 'bag',
      label: 'Инвентарь',
      active: true,
      onClick: () => {},
      icon: <Backpack className="w-6 h-6" />,
    },
    {
      key: 'quests',
      label: 'Задания и бонусы',
      onClick: () => onOpenSection('quests'),
      icon: <Percent className="w-6 h-6" />,
    },
    {
      key: 'bank',
      label: 'Экономика и банк',
      onClick: () => onOpenSection('bank'),
      icon: <DollarSign className="w-6 h-6" />,
    },
    {
      key: 'orgs',
      label: 'Организации',
      onClick: () => onOpenSection('orgs'),
      icon: <Users className="w-6 h-6" />,
    },
    {
      key: 'docs',
      label: 'Документы',
      onClick: () => onOpenSection('docs'),
      icon: <HelpCircle className="w-6 h-6" />,
    },
    {
      key: 'chat',
      label: 'Чат',
      onClick: () => onOpenSection('chat'),
      icon: <MessageCircle className="w-6 h-6" />,
    },
  ];

  const slots = Array.from({ length: character.maxSlots }, (_, idx) => idx);
  const query = search.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Main approved glass-graphite rounded inventory shell */}
      <div className="gre4ka-panel relative w-full max-w-[1040px] rounded-[28px] overflow-hidden flex flex-col md:flex-row">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть инвентарь"
          className="absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-white/80 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* COLUMN 1: Left vertical icon rail */}
        <div className="flex md:flex-col items-center justify-center gap-3 p-4 md:py-6 md:px-3.5 bg-white/[0.02] border-b md:border-b-0 md:border-r border-white/10">
          {railButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={btn.onClick}
              title={btn.label}
              className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                btn.active
                  ? 'bg-[#f4f2f8] text-[#171520] shadow-[0_6px_16px_rgba(255,255,255,0.2)]'
                  : 'bg-[#363442]/80 text-white/80 hover:bg-[#49465a] hover:text-white'
              }`}
            >
              {btn.icon}
            </button>
          ))}
        </div>

        {/* COLUMN 2: Tall rectangular character skin block */}
        <div className="hidden sm:flex w-[190px] shrink-0 p-4 border-r border-white/10 items-stretch">
          <div className="w-full rounded-2xl border border-white/15 bg-black/20 flex items-center justify-center overflow-hidden">
            {character.appearance ? <CharacterPreviewCard character={character} /> : null}
          </div>
        </div>

        {/* COLUMN 3: 5 vertical colored circular stat indicators */}
        <div className="flex sm:flex-col items-center justify-center gap-2.5 sm:gap-3.5 p-3 sm:py-6 sm:px-3 border-b sm:border-b-0 sm:border-r border-white/10 bg-white/[0.015]">
          <StatCircle value={character.needs.hp} color="#ef4444" label="Здоровье (HP)">
            <Heart className="w-5 h-5 fill-current" />
          </StatCircle>
          <StatCircle value={character.needs.hunger} color="#f59e0b" label="Голод">
            <Utensils className="w-5 h-5" />
          </StatCircle>
          <StatCircle value={character.needs.thirst} color="#0ea5e9" label="Жажда">
            <Droplet className="w-5 h-5 fill-current" />
          </StatCircle>
          <StatCircle value={character.needs.cleanliness} color="#22c55e" label="Чистота">
            <Sparkles className="w-5 h-5" />
          </StatCircle>
          <StatCircle value={character.needs.strength} color="#e5e7eb" label="Сила">
            <Dumbbell className="w-5 h-5" />
          </StatCircle>
        </div>

        {/* COLUMN 4: Right 6x4 inventory grid + inspector footer */}
        <div className="flex-1 p-5 flex flex-col min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pr-10">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">Инвентарь</h2>
              <p className="text-xs text-white/55 font-mono-num">
                Вес: {totalWeight.toFixed(1)} / {character.maxWeight} кг · Слотов: {character.inventory.length}/{character.maxSlots}
              </p>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск предмета..."
                className="pl-8 pr-3 py-1.5 w-44 rounded-lg bg-black/35 border border-white/15 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-violet-400"
              />
            </div>
          </div>

          {/* 6 x 4 Grid matching approved concept */}
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-2.5 flex-1">
            {slots.map((slotIdx) => {
              const item = slotMap.get(slotIdx);
              const def = item ? ITEM_CATALOG[item.defId] : null;
              const dimmed =
                query && def ? !def.name.toLowerCase().includes(query) : false;
              const isSelected = item && item.uid === selectedUid;

              return (
                <div
                  key={slotIdx}
                  draggable={Boolean(item)}
                  onDragStart={() => item && setDragFromSlot(slotIdx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragFromSlot !== null && dragFromSlot !== slotIdx) {
                      onMoveItem(dragFromSlot, slotIdx);
                    }
                    setDragFromSlot(null);
                  }}
                  onClick={() => item && setSelectedUid(item.uid)}
                  className={`gre4ka-slot aspect-square rounded-2xl relative flex flex-col items-center justify-center p-2 select-none ${
                    item ? 'cursor-pointer' : ''
                  } ${dimmed ? 'opacity-25' : ''}`}
                  style={{
                    borderColor: isSelected
                      ? '#a78bfa'
                      : def
                        ? RARITY_COLOR[def.rarity]
                        : undefined,
                    boxShadow: isSelected ? '0 0 0 1px #a78bfa inset' : undefined,
                  }}
                >
                  {item && def && (
                    <>
                      <div className="text-white/90">{renderItemIcon(def.icon, 'w-7 h-7')}</div>
                      <span className="mt-1 text-[10px] text-white/75 truncate max-w-full leading-tight">
                        {def.name.split(' ')[0]}
                      </span>
                      {item.qty > 1 && (
                        <span className="font-mono-num absolute top-1.5 right-2 text-[11px] font-semibold text-white">
                          {item.qty}
                        </span>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </div>

          {/* Selected item action bar */}
          <div className="mt-4 pt-3.5 border-t border-white/10 min-h-[60px] flex flex-wrap items-center justify-between gap-3">
            {selectedItem && selectedDef ? (
              <>
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-violet-300 shrink-0">
                    {renderItemIcon(selectedDef.icon, 'w-5 h-5')}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span className="truncate">{selectedDef.name}</span>
                      <span className="text-[11px] font-normal text-white/50">
                        · {RARITY_LABEL[selectedDef.rarity]} · {(selectedDef.weight * selectedItem.qty).toFixed(1)} кг
                      </span>
                    </div>
                    <p className="text-xs text-white/60 truncate max-w-[420px]">{selectedDef.description}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onUseItem(selectedItem.uid)}
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Использовать
                  </button>
                  {selectedItem.qty > 1 && (
                    <button
                      type="button"
                      onClick={() => onSplitItem(selectedItem.uid)}
                      className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Разделить
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDropItem(selectedItem.uid)}
                    title="Выбросить"
                    className="p-2 rounded-xl bg-red-500/15 hover:bg-red-500/30 text-red-300 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </>
            ) : (
              <p className="text-xs text-white/45">
                Выберите предмет для просмотра описания и действий. Перетаскивайте предметы для сортировки слотов.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
