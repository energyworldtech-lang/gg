import { useState } from 'react';
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  HeartPulse,
  IdCard,
  Smartphone,
  X,
  XCircle,
} from 'lucide-react';
import { CharacterData, FixedNpcDef, OrganizationState } from '../shared/types';
import { ORGANIZATIONS, formatMoney } from '../shared/worldData';

interface InterviewQuestionPublic {
  id: string;
  question: string;
  options: string[];
}

interface InterviewResult {
  passed: boolean;
  score: number;
  total: number;
  needed: number;
  message: string;
}

interface NpcModalProps {
  npc: FixedNpcDef;
  character: CharacterData;
  onClose: () => void;
  onOpenCityModal: (m: 'shop' | 'dealership' | 'sto' | 'docs') => void;
  onRequestPassport: (birthDate: string, citizenship: string) => Promise<void>;
  onBuyBusinessLicense: () => Promise<void>;
  onBuyPhone: (payment: 'cash' | 'bank') => Promise<void>;
  onBuyDriverLicense: () => Promise<void>;
  onObtainMedcard: () => Promise<void>;
  onStartInterview: (orgId: string) => Promise<{ orgId: string; orgName: string; questions: InterviewQuestionPublic[] }>;
  onSubmitInterview: (orgId: string, answers: Record<string, number>) => Promise<InterviewResult & { character: CharacterData; orgStates: Record<string, OrganizationState> }>;
}

