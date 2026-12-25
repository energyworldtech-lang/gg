import { useState } from 'react';
import {
  ADMIN_RANK_LABELS,
  AccountPublic,
  CharacterAppearance,
  CharacterData,
} from '../shared/types';

interface AuthScreenProps {
  account: AccountPublic | null;
  characters: CharacterData[];
  loading: boolean;
  error: string | null;
  onLogin: (login: string, password: string) => void;
  onRegister: (username: string, email: string, password: string) => void;
  onGuest: () => void;
  onSelectChar: (charId: string) => void;
  onCreateChar: (firstName: string, lastName: string, appearance: CharacterAppearance) => void;
}

const SKIN_COLORS = ['#f4ccb0', '#e8b38c', '#c68a63', '#8d5538', '#f8dfd0'];
const HAIR_COLORS = ['#241c2c', '#5b3a29', '#c29252', '#9e3333', '#7c3aed', '#cbd5e1'];
const JACKET_COLORS = ['#6d28d9', '#ec4899', '#0ea5e9', '#1e293b', '#ea580c', '#15803d'];
const SHIRT_COLORS = ['#f1f5f9', '#cbd5e1', '#18181b', '#38bdf8', '#ec4899'];
const PANTS_COLORS = ['#1e293b', '#374151', '#312e81', '#57534e'];
const SHOE_COLORS = ['#f1f5f9', '#18181b', '#64748b', '#7c2d12'];

