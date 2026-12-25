import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Briefcase,
  Car,
  ChevronDown,
  ChevronUp,
  LogOut,
  Map as MapIcon,
  MessageSquare,
  Settings,
  Shield,
  Smartphone as PhoneIcon,
  Users,
} from 'lucide-react';
import {
  ADMIN_RANK_LEVEL,
  AccountPublic,
  ActiveJobMission,
  BusinessState,
  CharacterAppearance,
  CharacterData,
  ChatChannel,
  ChatMessage,
  CityEvent,
  ClassifiedAd,
  FamilyState,
  FixedNpcDef,
  GraphicsQuality,
  NewsItem,
  OrganizationState,
  PropertyState,
  RemotePlayerState,
  SpeedCamera,
  UiSettings,
  WeatherType,
  WorldPropState,
} from './shared/types';
import {
  FIXED_NPCS,
  JOB_CATALOG,
  POINTS_OF_INTEREST,
  PointOfInterest,
  formatGameTime,
  formatMoney,
} from './shared/worldData';
import {
  BuildingDoorDef,
  DEFAULT_UI_SETTINGS,
  computeGpsRoute,
} from './shared/trafficAndNav';
import { GameViewport, PlayerHudTelemetry } from './components/GameViewport';
import { Minimap } from './components/Minimap';
import { InventoryOverlay } from './components/InventoryOverlay';
import { Smartphone } from './components/Smartphone';
import { AdminOverviewData, CityModals, ModalType } from './components/CityModals';
import { AuthScreen } from './components/AuthScreen';
import { NpcModal } from './components/NpcModal';
import { CompactChat } from './components/CompactChat';
import { GpsModal, GpsTarget } from './components/GpsModal';
import { ClothingStoreModal } from './components/ClothingStoreModal';
import { SpeedCameraModal } from './components/SpeedCameraModal';
import { AudioSettings, soundEngine } from './game/audio';

const DEFAULT_APPEARANCE: CharacterAppearance = {
  gender: 'male',
  skinColor: '#f4ccb0',
  hairStyle: 2,
  hairColor: '#241c2c',
  eyeColor: '#38bdf8',
  build: 'average',
  jacketColor: '#6d28d9',
  shirtColor: '#f1f5f9',
  pantsColor: '#1e293b',
  shoeColor: '#f1f5f9',
  accessory: 'none',
  hat: 'none',
  glasses: 'none',
  chain: 'none',
  watch: 'none',
  jewelry: 'none',
};