export function NpcModal({
  npc,
  character,
  onClose,
  onOpenCityModal,
  onRequestPassport,
  onBuyBusinessLicense,
  onBuyPhone,
  onBuyDriverLicense,
  onObtainMedcard,
  onStartInterview,
  onSubmitInterview,
}: NpcModalProps) {
  const [subView, setSubView] = useState<'menu' | 'info' | 'req' | 'duties' | 'quiz' | 'result'>('menu');
  const [birthDate, setBirthDate] = useState('2001-05-14');
  const FIXED_CITIZENSHIP = 'USG — United States of Gre4ka';
  const [payMethod, setPayMethod] = useState<'cash' | 'bank'>('cash');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const [questions, setQuestions] = useState<InterviewQuestionPublic[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<InterviewResult | null>(null);

  const orgDef = npc.orgId ? ORGANIZATIONS.find((o) => o.id === npc.orgId) : undefined;

  const handleStartQuiz = async () => {
    if (!orgDef) return;
    setBusy(true);
    setErr(null);
    try {
      const data = await onStartInterview(orgDef.id);
      setQuestions(data.questions);
      setQIndex(0);
      setAnswers({});
      setResult(null);
      setSubView('quiz');
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSelectAnswer = async (optionIdx: number) => {
    const q = questions[qIndex];
    if (!q || !orgDef) return;
    const nextAnswers = { ...answers, [q.id]: optionIdx };
    setAnswers(nextAnswers);
    if (qIndex + 1 < questions.length) {
      setQIndex(qIndex + 1);
    } else {
      setBusy(true);
      setErr(null);
      try {
        const res = await onSubmitInterview(orgDef.id, nextAnswers);
        setResult(res);
        setSubView('result');
      } catch (e) {
        setErr((e as Error).message);
        setSubView('menu');
      } finally {
        setBusy(false);
      }
    }
  };

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr(null);
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="gre4ka-panel w-full max-w-[560px] rounded-3xl overflow-hidden flex flex-col">
        {/* Header with NPC Identity */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.03]">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-display font-bold text-lg shrink-0"
              style={{ backgroundColor: npc.accentColor }}
            >
              {npc.name[0]}
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white leading-tight">{npc.name}</h2>
              <p className="text-xs text-white/60">
                {npc.title} · {npc.district}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-white/5 hover:bg-white/15 flex items-center justify-center text-white/80 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3.5 rounded-2xl bg-black/35 border border-white/10 text-sm text-white/85 leading-relaxed">
            «{npc.greeting}»
          </div>

          {err && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-500/15 border border-red-400/35 text-xs text-red-200">
              {err}
            </div>
          )}

          {/* 1. PASSPORT OFFICER */}
          {npc.role === 'passport_officer' && (
            <div className="space-y-4">
              {!character.docs.hasPassport ? (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-violet-300">
                    <IdCard className="w-4 h-4" />
                    <span>Оформление официального паспорта</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-[11px] text-white/55">Дата рождения</span>
                      <input
                        type="date"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/15 text-xs text-white"
                      />
                    </label>
                    <div className="block space-y-1">
                      <span className="text-[11px] text-white/55">Гражданство</span>
                      <div className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/10 text-xs text-white/80 font-medium select-none">
                        {FIXED_CITIZENSHIP}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(() => onRequestPassport(birthDate, 'USG'))}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                  >
                    {busy ? 'Оформление...' : 'Оформить паспорт гражданина (бесплатно)'}
                  </button>
                </div>
              ) : (
                <div className="p-4 rounded-2xl bg-violet-950/35 border border-violet-400/35 space-y-1.5 text-xs">
                  <div className="text-violet-300 font-semibold">Паспорт гражданина USG</div>
                  <div className="text-white text-base font-display font-bold">
                    {character.firstName} {character.lastName}
                  </div>
                  <div className="font-mono-num text-white/80">Номер: {character.docs.passportId}</div>
                  <div className="text-white/60">
                    Дата рождения: {character.docs.birthDate} · Гражданство: {FIXED_CITIZENSHIP}
                  </div>
                  <div className="text-emerald-300">Статус: {character.docs.passportStatus}</div>
                </div>
              )}

              <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
                <div className="text-xs text-white/75">
                  Лицензия на бизнес:{' '}
                  <span className={character.docs.businessLicense ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                    {character.docs.businessLicense ? 'Активна' : 'Не оформлена ($2,500)'}
                  </span>
                </div>
                {!character.docs.businessLicense && (
                  <button
                    type="button"
                    disabled={busy || !character.docs.hasPassport}
                    onClick={() => runAction(onBuyBusinessLicense)}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                  >
                    Купить ($2,500)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 2. ELECTRONICS SELLER (G-Phone) */}
          {npc.role === 'electronics_seller' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-cyan-950/35 border border-cyan-400/30 flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-cyan-600/30 flex items-center justify-center text-cyan-300 shrink-0">
                  <Smartphone className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="font-display text-base font-bold text-white">Смартфон G-Phone</div>
                  <p className="text-xs text-white/65">
                    Открывает клавишу P: звонки, SMS, контакты, банк, GPS, объявления и новости города.
                  </p>
                </div>
                <div className="font-mono-num text-base font-bold text-emerald-300">$450</div>
              </div>

              {character.docs.hasPhone ? (
                <div className="text-xs text-emerald-300 text-center py-2">
                  У вас уже есть G-Phone · Номер: <span className="font-mono-num font-semibold">{character.phoneNumber}</span>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex gap-2">
                    {(['cash', 'bank'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPayMethod(m)}
                        className={`flex-1 py-2 rounded-xl text-xs font-medium cursor-pointer ${
                          payMethod === m ? 'bg-cyan-600 text-white' : 'bg-white/10 text-white/65'
                        }`}
                      >
                        {m === 'cash' ? `Наличные (${formatMoney(character.cash)})` : `Карта (${formatMoney(character.bank)})`}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(() => onBuyPhone(payMethod))}
                    className="w-full py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                  >
                    {busy ? 'Покупка...' : 'Купить G-Phone за $450'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 3. DRIVING INSTRUCTOR */}
          {npc.role === 'driving_instructor' && (
            <div className="space-y-3">
              {character.docs.driverLicense ? (
                <div className="p-4 rounded-2xl bg-sky-950/35 border border-sky-400/35 text-xs text-sky-200">
                  Водительское удостоверение активно до <span className="font-mono-num font-semibold">{character.docs.driverLicenseExp}</span>.
                </div>
              ) : (
                <>
                  {!character.docs.hasPassport && (
                    <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200">
                      Для оформления прав сначала получите паспорт в здании Правительства.
                    </div>
                  )}
                  <button
                    type="button"
                    disabled={busy || !character.docs.hasPassport}
                    onClick={() => runAction(onBuyDriverLicense)}
                    className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
                  >
                    Получить водительские права ($650)
                  </button>
                </>
              )}
            </div>
          )}

          {/* 4. HOSPITAL REGISTRAR */}
          {npc.role === 'hospital_registrar' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-2xl bg-rose-950/30 border border-rose-400/25 flex items-center gap-3 text-xs">
                <HeartPulse className="w-5 h-5 text-rose-400 shrink-0" />
                <div>
                  <div className="font-semibold text-white">Медкарта: {character.docs.medicalStatus}</div>
                  <div className="text-white/60">Оформление карты, осмотр и полное восстановление здоровья ($150).</div>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => runAction(onObtainMedcard)}
                className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
              >
                {character.docs.medicalCard ? 'Пройти осмотр и лечение ($150)' : 'Оформить медкарту ($150)'}
              </button>
            </div>
          )}

          {/* 5. SHOP / DEALERSHIP SHORTCUTS */}
          {npc.role === 'shop_seller' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCityModal('shop');
              }}
              className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-xs font-semibold text-white cursor-pointer"
            >
              Открыть каталог товаров 24/7
            </button>
          )}
          {npc.role === 'dealership_manager' && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCityModal('dealership');
              }}
              className="w-full py-2.5 rounded-xl bg-pink-600 hover:bg-pink-500 text-xs font-semibold text-white cursor-pointer"
            >
              Открыть каталог автомобилей
            </button>
          )}

          {/* 6. FACTION RECRUITER (STRICT 5-OPTION MENU + INTERVIEW QUIZ!) */}
          {npc.role === 'faction_recruiter' && orgDef && (
            <div className="space-y-3">
              {subView === 'menu' && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-white/60 mb-1">
                    <Award className="w-4 h-4" style={{ color: orgDef.color }} />
                    <span>
                      {orgDef.name} ({orgDef.type === 'gov' ? 'Государственная' : 'Частная'})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('info')}
                    className="w-full text-left px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-white cursor-pointer"
                  >
                    1. Информация об организации
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('req')}
                    className="w-full text-left px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-white cursor-pointer"
                  >
                    2. Требования для вступления
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubView('duties')}
                    className="w-full text-left px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-white cursor-pointer"
                  >
                    3. Должностные обязанности
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleStartQuiz}
                    className="w-full text-left px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4" />
                      4. Начать собеседование
                    </span>
                    <span className="text-[11px] opacity-80">
                      {character.organizationId === orgDef.id ? 'Вы уже в штате' : '→'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full text-left px-4 py-2.5 rounded-xl bg-white/[0.03] hover:bg-white/10 text-xs text-white/65 cursor-pointer"
                  >
                    5. Отмена
                  </button>
                </div>
              )}

              {(subView === 'info' || subView === 'req' || subView === 'duties') && (
                <div className="space-y-3">
                  <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 text-xs text-white/80 leading-relaxed">
                    {subView === 'info' && (
                      <>
                        <div className="font-semibold text-white text-sm">{orgDef.name}</div>
                        <p>{orgDef.description}</p>
                        <p className="text-white/55">Помещение: {orgDef.interiorDesc}</p>
                        <p className="text-violet-300">
                          Иерархия ({orgDef.ranks.length} рангов): {orgDef.ranks.map((r) => r.title).join(' → ')}
                        </p>
                      </>
                    )}
                    {subView === 'req' && (
                      <>
                        <div className="font-semibold text-white text-sm">Требования для поступления</div>
                        <p>{orgDef.requirements}</p>
                        <p className="text-amber-200/90">
                          Статус паспорта: {character.docs.hasPassport ? `Оформлен (${character.docs.passportId})` : 'Требуется получить в Правительстве!'}
                        </p>
                      </>
                    )}
                    {subView === 'duties' && (
                      <>
                        <div className="font-semibold text-white text-sm">Должностные обязанности</div>
                        <p>{orgDef.duties}</p>
                        <p className="text-white/55 italic">Устав: «{orgDef.charter}»</p>
                      </>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setSubView('menu')}
                      className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-medium text-white cursor-pointer"
                    >
                      Назад к выбору
                    </button>
                    <button
                      type="button"
                      onClick={handleStartQuiz}
                      className="flex-1 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                    >
                      Начать собеседование
                    </button>
                  </div>
                </div>
              )}

              {subView === 'quiz' && questions[qIndex] && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-[11px] text-white/60">
                    <span>
                      Вопрос {qIndex + 1} из {questions.length}
                    </span>
                    <span className="font-mono-num">{Math.round(((qIndex + 1) / questions.length) * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-violet-500 transition-all"
                      style={{ width: `${((qIndex + 1) / questions.length) * 100}%` }}
                    />
                  </div>
                  <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 text-sm font-semibold text-white">
                    {questions[qIndex].question}
                  </div>
                  <div className="space-y-2">
                    {questions[qIndex].options.map((opt, idx) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={busy}
                        onClick={() => handleSelectAnswer(idx)}
                        className="w-full text-left px-4 py-2.5 rounded-xl bg-white/5 hover:bg-violet-600/45 border border-white/10 hover:border-violet-400/60 text-xs text-white transition-colors cursor-pointer"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {subView === 'result' && result && (
                <div className="space-y-4 text-center py-2">
                  <div className="flex justify-center">
                    {result.passed ? (
                      <CheckCircle2 className="w-12 h-12 text-emerald-400" />
                    ) : (
                      <XCircle className="w-12 h-12 text-red-400" />
                    )}
                  </div>
                  <div>
                    <div className="font-display text-lg font-bold text-white">
                      {result.passed ? 'Собеседование пройдено!' : 'Собеседование не пройдено'}
                    </div>
                    <p className="text-xs text-white/70 mt-1">{result.message}</p>
                    <p className="font-mono-num text-xs text-violet-300 mt-1">
                      Правильных ответов: {result.score} / {result.total} (проходной: {result.needed})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer"
                  >
                    Закрыть
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
