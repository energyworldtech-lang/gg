import { useState } from 'react';
import {
  MapPin,
  Send,
  ShieldAlert,
  Volume2,
  X,
} from 'lucide-react';
import {
  ADMIN_RANK_LABELS,
  AccountPublic,
  AdminRank,
  BusinessState,
  CharacterData,
  CharacterDocs,
  ChatChannel,
  ChatMessage,
  CityEvent,
  FamilyState,
  GraphicsQuality,
  OrganizationState,
  PropertyState,
  UiSettings,
  WeatherType,
} from '../shared/types';
import {
  ACHIEVEMENTS,
  BUSINESS_CATALOG,
  DISTRICTS,
  ITEM_CATALOG,
  JOB_CATALOG,
  ORGANIZATIONS,
  POINTS_OF_INTEREST,
  PROPERTY_CATALOG,
  QUEST_CATALOG,
  VEHICLE_CATALOG,
  WORLD_HALF_SIZE,
  formatGameTime,
  formatMoney,
} from '../shared/worldData';
import { AudioSettings } from '../game/audio';
import { validateGre4kaWorld } from '../shared/worldValidator';

export type ModalType =
  | null
  | 'bank'
  | 'shop'
  | 'dealership'
  | 'sto'
  | 'jobs'
  | 'properties'
  | 'orgs'
  | 'docs'
  | 'quests'
  | 'map'
  | 'chat'
  | 'admin'
  | 'settings';

export interface AdminOverviewData {
  rank: AdminRank;
  rankLabel: string;
  rankLevel: number;
  stats: { accounts: number; characters: number; online: number; reportsOpen: number; totalMoney: number };
  players: Array<{
    id: string;
    accountId: string;
    name: string;
    username: string;
    adminRank: AdminRank;
    level: number;
    cash: number;
    bank: number;
    job: string | null;
    org: string | null;
    orgRank: number;
    frozen: boolean;
    docs: CharacterDocs;
    position: { x: number; y: number; z: number; rotY: number };
    online: boolean;
    punishmentsCount: number;
  }>;
  admins: Array<{ id: string; username: string; adminRank: AdminRank; label: string }>;
  reports: Array<{ id: string; reporterName: string; targetName: string; reason: string; description: string; status: string; adminReply?: string }>;
  punishments: Array<{ id: string; targetName: string; type: string; reason: string; adminName: string; active: boolean; createdAt: string }>;
  logs: Array<{ id: string; text: string; adminName: string; timestamp: string }>;
  world: { gameTimeMinutes: number; weather: WeatherType; serverAnnouncement: string | null };
}

interface CityModalsProps {
  modal: ModalType;
  account: AccountPublic;
  character: CharacterData;
  playerPos: { x: number; z: number };
  orgStates: Record<string, OrganizationState>;
  propertyStates: Record<string, PropertyState>;
  businessStates: Record<string, BusinessState>;
  families: FamilyState[];
  events: CityEvent[];
  chatMessages: ChatMessage[];
  adminData: AdminOverviewData | null;
  graphics: GraphicsQuality;
  audioSettings: AudioSettings;
  onClose: () => void;
  onBankAction: (action: string, amount: number, target?: string) => void;
  onShopBuy: (defId: string, qty: number, payment: 'cash' | 'bank') => void;
  onBuyVehicle: (modelId: string, color: string) => void;
  onSellVehicle: (vehicleId: string) => void;
  onTuneVehicle: (vehicleId: string, op: string, value?: string) => void;
  onHireJob: (jobId: string) => void;
  onStartJobMission: (jobId: string) => void;
  onBuyProperty: (propertyId: string) => void;
  onBuyBusiness: (businessId: string) => void;
  onCollectBusiness: (businessId: string) => void;
  onBuyLicense: (kind: 'driver' | 'business') => void;
  onHospitalHeal: () => void;
  onOrgLeave: () => void;
  onOrgSalary: () => void;
  onOrgManage: (payload: Record<string, unknown>) => void;
  onCreateFamily: (name: string, tag: string) => void;
  onClaimQuest: (questId: string) => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onTeleport: (x: number, z: number) => void;
  onSendChat: (channel: ChatChannel, text: string) => void;
  onSendReport: (targetName: string, reason: string, description: string) => void;
  onAdminAction: (payload: Record<string, unknown>) => void;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onChangeAudio: (s: AudioSettings) => void;
  uiSettings: UiSettings;
  onChangeUiSettings: (patch: Partial<UiSettings>) => void;
  onPayFine: (fineId?: string) => void;
  onOpenRadar: () => void;
  onOpenWardrobe: () => void;
}

const CAR_COLORS = ['#a855f7', '#ec4899', '#38bdf8', '#f59e0b', '#e2e8f0', '#1e293b', '#ef4444', '#22c55e'];

