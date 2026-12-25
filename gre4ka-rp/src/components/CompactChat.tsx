import { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Settings2, X } from 'lucide-react';
import { ChatMessage, UiSettings } from '../shared/types';
import { getAvailableCommands } from '../shared/trafficAndNav';

const CHANNEL_STYLE: Record<string, string> = {
  ic: 'text-zinc-100',
  local: 'text-zinc-100',
  ooc: 'text-sky-200/90',
  org: 'text-emerald-300',
  pm: 'text-pink-300',
  admin: 'text-rose-300 font-semibold',
  ads: 'text-amber-300',
  system: 'text-amber-200/95',
};

const RP_STYLE: Record<string, string> = {
  me: 'text-fuchsia-300 italic',
  do: 'text-violet-300 italic',
  try: 'text-amber-300 italic',
  whisper: 'text-zinc-400 italic',
  shout: 'text-orange-300 font-semibold',
  b: 'text-sky-200/90',
};

const CHANNEL_BADGE: Record<string, string> = {
  ic: '',
  local: '',
  ooc: '[OOC] ',
  org: '[Рация] ',
  pm: '[ЛС] ',
  admin: '[ADM] ',
  ads: '[Объявл.] ',
  system: '[!] ',
};

export interface CompactChatProps {
  messages: ChatMessage[];
  open: boolean;
  initialText?: string;
  adminLevel: number;
  orgId: string | null;
  orgRank: number;
  uiSettings: UiSettings;
  onOpen: (prefill?: string) => void;
  onClose: () => void;
  onSend: (text: string, channel?: string) => void;
  onUpdateSettings: (patch: Partial<UiSettings>) => void;
}

