import { useState } from 'react';
import {
  Briefcase,
  Building2,
  Calendar,
  Car,
  ChevronLeft,
  Globe,
  Landmark,
  MapPin,
  Megaphone,
  MessageSquare,
  Newspaper,
  Phone,
  Receipt,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import {
  CharacterData,
  CityEvent,
  ClassifiedAd,
  GraphicsQuality,
  NewsItem,
} from '../shared/types';
import {
  JOB_CATALOG,
  ORGANIZATIONS,
  POINTS_OF_INTEREST,
  PROPERTY_CATALOG,
  VEHICLE_CATALOG,
  formatGameTime,
  formatMoney,
} from '../shared/worldData';

interface SmartphoneProps {
  character: CharacterData;
  gameTimeMinutes: number;
  ads: ClassifiedAd[];
  news: NewsItem[];
  events: CityEvent[];
  graphics: GraphicsQuality;
  onChangeGraphics: (q: GraphicsQuality) => void;
  onClose: () => void;
  onSetWaypoint: (x: number, z: number, label: string) => void;
  onCreateAd: (payload: { title: string; body: string; category: string; price?: number }) => void;
  onBankAction: (action: string, amount: number, target?: string) => void;
  onCallPhone: (target: string) => void;
  onSendSms: (target: string, text: string) => void;
  onOpenModal: (modal: string) => void;
  onPayFine?: (fineId?: string) => void;
}

type AppId =
  | 'home'
  | 'contacts'
  | 'calls'
  | 'messages'
  | 'gps'
  | 'bank'
  | 'jobs'
  | 'ads'
  | 'internet'
  | 'property'
  | 'transport'
  | 'taxi'
  | 'settings'
  | 'gov'
  | 'orgs'
  | 'news'
  | 'calendar'
  | 'fines';

export function Smartphone({
  character,
  gameTimeMinutes,
  ads,
  news,
  events,
  graphics,
  onChangeGraphics,
  onClose,
  onSetWaypoint,
  onCreateAd,
  onBankAction,
  onCallPhone,
  onSendSms,
  onOpenModal,
  onPayFine,
}: SmartphoneProps) {
  const [app, setApp] = useState<AppId>('home');
  const [adTitle, setAdTitle] = useState('');
  const [adBody, setAdBody] = useState('');
  const [adPrice, setAdPrice] = useState('');
  const [txTarget, setTxTarget] = useState('');
  const [txAmount, setTxAmount] = useState('250');
  const [dialTarget, setDialTarget] = useState('');
  const [smsTarget, setSmsTarget] = useState('');
  const [smsText, setSmsText] = useState('');

  const apps: Array<{ id: AppId; name: string; color: string; icon: React.ReactNode }> = [
    { id: 'contacts', name: 'Контакты', color: '#38bdf8', icon: <Users className="w-5 h-5" /> },
    { id: 'calls', name: 'Звонки', color: '#22c55e', icon: <Phone className="w-5 h-5" /> },
    { id: 'messages', name: 'Сообщения', color: '#10b981', icon: <MessageSquare className="w-5 h-5" /> },
    { id: 'gps', name: 'GPS', color: '#a855f7', icon: <MapPin className="w-5 h-5" /> },
    { id: 'bank', name: 'Банк', color: '#16a34a', icon: <Landmark className="w-5 h-5" /> },
    { id: 'jobs', name: 'Работа', color: '#f59e0b', icon: <Briefcase className="w-5 h-5" /> },
    { id: 'ads', name: 'Объявл.', color: '#ec4899', icon: <Megaphone className="w-5 h-5" /> },
    { id: 'internet', name: 'Интернет', color: '#0ea5e9', icon: <Globe className="w-5 h-5" /> },
    { id: 'property', name: 'Жильё', color: '#8b5cf6', icon: <Building2 className="w-5 h-5" /> },
    { id: 'transport', name: 'Авто', color: '#f43f5e', icon: <Car className="w-5 h-5" /> },
    { id: 'taxi', name: 'Такси', color: '#eab308', icon: <Car className="w-5 h-5" /> },
    { id: 'settings', name: 'Настройки', color: '#64748b', icon: <Settings className="w-5 h-5" /> },
    { id: 'gov', name: 'Госуслуги', color: '#6366f1', icon: <Shield className="w-5 h-5" /> },
    { id: 'orgs', name: 'Фракции', color: '#14b8a6', icon: <Users className="w-5 h-5" /> },
    { id: 'news', name: 'Новости', color: '#fb923c', icon: <Newspaper className="w-5 h-5" /> },
    { id: 'calendar', name: 'События', color: '#d946ef', icon: <Calendar className="w-5 h-5" /> },
    { id: 'fines', name: 'Штрафы', color: '#ef4444', icon: <Receipt className="w-5 h-5" /> },
  ];

  return (
    <div className="fixed right-5 bottom-5 z-40 w-[312px] h-[590px] rounded-[36px] bg-[#12111a] border-[4px] border-[#2e2b3d] shadow-[0_24px_70px_rgba(0,0,0,0.72)] flex flex-col overflow-hidden">
      {/* Status Bar */}
      <div className="px-5 pt-2.5 pb-1.5 flex items-center justify-between text-[11px] text-white/80 font-mono-num">
        <span>{formatGameTime(gameTimeMinutes)}</span>
        <span className="w-16 h-3.5 rounded-full bg-black/80" />
        <button
          type="button"
          onClick={onClose}
          className="hover:text-white cursor-pointer"
          aria-label="Закрыть телефон"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Header for sub-apps */}
      {app !== 'home' && (
        <div className="px-3.5 py-2 border-b border-white/10 flex items-center gap-2 bg-white/[0.03]">
          <button
            type="button"
            onClick={() => setApp('home')}
            className="p-1 rounded-lg hover:bg-white/10 text-violet-300 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-semibold text-white">
            {apps.find((a) => a.id === app)?.name}
          </span>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto gre4ka-scroll p-3.5">
        {app === 'home' && (
          <div className="h-full flex flex-col">
            <div className="mb-4 p-3 rounded-2xl bg-gradient-to-br from-violet-900/55 via-fuchsia-900/30 to-slate-900/60 border border-white/10">
              <div className="text-[11px] text-violet-200/80">G-Phone · {character.phoneNumber || 'Нет SIM'}</div>
              <div className="mt-1 font-mono-num text-xl font-semibold text-white">
                {formatMoney(character.bank)}
              </div>
              <div className="text-[11px] text-white/55 truncate">{character.bankCardNumber}</div>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {apps.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setApp(a.id)}
                  className="flex flex-col items-center gap-1 cursor-pointer group"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-md transition-transform group-hover:scale-105"
                    style={{ backgroundColor: a.color }}
                  >
                    {a.icon}
                  </div>
                  <span className="text-[10px] text-white/80 truncate max-w-full">{a.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {app === 'contacts' && (
          <div className="space-y-2">
            {character.contacts.map((c) => (
              <div key={c.id} className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">{c.name}</div>
                  <div className="text-[11px] text-white/55 font-mono-num">{c.phone}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setApp('calls')}
                  className="p-2 rounded-lg bg-emerald-600/80 text-white cursor-pointer"
                >
                  <Phone className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {app === 'calls' && (
          <div className="space-y-3">
            <div className="flex gap-1.5">
              <input
                value={dialTarget}
                onChange={(e) => setDialTarget(e.target.value)}
                placeholder="Номер или имя"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/15 text-xs text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!dialTarget.trim()) return;
                  onCallPhone(dialTarget.trim());
                  setDialTarget('');
                }}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="text-[10px] text-white/50">Экстренные службы</div>
              {[
                { label: 'Полиция SPD (911)', num: '911', x: -88, z: -12 },
                { label: 'Скорая Помощь (103)', num: '103', x: -116, z: 24 },
                { label: 'Таксопарк (555-777-01)', num: '555-777-01', x: 68, z: -2 },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    onCallPhone(item.num);
                    onSetWaypoint(item.x, item.z, item.label);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600/20 border border-emerald-400/30 text-xs font-medium text-emerald-200 hover:bg-emerald-600/35 cursor-pointer text-left"
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <div className="text-[10px] text-white/50">История вызовов</div>
              {character.callHistory.length === 0 ? (
                <div className="text-[11px] text-white/40">Журнал пуст</div>
              ) : (
                character.callHistory.slice(0, 8).map((c) => (
                  <div key={c.id} className="p-2 rounded-lg bg-white/5 flex justify-between text-[11px]">
                    <span className="text-white truncate">{c.peer}</span>
                    <span className="text-white/45 shrink-0 ml-1">
                      {c.direction === 'in' ? 'Вход.' : c.direction === 'service' ? 'Служба' : 'Исход.'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {app === 'messages' && (
          <div className="space-y-2.5">
            <div className="space-y-1.5 p-2.5 rounded-xl bg-white/5">
              <input
                value={smsTarget}
                onChange={(e) => setSmsTarget(e.target.value)}
                placeholder="Номер или имя получателя"
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white"
              />
              <textarea
                value={smsText}
                onChange={(e) => setSmsText(e.target.value)}
                placeholder="Текст SMS..."
                rows={2}
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white resize-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!smsTarget.trim() || !smsText.trim()) return;
                  onSendSms(smsTarget.trim(), smsText.trim());
                  setSmsText('');
                }}
                className="w-full py-1.5 rounded-lg bg-emerald-600 text-xs font-semibold text-white cursor-pointer"
              >
                Отправить SMS
              </button>
            </div>
            <div className="space-y-1.5">
              {character.smsHistory.length === 0 ? (
                <div className="text-[11px] text-white/40">Сообщений пока нет</div>
              ) : (
                character.smsHistory.slice(0, 12).map((s) => (
                  <div key={s.id} className="p-2 rounded-xl bg-white/5 text-[11px] space-y-0.5">
                    <div className="text-emerald-300 font-mono-num text-[10px]">
                      {s.from} → {s.to}
                    </div>
                    <div className="text-white/90">{s.text}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {app === 'gps' && (
          <div className="space-y-1.5">
            {POINTS_OF_INTEREST.map((poi) => (
              <button
                key={poi.id}
                type="button"
                onClick={() => {
                  onSetWaypoint(poi.x, poi.z, poi.shortLabel);
                  onClose();
                }}
                className="w-full p-2.5 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-between text-left cursor-pointer"
              >
                <div>
                  <div className="text-xs font-semibold text-white">{poi.name}</div>
                  <div className="text-[10px] text-white/50">{poi.district}</div>
                </div>
                <MapPin className="w-4 h-4 shrink-0" style={{ color: poi.color }} />
              </button>
            ))}
          </div>
        )}

        {app === 'bank' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/25">
              <div className="text-[11px] text-emerald-200/70">Баланс карты</div>
              <div className="font-mono-num text-xl font-bold text-white">{formatMoney(character.bank)}</div>
              <div className="text-[11px] text-white/55">Наличные: {formatMoney(character.cash)}</div>
            </div>
            <input
              type="text"
              value={txTarget}
              onChange={(e) => setTxTarget(e.target.value)}
              placeholder="Имя, телефон или карта"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
            />
            <input
              type="number"
              value={txAmount}
              onChange={(e) => setTxAmount(e.target.value)}
              placeholder="Сумма"
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white font-mono-num"
            />
            <button
              type="button"
              onClick={() => onBankAction('transfer', Number(txAmount), txTarget)}
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer"
            >
              Перевести
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenModal('bank');
              }}
              className="w-full py-2 rounded-xl bg-white/10 text-xs text-white/85 cursor-pointer"
            >
              Полная история операций
            </button>
          </div>
        )}

        {app === 'jobs' && (
          <div className="space-y-2">
            {JOB_CATALOG.map((j) => (
              <div key={j.id} className="p-2.5 rounded-xl bg-white/5">
                <div className="flex items-center justify-between text-xs font-semibold text-white">
                  <span>{j.name}</span>
                  <span className="font-mono-num text-emerald-300">{formatMoney(j.basePay)}</span>
                </div>
                <div className="text-[10px] text-white/55 mt-0.5">
                  {j.difficulty} · от ур. {j.minLevel}
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenModal('jobs');
              }}
              className="w-full py-2 rounded-xl bg-amber-600 text-xs font-semibold text-white cursor-pointer"
            >
              Открыть биржу труда
            </button>
          </div>
        )}

        {app === 'ads' && (
          <div className="space-y-2.5">
            <div className="space-y-1.5 p-2.5 rounded-xl bg-white/5">
              <input
                value={adTitle}
                onChange={(e) => setAdTitle(e.target.value)}
                placeholder="Заголовок объявления"
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white"
              />
              <textarea
                value={adBody}
                onChange={(e) => setAdBody(e.target.value)}
                placeholder="Текст объявления ($50)"
                rows={2}
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white resize-none"
              />
              <input
                value={adPrice}
                onChange={(e) => setAdPrice(e.target.value)}
                placeholder="Цена (необязательно)"
                type="number"
                className="w-full px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 text-xs text-white font-mono-num"
              />
              <button
                type="button"
                onClick={() => {
                  onCreateAd({
                    title: adTitle,
                    body: adBody,
                    category: 'other',
                    price: adPrice ? Number(adPrice) : undefined,
                  });
                  setAdTitle('');
                  setAdBody('');
                  setAdPrice('');
                }}
                className="w-full py-1.5 rounded-lg bg-pink-600 text-xs font-semibold text-white cursor-pointer"
              >
                Опубликовать ($50)
              </button>
            </div>
            {ads.map((ad) => (
              <div key={ad.id} className="p-2.5 rounded-xl bg-white/5 space-y-0.5">
                <div className="text-xs font-semibold text-white">{ad.title}</div>
                <p className="text-[11px] text-white/65">{ad.body}</p>
                <div className="flex items-center justify-between text-[10px] text-white/45 pt-1">
                  <span>{ad.authorName} · {ad.phone}</span>
                  {ad.price ? <span className="text-emerald-300 font-mono-num">{formatMoney(ad.price)}</span> : null}
                </div>
              </div>
            ))}
          </div>
        )}

        {app === 'internet' && (
          <div className="space-y-2">
            <div className="p-3 rounded-xl bg-white/5">
              <div className="text-xs font-semibold text-white">Портал GRE4KA City</div>
              <p className="text-[11px] text-white/60 mt-1">
                Каталог недвижимости, автосалона и городских организаций в одном окне.
              </p>
            </div>
            <button
              type="button"
              onClick={() => { onClose(); onOpenModal('dealership'); }}
              className="w-full py-2 rounded-xl bg-pink-600/80 text-xs font-semibold text-white cursor-pointer"
            >
              Онлайн-автосалон
            </button>
            <button
              type="button"
              onClick={() => { onClose(); onOpenModal('properties'); }}
              className="w-full py-2 rounded-xl bg-violet-600/80 text-xs font-semibold text-white cursor-pointer"
            >
              Каталог жилья и бизнеса
            </button>
          </div>
        )}

        {app === 'property' && (
          <div className="space-y-2">
            {PROPERTY_CATALOG.map((pr) => (
              <div key={pr.id} className="p-2.5 rounded-xl bg-white/5">
                <div className="text-xs font-semibold text-white">{pr.name}</div>
                <div className="flex justify-between text-[10px] text-white/55">
                  <span>{pr.district}</span>
                  <span className="font-mono-num text-violet-300">{formatMoney(pr.price)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {app === 'transport' && (
          <div className="space-y-2">
            {character.vehicles.length === 0 ? (
              <p className="text-xs text-white/55 text-center py-6">
                У вас пока нет личного авто. Посетите Car Dealership в автомобильном районе.
              </p>
            ) : (
              character.vehicles.map((v) => {
                const def = VEHICLE_CATALOG.find((d) => d.id === v.modelId);
                return (
                  <div key={v.id} className="p-2.5 rounded-xl bg-white/5">
                    <div className="flex justify-between text-xs font-semibold text-white">
                      <span>{def?.name || v.modelId}</span>
                      <span className="font-mono-num text-white/60">{v.plate}</span>
                    </div>
                    <div className="text-[10px] text-white/55 mt-1 font-mono-num">
                      Топливо: {Math.round(v.fuel)}% · Сост: {Math.round(v.condition)}%
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {app === 'taxi' && (
          <div className="space-y-2">
            <p className="text-xs text-white/65">Построить маршрут такси до ключевой точки города:</p>
            {['poi_dealership', 'poi_bank', 'poi_hospital', 'poi_fishing'].map((id) => {
              const poi = POINTS_OF_INTEREST.find((p) => p.id === id);
              if (!poi) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSetWaypoint(poi.x, poi.z, poi.shortLabel);
                    onClose();
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-amber-500/20 border border-amber-400/30 text-xs font-medium text-amber-200 flex justify-between cursor-pointer"
                >
                  <span>{poi.name}</span>
                  <span>Маршрут</span>
                </button>
              );
            })}
          </div>
        )}

        {app === 'settings' && (
          <div className="space-y-3">
            <div className="text-xs text-white/70">Качество графики</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => onChangeGraphics(q)}
                  className={`py-2 rounded-lg text-[11px] font-semibold uppercase cursor-pointer ${
                    graphics === q ? 'bg-violet-600 text-white' : 'bg-white/10 text-white/65'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {app === 'gov' && (
          <div className="space-y-2 text-xs">
            <div className="p-2.5 rounded-xl bg-white/5 space-y-1">
              <div className="text-white/55">Паспорт</div>
              <div className="font-mono-num text-white">{character.docs.passportId || 'Не оформлен'}</div>
              <div className="text-white/55 pt-1">Водительские права</div>
              <div className={character.docs.driverLicense ? 'text-emerald-300' : 'text-amber-300'}>
                {character.docs.driverLicense ? `Действуют до ${character.docs.driverLicenseExp}` : 'Не оформлены'}
              </div>
              <div className="text-white/55 pt-1">Медкарта</div>
              <div className="text-emerald-300">{character.docs.medicalStatus}</div>
            </div>
            <button
              type="button"
              onClick={() => { onClose(); onOpenModal('docs'); }}
              className="w-full py-2 rounded-xl bg-indigo-600 text-xs font-semibold text-white cursor-pointer"
            >
              Управление документами
            </button>
          </div>
        )}

        {app === 'orgs' && (
          <div className="space-y-2">
            {ORGANIZATIONS.map((o) => (
              <div key={o.id} className="p-2.5 rounded-xl bg-white/5 flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-white">{o.name}</div>
                  <div className="text-[10px] text-white/50">{o.type === 'gov' ? 'Госслужба' : 'Уличная'} · {o.district}</div>
                </div>
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: o.color }} />
              </div>
            ))}
          </div>
        )}

        {app === 'news' && (
          <div className="space-y-2.5">
            {news.map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl bg-white/5">
                <div className="text-xs font-semibold text-white">{n.title}</div>
                <p className="text-[11px] text-white/65 mt-1">{n.body}</p>
              </div>
            ))}
          </div>
        )}

        {app === 'calendar' && (
          <div className="space-y-2.5">
            {events.map((ev) => (
              <div key={ev.id} className="p-2.5 rounded-xl bg-fuchsia-950/35 border border-fuchsia-500/25">
                <div className="text-xs font-semibold text-white">{ev.title}</div>
                <div className="text-[10px] text-fuchsia-200/80">{ev.district}</div>
                <p className="text-[11px] text-white/65 mt-1">{ev.description}</p>
              </div>
            ))}
          </div>
        )}

        {app === 'fines' && (
          <div className="space-y-2.5">
            <div className="p-3 rounded-xl bg-rose-950/45 border border-rose-500/30 flex items-center justify-between">
              <div>
                <div className="text-[10px] text-rose-200/80">Неоплаченные штрафы</div>
                <div className="font-mono-num text-lg font-bold text-white">{formatMoney(character.fines)}</div>
              </div>
              {character.fines > 0 && onPayFine && (
                <button
                  type="button"
                  onClick={() => onPayFine()}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-[11px] font-semibold text-white cursor-pointer"
                >
                  Оплатить все
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onSetWaypoint(26, -15.5, 'Центральный Банк');
                onClose();
              }}
              className="w-full py-1.5 rounded-lg bg-white/10 text-[11px] text-white/85 cursor-pointer"
            >
              Маршрут в банк для оплаты
            </button>
            {(character.fineRecords || []).length === 0 ? (
              <div className="text-xs text-white/50 text-center py-6">У вас нет постановлений ПДД.</div>
            ) : (
              (character.fineRecords || []).slice().reverse().map((fr) => (
                <div key={fr.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-[11px] space-y-1">
                  <div className="flex justify-between font-semibold text-white">
                    <span>{fr.decreeNumber}</span>
                    <span className={fr.paid ? 'text-emerald-300' : 'text-rose-300'}>
                      {fr.paid ? 'Оплачен' : formatMoney(fr.amount)}
                    </span>
                  </div>
                  <div className="text-white/75">
                    {fr.violationType === 'red_light' ? 'Проезд на красный сигнал' : 'Превышение скорости'}
                  </div>
                  <div className="text-[10px] text-white/50">
                    {fr.location} · {fr.vehiclePlate} · {new Date(fr.date).toLocaleDateString('ru-RU')}
                  </div>
                  {!fr.paid && onPayFine && (
                    <button
                      type="button"
                      onClick={() => onPayFine(fr.id)}
                      className="w-full mt-1 py-1 rounded bg-emerald-600/80 text-[10px] font-semibold text-white cursor-pointer"
                    >
                      Оплатить {formatMoney(fr.amount)}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Home bar */}
      <div className="py-2 flex justify-center">
        <button
          type="button"
          onClick={() => setApp('home')}
          className="w-24 h-1 rounded-full bg-white/30 hover:bg-white/60 transition-colors cursor-pointer"
          aria-label="Домой"
        />
      </div>
    </div>
  );
}