function DotMeter({ value, color, label }: { value: number; color: string; label: string }) {
  const filled = Math.round((Math.max(0, Math.min(100, value)) / 100) * 5);
  return (
    <div className="flex items-center gap-1.5" title={`${label}: ${Math.round(value)}%`}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <span
          key={idx}
          className="w-3.5 h-3.5 rounded-full transition-opacity"
          style={{
            backgroundColor: idx < filled ? color : 'rgba(255,255,255,0.16)',
            boxShadow: idx < filled ? '0 2px 6px rgba(0,0,0,0.45)' : 'none',
          }}
        />
      ))}
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState<string | null>(null);
  const [account, setAccount] = useState<AccountPublic | null>(null);
  const [characters, setCharacters] = useState<CharacterData[]>([]);
  const [character, setCharacter] = useState<CharacterData | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Live world & multiplayer state
  const [remotePlayers, setRemotePlayers] = useState<RemotePlayerState[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [ads, setAds] = useState<ClassifiedAd[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [events, setEvents] = useState<CityEvent[]>([]);
  const [orgStates, setOrgStates] = useState<Record<string, OrganizationState>>({});
  const [propertyStates, setPropertyStates] = useState<Record<string, PropertyState>>({});
  const [businessStates, setBusinessStates] = useState<Record<string, BusinessState>>({});
  const [families, setFamilies] = useState<FamilyState[]>([]);
  const [speedCameras, setSpeedCameras] = useState<SpeedCamera[]>([]);
  const [knockedProps, setKnockedProps] = useState<Record<string, WorldPropState>>({});
  const [activeInteriorId, setActiveInteriorId] = useState<string | null>(null);
  const [doorFading, setDoorFading] = useState(false);
  const [gameTimeMinutes, setGameTimeMinutes] = useState(18 * 60 + 55);
  const [weather, setWeather] = useState<WeatherType>('clear');
  const [onlineCount, setOnlineCount] = useState(1);
  const [announcement, setAnnouncement] = useState<string | null>(null);

  // UI & overlay state
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);
  const [gpsOpen, setGpsOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatPrefill, setChatPrefill] = useState('');
  const [clothingModal, setClothingModal] = useState<'store' | 'wardrobe' | null>(null);
  const [radarOpen, setRadarOpen] = useState(false);
  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [uiSettings, setUiSettings] = useState<UiSettings>(DEFAULT_UI_SETTINGS);
  const [activeNpc, setActiveNpc] = useState<FixedNpcDef | null>(null);
  const [frozen, setFrozen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [adminData, setAdminData] = useState<AdminOverviewData | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [graphics, setGraphics] = useState<GraphicsQuality>('medium');
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(soundEngine.settings);
  const [waypoint, setWaypoint] = useState<GpsTarget | null>({
    x: -81.5,
    z: 34,
    label: 'Правительство (Паспорт)',
    mode: 'drive',
  });
  const [activeMission, setActiveMission] = useState<ActiveJobMission | null>(null);
  const [teleportTarget, setTeleportTarget] = useState<{ x: number; z: number; seq: number } | null>(null);

  const [telemetry, setTelemetry] = useState<PlayerHudTelemetry>({
    x: 0,
    y: 0,
    z: 46,
    rotY: Math.PI,
    speedKmh: 0,
    inVehicle: false,
    vehicleLabel: null,
    vehicleFuel: 100,
    vehicleCondition: 100,
    vehicleLights: true,
    nearbyPoi: null,
    nearbyNpc: null,
    nearbyDoor: null,
    nearbyInteriorExit: null,
    nearbyInteriorAction: null,
    nearbyCameraSpot: null,
    activeInteriorId: null,
    activeInteriorName: null,
    speedLimitKmh: 60,
    roadLabel: 'Центральный бульвар',
    signalColor: null,
    cameraMode: 'third',
    pointerLocked: false,
  });

  const wsRef = useRef<WebSocket | null>(null);
  const toastTimerRef = useRef<number>(0);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
  }, []);

  const api = useCallback(
    async <T = Record<string, unknown>,>(path: string, options: RequestInit = {}): Promise<T> => {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...(options.headers as Record<string, string> | undefined),
      };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(path, { ...options, headers });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Ошибка сервера.');
      }
      return data as T;
    },
    [token],
  );

  // Sync session info when token changes (in-memory only)
  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setAccount(data.account);
        setCharacters(data.characters || []);
        const found = (data.characters || []).find((c: CharacterData) => c.id === data.activeCharId);
        if (found) {
          setCharacter(found);
          setFrozen(Boolean(found.frozen));
        }
      })
      .catch(() => {
        setToken(null);
      });
  }, [token]);

  // Fetch world meta when signed in
  const refreshWorldMeta = useCallback(async () => {
    if (!token) return;
    try {
      const meta = await api<{
        ads: ClassifiedAd[];
        news: NewsItem[];
        events: CityEvent[];
        orgStates: Record<string, OrganizationState>;
        propertyStates: Record<string, PropertyState>;
        businessStates: Record<string, BusinessState>;
        families: FamilyState[];
        speedCameras?: SpeedCamera[];
        knockedProps?: Record<string, WorldPropState>;
        world: { gameTimeMinutes: number; weather: WeatherType; onlineCount: number; serverAnnouncement: string | null };
      }>('/api/world/meta');
      setAds(meta.ads);
      setNews(meta.news);
      setEvents(meta.events);
      setOrgStates(meta.orgStates);
      setPropertyStates(meta.propertyStates);
      setBusinessStates(meta.businessStates);
      setFamilies(meta.families);
      if (meta.speedCameras) setSpeedCameras(meta.speedCameras);
      if (meta.knockedProps) setKnockedProps(meta.knockedProps);
      setGameTimeMinutes(meta.world.gameTimeMinutes);
      setWeather(meta.world.weather);
      setOnlineCount(Math.max(1, meta.world.onlineCount));
      setAnnouncement(meta.world.serverAnnouncement);
    } catch {
      // ignore transient error
    }
  }, [api, token]);

  useEffect(() => {
    if (character) {
      refreshWorldMeta();
      if (character.uiSettings) {
        setUiSettings({ ...DEFAULT_UI_SETTINGS, ...character.uiSettings });
      }
    }
  }, [character?.id, refreshWorldMeta]);

  // Real-time WebSocket connection (with auto-reconnect!)
  useEffect(() => {
    if (!token || !character) return;
    let closedByUser = false;
    let retryTimer = 0;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data);
          if (msg.type === 'init') {
            const p = msg.payload;
            setRemotePlayers((p.players || []).filter((pl: RemotePlayerState) => pl.charId !== character.id));
            setChatMessages(p.chatHistory || []);
            if (p.speedCameras) setSpeedCameras(p.speedCameras);
            if (p.knockedProps) setKnockedProps(p.knockedProps);
            if (p.world) {
              setGameTimeMinutes(p.world.gameTimeMinutes);
              setWeather(p.world.weather);
              setOnlineCount(Math.max(1, p.world.onlineCount));
              setAnnouncement(p.world.serverAnnouncement);
            }
          } else if (msg.type === 'prop:updated') {
            const st = msg.payload as WorldPropState;
            setKnockedProps((prev) => ({ ...prev, [st.id]: st }));
          } else if (msg.type === 'camera:updated') {
            if (Array.isArray(msg.payload)) setSpeedCameras(msg.payload);
          } else if (msg.type === 'gps:open') {
            setChatOpen(false);
            setInventoryOpen(false);
            setPhoneOpen(false);
            setGpsOpen(true);
          } else if (msg.type === 'radar:open') {
            setChatOpen(false);
            setInventoryOpen(false);
            setPhoneOpen(false);
            setSelectedSpotId(null);
            setRadarOpen(true);
          } else if (msg.type === 'player:joined' || msg.type === 'player:moved') {
            const rp = msg.payload as RemotePlayerState;
            if (rp.charId === character.id) return;
            setRemotePlayers((prev) => {
              const idx = prev.findIndex((x) => x.charId === rp.charId);
              if (idx === -1) return [...prev, rp];
              const copy = prev.slice();
              copy[idx] = rp;
              return copy;
            });
          } else if (msg.type === 'player:left') {
            setRemotePlayers((prev) => prev.filter((x) => x.charId !== msg.payload.charId));
          } else if (msg.type === 'chat:message') {
            const cm = msg.payload as ChatMessage;
            setChatMessages((prev) => {
              if (prev.some((x) => x.id === cm.id)) return prev;
              return [...prev.slice(-90), cm];
            });
          } else if (msg.type === 'world:tick') {
            const w = msg.payload;
            setGameTimeMinutes(w.gameTimeMinutes);
            setWeather(w.weather);
            setOnlineCount(Math.max(1, w.onlineCount));
            setAnnouncement(w.serverAnnouncement);
            if (w.activeEvents) setEvents(w.activeEvents);
          } else if (msg.type === 'character:updated') {
            setCharacter(msg.payload);
            setFrozen(Boolean(msg.payload?.frozen));
          } else if (msg.type === 'event:updated') {
            setEvents(msg.payload);
          } else if (msg.type === 'admin:open') {
            setActiveNpc(null);
            setInventoryOpen(false);
            setPhoneOpen(false);
            setChatOpen(false);
            setGpsOpen(false);
            setModal('admin');
          } else if (msg.type === 'player:teleport') {
            setActiveInteriorId(null);
            setTeleportTarget({ x: msg.payload.x, z: msg.payload.z, seq: Date.now() });
          } else if (msg.type === 'player:freeze') {
            const isFrozen = Boolean(msg.payload.frozen);
            setFrozen(isFrozen);
            showToast(isFrozen ? 'Вы заморожены администратором.' : 'Заморозка снята.');
          } else if (msg.type === 'player:kick') {
            closedByUser = true;
            setToken(null);
            setAccount(null);
            setCharacter(null);
            setCharacters([]);
            setActiveNpc(null);
            setModal(null);
            setGpsOpen(false);
            setChatOpen(false);
            setClothingModal(null);
            setRadarOpen(false);
            setActiveInteriorId(null);
            setInventoryOpen(false);
            setPhoneOpen(false);
            setFrozen(false);
            showToast(msg.payload?.reason || 'Вы отключены администратором.');
          } else if (msg.type === 'notification') {
            showToast(msg.payload.text);
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onclose = () => {
        if (!closedByUser) {
          retryTimer = window.setTimeout(connect, 2200);
        }
      };
    };

    connect();
    return () => {
      closedByUser = true;
      window.clearTimeout(retryTimer);
      if (wsRef.current) wsRef.current.close();
      wsRef.current = null;
    };
  }, [token, character?.id, showToast]);

  // Global hotkeys (I, P, M, T, Escape)
  const openPhoneGuarded = useCallback(() => {
    if (!character) return;
    if (!character.docs.hasPhone) {
      setWaypoint({ x: 14, z: -12, label: 'Магазин электроники G-Store', mode: 'drive' });
      showToast('Сначала купите смартфон G-Phone в магазине электроники G-Store.');
      return;
    }
    setActiveNpc(null);
    setInventoryOpen(false);
    setChatOpen(false);
    setGpsOpen(false);
    setPhoneOpen((v) => !v);
  }, [character, showToast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!character) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        if (e.code === 'Escape') {
          target.blur();
          setModal(null);
          setActiveNpc(null);
        }
        return;
      }

      if (e.code === 'Escape') {
        setInventoryOpen(false);
        setPhoneOpen(false);
        setModal(null);
        setGpsOpen(false);
        setChatOpen(false);
        setClothingModal(null);
        setRadarOpen(false);
        setActiveNpc(null);
      } else if (e.code === 'KeyI' || e.code === 'Tab') {
        e.preventDefault();
        soundEngine.playClick();
        setModal(null);
        setGpsOpen(false);
        setChatOpen(false);
        setClothingModal(null);
        setRadarOpen(false);
        setActiveNpc(null);
        setInventoryOpen((v) => !v);
      } else if (e.code === 'KeyP') {
        soundEngine.playClick();
        openPhoneGuarded();
      } else if (e.code === 'KeyM') {
        soundEngine.playClick();
        setInventoryOpen(false);
        setActiveNpc(null);
        setChatOpen(false);
        setModal(null);
        setGpsOpen((v) => !v);
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        setInventoryOpen(false);
        setActiveNpc(null);
        setChatPrefill('');
        setChatOpen(true);
      } else if (e.key === '/') {
        e.preventDefault();
        setInventoryOpen(false);
        setActiveNpc(null);
        setChatPrefill('/');
        setChatOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [character, openPhoneGuarded]);

  // Load admin data whenever admin modal opens
  const loadAdminOverview = useCallback(async () => {
    try {
      const data = await api<AdminOverviewData>('/api/admin/overview');
      setAdminData(data);
    } catch {
      setAdminData(null);
    }
  }, [api]);

  useEffect(() => {
    if (modal === 'admin') {
      loadAdminOverview();
    }
  }, [modal, loadAdminOverview]);

  // Handlers (session token kept in memory only — no localStorage persistence)
  const handleLogin = async (login: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ login, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setToken(data.token);
      setAccount(data.account);
      setCharacters(data.characters);
      if (data.characters[0]) {
        setCharacter(data.characters[0]);
        setFrozen(Boolean(data.characters[0].frozen));
      }
    } catch (e) {
      setAuthError((e as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (username: string, email: string, password: string) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setToken(data.token);
      setAccount(data.account);
      setCharacters([]);
    } catch (e) {
      setAuthError((e as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGuest = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/auth/guest', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setToken(data.token);
      setAccount(data.account);
      setCharacters([]);
    } catch (e) {
      setAuthError((e as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSelectChar = async (charId: string) => {
    try {
      const data = await api<{ character: CharacterData }>('/api/characters/select', {
        method: 'POST',
        body: JSON.stringify({ charId }),
      });
      setCharacter(data.character);
      setFrozen(Boolean(data.character.frozen));
    } catch (e) {
      setAuthError((e as Error).message);
    }
  };

  const handleCreateChar = async (firstName: string, lastName: string, appearance: CharacterAppearance) => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const data = await api<{ character: CharacterData }>('/api/characters', {
        method: 'POST',
        body: JSON.stringify({ firstName, lastName, appearance }),
      });
      setCharacter(data.character);
      setFrozen(Boolean(data.character.frozen));
      setCharacters((prev) => [...prev, data.character]);
      soundEngine.unlock();
      setWaypoint({ x: -81.5, z: 34, label: 'Правительство (Паспорт)', mode: 'drive' });
      showToast('Добро пожаловать в GRE4KA RP! Оформите паспорт в Правительстве и купите G-Phone в G-Store.');
    } catch (e) {
      setAuthError((e as Error).message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setToken(null);
    setAccount(null);
    setCharacter(null);
    setCharacters([]);
    setModal(null);
    setActiveNpc(null);
    setInventoryOpen(false);
    setPhoneOpen(false);
    setFrozen(false);
  };

  const handleInteractPoi = useCallback(
    async (poi: PointOfInterest) => {
      if (poi.type === 'fishing') {
        try {
          const data = await api<{ character: CharacterData; message: string }>('/api/activity/fish', {
            method: 'POST',
          });
          setCharacter(data.character);
          soundEngine.playCash();
          showToast(data.message);
        } catch (e) {
          showToast((e as Error).message);
        }
        return;
      }
      if (poi.type === 'gas') {
        if (!character?.vehicles[0]) {
          showToast('Для заправки сначала приобретите личный автомобиль в автосалоне.');
          return;
        }
        try {
          const data = await api<{ character: CharacterData; message: string }>('/api/vehicles/tune', {
            method: 'POST',
            body: JSON.stringify({ vehicleId: character.vehicles[0].id, op: 'refuel' }),
          });
          setCharacter(data.character);
          soundEngine.playCash();
          showToast(data.message);
        } catch (e) {
          showToast((e as Error).message);
        }
        return;
      }
      if (poi.type === 'shop' || poi.type === 'cafe') setModal('shop');
      else if (poi.type === 'bank' || poi.type === 'atm') setModal('bank');
      else if (poi.type === 'dealership') setModal('dealership');
      else if (poi.type === 'sto') setModal('sto');
      else if (poi.type === 'clothing') setClothingModal('store');
      else if (poi.type === 'jobs' || poi.type === 'warehouse') setModal('jobs');
      else if (poi.type === 'property' || poi.type === 'business') setModal('properties');
      else if (poi.type === 'police' || poi.type === 'faction_hq') setModal('orgs');
      else if (poi.type === 'electronics') {
        const npc = FIXED_NPCS.find((n) => n.id === 'npc_electronics');
        if (npc) setActiveNpc(npc);
        else showToast('Подойдите к продавцу в магазине электроники G-Store.');
      } else if (poi.type === 'drivingschool') {
        const npc = FIXED_NPCS.find((n) => n.id === 'npc_driving_instructor');
        if (npc) setActiveNpc(npc);
        else showToast('Подойдите к инструктору автошколы GRE4KA.');
      } else if (poi.type === 'cityhall' || poi.type === 'hospital') setModal('docs');
      else if (poi.type === 'entertainment') setModal('quests');
    },
    [api, character?.vehicles, showToast],
  );

  const handleStartJobMission = (jobId: string) => {
    const job = JOB_CATALOG.find((j) => j.id === jobId);
    if (!job) return;
    const targets = POINTS_OF_INTEREST.filter((p) => p.type !== 'fishing');
    const dest = targets[Math.floor(Math.random() * targets.length)];
    setActiveMission({
      jobId: job.id,
      title: `Заказ: ${job.name}`,
      description: `Доставьте заказ к точке «${dest.shortLabel}»`,
      pickupX: job.hqX,
      pickupZ: job.hqZ,
      targetX: dest.x,
      targetZ: dest.z,
      stage: 'deliver',
      reward: job.basePay,
      xpReward: job.xpPerShift,
      startedAt: Date.now(),
    });
    setWaypoint({ x: dest.x, z: dest.z, label: dest.shortLabel, mode: 'drive' });
    showToast(`Заказ принят! Следуйте по маршруту GPS к «${dest.shortLabel}».`);
  };

  const missionLockRef = useRef(false);
  const handleReachMission = useCallback(async () => {
    if (!activeMission || missionLockRef.current) return;
    missionLockRef.current = true;
    const missionJobId = activeMission.jobId;
    setActiveMission(null);
    setWaypoint(null);
    try {
      const data = await api<{ character: CharacterData; message: string }>('/api/jobs/complete', {
        method: 'POST',
        body: JSON.stringify({ jobId: missionJobId }),
      });
      setCharacter(data.character);
      soundEngine.playCash();
      showToast(data.message);
    } catch (e) {
      showToast((e as Error).message);
    } finally {
      window.setTimeout(() => {
        missionLockRef.current = false;
      }, 1500);
    }
  }, [activeMission, api, showToast]);

  const handleMoveBroadcast = useCallback((state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    moving: boolean;
    sprinting: boolean;
    vehicleId: string | null;
    vehicleModelId: string | null;
    vehicleColor: string | null;
    vehicleLights: boolean;
    interiorId: string | null;
  }) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'player:move', payload: state }));
    }
  }, []);

  const handleEnterInterior = useCallback((door: BuildingDoorDef) => {
    setDoorFading(true);
    window.setTimeout(() => {
      setActiveInteriorId(door.id);
      showToast(`Вы вошли: ${door.name}`);
      window.setTimeout(() => setDoorFading(false), 180);
    }, 150);
  }, [showToast]);

  const handleExitInterior = useCallback((door: BuildingDoorDef) => {
    setDoorFading(true);
    window.setTimeout(() => {
      setActiveInteriorId(null);
      showToast(`Вы вышли на улицу из «${door.name}»`);
      window.setTimeout(() => setDoorFading(false), 180);
    }, 150);
  }, [showToast]);

  const handleInteriorAction = useCallback((door: BuildingDoorDef) => {
    if (door.actionModal === 'clothing') {
      setClothingModal('store');
    } else if (door.actionModal === 'electronics') {
      const npc = FIXED_NPCS.find((n) => n.id === 'npc_electronics');
      if (npc) setActiveNpc(npc);
    } else if (door.actionModal) {
      setModal(door.actionModal);
    }
  }, []);

  const handlePropHit = useCallback(async (propId: string, dirX: number, dirZ: number) => {
    setKnockedProps((prev) => ({
      ...prev,
      [propId]: { id: propId, knocked: true, fallDirX: dirX, fallDirZ: dirZ, knockedAt: new Date().toISOString() },
    }));
    try {
      await api('/api/world/prop-hit', {
        method: 'POST',
        body: JSON.stringify({ propId, fallDirX: dirX, fallDirZ: dirZ }),
      });
    } catch {
      // ignore if offline
    }
  }, [api]);

  const handleVehicleDamage = useCallback(async (
    vehicleId: string,
    amount: number,
    part?: 'engine' | 'body' | 'wheels' | 'suspension' | 'lights',
  ) => {
    try {
      const data = await api<{ character: CharacterData }>('/api/vehicles/damage', {
        method: 'POST',
        body: JSON.stringify({ vehicleId, amount, part }),
      });
      setCharacter(data.character);
    } catch {
      // ignore transient damage sync error
    }
  }, [api]);

  const handleTrafficViolation = useCallback(async (
    type: 'red_light' | 'speeding',
    info: {
      location: string;
      speedKmh?: number;
      limitKmh?: number;
      cameraId?: string;
      intersectionId?: string;
      axis?: 'ns' | 'ew';
      x?: number;
      z?: number;
      vehiclePlate?: string;
    },
  ) => {
    try {
      const data = await api<{ character: CharacterData; message: string }>('/api/traffic/violation', {
        method: 'POST',
        body: JSON.stringify({ violationType: type, ...info }),
      });
      setCharacter(data.character);
      soundEngine.playFine();
      showToast(data.message);
    } catch {
      // ignore if cooldown or rejected by server validation
    }
  }, [api, showToast]);

  const handlePayFine = useCallback(async (fineId?: string) => {
    try {
      const data = await api<{ character: CharacterData; message: string }>('/api/fines/pay', {
        method: 'POST',
        body: JSON.stringify({ fineId }),
      });
      setCharacter(data.character);
      soundEngine.playCash();
      showToast(data.message);
    } catch (e) {
      showToast((e as Error).message);
    }
  }, [api, showToast]);

  const handleUpdateUiSettings = useCallback(async (patch: Partial<UiSettings>) => {
    setUiSettings((prev) => {
      const next = { ...prev, ...patch };
      if (token && character) {
        api('/api/ui/settings', {
          method: 'POST',
          body: JSON.stringify(next),
        }).catch(() => {});
      }
      return next;
    });
  }, [api, token, character]);

  // Live A* GPS Route (strictly along road/sidewalk graph, auto-clears on arrival!)
  const gpsRoute = waypoint && !activeInteriorId
    ? computeGpsRoute(telemetry.x, telemetry.z, waypoint.x, waypoint.z, waypoint.mode)
    : null;

  useEffect(() => {
    if (waypoint && !activeInteriorId && Math.hypot(waypoint.x - telemetry.x, waypoint.z - telemetry.z) < 8) {
      setWaypoint(null);
      showToast(`Вы прибыли: ${waypoint.label}`);
    }
  }, [telemetry.x, telemetry.z, waypoint, activeInteriorId, showToast]);

  const inputBlocked = Boolean(inventoryOpen || modal || phoneOpen || activeNpc || gpsOpen || chatOpen || clothingModal || radarOpen);
  const isFrozen = frozen || Boolean(character?.frozen);
  const myAdminLevel = account ? ADMIN_RANK_LEVEL[account.adminRank] : 0;
  const canManageRadar = Boolean(
    character &&
      character.organizationId &&
      ['dps', 'police', 'mvd', 'pps'].includes(character.organizationId) &&
      character.organizationRank >= 2,
  );
  const hasCameraItem = Boolean(
    character && character.inventory.some((it) => it && it.defId === 'speed_camera'),
  );

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120f1c]">
      {/* Persistent full-screen Stylized Urban 3D Canvas */}
      <GameViewport
        mode={character ? 'play' : 'menu'}
        appearance={character?.appearance || DEFAULT_APPEARANCE}
        playerName={character ? `${character.firstName} ${character.lastName}` : 'GRE4KA'}
        spawnPos={character?.position || { x: 0, y: 0, z: 46, rotY: Math.PI }}
        ownedVehicles={character?.vehicles || []}
        activeVehicleId={null}
        remotePlayers={remotePlayers}
        gameTimeMinutes={gameTimeMinutes}
        weather={weather}
        graphics={graphics}
        uiSettings={uiSettings}
        knockedProps={knockedProps}
        speedCameras={speedCameras}
        activeInteriorId={activeInteriorId}
        activeMission={activeMission}
        inputBlocked={inputBlocked}
        frozen={isFrozen}
        teleportTarget={teleportTarget}
        onTelemetry={setTelemetry}
        onMoveBroadcast={handleMoveBroadcast}
        onInteractPoi={handleInteractPoi}
        onInteractNpc={(npc) => {
          if (npc.role === 'clothing_seller') {
            setModal(null);
            setInventoryOpen(false);
            setPhoneOpen(false);
            setClothingModal('store');
            return;
          }
          setModal(null);
          setInventoryOpen(false);
          setPhoneOpen(false);
          setActiveNpc(npc);
        }}
        onEnterInterior={handleEnterInterior}
        onExitInterior={handleExitInterior}
        onInteriorAction={handleInteriorAction}
        onSelectCameraSpot={(spotId) => {
          setSelectedSpotId(spotId);
          setRadarOpen(true);
        }}
        onPropHit={handlePropHit}
        onVehicleDamage={handleVehicleDamage}
        onTrafficViolation={handleTrafficViolation}
        onReachMission={handleReachMission}
      />

      {/* Smooth Door Transition Fade */}
      {doorFading && (
        <div className="pointer-events-none fixed inset-0 z-[60] bg-black/85 transition-opacity duration-200" />
      )}

      {/* Auth / Character Creation Overlay */}
      {!character && (
        <AuthScreen
          account={account}
          characters={characters}
          loading={authLoading}
          error={authError}
          onLogin={handleLogin}
          onRegister={handleRegister}
          onGuest={handleGuest}
          onSelectChar={handleSelectChar}
          onCreateChar={handleCreateChar}
        />
      )}

      {/* IN-GAME HUD (strictly unobtrusive, matches approved references!) */}
      {character && (
        <>
          {/* Top-Left: Live GPS Minimap */}
          <div className="fixed top-4 left-4 z-20 flex flex-col gap-2">
            <Minimap
              x={telemetry.x}
              z={telemetry.z}
              rotY={telemetry.rotY}
              waypoint={waypoint}
              route={gpsRoute}
              speedCameras={speedCameras}
              speedLimitKmh={telemetry.speedLimitKmh}
              inVehicle={telemetry.inVehicle}
              onOpenMap={() => setGpsOpen(true)}
            />
            {activeMission && (
              <div className="px-3 py-1.5 rounded-lg bg-[#161520]/88 border border-amber-400/45 text-[11px] text-amber-200 max-w-[200px]">
                <div className="font-semibold truncate">{activeMission.title}</div>
                <div className="text-white/75 truncate">{activeMission.description}</div>
              </div>
            )}
          </div>

          {/* Top-Right: Exact 3-row 5-dot stat indicators + quiet cash/time line */}
          <div className="fixed top-4 right-5 z-20 flex flex-col items-end gap-2">
            <div className="space-y-1.5">
              <DotMeter value={character.needs.hp} color="#ef4444" label="Здоровье" />
              <DotMeter value={character.needs.hunger} color="#a47c5d" label="Голод" />
              <DotMeter value={character.needs.thirst} color="#0ea5e9" label="Жажда" />
            </div>
            <div className="mt-1 px-2.5 py-1 rounded-lg bg-[#14131e]/75 border border-white/10 flex items-center gap-2.5 text-xs font-mono-num text-white/90">
              <span className="text-emerald-300 font-semibold">{formatMoney(character.cash)}</span>
              <span className="text-white/30">·</span>
              <span>{formatGameTime(gameTimeMinutes)}</span>
              <span className="text-white/30">·</span>
              <span className="text-violet-300">{onlineCount} онл.</span>
            </div>
          </div>

          {/* Center announcement banner (only if admin sets one) */}
          {announcement && (
            <div className="fixed top-4 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-xl bg-violet-950/90 border border-violet-400/45 text-xs text-violet-100 max-w-md text-center">
              {announcement}
            </div>
          )}

          {/* Crosshair: STRICTLY visible ONLY in FIRST-PERSON mode when menus are closed! */}
          {!inputBlocked && telemetry.cameraMode === 'first' && (
            <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 20 20" className="opacity-85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                <line x1="10" y1="3" x2="10" y2="17" stroke="white" strokeWidth="1.8" />
                <line x1="3" y1="10" x2="17" y2="10" stroke="white" strokeWidth="1.8" />
              </svg>
            </div>
          )}

          {/* Frozen warning banner */}
          {isFrozen && (
            <div className="fixed top-24 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-rose-950/92 border border-rose-400/55 text-xs font-semibold text-rose-100">
              Ваш персонаж заморожен администратором. Передвижение временно заблокировано.
            </div>
          )}

          {/* Nearby Door / Interior Exit / Action / Camera / NPC / POI Interaction Prompt */}
          {!inputBlocked && telemetry.nearbyInteriorExit ? (
            <button
              type="button"
              onClick={() => handleExitInterior(telemetry.nearbyInteriorExit!)}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-violet-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-violet-600 font-mono-num text-xs font-bold">E</span>
              <span>Выйти на улицу</span>
            </button>
          ) : !inputBlocked && telemetry.nearbyInteriorAction ? (
            <button
              type="button"
              onClick={() => handleInteriorAction(telemetry.nearbyInteriorAction!)}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-fuchsia-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-fuchsia-600 font-mono-num text-xs font-bold">E</span>
              <span>{telemetry.nearbyInteriorAction.actionLabel || 'Взаимодействовать'}</span>
            </button>
          ) : !inputBlocked && telemetry.nearbyCameraSpot ? (
            <button
              type="button"
              onClick={() => {
                setSelectedSpotId(telemetry.nearbyCameraSpot!.spot.id);
                setRadarOpen(true);
              }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-sky-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-sky-600 font-mono-num text-xs font-bold">E</span>
              <span>
                {telemetry.nearbyCameraSpot.camera
                  ? `Камера ДПС №${telemetry.nearbyCameraSpot.spot.number} (${telemetry.nearbyCameraSpot.camera.speedLimit} км/ч)`
                  : `Пост камеры ДПС №${telemetry.nearbyCameraSpot.spot.number}`}
              </span>
            </button>
          ) : !inputBlocked && telemetry.nearbyDoor && !telemetry.inVehicle ? (
            <button
              type="button"
              onClick={() => handleEnterInterior(telemetry.nearbyDoor!)}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-violet-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-violet-600 font-mono-num text-xs font-bold">E</span>
              <span>Войти: {telemetry.nearbyDoor.name}</span>
            </button>
          ) : !inputBlocked && telemetry.nearbyNpc ? (
            <button
              type="button"
              onClick={() => {
                if (telemetry.nearbyNpc!.role === 'clothing_seller') setClothingModal('store');
                else setActiveNpc(telemetry.nearbyNpc!);
              }}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-violet-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-violet-600 font-mono-num text-xs font-bold">E</span>
              <span>Поговорить: {telemetry.nearbyNpc.name}</span>
              <span className="text-xs text-white/55">· {telemetry.nearbyNpc.title}</span>
            </button>
          ) : !inputBlocked && telemetry.nearbyPoi ? (
            <button
              type="button"
              onClick={() => handleInteractPoi(telemetry.nearbyPoi!)}
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 px-5 py-2.5 rounded-2xl gre4ka-panel flex items-center gap-3 text-sm font-medium text-white hover:border-violet-400 transition-colors cursor-pointer"
            >
              <span className="px-2 py-0.5 rounded bg-violet-600 font-mono-num text-xs font-bold">E</span>
              <span>{telemetry.nearbyPoi.actionLabel}</span>
              <span className="text-xs text-white/50">· {telemetry.nearbyPoi.name}</span>
            </button>
          ) : null}

          {/* Compact Minecraft-style Corner RP Chat with RBAC Autocomplete */}
          <CompactChat
            messages={chatMessages}
            open={chatOpen}
            initialText={chatPrefill}
            adminLevel={myAdminLevel}
            orgId={character.organizationId}
            orgRank={character.organizationRank}
            uiSettings={uiSettings}
            onOpen={(prefill) => {
              setChatPrefill(prefill || '');
              setChatOpen(true);
            }}
            onClose={() => setChatOpen(false)}
            onSend={(text, channel) => {
              if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'chat:send', payload: { channel: channel || 'ic', text } }));
              }
            }}
            onUpdateSettings={handleUpdateUiSettings}
          />

          {/* Vehicle Speedometer + PDD Signal & Limit Indicator */}
          {telemetry.inVehicle && !inputBlocked && (
            <div className="fixed bottom-20 right-5 z-20 px-4 py-3 rounded-2xl gre4ka-panel min-w-[180px]">
              <div className="flex items-center justify-between gap-2">
                <div className="text-[10px] text-violet-300 truncate">{telemetry.vehicleLabel}</div>
                {telemetry.signalColor && (
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/40"
                    style={{
                      backgroundColor:
                        telemetry.signalColor === 'red'
                          ? '#ef4444'
                          : telemetry.signalColor === 'yellow'
                            ? '#facc15'
                            : '#22c55e',
                    }}
                    title="Сигнал светофора"
                  />
                )}
              </div>
              <div className="flex items-baseline gap-1.5 mt-0.5">
                <span className={`font-mono-num text-3xl font-bold leading-none ${telemetry.speedKmh > telemetry.speedLimitKmh + 10 ? 'text-rose-400' : 'text-white'}`}>
                  {telemetry.speedKmh}
                </span>
                <span className="text-xs text-white/55">км/ч · лимит {telemetry.speedLimitKmh}</span>
              </div>
              <div className="mt-1 text-[10px] text-zinc-400 truncate">{telemetry.roadLabel}</div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono-num text-white/70">
                <span>Бак {telemetry.vehicleFuel}%</span>
                <span>L: свет · F: выход</span>
              </div>
            </div>
          )}

          {/* Unified Collapsible Bottom Control Dock */}
          <div className="fixed bottom-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((v) => !v)}
              className="mb-1 px-3 py-0.5 rounded-t-lg bg-[#181622]/85 border border-b-0 border-white/15 text-[10px] font-medium text-white/75 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              {dockCollapsed ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
              <span>{dockCollapsed ? 'Меню' : 'Скрыть'}</span>
            </button>

            {!dockCollapsed && (
              <div className="gre4ka-panel rounded-2xl px-2 py-1.5 flex items-center gap-1 max-w-[95vw] overflow-x-auto">
                {[
                  { icon: <Backpack className="w-4 h-4" />, label: 'Инвентарь (I)', onClick: () => { setModal(null); setActiveNpc(null); setInventoryOpen((v) => !v); } },
                  { icon: <PhoneIcon className="w-4 h-4" />, label: 'Телефон (P)', onClick: openPhoneGuarded },
                  { icon: <MapIcon className="w-4 h-4" />, label: 'GPS (M)', onClick: () => setGpsOpen(true) },
                  { icon: <Briefcase className="w-4 h-4" />, label: 'Работа', onClick: () => setModal('jobs') },
                  { icon: <Car className="w-4 h-4" />, label: 'Автосалон', onClick: () => setModal('dealership') },
                  { icon: <Users className="w-4 h-4" />, label: 'Фракции', onClick: () => setModal('orgs') },
                  { icon: <MessageSquare className="w-4 h-4" />, label: 'Чат (T)', onClick: () => { setChatPrefill(''); setChatOpen(true); } },
                  ...(account && account.adminRank !== 'player'
                    ? [{ icon: <Shield className="w-4 h-4" />, label: 'Админ', onClick: () => setModal('admin') }]
                    : []),
                  { icon: <Settings className="w-4 h-4" />, label: 'Опции', onClick: () => setModal('settings') },
                  { icon: <LogOut className="w-4 h-4" />, label: 'Выход', onClick: handleLogout },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      btn.onClick();
                    }}
                    className="px-3 py-1.5 rounded-xl hover:bg-white/10 text-xs font-medium text-white/85 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {btn.icon}
                    <span className="hidden sm:inline">{btn.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Toast Notifications */}
          {toast && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-2xl bg-[#1b162b]/95 border border-violet-400/50 text-xs font-medium text-white shadow-xl">
              {toast}
            </div>
          )}

          {/* APPROVED GLASS-GRAPHITE INVENTORY OVERLAY */}
          {inventoryOpen && (
            <InventoryOverlay
              character={character}
              onClose={() => setInventoryOpen(false)}
              onMoveItem={async (fromSlot, toSlot) => {
                try {
                  const data = await api<{ character: CharacterData }>('/api/inventory/move', {
                    method: 'POST',
                    body: JSON.stringify({ fromSlot, toSlot }),
                  });
                  setCharacter(data.character);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onUseItem={async (uid) => {
                try {
                  const data = await api<{ character: CharacterData; message: string; openPhone?: boolean; openDocs?: boolean }>('/api/inventory/use', {
                    method: 'POST',
                    body: JSON.stringify({ uid }),
                  });
                  setCharacter(data.character);
                  soundEngine.playClick();
                  showToast(data.message);
                  if (data.openPhone) {
                    setInventoryOpen(false);
                    if (data.character.docs.hasPhone) setPhoneOpen(true);
                    else showToast('Сначала купите смартфон G-Phone в магазине электроники G-Store.');
                  } else if (data.openDocs) {
                    setInventoryOpen(false);
                    setModal('docs');
                  }
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSplitItem={async (uid) => {
                try {
                  const data = await api<{ character: CharacterData }>('/api/inventory/split', {
                    method: 'POST',
                    body: JSON.stringify({ uid }),
                  });
                  setCharacter(data.character);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onDropItem={async (uid) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/inventory/drop', {
                    method: 'POST',
                    body: JSON.stringify({ uid }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onOpenSection={(section) => {
                setInventoryOpen(false);
                setModal(section);
              }}
            />
          )}

          {/* VIRTUAL SMARTPHONE G-Phone */}
          {phoneOpen && (
            <Smartphone
              character={character}
              gameTimeMinutes={gameTimeMinutes}
              ads={ads}
              news={news}
              events={events}
              graphics={graphics}
              onChangeGraphics={setGraphics}
              onClose={() => setPhoneOpen(false)}
              onSetWaypoint={(x, z, label) => {
                setWaypoint({ x, z, label, mode: 'drive' });
                showToast(`Маршрут GPS построен: ${label}`);
              }}
              onCreateAd={async (payload) => {
                try {
                  const data = await api<{ character: CharacterData; ads: ClassifiedAd[]; message: string }>('/api/ads/create', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                  setCharacter(data.character);
                  setAds(data.ads);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onBankAction={async (action, amount, target) => {
                try {
                  const data = await api<{ character: CharacterData }>('/api/bank/action', {
                    method: 'POST',
                    body: JSON.stringify({ action, amount, target }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast('Операция выполнена.');
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onCallPhone={async (target) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/phone/call', {
                    method: 'POST',
                    body: JSON.stringify({ target }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSendSms={async (target, text) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/phone/sms', {
                    method: 'POST',
                    body: JSON.stringify({ target, text }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onOpenModal={(m) => setModal(m as ModalType)}
              onPayFine={handlePayFine}
            />
          )}

          {/* CITY SYSTEM MODALS */}
          {account && (
            <CityModals
              modal={modal}
              account={account}
              character={character}
              playerPos={{ x: telemetry.x, z: telemetry.z }}
              orgStates={orgStates}
              propertyStates={propertyStates}
              businessStates={businessStates}
              families={families}
              events={events}
              chatMessages={chatMessages}
              adminData={adminData}
              graphics={graphics}
              audioSettings={audioSettings}
              onClose={() => setModal(null)}
              onBankAction={async (action, amount, target) => {
                try {
                  const data = await api<{ character: CharacterData }>('/api/bank/action', {
                    method: 'POST',
                    body: JSON.stringify({ action, amount, target }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast('Банковская операция выполнена!');
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onShopBuy={async (defId, qty, payment) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/shop/buy', {
                    method: 'POST',
                    body: JSON.stringify({ defId, qty, payment }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onBuyVehicle={async (modelId, color) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/vehicles/buy', {
                    method: 'POST',
                    body: JSON.stringify({ modelId, color }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSellVehicle={async (vehicleId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/vehicles/sell', {
                    method: 'POST',
                    body: JSON.stringify({ vehicleId }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onTuneVehicle={async (vehicleId, op, value) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/vehicles/tune', {
                    method: 'POST',
                    body: JSON.stringify({ vehicleId, op, value }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onHireJob={async (jobId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/jobs/hire', {
                    method: 'POST',
                    body: JSON.stringify({ jobId }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onStartJobMission={handleStartJobMission}
              onBuyProperty={async (propertyId) => {
                try {
                  const data = await api<{ character: CharacterData; propertyStates: Record<string, PropertyState>; message: string }>('/api/properties/buy', {
                    method: 'POST',
                    body: JSON.stringify({ propertyId }),
                  });
                  setCharacter(data.character);
                  setPropertyStates(data.propertyStates);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onBuyBusiness={async (businessId) => {
                try {
                  const data = await api<{ character: CharacterData; businessStates: Record<string, BusinessState>; message: string }>('/api/businesses/buy', {
                    method: 'POST',
                    body: JSON.stringify({ businessId }),
                  });
                  setCharacter(data.character);
                  setBusinessStates(data.businessStates);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onCollectBusiness={async (businessId) => {
                try {
                  const data = await api<{ character: CharacterData; businessStates: Record<string, BusinessState>; message: string }>('/api/businesses/collect', {
                    method: 'POST',
                    body: JSON.stringify({ businessId }),
                  });
                  setCharacter(data.character);
                  setBusinessStates(data.businessStates);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onBuyLicense={async (kind) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/cityhall/license', {
                    method: 'POST',
                    body: JSON.stringify({ kind }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onHospitalHeal={async () => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/hospital/heal', {
                    method: 'POST',
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onOrgManage={async (payload) => {
                try {
                  const data = await api<{ character: CharacterData; orgStates: Record<string, OrganizationState>; message: string }>('/api/orgs/manage', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                  setCharacter(data.character);
                  setOrgStates(data.orgStates);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onOrgLeave={async () => {
                try {
                  const data = await api<{ character: CharacterData; orgStates: Record<string, OrganizationState>; message: string }>('/api/orgs/leave', {
                    method: 'POST',
                  });
                  setCharacter(data.character);
                  setOrgStates(data.orgStates);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onOrgSalary={async () => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/orgs/salary', {
                    method: 'POST',
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onCreateFamily={async (name, tag) => {
                try {
                  const data = await api<{ character: CharacterData; families: FamilyState[]; message: string }>('/api/families/create', {
                    method: 'POST',
                    body: JSON.stringify({ name, tag }),
                  });
                  setCharacter(data.character);
                  setFamilies(data.families);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onClaimQuest={async (questId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/quests/claim', {
                    method: 'POST',
                    body: JSON.stringify({ questId }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSetWaypoint={(x, z, label) => {
                setWaypoint({ x, z, label, mode: 'drive' });
                showToast(`Маршрут GPS: ${label}`);
              }}
              onTeleport={(x, z) => {
                setTeleportTarget({ x, z, seq: Date.now() });
                showToast('Перемещение выполнено.');
              }}
              onSendChat={(channel: ChatChannel, text: string) => {
                if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
                  wsRef.current.send(JSON.stringify({ type: 'chat:send', payload: { channel, text } }));
                }
              }}
              onSendReport={async (targetName, reason, description) => {
                try {
                  const data = await api<{ message: string }>('/api/reports/create', {
                    method: 'POST',
                    body: JSON.stringify({ targetName, reason, description }),
                  });
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onAdminAction={async (payload) => {
                try {
                  await api('/api/admin/action', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                  showToast('Команда администратора применена.');
                  loadAdminOverview();
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onChangeGraphics={setGraphics}
              onChangeAudio={(s) => {
                setAudioSettings(s);
                soundEngine.applySettings(s);
              }}
              uiSettings={uiSettings}
              onChangeUiSettings={handleUpdateUiSettings}
              onPayFine={handlePayFine}
              onOpenRadar={() => {
                setSelectedSpotId(null);
                setRadarOpen(true);
              }}
              onOpenWardrobe={() => setClothingModal('wardrobe')}
            />
          )}

          {/* GPS NAVIGATION MODAL (/gps, M, Minimap click) */}
          {gpsOpen && (
            <GpsModal
              playerX={telemetry.x}
              playerZ={telemetry.z}
              playerRotY={telemetry.rotY}
              currentTarget={waypoint}
              currentRoute={gpsRoute}
              speedCameras={speedCameras}
              onSetTarget={(t) => {
                setWaypoint(t);
                showToast(`Маршрут GPS построен: ${t.label}`);
              }}
              onClearTarget={() => setWaypoint(null)}
              onClose={() => setGpsOpen(false)}
            />
          )}

          {/* CLOTHING BOUTIQUE «СТИЛЬ» & WARDROBE (3D Fitting Room) */}
          {clothingModal && (
            <ClothingStoreModal
              mode={clothingModal}
              money={character.cash + character.bank}
              appearance={character.appearance}
              wardrobe={character.wardrobe || []}
              savedOutfits={character.savedOutfits || []}
              onBuy={async (itemId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/clothing/buy', {
                    method: 'POST',
                    body: JSON.stringify({ itemId }),
                  });
                  setCharacter(data.character);
                  soundEngine.playCash();
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onEquip={async (itemId, slotKey) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/clothing/equip', {
                    method: 'POST',
                    body: JSON.stringify({ itemId, slotKey }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSaveOutfit={async (name) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/clothing/outfit/save', {
                    method: 'POST',
                    body: JSON.stringify({ name }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onApplyOutfit={async (outfitId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/clothing/outfit/apply', {
                    method: 'POST',
                    body: JSON.stringify({ outfitId }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onDeleteOutfit={async (outfitId) => {
                try {
                  const data = await api<{ character: CharacterData; message: string }>('/api/clothing/outfit/delete', {
                    method: 'POST',
                    body: JSON.stringify({ outfitId }),
                  });
                  setCharacter(data.character);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onClose={() => setClothingModal(null)}
            />
          )}

          {/* DPS FIXED-SPOT SPEED CAMERA MODAL (/radar, E near spot) */}
          {radarOpen && (
            <SpeedCameraModal
              playerX={telemetry.x}
              playerZ={telemetry.z}
              canManage={canManageRadar}
              speedCameras={speedCameras}
              selectedSpotId={selectedSpotId}
              dpsStats={character.dpsStats || { camerasPlaced: 0, violationsDetected: 0, workMinutes: 0, decreesIssued: 0, activityScore: 0, placedSpotIds: [], maintenanceCount: 0, actionHistory: [] }}
              promotionCriteria={character.organizationId ? orgStates[character.organizationId]?.promotionCriteria : undefined}
              hasCameraItem={hasCameraItem}
              onPlace={async (payload) => {
                try {
                  const data = await api<{ character: CharacterData; speedCameras: SpeedCamera[]; message: string }>('/api/dps/camera/place', {
                    method: 'POST',
                    body: JSON.stringify(payload),
                  });
                  setCharacter(data.character);
                  setSpeedCameras(data.speedCameras);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onUpdate={async (cameraId, patch) => {
                try {
                  const data = await api<{ character?: CharacterData; speedCameras: SpeedCamera[]; message: string }>('/api/dps/camera/update', {
                    method: 'POST',
                    body: JSON.stringify({ cameraId, ...patch }),
                  });
                  if (data.character) setCharacter(data.character);
                  setSpeedCameras(data.speedCameras);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onRemove={async (cameraId) => {
                try {
                  const data = await api<{ character?: CharacterData; speedCameras: SpeedCamera[]; message: string }>('/api/dps/camera/remove', {
                    method: 'POST',
                    body: JSON.stringify({ cameraId }),
                  });
                  if (data.character) setCharacter(data.character);
                  setSpeedCameras(data.speedCameras);
                  showToast(data.message);
                } catch (e) {
                  showToast((e as Error).message);
                }
              }}
              onSetWaypoint={(x, z, label) => {
                setWaypoint({ x, z, label, mode: 'drive' });
                showToast(`Маршрут построен: ${label}`);
              }}
              onClose={() => {
                setRadarOpen(false);
                setSelectedSpotId(null);
              }}
            />
          )}

          {/* FIXED NPC DIALOGUE & INTERVIEW MODAL */}
          {activeNpc && (
            <NpcModal
              npc={activeNpc}
              character={character}
              onClose={() => setActiveNpc(null)}
              onOpenCityModal={(m) => {
                setActiveNpc(null);
                setModal(m);
              }}
              onRequestPassport={async (birthDate, citizenship) => {
                const data = await api<{ character: CharacterData; message: string }>('/api/docs/passport', {
                  method: 'POST',
                  body: JSON.stringify({ birthDate, citizenship }),
                });
                setCharacter(data.character);
                soundEngine.playCash();
                showToast(data.message);
              }}
              onBuyBusinessLicense={async () => {
                const data = await api<{ character: CharacterData; message: string }>('/api/docs/business-license', {
                  method: 'POST',
                });
                setCharacter(data.character);
                soundEngine.playCash();
                showToast(data.message);
              }}
              onBuyPhone={async (payment) => {
                const data = await api<{ character: CharacterData; message: string }>('/api/electronics/buy-phone', {
                  method: 'POST',
                  body: JSON.stringify({ payment }),
                });
                setCharacter(data.character);
                soundEngine.playCash();
                showToast(data.message);
              }}
              onBuyDriverLicense={async () => {
                const data = await api<{ character: CharacterData; message: string }>('/api/docs/driver-license', {
                  method: 'POST',
                });
                setCharacter(data.character);
                soundEngine.playCash();
                showToast(data.message);
              }}
              onObtainMedcard={async () => {
                const data = await api<{ character: CharacterData; message: string }>('/api/docs/medcard', {
                  method: 'POST',
                });
                setCharacter(data.character);
                soundEngine.playCash();
                showToast(data.message);
              }}
              onStartInterview={async (orgId) => {
                return api('/api/orgs/interview/start', {
                  method: 'POST',
                  body: JSON.stringify({ orgId }),
                });
              }}
              onSubmitInterview={async (orgId, answers) => {
                const data = await api<{
                  passed: boolean;
                  score: number;
                  total: number;
                  needed: number;
                  message: string;
                  character: CharacterData;
                  orgStates: Record<string, OrganizationState>;
                }>('/api/orgs/interview/submit', {
                  method: 'POST',
                  body: JSON.stringify({ orgId, answers }),
                });
                setCharacter(data.character);
                setOrgStates(data.orgStates);
                if (data.passed) soundEngine.playCash();
                showToast(data.message);
                return data;
              }}
            />
          )}
        </>
      )}
    </div>
  );
}