export function CompactChat({
  messages,
  open,
  initialText = '',
  adminLevel,
  orgId,
  orgRank,
  uiSettings,
  onOpen,
  onClose,
  onSend,
  onUpdateSettings,
}: CompactChatProps) {
  const [draft, setDraft] = useState(initialText);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [nowMs, setNowMs] = useState(Date.now());
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Tick periodically so old lines fade out like Minecraft chat
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 2000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (open) {
      setDraft(initialText);
      setSelectedIdx(0);
      setTimeout(() => {
        inputRef.current?.focus();
        const len = initialText.length;
        inputRef.current?.setSelectionRange(len, len);
      }, 15);
    } else {
      setShowSettings(false);
    }
  }, [open, initialText]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length, open]);

  // Strictly RBAC-filtered commands matching server permissions
  const availableCommands = useMemo(
    () => getAvailableCommands(adminLevel, orgId, orgRank),
    [adminLevel, orgId, orgRank],
  );

  const suggestions = useMemo(() => {
    if (!open || !draft.startsWith('/')) return [];
    const token = draft.split(' ')[0].toLowerCase();
    // Show suggestions while typing command name (or exact match help preview)
    const hasSpace = draft.includes(' ');
    if (hasSpace) {
      return availableCommands.filter((c) => c.cmd.toLowerCase() === token).slice(0, 1);
    }
    return availableCommands
      .filter((c) => c.cmd.toLowerCase().startsWith(token))
      .slice(0, 8);
  }, [open, draft, availableCommands]);

  useEffect(() => {
    if (selectedIdx >= suggestions.length) setSelectedIdx(0);
  }, [suggestions.length, selectedIdx]);

  const submit = () => {
    const trimmed = draft.trim();
    if (!trimmed) {
      onClose();
      return;
    }
    onSend(trimmed, 'ic');
    setDraft('');
    setSelectedIdx(0);
    onClose();
  };

  const applySuggestion = (cmd: string, hasArgs: boolean) => {
    const next = hasArgs ? `${cmd} ` : cmd;
    setDraft(next);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (suggestions.length > 0 && !draft.includes(' ')) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % suggestions.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + suggestions.length) % suggestions.length);
        return;
      }
      if (e.key === 'Tab') {
        e.preventDefault();
        const pick = suggestions[selectedIdx];
        if (pick) applySuggestion(pick.cmd, Boolean(pick.args));
        return;
      }
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  const widthClass =
    uiSettings.chatSize === 'sm'
      ? 'w-[290px]'
      : uiSettings.chatSize === 'lg'
        ? 'w-[470px]'
        : 'w-[375px]';

  const posClass =
    uiSettings.chatPosition === 'bottom-left'
      ? 'bottom-5 left-4'
      : 'top-[198px] left-4';

  const visibleMessages = open
    ? messages.slice(-40)
    : messages
        .slice(-uiSettings.chatMaxLines)
        .filter((m) => nowMs - new Date(m.timestamp).getTime() < 14000);

  return (
    <div
      className={`fixed ${posClass} ${widthClass} z-30 flex flex-col gap-1 ${open ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{ fontSize: `${Math.round(12 * uiSettings.chatFontScale)}px` }}
    >
      {/* Messages Stack */}
      {(visibleMessages.length > 0 || open) && (
        <div
          ref={listRef}
          className={`rounded-lg px-2.5 py-2 transition-opacity duration-300 ${
            open ? 'max-h-[235px] overflow-y-auto border border-white/15' : 'max-h-[210px] overflow-hidden'
          }`}
          style={{
            backgroundColor: `rgba(12, 10, 20, ${open ? Math.max(0.68, uiSettings.chatOpacity) : uiSettings.chatOpacity * 0.65})`,
            backdropFilter: open ? 'blur(8px)' : undefined,
          }}
        >
          {visibleMessages.length === 0 ? (
            <div className="text-zinc-400/80 text-[11px] py-1">
              Сообщений пока нет. Нажмите <span className="text-violet-300 font-semibold">T</span> или введите <span className="text-violet-300 font-semibold">/</span>
            </div>
          ) : (
            <div className="space-y-0.5 leading-snug">
              {visibleMessages.map((m) => {
                const msgMs = new Date(m.timestamp).getTime();
                const age = nowMs - msgMs;
                const fade = open ? 1 : age > 10500 ? Math.max(0.18, 1 - (age - 10500) / 3500) : 1;
                const cls = (m.rpType && RP_STYLE[m.rpType]) || CHANNEL_STYLE[m.channel] || 'text-zinc-100';
                const badge = m.rpType === 'me' ? '* ' : m.rpType === 'do' ? '[DO] ' : m.rpType === 'try' ? '[TRY] ' : (CHANNEL_BADGE[m.channel] || '');
                const d = new Date(msgMs);
                const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
                return (
                  <div key={m.id} style={{ opacity: fade }} className="break-words drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                    <span className="text-[10px] text-zinc-400/75 mr-1.5 font-mono">{timeStr}</span>
                    {badge && <span className={`font-semibold ${cls}`}>{badge}</span>}
                    {m.channel !== 'system' && (
                      <span className="font-semibold text-white mr-1">
                        {m.senderName}
                        {m.rpType === 'me' || m.rpType === 'do' || m.rpType === 'try' ? ' ' : ': '}
                      </span>
                    )}
                    <span className={cls}>{m.text}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Command Autocomplete Popup (RBAC Filtered) */}
      {open && suggestions.length > 0 && (
        <div className="rounded-lg border border-violet-400/35 bg-[#0e0b1a]/95 backdrop-blur-md p-1.5 shadow-xl space-y-0.5">
          {suggestions.map((c, idx) => {
            const active = idx === selectedIdx && !draft.includes(' ');
            return (
              <button
                key={c.cmd}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  applySuggestion(c.cmd, Boolean(c.args));
                }}
                className={`w-full text-left px-2 py-1 rounded flex items-center justify-between gap-2 transition ${
                  active ? 'bg-violet-600/45 text-white' : 'hover:bg-white/10 text-zinc-200'
                }`}
              >
                <div className="min-w-0">
                  <span className="font-mono font-semibold text-violet-300">{c.cmd}</span>
                  {c.args && <span className="font-mono text-zinc-400 ml-1.5 text-[11px]">{c.args}</span>}
                  <div className="text-[10px] text-zinc-300/80 truncate">{c.desc}</div>
                </div>
                {c.minAdminLevel !== undefined && (
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/30 shrink-0">
                    ADM {c.minAdminLevel}+
                  </span>
                )}
                {c.orgs && c.orgs.includes('dps') && c.minOrgRank && (
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-400/30 shrink-0">
                    ДПС {c.minOrgRank}+
                  </span>
                )}
              </button>
            );
          })}
          <div className="text-[9px] text-zinc-500 px-2 pt-0.5 flex justify-between">
            <span>↑↓ Выбор · Tab Автодополнение</span>
            <span>Enter Отправить · Esc Закрыть</span>
          </div>
        </div>
      )}

      {/* Settings Popover */}
      {open && showSettings && (
        <div className="rounded-lg border border-white/15 bg-[#0e0b1a]/95 backdrop-blur-md p-3 text-[11px] text-zinc-200 space-y-2.5 shadow-xl">
          <div className="flex items-center justify-between font-semibold text-white">
            <span>Настройки чата</span>
            <button type="button" onClick={() => setShowSettings(false)} className="text-zinc-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-400">Размер</span>
            <div className="flex gap-1">
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => onUpdateSettings({ chatSize: sz })}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    uiSettings.chatSize === sz
                      ? 'bg-violet-600/60 border-violet-400 text-white'
                      : 'border-white/15 text-zinc-400 hover:text-white'
                  }`}
                >
                  {sz === 'sm' ? 'Мал' : sz === 'md' ? 'Сред' : 'Бол'}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-zinc-400">Позиция</span>
            <div className="flex gap-1">
              {([
                ['top-left', 'Сверху'],
                ['bottom-left', 'Снизу'],
              ] as const).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => onUpdateSettings({ chatPosition: val })}
                  className={`px-2 py-0.5 rounded border text-[10px] ${
                    uiSettings.chatPosition === val
                      ? 'bg-violet-600/60 border-violet-400 text-white'
                      : 'border-white/15 text-zinc-400 hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Прозрачность</span>
              <span className="text-white">{Math.round(uiSettings.chatOpacity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.15}
              max={0.95}
              step={0.05}
              value={uiSettings.chatOpacity}
              onChange={(e) => onUpdateSettings({ chatOpacity: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Строк на экране</span>
              <span className="text-white">{uiSettings.chatMaxLines}</span>
            </div>
            <input
              type="range"
              min={4}
              max={16}
              step={1}
              value={uiSettings.chatMaxLines}
              onChange={(e) => onUpdateSettings({ chatMaxLines: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </label>
          <label className="block space-y-1">
            <div className="flex justify-between text-zinc-400">
              <span>Шрифт</span>
              <span className="text-white">{Math.round(uiSettings.chatFontScale * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.85}
              max={1.3}
              step={0.05}
              value={uiSettings.chatFontScale}
              onChange={(e) => onUpdateSettings({ chatFontScale: Number(e.target.value) })}
              className="w-full accent-violet-500"
            />
          </label>
        </div>
      )}

      {/* Active Input Bar OR Compact Prompt */}
      {open ? (
        <div className="flex items-center gap-1.5 rounded-lg border border-violet-400/50 bg-[#0d0a18]/92 backdrop-blur-md px-2 py-1.5 shadow-lg">
          <input
            ref={inputRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={220}
            placeholder="Сообщение или /команда..."
            className="flex-1 bg-transparent text-white placeholder-zinc-500 outline-none text-[12px]"
          />
          <button
            type="button"
            onClick={() => setShowSettings((s) => !s)}
            className="p-1 text-zinc-400 hover:text-violet-300 transition"
            title="Настройки чата"
          >
            <Settings2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={submit}
            className="p-1 text-violet-300 hover:text-white transition"
            title="Отправить"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => onOpen('')}
          className="pointer-events-auto self-start text-[10px] text-zinc-300/75 hover:text-white bg-black/35 hover:bg-black/55 px-2 py-0.5 rounded border border-white/10 transition"
        >
          T — Чат · / — Команды
        </button>
      )}
    </div>
  );
}