export function AuthScreen({
  account,
  characters,
  loading,
  error,
  onLogin,
  onRegister,
  onGuest,
  onSelectChar,
  onCreateChar,
}: AuthScreenProps) {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [creating, setCreating] = useState(characters.length === 0);
  const [firstName, setFirstName] = useState('Алексей');
  const [lastName, setLastName] = useState('Гречкин');
  const [appearance, setAppearance] = useState<CharacterAppearance>({
    gender: 'male',
    skinColor: SKIN_COLORS[0],
    hairStyle: 2,
    hairColor: HAIR_COLORS[0],
    eyeColor: '#38bdf8',
    build: 'average',
    jacketColor: JACKET_COLORS[0],
    shirtColor: SHIRT_COLORS[0],
    pantsColor: PANTS_COLORS[0],
    shoeColor: SHOE_COLORS[0],
    accessory: 'none',
    hat: 'none',
    glasses: 'none',
    chain: 'none',
    watch: 'none',
    jewelry: 'none',
  });

  // Step 1: Login / Register
  if (!account) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-b from-[#170f28]/65 via-[#181226]/55 to-[#0f0c16]/85">
        <div className="w-full max-w-[440px] gre4ka-panel rounded-3xl p-7">
          <div className="mb-6">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-white">
              GRE4KA <span className="text-violet-400">RP</span>
            </h1>
            <p className="mt-1 text-sm text-white/60">
              Открытый город в стиле Stylized Urban 3D. Создайте историю своего персонажа.
            </p>
          </div>

          <div className="flex gap-1 p-1 rounded-xl bg-black/35 mb-5">
            <button
              type="button"
              onClick={() => setTab('login')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'login' ? 'bg-violet-600 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              Вход
            </button>
            <button
              type="button"
              onClick={() => setTab('register')}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'register' ? 'bg-violet-600 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              Регистрация
            </button>
          </div>

          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (tab === 'login') {
                onLogin(email, password);
              } else {
                onRegister(username, email, password);
              }
            }}
          >
            {tab === 'register' && (
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Логин аккаунта"
                required
                className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-violet-400"
              />
            )}
            <input
              type="text"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={tab === 'login' ? 'Email или логин' : 'Email'}
              required
              className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-violet-400"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль"
              required
              className="w-full px-4 py-2.5 rounded-xl bg-black/40 border border-white/15 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-violet-400"
            />

            {error && (
              <div className="px-3 py-2 rounded-xl bg-red-500/15 border border-red-400/35 text-xs text-red-200">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              {loading
                ? 'Подключение...'
                : tab === 'login'
                  ? 'Войти в город'
                  : 'Создать аккаунт'}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] text-white/35">
            <div className="h-px flex-1 bg-white/10" />
            <span>или</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onGuest}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-sm font-medium text-white transition-colors cursor-pointer"
          >
            Быстрый вход (Новый житель)
          </button>
        </div>
      </div>
    );
  }

  // Step 2: Character selection / Creation
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gradient-to-b from-[#170f28]/70 via-[#151121]/70 to-[#0e0c14]/90">
      <div className="w-full max-w-[820px] gre4ka-panel rounded-3xl p-6 sm:p-7 max-h-[92vh] overflow-y-auto gre4ka-scroll">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5 pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              {creating || characters.length === 0 ? 'Создание персонажа' : 'Выбор персонажа'}
            </h2>
            <p className="text-xs text-white/55">
              Аккаунт: {account.username} · {ADMIN_RANK_LABELS[account.adminRank]}
            </p>
          </div>
          {characters.length > 0 && (
            <button
              type="button"
              onClick={() => setCreating((v) => !v)}
              className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              {creating ? 'К списку персонажей' : '+ Новый персонаж'}
            </button>
          )}
        </div>

        {!creating && characters.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {characters.map((ch) => (
              <div
                key={ch.id}
                className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="font-display text-lg font-semibold text-white">
                    {ch.firstName} {ch.lastName}
                  </div>
                  <div className="text-xs text-white/55 font-mono-num mt-1">
                    Уровень {ch.level} · Банк ${ch.bank.toLocaleString()}
                  </div>
                  <div className="text-xs text-white/45 mt-1">
                    Паспорт: {ch.docs.passportId || 'Не оформлен'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectChar(ch.id)}
                  className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                >
                  Играть
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-6">
            {/* Live stylized avatar preview */}
            <div className="rounded-2xl bg-black/35 border border-white/10 p-4 flex flex-col items-center justify-center">
              <svg viewBox="0 0 120 200" className="w-36 h-56">
                <ellipse cx="60" cy="188" rx="34" ry="8" fill="rgba(0,0,0,0.45)" />
                <rect x="38" y="172" width="18" height="12" rx="4" fill={appearance.shoeColor} />
                <rect x="64" y="172" width="18" height="12" rx="4" fill={appearance.shoeColor} />
                <rect x="40" y="118" width="16" height="58" rx="5" fill={appearance.pantsColor} />
                <rect x="64" y="118" width="16" height="58" rx="5" fill={appearance.pantsColor} />
                <rect
                  x={appearance.build === 'athletic' ? 28 : appearance.build === 'slim' ? 35 : 32}
                  y="64"
                  width={appearance.build === 'athletic' ? 64 : appearance.build === 'slim' ? 50 : 56}
                  height="58"
                  rx="12"
                  fill={appearance.jacketColor}
                />
                <rect x="18" y="68" width="13" height="48" rx="6" fill={appearance.jacketColor} />
                <rect x="89" y="68" width="13" height="48" rx="6" fill={appearance.jacketColor} />
                <circle cx="24.5" cy="120" r="6" fill={appearance.skinColor} />
                <circle cx="95.5" cy="120" r="6" fill={appearance.skinColor} />
                <rect x="53" y="54" width="14" height="14" rx="4" fill={appearance.skinColor} />
                <rect x="42" y="20" width="36" height="38" rx="14" fill={appearance.skinColor} />
                <path d="M 40 34 Q 40 13 60 13 Q 80 13 80 34 L 78 26 Q 60 22 42 26 Z" fill={appearance.hairColor} />
                {appearance.gender === 'female' && (
                  <>
                    <rect x="38" y="28" width="7" height="34" rx="3" fill={appearance.hairColor} />
                    <rect x="75" y="28" width="7" height="34" rx="3" fill={appearance.hairColor} />
                  </>
                )}
                <circle cx="52" cy="40" r="2.8" fill={appearance.eyeColor} />
                <circle cx="68" cy="40" r="2.8" fill={appearance.eyeColor} />
              </svg>
              <div className="mt-2 font-display text-sm font-semibold text-white">
                {firstName || 'Имя'} {lastName || 'Фамилия'}
              </div>
              <div className="text-[11px] text-white/45 text-center">Стартовый капитал: $7,500</div>
              <div className="text-[10px] text-amber-200/80 text-center mt-1 leading-snug">
                Паспорт оформляется в Правительстве, телефон покупается в G-Store.
              </div>
            </div>

            {/* Customization controls */}
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-white/55 mb-1">Имя</label>
                  <input
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1">Фамилия</label>
                  <input
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-white/55 mb-1">Пол</label>
                  <div className="flex gap-1.5">
                    {(['male', 'female'] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, gender: g }))}
                        className={`flex-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                          appearance.gender === g ? 'bg-violet-600 text-white' : 'bg-white/10 text-white/65'
                        }`}
                      >
                        {g === 'male' ? 'Мужской' : 'Женский'}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1">Комплекция</label>
                  <div className="flex gap-1">
                    {(['slim', 'average', 'athletic'] as const).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, build: b }))}
                        className={`flex-1 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                          appearance.build === b ? 'bg-violet-600 text-white' : 'bg-white/10 text-white/65'
                        }`}
                      >
                        {b === 'slim' ? 'Худ.' : b === 'average' ? 'Сред.' : 'Атл.'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Тон кожи</label>
                  <div className="flex gap-1.5">
                    {SKIN_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, skinColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.skinColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Волосы</label>
                  <div className="flex flex-wrap gap-1.5">
                    {HAIR_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, hairColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.hairColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Куртка</label>
                  <div className="flex flex-wrap gap-1.5">
                    {JACKET_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, jacketColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.jacketColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Футболка</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SHIRT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, shirtColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.shirtColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Брюки</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PANTS_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, pantsColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.pantsColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] text-white/55 mb-1.5">Обувь</label>
                  <div className="flex flex-wrap gap-1.5">
                    {SHOE_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setAppearance((p) => ({ ...p, shoeColor: c }))}
                        className={`w-6 h-6 rounded-full cursor-pointer border-2 ${
                          appearance.shoeColor === c ? 'border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-3 py-2 rounded-xl bg-fuchsia-500/10 border border-fuchsia-400/25 text-[11px] text-fuchsia-200/90">
                Аксессуары, очки, головные уборы, часы и украшения при регистрации недоступны — их можно примерить и купить в магазине одежды «Бутик Стиль».
              </div>

              {error && (
                <div className="px-3 py-2 rounded-xl bg-red-500/15 border border-red-400/35 text-xs text-red-200">
                  {error}
                </div>
              )}

              <button
                type="button"
                disabled={loading}
                onClick={() => onCreateChar(firstName, lastName, appearance)}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-sm font-semibold text-white cursor-pointer"
              >
                {loading ? 'Создание...' : 'Войти в GRE4KA RP'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