export function CityModals(p: CityModalsProps) {
  const [bankAmount, setBankAmount] = useState('500');
  const [bankTarget, setBankTarget] = useState('');
  const [selectedColor, setSelectedColor] = useState(CAR_COLORS[0]);
  const [shopPay, setShopPay] = useState<'cash' | 'bank'>('cash');
  const [propTab, setPropTab] = useState<'home' | 'biz'>('home');
  const [orgTab, setOrgTab] = useState<'orgs' | 'fam'>('orgs');
  const [famName, setFamName] = useState('');
  const [famTag, setFamTag] = useState('');
  const [chatChannel, setChatChannel] = useState<ChatChannel>('ic');
  const [hiddenChannels, setHiddenChannels] = useState<Record<string, boolean>>({});
  const [showHelp, setShowHelp] = useState(false);
  const [chatText, setChatText] = useState('');
  const [repTarget, setRepTarget] = useState('');
  const [repReason, setRepReason] = useState('Нарушение RP');
  const [repDesc, setRepDesc] = useState('');
  const [adminTab, setAdminTab] = useState<'world' | 'players' | 'reports' | 'admins' | 'logs' | 'integrity'>('players');
  const [integrityReport, setIntegrityReport] = useState(() => validateGre4kaWorld());
  const [playerSearch, setPlayerSearch] = useState('');
  const [selectedAdminPlayerId, setSelectedAdminPlayerId] = useState<string | null>(null);
  const [punishReason, setPunishReason] = useState('Нарушение правил RP');
  const [punishMinutes, setPunishMinutes] = useState('30');
  const [reportReplyText, setReportReplyText] = useState('');
  const [announceText, setAnnounceText] = useState('');
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');

  if (!p.modal) return null;

  const titles: Record<Exclude<ModalType, null>, string> = {
    bank: 'Центральный Банк GRE4KA',
    shop: 'Магазин 24/7 «Орбита»',
    dealership: 'Автосалон Car Dealership',
    sto: 'Гараж и автосервис СТО',
    jobs: 'Биржа труда',
    properties: 'Недвижимость и бизнес',
    orgs: 'Организации и семьи',
    docs: 'Документы и лицензии',
    quests: 'Задания и достижения',
    map: 'GPS-карта города',
    chat: 'Городской RP-чат и связь',
    admin: 'Панель администратора',
    settings: 'Настройки игры',
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) p.onClose();
      }}
    >
      <div className="gre4ka-panel w-full max-w-[900px] max-h-[86vh] rounded-3xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div>
            <h2 className="font-display text-xl font-bold text-white">{titles[p.modal]}</h2>
            <p className="text-xs text-white/50 font-mono-num">
              Наличные: {formatMoney(p.character.cash)} · Банк: {formatMoney(p.character.bank)}
            </p>
          </div>
          <button
            type="button"
            onClick={p.onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto gre4ka-scroll p-6">
          {/* BANK */}
          {p.modal === 'bank' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-900/45 to-slate-900/70 border border-emerald-500/25">
                  <div className="text-xs text-emerald-200/70">Счёт · {p.character.bankCardNumber}</div>
                  <div className="font-mono-num text-3xl font-bold text-white mt-1">
                    {formatMoney(p.character.bank)}
                  </div>
                  <div className="text-xs text-white/55 mt-1">
                    Наличные: {formatMoney(p.character.cash)} · Штрафы: {formatMoney(p.character.fines)}
                  </div>
                </div>

                <input
                  type="number"
                  value={bankAmount}
                  onChange={(e) => setBankAmount(e.target.value)}
                  placeholder="Сумма"
                  className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white font-mono-num"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => p.onBankAction('deposit', Number(bankAmount))}
                    className="py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Пополнить
                  </button>
                  <button
                    type="button"
                    onClick={() => p.onBankAction('withdraw', Number(bankAmount))}
                    className="py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Снять
                  </button>
                </div>

                <div className="pt-3 border-t border-white/10 space-y-2.5">
                  <div className="text-xs font-semibold text-white/80">Перевод другому игроку</div>
                  <input
                    value={bankTarget}
                    onChange={(e) => setBankTarget(e.target.value)}
                    placeholder="Имя Фамилия, телефон или карта"
                    className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="button"
                    onClick={() => p.onBankAction('transfer', Number(bankAmount), bankTarget)}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Отправить перевод
                  </button>
                </div>

                {p.character.fines > 0 && (
                  <div className="p-3 rounded-2xl bg-rose-950/35 border border-rose-500/30 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-rose-200 font-semibold">Штрафы ПДД к оплате</span>
                      <span className="font-mono-num font-bold text-white">{formatMoney(p.character.fines)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => p.onPayFine()}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Оплатить все штрафы с карты
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-sm font-semibold text-white mb-2">История операций</div>
                <div className="space-y-2 max-h-[340px] overflow-y-auto gre4ka-scroll pr-1">
                  {p.character.transactions.map((tx) => (
                    <div key={tx.id} className="p-3 rounded-xl bg-white/5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">{tx.description}</div>
                        <div className="text-[10px] text-white/45 font-mono-num">
                          {new Date(tx.timestamp).toLocaleTimeString()}
                        </div>
                      </div>
                      <div
                        className={`font-mono-num text-xs font-semibold shrink-0 ${
                          tx.amount >= 0 ? 'text-emerald-300' : 'text-red-300'
                        }`}
                      >
                        {tx.amount >= 0 ? '+' : ''}
                        {formatMoney(tx.amount)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SHOP */}
          {p.modal === 'shop' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-white/60">Выберите способ оплаты:</span>
                <div className="flex gap-1 p-1 rounded-xl bg-black/35">
                  {(['cash', 'bank'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setShopPay(m)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                        shopPay === m ? 'bg-violet-600 text-white' : 'text-white/60'
                      }`}
                    >
                      {m === 'cash' ? 'Наличные' : 'Карта'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.values(ITEM_CATALOG)
                  .filter((it) => it.price > 0 && it.id !== 'phone_item')
                  .map((it) => (
                    <div key={it.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-semibold text-white">{it.name}</div>
                          <span className="font-mono-num text-xs font-semibold text-emerald-300">
                            {formatMoney(it.price)}
                          </span>
                        </div>
                        <p className="text-[11px] text-white/55 mt-1">{it.description}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => p.onShopBuy(it.id, 1, shopPay)}
                        className="w-full py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                      >
                        Купить
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* DEALERSHIP */}
          {p.modal === 'dealership' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-white/60 mr-1">Цвет кузова:</span>
                {CAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedColor(c)}
                    className={`w-7 h-7 rounded-full cursor-pointer border-2 ${
                      selectedColor === c ? 'border-white scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {VEHICLE_CATALOG.map((v) => (
                  <div key={v.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-pink-300 font-medium">{v.class}</span>
                        <span className="font-mono-num text-sm font-bold text-white">{formatMoney(v.price)}</span>
                      </div>
                      <div className="font-display text-lg font-semibold text-white mt-0.5">{v.name}</div>
                      <div className="text-[11px] text-white/55 font-mono-num mt-1">
                        Макс: {Math.round(v.maxSpeed * 3.6)} км/ч · Бак: {v.fuelCapacity} л
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => p.onBuyVehicle(v.id, selectedColor)}
                      className="w-full py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 hover:from-pink-500 hover:to-violet-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Купить автомобиль
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* GARAGE & STO */}
          {p.modal === 'sto' && (
            <div className="space-y-4">
              {p.character.vehicles.length === 0 ? (
                <div className="text-center py-12 text-sm text-white/55">
                  У вас пока нет личных автомобилей. Посетите автосалон Car Dealership.
                </div>
              ) : (
                p.character.vehicles.map((veh) => {
                  const def = VEHICLE_CATALOG.find((d) => d.id === veh.modelId);
                  return (
                    <div key={veh.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-display text-lg font-semibold text-white">
                            {def?.name || veh.modelId}{' '}
                            <span className="font-mono-num text-xs text-violet-300">{veh.plate}</span>
                          </div>
                          <div className="text-xs text-white/55 font-mono-num">
                            Двигатель ур. {veh.engineLevel}/3 · Топливо {Math.round(veh.fuel)}% · Состояние {Math.round(veh.condition)}%
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => p.onSellVehicle(veh.id)}
                          className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-xs text-red-200 cursor-pointer"
                        >
                          Продать (65%)
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => p.onTuneVehicle(veh.id, 'repair')}
                          className="px-3 py-2 rounded-xl bg-sky-600/80 text-xs font-medium text-white cursor-pointer"
                        >
                          Ремонт ($240)
                        </button>
                        <button
                          type="button"
                          onClick={() => p.onTuneVehicle(veh.id, 'refuel')}
                          className="px-3 py-2 rounded-xl bg-emerald-600/80 text-xs font-medium text-white cursor-pointer"
                        >
                          Заправка ($110)
                        </button>
                        <button
                          type="button"
                          onClick={() => p.onTuneVehicle(veh.id, 'spoiler')}
                          className="px-3 py-2 rounded-xl bg-white/10 text-xs text-white cursor-pointer"
                        >
                          {veh.spoiler ? 'Снять спойлер' : 'Спойлер ($850)'}
                        </button>
                        <button
                          type="button"
                          onClick={() => p.onTuneVehicle(veh.id, 'wheels')}
                          className="px-3 py-2 rounded-xl bg-white/10 text-xs text-white cursor-pointer"
                        >
                          Диски ($600)
                        </button>
                        <button
                          type="button"
                          onClick={() => p.onTuneVehicle(veh.id, 'engine')}
                          className="px-3 py-2 rounded-xl bg-violet-600 text-xs font-medium text-white cursor-pointer"
                        >
                          Двигатель +1
                        </button>
                        {CAR_COLORS.slice(0, 4).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => p.onTuneVehicle(veh.id, 'color', c)}
                            title="Покраска ($350)"
                            className="w-8 h-8 rounded-lg border border-white/25 cursor-pointer"
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                      {veh.parts && (
                        <div className="pt-2 border-t border-white/10 grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[10px]">
                          {([
                            ['engine', 'Двигатель'],
                            ['body', 'Кузов'],
                            ['wheels', 'Колёса'],
                            ['suspension', 'Подвеска'],
                            ['lights', 'Фары'],
                          ] as const).map(([partKey, partLabel]) => {
                            const val = Math.round(veh.parts![partKey]);
                            return (
                              <button
                                key={partKey}
                                type="button"
                                onClick={() => p.onTuneVehicle(veh.id, 'repair_part', partKey)}
                                className="p-2 rounded-lg bg-black/30 hover:bg-sky-500/20 border border-white/10 text-left cursor-pointer"
                              >
                                <div className="text-white/75">{partLabel}</div>
                                <div className={`font-mono-num font-bold ${val < 60 ? 'text-rose-300' : 'text-emerald-300'}`}>
                                  {val}% · чинить
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* JOBS */}
          {p.modal === 'jobs' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {JOB_CATALOG.map((j) => {
                const isCurrent = p.character.currentJob === j.id;
                const prog = p.character.jobProgress[j.id];
                return (
                  <div
                    key={j.id}
                    className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                      isCurrent ? 'bg-violet-950/40 border-violet-400/50' : 'bg-white/5 border-white/10'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-display text-base font-semibold text-white">{j.name}</span>
                        <span className="font-mono-num text-xs font-semibold text-emerald-300">
                          от {formatMoney(j.basePay)}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/50 mt-0.5">
                        {j.difficulty} · от ур. {j.minLevel} {j.needsDriverLicense ? '· нужны права' : ''}
                      </div>
                      <p className="text-xs text-white/65 mt-2">{j.description}</p>
                      {prog && (
                        <div className="text-[11px] text-violet-200/80 mt-2 font-mono-num">
                          Ранг: {j.ranks[prog.level - 1] || prog.level} · Выполнено: {prog.completedShifts} · Заработано: {formatMoney(prog.totalEarned)}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      {!isCurrent ? (
                        <button
                          type="button"
                          onClick={() => p.onHireJob(j.id)}
                          className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                        >
                          Устроиться
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            p.onStartJobMission(j.id);
                            p.onClose();
                          }}
                          className="flex-1 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white cursor-pointer"
                        >
                          Взять заказ (GPS)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* PROPERTIES & BUSINESSES */}
          {p.modal === 'properties' && (
            <div className="space-y-4">
              <div className="flex gap-1 p-1 rounded-xl bg-black/35 w-fit">
                <button
                  type="button"
                  onClick={() => setPropTab('home')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    propTab === 'home' ? 'bg-violet-600 text-white' : 'text-white/60'
                  }`}
                >
                  Жильё и склады
                </button>
                <button
                  type="button"
                  onClick={() => setPropTab('biz')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    propTab === 'biz' ? 'bg-violet-600 text-white' : 'text-white/60'
                  }`}
                >
                  Бизнесы
                </button>
              </div>

              {propTab === 'home' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {PROPERTY_CATALOG.map((pr) => {
                    const st = p.propertyStates[pr.id];
                    const ownedByMe = st?.ownerCharId === p.character.id;
                    return (
                      <div key={pr.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-violet-300">{pr.type} · {pr.district}</span>
                          <span className="font-mono-num text-sm font-bold text-white">{formatMoney(pr.price)}</span>
                        </div>
                        <div className="font-display text-base font-semibold text-white">{pr.name}</div>
                        <p className="text-xs text-white/60">{pr.description}</p>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              p.onSetWaypoint(pr.x, pr.z, pr.name);
                              p.onClose();
                            }}
                            className="px-3 py-2 rounded-xl bg-white/10 text-xs text-white cursor-pointer"
                          >
                            GPS
                          </button>
                          {ownedByMe ? (
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-2 text-xs font-semibold text-emerald-300">Ваше жильё</span>
                              <button
                                type="button"
                                onClick={() => {
                                  p.onClose();
                                  p.onOpenWardrobe();
                                }}
                                className="px-3 py-1.5 rounded-xl bg-fuchsia-600/80 hover:bg-fuchsia-500 text-xs font-semibold text-white cursor-pointer"
                              >
                                Гардероб
                              </button>
                            </div>
                          ) : st?.ownerCharId ? (
                            <span className="px-3 py-2 text-xs text-white/45">Владелец: {st.ownerName}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => p.onBuyProperty(pr.id)}
                              className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                            >
                              Купить
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {BUSINESS_CATALOG.map((biz) => {
                    const st = p.businessStates[biz.id];
                    const ownedByMe = st?.ownerCharId === p.character.id;
                    return (
                      <div key={biz.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-amber-300">{biz.type} · {biz.district}</span>
                          <span className="font-mono-num text-sm font-bold text-white">{formatMoney(biz.price)}</span>
                        </div>
                        <div className="font-display text-base font-semibold text-white">{biz.name}</div>
                        <p className="text-xs text-white/60">{biz.description}</p>
                        {ownedByMe ? (
                          <div className="flex items-center justify-between gap-2 pt-1">
                            <span className="font-mono-num text-xs text-emerald-300">
                              Касса: {formatMoney(st?.cashRegister || 0)}
                            </span>
                            <button
                              type="button"
                              onClick={() => p.onCollectBusiness(biz.id)}
                              className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                            >
                              Забрать выручку
                            </button>
                          </div>
                        ) : st?.ownerCharId ? (
                          <span className="text-xs text-white/45">Владелец: {st.ownerName}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => p.onBuyBusiness(biz.id)}
                            className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white cursor-pointer"
                          >
                            Купить бизнес (нужна лицензия)
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ORGANIZATIONS & FAMILIES */}
          {p.modal === 'orgs' && (
            <div className="space-y-4">
              <div className="flex gap-1 p-1 rounded-xl bg-black/35 w-fit">
                <button
                  type="button"
                  onClick={() => setOrgTab('orgs')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    orgTab === 'orgs' ? 'bg-violet-600 text-white' : 'text-white/60'
                  }`}
                >
                  Гос. и криминальные фракции
                </button>
                <button
                  type="button"
                  onClick={() => setOrgTab('fam')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                    orgTab === 'fam' ? 'bg-violet-600 text-white' : 'text-white/60'
                  }`}
                >
                  Семьи
                </button>
              </div>

              {orgTab === 'orgs' ? (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-violet-950/35 border border-violet-400/30 text-xs text-violet-100">
                    Вступление во фракции возможно исключительно через очное собеседование у NPC отдела кадров в здании организации.
                  </div>
                  {ORGANIZATIONS.map((org) => {
                    const st = p.orgStates[org.id];
                    const isMember = p.character.organizationId === org.id;
                    const isLeader =
                      isMember &&
                      (st?.leaderCharId === p.character.id ||
                        p.character.organizationRank >= Math.max(2, org.ranks.length - 1));
                    return (
                      <div key={org.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="font-display text-base font-semibold" style={{ color: org.color }}>
                              {org.name} ({org.shortName})
                            </div>
                            <div className="text-[11px] text-white/50">
                              {org.type === 'gov' ? 'Государственная' : 'Частная'} · {org.district} · Сотрудников: {st?.members.length || 0} · Склад: {st?.warehouseStock ?? 0}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                p.onSetWaypoint(org.hqX, org.hqZ, org.shortName);
                                p.onClose();
                              }}
                              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer"
                            >
                              GPS к собеседованию
                            </button>
                            {isMember && (
                              <>
                                <button
                                  type="button"
                                  onClick={p.onOrgSalary}
                                  className="px-3 py-2 rounded-xl bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                                >
                                  Жалование
                                </button>
                                <button
                                  type="button"
                                  onClick={p.onOrgLeave}
                                  className="px-3 py-2 rounded-xl bg-red-500/20 text-xs text-red-200 cursor-pointer"
                                >
                                  Уволиться
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-white/65">{org.description}</p>
                        <div className="text-[11px] text-white/45">
                          Ранги ({org.ranks.length}): {org.ranks.map((r) => r.title).join(' → ')}
                        </div>
                        {isMember && st && (
                          <div className="pt-2.5 border-t border-white/10 space-y-2.5">
                            <div className="flex flex-wrap gap-2">
                              {org.tasks.map((t) => (
                                <button
                                  key={t.id}
                                  type="button"
                                  onClick={() => p.onOrgManage({ action: 'task_complete', taskId: t.id })}
                                  className="px-3 py-1.5 rounded-lg bg-violet-600/35 hover:bg-violet-600/55 border border-violet-400/30 text-[11px] text-white cursor-pointer"
                                >
                                  Задание: {t.title} (+${t.reward})
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => p.onOrgManage({ action: 'warehouse_take' })}
                                className="px-3 py-1.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 text-[11px] text-sky-200 cursor-pointer"
                              >
                                Взять аптечку со склада (-5)
                              </button>
                              {['dps', 'police', 'mvd', 'pps'].includes(org.id) && p.character.organizationRank >= 2 && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => p.onOrgManage({ action: 'take_camera' })}
                                    className="px-3 py-1.5 rounded-lg bg-amber-600/35 hover:bg-amber-600/55 text-[11px] text-amber-200 cursor-pointer"
                                  >
                                    Взять камеру скорости
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      p.onClose();
                                      p.onOpenRadar();
                                    }}
                                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-[11px] font-semibold text-white cursor-pointer"
                                  >
                                    Панель радаров ДПС
                                  </button>
                                </>
                              )}
                            </div>
                            <div className="space-y-1">
                              <div className="text-[11px] font-semibold text-white/75">Состав ({st.members.length}):</div>
                              {st.members.map((m) => (
                                <div key={m.charId} className="p-2 rounded-lg bg-black/25 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                  <span className="text-white">
                                    {m.name} — {org.ranks.find((r) => r.level === m.rank)?.title || `Ранг ${m.rank}`}
                                  </span>
                                  {isLeader && (
                                    <div className="flex gap-1">
                                      <button
                                        type="button"
                                        onClick={() => p.onOrgManage({ action: 'promote', targetCharId: m.charId })}
                                        className="px-2 py-0.5 rounded bg-emerald-600/40 text-emerald-200 cursor-pointer"
                                      >
                                        +Ранг
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => p.onOrgManage({ action: 'demote', targetCharId: m.charId })}
                                        className="px-2 py-0.5 rounded bg-amber-600/40 text-amber-200 cursor-pointer"
                                      >
                                        -Ранг
                                      </button>
                                      {m.charId !== p.character.id && (
                                        <button
                                          type="button"
                                          onClick={() => p.onOrgManage({ action: 'kick', targetCharId: m.charId })}
                                          className="px-2 py-0.5 rounded bg-red-600/40 text-red-200 cursor-pointer"
                                        >
                                          Уволить
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5">
                    <div className="text-sm font-semibold text-white">Создать новую семью ($3,000)</div>
                    <div className="flex flex-wrap gap-2">
                      <input
                        value={famName}
                        onChange={(e) => setFamName(e.target.value)}
                        placeholder="Название семьи"
                        className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                      />
                      <input
                        value={famTag}
                        onChange={(e) => setFamTag(e.target.value)}
                        placeholder="ТЕГ"
                        maxLength={5}
                        className="w-24 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white uppercase"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          p.onCreateFamily(famName, famTag);
                          setFamName('');
                          setFamTag('');
                        }}
                        className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-semibold text-white cursor-pointer"
                      >
                        Создать
                      </button>
                    </div>
                  </div>
                  {p.families.length === 0 ? (
                    <p className="text-xs text-white/50">Пока нет зарегистрированных семей. Станьте первой!</p>
                  ) : (
                    p.families.map((f) => (
                      <div key={f.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-white">[{f.tag}] {f.name}</div>
                          <div className="text-xs text-white/55">Участников: {f.members.length} · Бюджет: {formatMoney(f.budget)}</div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}

          {/* DOCUMENTS (Read-only cards pointing to official NPCs when missing) */}
          {p.modal === 'docs' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-1.5">
                  <div className="text-xs text-violet-300">Паспорт гражданина USG</div>
                  <div className="font-display text-xl font-bold text-white">
                    {p.character.firstName} {p.character.lastName}
                  </div>
                  {p.character.docs.hasPassport ? (
                    <>
                      <div className="font-mono-num text-xs text-white/80">№ {p.character.docs.passportId}</div>
                      <div className="text-xs text-white/55">
                        ДР: {p.character.docs.birthDate || '—'} · Гражданство: USG — United States of Gre4ka
                      </div>
                      <div className="text-xs text-emerald-300">
                        Выдан: {p.character.docs.passportIssuedAt} · {p.character.docs.passportStatus}
                      </div>
                    </>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <div className="text-xs text-white/55">Гражданство: USG — United States of Gre4ka</div>
                      <div className="text-xs text-amber-300">Паспорт не оформлен. Посетите Правительство.</div>
                      <button
                        type="button"
                        onClick={() => { p.onSetWaypoint(-82, 36, 'Правительство'); p.onClose(); }}
                        className="px-3 py-1.5 rounded-lg bg-violet-600 text-xs font-semibold text-white cursor-pointer"
                      >
                        Маршрут в Правительство
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="text-xs text-sky-300">Водительское удостоверение</div>
                  <div className="text-sm font-semibold text-white">
                    {p.character.docs.driverLicense ? `Активно до ${p.character.docs.driverLicenseExp}` : 'Не оформлено'}
                  </div>
                  {!p.character.docs.driverLicense && (
                    <button
                      type="button"
                      onClick={() => { p.onSetWaypoint(68, 24, 'Автошкола'); p.onClose(); }}
                      className="px-3 py-1.5 rounded-lg bg-sky-600 text-xs font-semibold text-white cursor-pointer"
                    >
                      Маршрут в Автошколу
                    </button>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="text-xs text-emerald-300">Медицинская карта</div>
                  <div className="text-sm font-semibold text-white">{p.character.docs.medicalStatus}</div>
                  {!p.character.docs.medicalCard && (
                    <button
                      type="button"
                      onClick={() => { p.onSetWaypoint(-112, 20, 'Больница'); p.onClose(); }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-xs font-semibold text-white cursor-pointer"
                    >
                      Маршрут в Больницу
                    </button>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <div className="text-xs text-amber-300">Служебное удостоверение и лицензии</div>
                  <div className="text-xs text-white/80">
                    Фракция: {p.character.docs.workBadge || 'Не состоит'}
                    {p.character.docs.workBadgeId ? ` (${p.character.docs.workBadgeId})` : ''}
                  </div>
                  <div className="text-xs text-white/80">
                    Бизнес-лицензия: {p.character.docs.businessLicense ? 'Активна' : 'Нет (оформляется в Правительстве)'}
                  </div>
                  <div className="text-xs text-white/80">
                    Телефон G-Phone: {p.character.docs.hasPhone ? p.character.phoneNumber : 'Нет (купить в G-Store)'}
                  </div>
                  {!p.character.docs.hasPhone && (
                    <button
                      type="button"
                      onClick={() => { p.onSetWaypoint(14, -12, 'G-Store'); p.onClose(); }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 text-xs font-semibold text-white cursor-pointer"
                    >
                      Маршрут в G-Store
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* QUESTS & ACHIEVEMENTS */}
          {p.modal === 'quests' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-display text-base font-semibold text-white">Активные задания</h3>
                {QUEST_CATALOG.map((q) => {
                  const qp = p.character.quests.find((x) => x.questId === q.id);
                  const pct = qp ? Math.min(100, Math.round((qp.progress / qp.goal) * 100)) : 0;
                  return (
                    <div key={q.id} className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-xs text-violet-300">{q.category}</div>
                        <div className="text-sm font-semibold text-white">{q.title}</div>
                        <p className="text-xs text-white/60 mt-0.5">{q.description}</p>
                        <div className="mt-2 h-1.5 w-full max-w-xs rounded-full bg-white/10 overflow-hidden">
                          <div className="h-full bg-violet-500" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono-num text-xs text-emerald-300">
                          {formatMoney(q.rewardCash)} · +{q.rewardXp} XP
                        </div>
                        {qp?.claimed ? (
                          <span className="text-xs text-white/40">Получено</span>
                        ) : qp?.completed ? (
                          <button
                            type="button"
                            onClick={() => p.onClaimQuest(q.id)}
                            className="mt-1 px-4 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
                          >
                            Забрать
                          </button>
                        ) : (
                          <span className="font-mono-num text-xs text-white/55">
                            {qp?.progress || 0}/{q.goal}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div>
                <h3 className="font-display text-base font-semibold text-white mb-3">Достижения</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ACHIEVEMENTS.map((a) => {
                    const done = p.character.achievements.includes(a.id);
                    return (
                      <div
                        key={a.id}
                        className={`p-3 rounded-xl border ${
                          done ? 'bg-violet-950/35 border-violet-400/40' : 'bg-white/[0.02] border-white/10 opacity-55'
                        }`}
                      >
                        <div className="text-xs font-semibold text-white">{a.title}</div>
                        <div className="text-[11px] text-white/55">{a.description}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* FULL GPS MAP */}
          {p.modal === 'map' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_250px] gap-4">
              <div className="rounded-2xl bg-[#272633] border border-white/15 overflow-hidden aspect-square max-h-[520px] relative">
                <svg viewBox={`-${WORLD_HALF_SIZE} -${WORLD_HALF_SIZE} ${WORLD_HALF_SIZE * 2} ${WORLD_HALF_SIZE * 2}`} className="w-full h-full">
                  <rect x={-WORLD_HALF_SIZE} y={-WORLD_HALF_SIZE} width={WORLD_HALF_SIZE * 2} height={WORLD_HALF_SIZE * 2} fill="#343340" />
                  {DISTRICTS.map((d) => (
                    <g key={d.id}>
                      <rect
                        x={d.minX}
                        y={d.minZ}
                        width={d.maxX - d.minX}
                        height={d.maxZ - d.minZ}
                        fill={d.color}
                        fillOpacity="0.12"
                        stroke={d.color}
                        strokeOpacity="0.4"
                        strokeWidth="1.2"
                      />
                      <text
                        x={(d.minX + d.maxX) / 2}
                        y={(d.minZ + d.maxZ) / 2}
                        fill="rgba(255,255,255,0.5)"
                        fontSize="9"
                        textAnchor="middle"
                      >
                        {d.name}
                      </text>
                    </g>
                  ))}
                  {[-120, -60, 0, 60, 120].map((rc) => (
                    <g key={rc}>
                      <line x1={rc} y1={-160} x2={rc} y2={160} stroke="#504e5e" strokeWidth="6" />
                      <line x1={-160} y1={rc} x2={160} y2={rc} stroke="#504e5e" strokeWidth="6" />
                    </g>
                  ))}
                  {POINTS_OF_INTEREST.map((poi) => (
                    <g
                      key={poi.id}
                      className="cursor-pointer"
                      onClick={() => {
                        p.onSetWaypoint(poi.x, poi.z, poi.shortLabel);
                        p.onClose();
                      }}
                    >
                      <circle cx={poi.x} cy={poi.z} r={5.5} fill={poi.color} stroke="#14131c" strokeWidth="1.5" />
                    </g>
                  ))}
                  <circle cx={p.playerPos.x} cy={p.playerPos.z} r={6} fill="#22a8ff" stroke="#ffffff" strokeWidth="2" />
                </svg>
              </div>
              <div className="space-y-1.5 max-h-[520px] overflow-y-auto gre4ka-scroll pr-1">
                <div className="text-xs text-white/55 mb-2">Нажмите на локацию для GPS-маршрута или быстрого перехода:</div>
                {POINTS_OF_INTEREST.map((poi) => (
                  <div key={poi.id} className="p-2 rounded-xl bg-white/5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{poi.shortLabel}</div>
                      <div className="text-[10px] text-white/45 truncate">{poi.district}</div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          p.onSetWaypoint(poi.x, poi.z, poi.shortLabel);
                          p.onClose();
                        }}
                        className="p-1.5 rounded-lg bg-emerald-600/30 text-emerald-200 cursor-pointer"
                        title="Маршрут"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          p.onTeleport(poi.x, poi.z + 3.2);
                          p.onSetWaypoint(poi.x, poi.z, poi.shortLabel);
                          p.onClose();
                        }}
                        className="px-2 py-1 rounded-lg bg-violet-600/60 hover:bg-violet-500 text-[10px] font-semibold text-white cursor-pointer"
                      >
                        К точке
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* CHAT & REPORTS (8 channels + filters + /help) */}
          {p.modal === 'chat' && (
            <div className="grid grid-cols-1 md:grid-cols-[1fr_250px] gap-4">
              <div className="flex flex-col h-[460px]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex flex-wrap gap-1">
                    {(['ic', 'ooc', 'local', 'org', 'ads', 'admin'] as ChatChannel[]).map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setChatChannel(ch)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold uppercase cursor-pointer ${
                          chatChannel === ch ? 'bg-violet-600 text-white' : 'bg-white/10 text-white/60'
                        }`}
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowHelp((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 text-[11px] text-sky-300 cursor-pointer"
                  >
                    /help
                  </button>
                </div>

                {/* Channel visibility filters */}
                <div className="flex flex-wrap gap-1 mb-2 text-[10px]">
                  {(['ic', 'ooc', 'local', 'org', 'admin', 'ads', 'system', 'pm'] as ChatChannel[]).map((ch) => {
                    const hidden = Boolean(hiddenChannels[ch]);
                    return (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => setHiddenChannels((prev) => ({ ...prev, [ch]: !prev[ch] }))}
                        className={`px-2 py-0.5 rounded cursor-pointer border ${
                          hidden ? 'opacity-35 border-white/10 text-white/50' : 'border-white/20 text-white/80 bg-white/5'
                        }`}
                      >
                        {hidden ? `× ${ch}` : `✓ ${ch}`}
                      </button>
                    );
                  })}
                </div>

                {showHelp && (
                  <div className="mb-2 p-2.5 rounded-xl bg-sky-950/45 border border-sky-400/30 text-[11px] text-sky-100 leading-relaxed">
                    RP: /me, /do, /try, /b, /ooc, /w, /s, /pm &lt;имя&gt; &lt;текст&gt;, /reply &lt;текст&gt;, /report &lt;цель&gt; &lt;причина&gt;. Админ: /admin, /admins, /reports, /goto, /gethere, /kick, /ban, /unban, /warn, /mute, /unmute, /freeze, /unfreeze, /setrank, /setfaction, /setmoney, /setlevel, /spec, /logs.
                  </div>
                )}

                <div className="flex-1 rounded-2xl bg-black/35 border border-white/10 p-3 overflow-y-auto gre4ka-scroll space-y-2">
                  {p.chatMessages
                    .filter((m) => !hiddenChannels[m.channel])
                    .map((m) => {
                      const chColor: Record<string, string> = {
                        ic: 'text-violet-300',
                        ooc: 'text-slate-300',
                        local: 'text-emerald-300',
                        org: 'text-cyan-300',
                        admin: 'text-red-300',
                        ads: 'text-amber-300',
                        system: 'text-sky-300',
                        pm: 'text-pink-300',
                      };
                      return (
                        <div key={m.id} className="text-xs leading-relaxed">
                          <span className="text-white/30 font-mono-num mr-1">
                            {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <span className={`font-mono-num font-semibold mr-1.5 uppercase text-[10px] ${chColor[m.channel] || 'text-white/60'}`}>
                            [{m.channel}]
                          </span>
                          <span className="font-semibold text-white mr-1.5">{m.senderName}:</span>
                          <span
                            className={
                              m.rpType === 'me'
                                ? 'italic text-fuchsia-300'
                                : m.rpType === 'do'
                                  ? 'text-sky-300'
                                  : m.rpType === 'try'
                                    ? 'text-amber-300'
                                    : m.rpType === 'b'
                                      ? 'text-white/60'
                                      : 'text-white/90'
                            }
                          >
                            {m.text}
                          </span>
                        </div>
                      );
                    })}
                </div>
                <form
                  className="mt-2.5 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatText.trim()) return;
                    p.onSendChat(chatChannel, chatText);
                    setChatText('');
                  }}
                >
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Сообщение или /me, /do, /try, /b, /w, /s, /pm, /admin..."
                    className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2.5 h-fit">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span>Репорт администрации</span>
                </div>
                <input
                  value={repTarget}
                  onChange={(e) => setRepTarget(e.target.value)}
                  placeholder="Ник нарушителя"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                />
                <input
                  value={repReason}
                  onChange={(e) => setRepReason(e.target.value)}
                  placeholder="Причина"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                />
                <textarea
                  value={repDesc}
                  onChange={(e) => setRepDesc(e.target.value)}
                  rows={4}
                  placeholder="Описание ситуации"
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white resize-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    p.onSendReport(repTarget, repReason, repDesc);
                    setRepTarget('');
                    setRepDesc('');
                  }}
                  className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Отправить жалобу
                </button>
              </div>
            </div>
          )}

          {/* 9-TIER ADMIN PANEL */}
          {p.modal === 'admin' && (
            <div className="space-y-4">
              {!p.adminData ? (
                <div className="py-10 text-center text-sm text-white/60">
                  Доступ открыт только персоналу (ваш ранг: {ADMIN_RANK_LABELS[p.account.adminRank]}).
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-amber-300 font-semibold">
                      Уровень {p.adminData.rankLevel}/9 · {p.adminData.rankLabel}
                    </span>
                    <span className="text-white/50">Аккаунт: {p.account.username}</span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-white/5">
                      <div className="text-[10px] text-white/50">Онлайн</div>
                      <div className="font-mono-num text-xl font-bold text-white">{p.adminData.stats.online}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5">
                      <div className="text-[10px] text-white/50">Персонажей</div>
                      <div className="font-mono-num text-xl font-bold text-white">{p.adminData.stats.characters}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5">
                      <div className="text-[10px] text-white/50">Открытых репортов</div>
                      <div className="font-mono-num text-xl font-bold text-amber-300">{p.adminData.stats.reportsOpen}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5">
                      <div className="text-[10px] text-white/50">Экономика</div>
                      <div className="font-mono-num text-lg font-bold text-emerald-300">
                        {formatMoney(p.adminData.stats.totalMoney)}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-black/35 w-fit">
                    {([
                      ['players', 'Игроки'],
                      ['reports', 'Репорты'],
                      ['world', 'Мир'],
                      ['integrity', 'Целостность'],
                      ['admins', 'Админы'],
                      ['logs', 'Логи'],
                    ] as const).map(([t, label]) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setAdminTab(t)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          adminTab === t ? 'bg-violet-600 text-white' : 'text-white/60'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {adminTab === 'world' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-white/5 space-y-2.5">
                        <div className="text-xs font-semibold text-white">Погода и время</div>
                        <div className="flex flex-wrap gap-2">
                          {([['clear', 'Ясно'], ['cloudy', 'Облачно'], ['rain', 'Дождь'], ['fog', 'Туман']] as const).map(([w, lbl]) => (
                            <button
                              key={w}
                              type="button"
                              onClick={() => p.onAdminAction({ action: 'weather', weather: w })}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-violet-600 text-xs text-white cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {[['Утро 08:00', 480], ['День 13:30', 810], ['Закат 18:55', 1135], ['Ночь 23:15', 1395]].map(([lbl, mins]) => (
                            <button
                              key={lbl as string}
                              type="button"
                              onClick={() => p.onAdminAction({ action: 'time', minutes: mins })}
                              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-amber-600 text-xs text-white cursor-pointer"
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-white/5 space-y-2">
                        <div className="text-xs font-semibold text-white">Объявление на сервер</div>
                        <div className="flex gap-2">
                          <input
                            value={announceText}
                            onChange={(e) => setAnnounceText(e.target.value)}
                            placeholder="Текст сообщения..."
                            className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              p.onAdminAction({ action: 'announce', text: announceText });
                              setAnnounceText('');
                            }}
                            className="px-4 py-2 rounded-xl bg-violet-600 text-xs font-semibold text-white cursor-pointer"
                          >
                            Отправить
                          </button>
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-white/5 space-y-2">
                        <div className="text-xs font-semibold text-white">Создать событие</div>
                        <input value={evtTitle} onChange={(e) => setEvtTitle(e.target.value)} placeholder="Название" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white" />
                        <input value={evtDesc} onChange={(e) => setEvtDesc(e.target.value)} placeholder="Описание" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white" />
                        <button
                          type="button"
                          onClick={() => {
                            p.onAdminAction({ action: 'event_create', title: evtTitle, description: evtDesc });
                            setEvtTitle('');
                            setEvtDesc('');
                          }}
                          className="px-4 py-2 rounded-xl bg-fuchsia-600 text-xs font-semibold text-white cursor-pointer"
                        >
                          Опубликовать
                        </button>
                      </div>
                    </div>
                  )}

                  {adminTab === 'players' && (
                    <div className="space-y-3">
                      <input
                        value={playerSearch}
                        onChange={(e) => setPlayerSearch(e.target.value)}
                        placeholder="Поиск по имени, аккаунту или ID..."
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                      />
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <input value={punishReason} onChange={(e) => setPunishReason(e.target.value)} placeholder="Причина наказания" className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/15 text-white" />
                        <input value={punishMinutes} onChange={(e) => setPunishMinutes(e.target.value)} type="number" placeholder="Минуты (mute/ban)" className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/15 text-white font-mono-num" />
                      </div>
                      <div className="space-y-2 max-h-[300px] overflow-y-auto gre4ka-scroll">
                        {p.adminData.players
                          .filter((pl) => {
                            const q = playerSearch.trim().toLowerCase();
                            return !q || pl.name.toLowerCase().includes(q) || pl.username.toLowerCase().includes(q) || pl.id.toLowerCase().includes(q);
                          })
                          .map((pl) => {
                            const expanded = selectedAdminPlayerId === pl.id;
                            return (
                              <div key={pl.id} className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <div className="font-semibold text-white">
                                      {pl.online ? '🟢 ' : '⚪ '}
                                      {pl.name} · ур. {pl.level} {pl.frozen ? '[FREEZE]' : ''}
                                    </div>
                                    <div className="text-white/50 font-mono-num">
                                      Банк {formatMoney(pl.bank)} · Нал {formatMoney(pl.cash)} · Фракция: {pl.org || 'нет'} · Паспорт: {pl.docs?.passportId || 'нет'}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedAdminPlayerId(expanded ? null : pl.id)}
                                    className="px-2.5 py-1 rounded bg-white/10 text-white cursor-pointer"
                                  >
                                    {expanded ? 'Скрыть' : 'Действия'}
                                  </button>
                                </div>
                                {expanded && (
                                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'teleport_to', targetCharId: pl.id })} className="px-2 py-1 rounded bg-sky-600/35 text-sky-200 cursor-pointer">/goto</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'get_here', targetCharId: pl.id })} className="px-2 py-1 rounded bg-sky-600/35 text-sky-200 cursor-pointer">/gethere</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: pl.frozen ? 'unfreeze' : 'freeze', targetCharId: pl.id })} className="px-2 py-1 rounded bg-cyan-600/35 text-cyan-200 cursor-pointer">{pl.frozen ? 'Unfreeze' : 'Freeze'}</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'punish', targetCharId: pl.id, punishType: 'warn', reason: punishReason })} className="px-2 py-1 rounded bg-amber-600/35 text-amber-200 cursor-pointer">Warn</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'punish', targetCharId: pl.id, punishType: 'mute', reason: punishReason, durationMinutes: Number(punishMinutes) })} className="px-2 py-1 rounded bg-amber-600/35 text-amber-200 cursor-pointer">Mute</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'unmute', targetCharId: pl.id })} className="px-2 py-1 rounded bg-emerald-600/35 text-emerald-200 cursor-pointer">Unmute</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'punish', targetCharId: pl.id, punishType: 'kick', reason: punishReason })} className="px-2 py-1 rounded bg-orange-600/35 text-orange-200 cursor-pointer">Kick</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'punish', targetCharId: pl.id, punishType: 'temp_ban', reason: punishReason, durationMinutes: Number(punishMinutes) })} className="px-2 py-1 rounded bg-red-600/40 text-red-200 cursor-pointer">Temp Ban</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'punish', targetCharId: pl.id, punishType: 'perm_ban', reason: punishReason })} className="px-2 py-1 rounded bg-red-700/50 text-red-100 cursor-pointer">Perm Ban</button>
                                    <button type="button" onClick={() => p.onAdminAction({ action: 'unban', targetCharId: pl.id })} className="px-2 py-1 rounded bg-emerald-600/35 text-emerald-200 cursor-pointer">Unban</button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}

                  {adminTab === 'reports' && (
                    <div className="space-y-2.5">
                      <input
                        value={reportReplyText}
                        onChange={(e) => setReportReplyText(e.target.value)}
                        placeholder="Текст ответа игроку на репорт..."
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                      />
                      {p.adminData.reports.length === 0 ? (
                        <p className="text-xs text-white/50">Жалоб нет.</p>
                      ) : (
                        p.adminData.reports.map((r) => (
                          <div key={r.id} className="p-3 rounded-xl bg-white/5 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <span className="font-semibold text-white">{r.reporterName} → {r.targetName}</span>
                              <span className="text-amber-300">{r.status}</span>
                            </div>
                            <p className="text-white/70">{r.reason}: {r.description}</p>
                            {r.adminReply && <p className="text-emerald-300">Ответ: {r.adminReply}</p>}
                            <div className="flex gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => p.onAdminAction({ action: 'report_status', reportId: r.id, status: 'resolved', reply: reportReplyText })}
                                className="px-3 py-1 rounded bg-emerald-600 text-white cursor-pointer"
                              >
                                Решить и ответить
                              </button>
                              <button
                                type="button"
                                onClick={() => p.onAdminAction({ action: 'report_status', reportId: r.id, status: 'rejected', reply: reportReplyText })}
                                className="px-3 py-1 rounded bg-red-600/70 text-white cursor-pointer"
                              >
                                Отклонить
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {adminTab === 'admins' && (
                    <div className="space-y-2 text-xs">
                      {p.adminData.admins.map((a) => (
                        <div key={a.id} className="p-3 rounded-xl bg-white/5 flex items-center justify-between">
                          <span className="font-semibold text-white">{a.username}</span>
                          <span className="text-amber-300">{a.label}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {adminTab === 'integrity' && (
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`font-semibold ${integrityReport.summary.passed ? 'text-emerald-300' : 'text-red-300'}`}>
                          {integrityReport.summary.passed
                            ? 'Проверка пройдена: ошибок нет'
                            : `Обнаружено ошибок: ${integrityReport.summary.errors}`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIntegrityReport(validateGre4kaWorld())}
                          className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold cursor-pointer"
                        >
                          Перепроверить мир
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono-num">
                        <div className="p-2.5 rounded-xl bg-white/5">
                          <div className="text-[10px] text-white/50">Здания / Интерьеры</div>
                          <div className="text-sm font-bold text-white">
                            {integrityReport.summary.interiorsComplete} / {integrityReport.summary.buildingsTotal}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5">
                          <div className="text-[10px] text-white/50">NPC внутри зданий</div>
                          <div className="text-sm font-bold text-white">
                            {integrityReport.summary.npcsAnchored} / {integrityReport.summary.npcsTotal}
                          </div>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5">
                          <div className="text-[10px] text-white/50">Коллайдеры (улица / инт.)</div>
                          <div className="text-sm font-bold text-white">
                            {integrityReport.summary.collidersExterior} / {integrityReport.summary.collidersInterior}
                          </div>
                        </div>
                      </div>
                      {integrityReport.issues.length === 0 ? (
                        <div className="p-4 rounded-xl bg-emerald-950/35 border border-emerald-500/30 text-emerald-200">
                          Все {integrityReport.summary.buildingsTotal} зданий имеют полные многокомнатные интерьеры, все {integrityReport.summary.npcsTotal} NPC привязаны внутри помещений без пересечений.
                        </div>
                      ) : (
                        <div className="space-y-1.5 max-h-[260px] overflow-y-auto gre4ka-scroll">
                          {integrityReport.issues.map((it, idx) => (
                            <div
                              key={`${it.objectId}_${idx}`}
                              className={`p-2.5 rounded-xl border ${
                                it.severity === 'error'
                                  ? 'bg-red-950/35 border-red-500/35 text-red-100'
                                  : 'bg-amber-950/35 border-amber-500/35 text-amber-100'
                              }`}
                            >
                              <div className="font-semibold flex items-center justify-between gap-2">
                                <span>[{it.code}] {it.objectId}</span>
                                <span className="font-mono-num text-[10px] opacity-80">{it.buildingName} · {it.coords}</span>
                              </div>
                              <div className="text-[11px] opacity-85 mt-0.5">{it.message}</div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {adminTab === 'logs' && (
                    <div className="space-y-1.5 text-xs font-mono-num max-h-[300px] overflow-y-auto gre4ka-scroll">
                      {p.adminData.logs.map((l) => (
                        <div key={l.id} className="p-2 rounded bg-white/5 text-white/75">
                          [{new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}] {l.adminName}: {l.text}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* SETTINGS */}
          {p.modal === 'settings' && (
            <div className="space-y-6">
              <div>
                <div className="text-sm font-semibold text-white mb-2">Профиль графики</div>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    ['low', 'LOW', 'Минимум эффектов, малая дальность'],
                    ['medium', 'MEDIUM', 'Сбалансированное качество'],
                    ['high', 'HIGH', 'Максимальная дальность и тени'],
                  ] as const).map(([key, label, desc]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => p.onChangeGraphics(key)}
                      className={`p-3 rounded-2xl border text-left cursor-pointer ${
                        p.graphics === key
                          ? 'bg-violet-950/50 border-violet-400'
                          : 'bg-white/5 border-white/10'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{label}</div>
                      <div className="text-[11px] text-white/55 mt-0.5">{desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Volume2 className="w-4 h-4 text-violet-300" />
                  <span>Звуковые каналы</span>
                </div>
                {([
                  ['master', 'Общая громкость'],
                  ['music', 'Музыка города'],
                  ['sfx', 'Эффекты и авто'],
                  ['ambient', 'Окружение'],
                ] as const).map(([key, label]) => (
                  <label key={key} className="block space-y-1">
                    <div className="flex justify-between text-xs text-white/70">
                      <span>{label}</span>
                      <span className="font-mono-num">{Math.round(p.audioSettings[key] * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={p.audioSettings[key]}
                      onChange={(e) =>
                        p.onChangeAudio({ ...p.audioSettings, [key]: Number(e.target.value) })
                      }
                      className="w-full accent-violet-500"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-3 pt-2 border-t border-white/10">
                <div className="text-sm font-semibold text-white">Управление и камера</div>
                <label className="block space-y-1">
                  <div className="flex justify-between text-xs text-white/70">
                    <span>Чувствительность мыши (Pointer Lock)</span>
                    <span className="font-mono-num">{p.uiSettings.cameraSensitivity.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min={0.3}
                    max={2.5}
                    step={0.05}
                    value={p.uiSettings.cameraSensitivity}
                    onChange={(e) => p.onChangeUiSettings({ cameraSensitivity: Number(e.target.value) })}
                    className="w-full accent-violet-500"
                  />
                </label>
                <div className="text-[11px] text-white/50">
                  Клик по игровому экрану захватывает курсор для свободного обзора мышью. Esc — освободить курсор.
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
