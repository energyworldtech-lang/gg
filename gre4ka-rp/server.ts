import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import express, { Request, Response, NextFunction } from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ADMIN_RANK_LABELS,
  ADMIN_RANK_LEVEL,
  AccountPublic,
  AdminRank,
  BankTransaction,
  BusinessState,
  CharacterAppearance,
  CharacterData,
  ChatChannel,
  ChatMessage,
  CityEvent,
  ClassifiedAd,
  FIXED_CITIZENSHIP_CODE,
  FamilyState,
  InventoryItem,
  NewsItem,
  OrganizationState,
  OwnedVehicle,
  PropertyState,
  PunishmentItem,
  RemotePlayerState,
  ReportItem,
  SpeedCamera,
  TrafficFine,
  WeatherType,
  WorldPropState,
} from './src/shared/types.ts';
import {
  BUILDING_DOORS,
  CLOTHING_CATALOG,
  COMMAND_CATALOG,
  DEFAULT_UI_SETTINGS,
  DESTRUCTIBLE_PROPS,
  FIXED_CAMERA_SPOTS,
  SIGNAL_INTERSECTIONS,
  canUseCommand,
  getSpeedLimitAt,
  getTrafficSignalState,
  isPointInWater,
} from './src/shared/trafficAndNav.ts';
import {
  BUSINESS_CATALOG,
  ITEM_CATALOG,
  JOB_CATALOG,
  ORGANIZATIONS,
  PROPERTY_CATALOG,
  QUEST_CATALOG,
  VEHICLE_CATALOG,
  WORLD_HALF_SIZE,
} from './src/shared/worldData.ts';

interface StoredAccount {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  salt: string;
  adminRank: AdminRank;
  createdAt: string;
}

interface SessionRecord {
  token: string;
  accountId: string;
  activeCharId: string | null;
  createdAt: number;
}

interface ActiveInterview {
  orgId: string;
  questionIds: string[];
  startedAt: number;
}

interface DatabaseSchema {
  accounts: StoredAccount[];
  characters: CharacterData[];
  chatHistory: ChatMessage[];
  ads: ClassifiedAd[];
  news: NewsItem[];
  reports: ReportItem[];
  punishments: PunishmentItem[];
  events: CityEvent[];
  orgStates: Record<string, OrganizationState>;
  families: FamilyState[];
  propertyStates: Record<string, PropertyState>;
  businessStates: Record<string, BusinessState>;
  speedCameras: SpeedCamera[];
  knockedProps: Record<string, WorldPropState>;
  fines: TrafficFine[];
  adminLogs: Array<{ id: string; text: string; adminName: string; timestamp: string }>;
  world: {
    gameTimeMinutes: number;
    weather: WeatherType;
    serverAnnouncement: string | null;
  };
}

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'gre4ka-db.json');

// Reserved Main Administrator identity (NOT pre-created; claimed once on registration and anchored by DB ID)
const MAIN_ADMIN_ID = 'acc_main_admin_gre4ka_off';
const MAIN_ADMIN_USERNAME = 'gRe4Ka_oFF';

function getMainAdminEnvPasscode(): string {
  return (process.env.MAIN_ADMIN_PASSCODE || '').trim();
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 64).toString('hex');
  return { hash, salt: s };
}

function verifyPassword(password: string, hash: string, salt: string): boolean {
  if (!hash || !salt) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(hash, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

function verifyPlainTimingSafe(input: string, expected: string): boolean {
  if (!input || !expected) return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function generatePlate(): string {
  const letters = 'ABEKMHOPCTYX';
  const r = (n: number) => Math.floor(Math.random() * n);
  return `${letters[r(letters.length)]}${r(10)}${r(10)}${r(10)}${letters[r(letters.length)]}${letters[r(letters.length)]}`;
}

function generateCard(): string {
  const part = () => String(1000 + Math.floor(Math.random() * 9000));
  return `4240 ${part()} ${part()} ${part()}`;
}

function generateUniquePhone(): string {
  for (let i = 0; i < 100; i++) {
    const candidate = `555-${String(100 + Math.floor(Math.random() * 900))}-${String(10 + Math.floor(Math.random() * 90))}`;
    if (!db.characters.some((c) => c.phoneNumber === candidate)) return candidate;
  }
  return `555-${Date.now().toString().slice(-3)}-${Math.floor(10 + Math.random() * 89)}`;
}

function generateUniquePassportId(): string {
  for (let i = 0; i < 200; i++) {
    const candidate = `GR-${String(100000 + Math.floor(Math.random() * 899999))}`;
    if (!db.characters.some((c) => c.docs?.passportId === candidate)) return candidate;
  }
  return `GR-${String(Date.now()).slice(-6)}`;
}

function createInitialDb(): DatabaseSchema {
  const accounts: StoredAccount[] = [];

  const orgStates: Record<string, OrganizationState> = {};
  for (const org of ORGANIZATIONS) {
    orgStates[org.id] = {
      id: org.id,
      budget: org.type === 'gov' ? 250000 : 60000,
      leaderCharId: null,
      warehouseStock: 100,
      promotionCriteria: {
        minCamerasPlaced: 2,
        minViolationsDetected: 5,
        minWorkMinutes: 30,
      },
      members: [],
      logs: [
        {
          id: makeId('olog'),
          text: `Организация «${org.name}» открыта. Приём строго через собеседование в здании.`,
          timestamp: new Date().toISOString(),
        },
      ],
    };
  }

  const propertyStates: Record<string, PropertyState> = {};
  for (const prop of PROPERTY_CATALOG) {
    propertyStates[prop.id] = {
      id: prop.id,
      ownerCharId: null,
      ownerName: null,
      rentedUntil: null,
      locked: true,
      utilityPaid: true,
    };
  }

  const businessStates: Record<string, BusinessState> = {};
  for (const biz of BUSINESS_CATALOG) {
    businessStates[biz.id] = {
      id: biz.id,
      ownerCharId: null,
      ownerName: null,
      cashRegister: 0,
      stock: 40,
      priceMultiplier: 1,
      totalRevenue: 0,
      customersServed: 0,
      popularity: 62,
      employees: [],
    };
  }

  return {
    accounts,
    characters: [],
    chatHistory: [
      {
        id: makeId('msg'),
        channel: 'system',
        senderName: 'GRE4KA RP',
        text: 'Добро пожаловать в GRE4KA RP! Оформите паспорт в Правительстве, купите телефон в G-Store. E — взаимодействие, I — инвентарь, P — телефон, M — карта, T — чат.',
        timestamp: new Date().toISOString(),
      },
    ],
    ads: [
      {
        id: makeId('ad'),
        authorCharId: 'system',
        authorName: 'Автосалон Car Dealership',
        phone: '555-001-01',
        category: 'transport',
        title: 'Свежий привоз Kestrel GT и Solstice Apex',
        body: 'Ждём в автомобильном районе под неоновой вывеской.',
        price: 28000,
        createdAt: new Date().toISOString(),
      },
      {
        id: makeId('ad'),
        authorCharId: 'system',
        authorName: 'Правительство GRE4KA',
        phone: '555-000-07',
        category: 'work',
        title: 'Открыт приём на службу во фракции города',
        body: 'Для вступления необходимо лично прибыть в здание организации и пройти собеседование у NPC отдела кадров.',
        createdAt: new Date().toISOString(),
      },
    ],
    news: [
      {
        id: makeId('news'),
        title: 'Новый порядок оформления документов и приёма во фракции',
        body: 'Паспорт оформляется в Правительстве, телефон приобретается в магазине электроники G-Store, а права — в Автошколе.',
        author: 'Редакция GRE4KA News',
        createdAt: new Date().toISOString(),
      },
      {
        id: makeId('news'),
        title: 'Все 13 организаций ведут приём по собеседованию',
        body: 'Полиция, ППС, ДПС, МВД, Следственный отдел, Минздрав, Скорая помощь, Армия и частные компании ждут кандидатов.',
        author: 'Правительство города',
        createdAt: new Date().toISOString(),
      },
    ],
    reports: [],
    punishments: [],
    events: [
      {
        id: makeId('evt'),
        title: 'Вечерняя встреча у автосалона',
        district: 'Автомобильный район',
        description: 'Показ городских автомобилей и знакомство новых жителей возле Car Dealership.',
        rewardText: '+$500 за участие в активности района',
        active: true,
        createdBy: 'Администрация',
        startedAt: new Date().toISOString(),
      },
    ],
    orgStates,
    families: [],
    propertyStates,
    businessStates,
    speedCameras: [],
    knockedProps: {},
    fines: [],
    adminLogs: [],
    world: {
      gameTimeMinutes: 18 * 60 + 55,
      weather: 'clear',
      serverAnnouncement: null,
    },
  };
}

let db: DatabaseSchema = loadDb();
const sessions = new Map<string, SessionRecord>();
const socketsByToken = new Map<string, WebSocket>();
const onlinePlayers = new Map<string, RemotePlayerState>();
const rateLimits = new Map<string, { lastAction: Record<string, number>; chatWindow: number[] }>();
const activeInterviews = new Map<string, ActiveInterview>();
const lastPmSenderByChar = new Map<string, string>();

function migrateAdminRank(rank: string): AdminRank {
  if (rank in ADMIN_RANK_LEVEL) return rank as AdminRank;
  if (rank === 'owner') return 'player';
  if (rank === 'developer') return 'project_manager';
  return 'player';
}

function loadDb(): DatabaseSchema {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf-8')) as DatabaseSchema;
      if (!Array.isArray(parsed.accounts)) parsed.accounts = [];
      if (!Array.isArray(parsed.characters)) parsed.characters = [];
      if (!parsed.orgStates) parsed.orgStates = {};
      if (!parsed.propertyStates) parsed.propertyStates = {};
      if (!parsed.businessStates) parsed.businessStates = {};

      for (const acc of parsed.accounts) {
        acc.adminRank = migrateAdminRank(String(acc.adminRank || 'player'));
      }
      // Remove legacy unclaimed Micheal_Yamada stub if present so no pre-created admin stub remains
      parsed.accounts = parsed.accounts.filter(
        (acc) => !(acc.id === 'acc_main_admin_micheal_yamada' && !acc.passwordHash),
      );

      // Ensure all 13 organizations exist with new fields
      const validOrgIds = new Set(ORGANIZATIONS.map((o) => o.id));
      for (const org of ORGANIZATIONS) {
        const existing = parsed.orgStates[org.id];
        if (!existing) {
          parsed.orgStates[org.id] = {
            id: org.id,
            budget: org.type === 'gov' ? 250000 : 60000,
            leaderCharId: null,
            warehouseStock: 100,
            members: [],
            logs: [
              {
                id: makeId('olog'),
                text: `Организация «${org.name}» открыта.`,
                timestamp: new Date().toISOString(),
              },
            ],
          };
        } else {
          if (typeof existing.leaderCharId === 'undefined') existing.leaderCharId = null;
          if (typeof existing.warehouseStock !== 'number') existing.warehouseStock = 100;
          existing.members = (existing.members || []).map((m) => ({
            ...m,
            joinedAt: m.joinedAt || new Date().toISOString(),
          }));
        }
      }

      // Safely migrate characters for new fields
      for (const c of parsed.characters) {
        if (!c.docs) {
          c.docs = {
            hasPassport: false,
            passportId: null,
            passportIssuedAt: null,
            birthDate: null,
            citizenship: FIXED_CITIZENSHIP_CODE,
            passportStatus: 'Не оформлен',
            hasPhone: false,
            driverLicense: false,
            driverLicenseExp: '—',
            medicalCard: false,
            medicalStatus: 'Не оформлена',
            businessLicense: false,
            workBadge: null,
            workBadgeId: null,
          };
        } else {
          const hadPassport = Boolean(c.docs.passportId);
          if (typeof c.docs.hasPassport !== 'boolean') c.docs.hasPassport = hadPassport;
          if (!c.docs.passportStatus) c.docs.passportStatus = hadPassport ? 'Действителен' : 'Не оформлен';
          if (typeof c.docs.birthDate === 'undefined') c.docs.birthDate = hadPassport ? '2000-01-01' : null;
          c.docs.citizenship = FIXED_CITIZENSHIP_CODE;
          if (typeof c.docs.hasPhone !== 'boolean') {
            c.docs.hasPhone = c.inventory?.some((it) => it.defId === 'phone_item') ?? false;
          }
          if (typeof c.docs.workBadgeId === 'undefined') c.docs.workBadgeId = null;
        }
        if (typeof c.frozen !== 'boolean') c.frozen = false;
        if (!Array.isArray(c.interviewHistory)) c.interviewHistory = [];
        if (!Array.isArray(c.callHistory)) c.callHistory = [];
        if (!Array.isArray(c.smsHistory)) c.smsHistory = [];
        if (c.organizationId && !validOrgIds.has(c.organizationId)) {
          c.organizationId = null;
          c.organizationRank = 0;
        }
      }

      for (const prop of PROPERTY_CATALOG) {
        if (!parsed.propertyStates[prop.id]) {
          parsed.propertyStates[prop.id] = {
            id: prop.id,
            ownerCharId: null,
            ownerName: null,
            rentedUntil: null,
            locked: true,
            utilityPaid: true,
          };
        }
      }
      for (const biz of BUSINESS_CATALOG) {
        if (!parsed.businessStates[biz.id]) {
          parsed.businessStates[biz.id] = {
            id: biz.id,
            ownerCharId: null,
            ownerName: null,
            cashRegister: 0,
            stock: 40,
            priceMultiplier: 1,
            totalRevenue: 0,
            customersServed: 0,
            popularity: 62,
            employees: [],
          };
        }
      }
      if (!Array.isArray(parsed.reports)) parsed.reports = [];
      if (!Array.isArray(parsed.punishments)) parsed.punishments = [];
      if (!Array.isArray(parsed.adminLogs)) parsed.adminLogs = [];
      if (!Array.isArray(parsed.chatHistory)) parsed.chatHistory = [];
      if (!Array.isArray(parsed.speedCameras)) {
        parsed.speedCameras = [];
      } else {
        // Keep strictly cameras mounted on the 3 valid prepared spots (deduplicated, max 3)
        const seenSpotIds = new Set<string>();
        const validSpots = new Map(FIXED_CAMERA_SPOTS.map((s) => [s.id, s]));
        parsed.speedCameras = parsed.speedCameras
          .filter((cam) => {
            if (!cam?.spotId || !validSpots.has(cam.spotId) || seenSpotIds.has(cam.spotId)) return false;
            seenSpotIds.add(cam.spotId);
            return true;
          })
          .slice(0, FIXED_CAMERA_SPOTS.length)
          .map((cam) => {
            const spot = validSpots.get(cam.spotId)!;
            return {
              ...cam,
              x: spot.x,
              z: spot.z,
              rotY: spot.rotY,
              direction: spot.direction,
              locationLabel: spot.roadLabel,
              radius: spot.radius,
              faulty: Boolean(cam.faulty),
            };
          });
      }
      if (!parsed.knockedProps) parsed.knockedProps = {};
      if (!Array.isArray(parsed.fines)) parsed.fines = [];
      for (const c of parsed.characters) {
        if (!Array.isArray(c.wardrobe)) c.wardrobe = [];
        if (!Array.isArray(c.savedOutfits)) c.savedOutfits = [];
        if (!Array.isArray(c.fineRecords)) c.fineRecords = [];
        if (!c.dpsStats) {
          c.dpsStats = { camerasPlaced: 0, workMinutes: 0, violationsDetected: 0, decreesIssued: 0, activityScore: 0, placedSpotIds: [], maintenanceCount: 0, actionHistory: [] };
        } else {
          if (!Array.isArray(c.dpsStats.placedSpotIds)) c.dpsStats.placedSpotIds = [];
          if (typeof c.dpsStats.maintenanceCount !== 'number') c.dpsStats.maintenanceCount = 0;
          if (!Array.isArray(c.dpsStats.actionHistory)) c.dpsStats.actionHistory = [];
        }
        if (!c.uiSettings) c.uiSettings = { ...DEFAULT_UI_SETTINGS };
        for (const v of c.vehicles || []) {
          if (!v.parts) v.parts = { engine: v.condition ?? 100, body: v.condition ?? 100, wheels: v.condition ?? 100, suspension: v.condition ?? 100, lights: v.condition ?? 100 };
        }
      }
      for (const org of ORGANIZATIONS) {
        const os = parsed.orgStates[org.id];
        if (os && !os.promotionCriteria) {
          os.promotionCriteria = { minCamerasPlaced: 2, minViolationsDetected: 5, minWorkMinutes: 30 };
        }
      }
      return parsed;
    }
  } catch (err) {
    console.error('Failed to load DB, creating fresh state:', err);
  }
  const fresh = createInitialDb();
  saveDb(fresh);
  return fresh;
}

let saveScheduled = false;
function saveDb(target: DatabaseSchema = db): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(target, null, 2), 'utf-8');
    fs.renameSync(tmp, DB_FILE);
  } catch (err) {
    console.error('Failed to persist DB:', err);
  }
}

function scheduleSave(): void {
  if (saveScheduled) return;
  saveScheduled = true;
  setTimeout(() => {
    saveScheduled = false;
    saveDb();
  }, 350);
}

function toPublicAccount(acc: StoredAccount): AccountPublic {
  return {
    id: acc.id,
    username: acc.username,
    email: acc.email,
    adminRank: acc.adminRank,
    createdAt: acc.createdAt,
  };
}

function addTransaction(
  char: CharacterData,
  amount: number,
  type: BankTransaction['type'],
  description: string,
): void {
  char.transactions.unshift({
    id: makeId('tx'),
    timestamp: new Date().toISOString(),
    amount,
    type,
    description,
    balanceAfter: char.bank,
  });
  if (char.transactions.length > 50) {
    char.transactions = char.transactions.slice(0, 50);
  }
}

function grantXp(char: CharacterData, amount: number): boolean {
  char.xp += amount;
  let leveledUp = false;
  while (char.xp >= char.level * 120) {
    char.xp -= char.level * 120;
    char.level += 1;
    char.reputation += 15;
    leveledUp = true;
  }
  return leveledUp;
}

function calcInventoryWeight(items: InventoryItem[]): number {
  let total = 0;
  for (const it of items) {
    const def = ITEM_CATALOG[it.defId];
    if (def) total += def.weight * it.qty;
  }
  return Math.round(total * 100) / 100;
}

function addItemToInventory(char: CharacterData, defId: string, qty: number): boolean {
  const def = ITEM_CATALOG[defId];
  if (!def || qty <= 0) return false;
  const newWeight = calcInventoryWeight(char.inventory) + def.weight * qty;
  if (newWeight > char.maxWeight) return false;

  let remaining = qty;
  for (const existing of char.inventory) {
    if (existing.defId === defId && existing.qty < def.maxStack) {
      const space = def.maxStack - existing.qty;
      const take = Math.min(space, remaining);
      existing.qty += take;
      remaining -= take;
      if (remaining === 0) return true;
    }
  }

  const usedSlots = new Set(char.inventory.map((i) => i.slot));
  while (remaining > 0) {
    let freeSlot = -1;
    for (let s = 0; s < char.maxSlots; s++) {
      if (!usedSlots.has(s)) {
        freeSlot = s;
        break;
      }
    }
    if (freeSlot === -1) return false;
    const take = Math.min(def.maxStack, remaining);
    char.inventory.push({
      uid: makeId('itm'),
      defId,
      slot: freeSlot,
      qty: take,
    });
    usedSlots.add(freeSlot);
    remaining -= take;
  }
  return true;
}

function ensureSingleItem(char: CharacterData, defId: string): void {
  if (!char.inventory.some((i) => i.defId === defId)) {
    addItemToInventory(char, defId, 1);
  }
}

function progressQuest(char: CharacterData, questId: string, delta = 1): void {
  const q = char.quests.find((x) => x.questId === questId);
  if (!q || q.completed) return;
  q.progress = Math.min(q.goal, q.progress + delta);
  if (q.progress >= q.goal) {
    q.completed = true;
  }
}

function checkAchievements(char: CharacterData): void {
  const add = (id: string) => {
    if (!char.achievements.includes(id)) char.achievements.push(id);
  };
  if (char.docs.hasPassport) add('ach_passport');
  if (char.docs.hasPhone) add('ach_phone');
  if (char.organizationId) add('ach_faction');
  if (char.vehicles.length > 0) add('ach_first_car');
  if (char.ownedPropertyIds.length > 0) add('ach_first_home');
}

function checkCooldown(charId: string, key: string, cooldownMs: number): boolean {
  let rec = rateLimits.get(charId);
  if (!rec) {
    rec = { lastAction: {}, chatWindow: [] };
    rateLimits.set(charId, rec);
  }
  const now = Date.now();
  const prev = rec.lastAction[key] || 0;
  if (now - prev < cooldownMs) return false;
  rec.lastAction[key] = now;
  return true;
}

function getActiveBan(charId: string): PunishmentItem | undefined {
  return db.punishments.find((p) => {
    if (!p.active || p.targetCharId !== charId) return false;
    if (p.type === 'perm_ban') return true;
    if (p.type === 'temp_ban') {
      const expires = new Date(p.createdAt).getTime() + p.durationMinutes * 60000;
      if (Date.now() > expires) {
        p.active = false;
        return false;
      }
      return true;
    }
    return false;
  });
}

function isMuted(charId: string): PunishmentItem | undefined {
  return db.punishments.find((p) => {
    if (!p.active || p.targetCharId !== charId || p.type !== 'mute') return false;
    const expires = new Date(p.createdAt).getTime() + p.durationMinutes * 60000;
    if (Date.now() > expires) {
      p.active = false;
      return false;
    }
    return true;
  });
}

function sendJson(ws: WebSocket, type: string, payload: unknown): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type, payload }));
  }
}

function broadcast(type: string, payload: unknown, excludeToken?: string): void {
  const raw = JSON.stringify({ type, payload });
  for (const [token, ws] of socketsByToken.entries()) {
    if (token === excludeToken) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

function getSocketForChar(charId: string): WebSocket | null {
  for (const [token, sess] of sessions.entries()) {
    if (sess.activeCharId === charId) {
      const ws = socketsByToken.get(token);
      if (ws && ws.readyState === WebSocket.OPEN) return ws;
    }
  }
  return null;
}

function pushCharacterUpdate(char: CharacterData): void {
  const ws = getSocketForChar(char.id);
  if (ws) sendJson(ws, 'character:updated', char);
}

function pushNotification(charId: string, text: string): void {
  const ws = getSocketForChar(charId);
  if (ws) sendJson(ws, 'notification', { text });
}

function pushSystemMsg(ws: WebSocket, text: string): void {
  sendJson(ws, 'chat:message', {
    id: makeId('sys'),
    channel: 'system' as ChatChannel,
    senderName: 'Система',
    text,
    timestamp: new Date().toISOString(),
  });
}

function logAdminAction(adminName: string, text: string): void {
  db.adminLogs.unshift({
    id: makeId('alog'),
    text,
    adminName,
    timestamp: new Date().toISOString(),
  });
  if (db.adminLogs.length > 200) db.adminLogs = db.adminLogs.slice(0, 200);
}

function sanitizeString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function findCharacterByQuery(query: string): CharacterData | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;
  return db.characters.find(
    (c) =>
      c.id.toLowerCase() === q ||
      `${c.firstName} ${c.lastName}`.toLowerCase() === q ||
      `${c.firstName}_${c.lastName}`.toLowerCase() === q ||
      c.firstName.toLowerCase() === q ||
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q),
  );
}

function getWorldMeta() {
  return {
    ads: db.ads.slice(0, 40),
    news: db.news.slice(0, 20),
    events: db.events.filter((e) => e.active),
    allEvents: db.events.slice(0, 20),
    orgStates: db.orgStates,
    families: db.families,
    propertyStates: db.propertyStates,
    businessStates: db.businessStates,
    speedCameras: db.speedCameras,
    knockedProps: db.knockedProps,
    onlinePlayers: Array.from(onlinePlayers.values()),
    world: {
      ...db.world,
      onlineCount: onlinePlayers.size,
      activeEvents: db.events.filter((e) => e.active),
    },
  };
}

// Document-less onboarding: NO passport, NO phone, NO driver license, NO medical card!
function buildStarterCharacter(
  accountId: string,
  firstName: string,
  lastName: string,
  appearance: CharacterAppearance,
): CharacterData {
  return {
    id: makeId('chr'),
    accountId,
    firstName,
    lastName,
    appearance: {
      ...appearance,
      accessory: 'none',
      hat: 'none',
      glasses: 'none',
      chain: 'none',
      watch: 'none',
      jewelry: 'none',
    },
    wardrobe: [],
    savedOutfits: [],
    fineRecords: [],
    dpsStats: { camerasPlaced: 0, workMinutes: 0, violationsDetected: 0, decreesIssued: 0, activityScore: 0, placedSpotIds: [], maintenanceCount: 0, actionHistory: [] },
    uiSettings: { ...DEFAULT_UI_SETTINGS },
    level: 1,
    xp: 0,
    reputation: 10,
    cash: 2500,
    bank: 5000,
    bankCardNumber: generateCard(),
    needs: {
      hp: 100,
      hunger: 88,
      thirst: 84,
      cleanliness: 95,
      strength: 75,
    },
    inventory: [
      { uid: makeId('itm'), defId: 'burger', slot: 0, qty: 3 },
      { uid: makeId('itm'), defId: 'water', slot: 1, qty: 3 },
      { uid: makeId('itm'), defId: 'soap', slot: 2, qty: 1 },
      { uid: makeId('itm'), defId: 'welcome_token', slot: 3, qty: 1 },
    ],
    maxWeight: 40,
    maxSlots: 24,
    docs: {
      hasPassport: false,
      passportId: null,
      passportIssuedAt: null,
      birthDate: null,
      citizenship: FIXED_CITIZENSHIP_CODE,
      passportStatus: 'Не оформлен',
      hasPhone: false,
      driverLicense: false,
      driverLicenseExp: '—',
      medicalCard: false,
      medicalStatus: 'Не оформлена',
      businessLicense: false,
      workBadge: null,
      workBadgeId: null,
    },
    currentJob: null,
    jobProgress: {},
    organizationId: null,
    organizationRank: 0,
    familyId: null,
    familyRank: 0,
    wantedLevel: 0,
    fines: 0,
    frozen: false,
    ownedPropertyIds: [],
    ownedBusinessIds: [],
    vehicles: [],
    transactions: [
      {
        id: makeId('tx'),
        timestamp: new Date().toISOString(),
        amount: 5000,
        type: 'deposit',
        description: 'Стартовый капитал нового жителя GRE4KA RP',
        balanceAfter: 5000,
      },
    ],
    quests: QUEST_CATALOG.map((q) => ({
      questId: q.id,
      progress: 0,
      goal: q.goal,
      completed: false,
      claimed: false,
    })),
    achievements: ['ach_welcome'],
    interviewHistory: [],
    position: { x: 0, y: 0, z: 46, rotY: Math.PI },
    stats: {
      playMinutes: 0,
      deliveries: 0,
      messagesSent: 0,
      distanceKm: 0,
      itemsUsed: 0,
    },
    contacts: [
      { id: 'c_police', name: 'Полиция SPD', phone: '911' },
      { id: 'c_ems', name: 'Скорая Помощь', phone: '103' },
      { id: 'c_taxi', name: 'Таксопарк GRE4KA', phone: '555-777-01' },
      { id: 'c_gov', name: 'Правительство', phone: '555-000-07' },
    ],
    callHistory: [],
    smsHistory: [],
    phoneNumber: null,
  };
}

interface AuthedRequest extends Request {
  session?: SessionRecord;
  account?: StoredAccount;
  character?: CharacterData;
}

function getToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = getToken(req);
  if (!token) {
    res.status(401).json({ error: 'Требуется авторизация.' });
    return;
  }
  const sess = sessions.get(token);
  if (!sess) {
    res.status(401).json({ error: 'Сессия истекла. Войдите снова.' });
    return;
  }
  const acc = db.accounts.find((a) => a.id === sess.accountId);
  if (!acc) {
    res.status(401).json({ error: 'Аккаунт не найден.' });
    return;
  }
  req.session = sess;
  req.account = acc;
  if (sess.activeCharId) {
    req.character = db.characters.find((c) => c.id === sess.activeCharId && c.accountId === acc.id);
  }
  next();
}

function requireChar(req: AuthedRequest, res: Response, next: NextFunction): void {
  requireAuth(req, res, () => {
    if (!req.character) {
      res.status(400).json({ error: 'Сначала выберите или создайте персонажа.' });
      return;
    }
    next();
  });
}

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Registration (ordinary players always receive 'player'; one-time bootstrap for gRe4Ka_oFF if no main_administrator exists yet)
  app.post('/api/auth/register', (req, res) => {
    const username = sanitizeString(req.body?.username, 24);
    const email = sanitizeString(req.body?.email, 80).toLowerCase();
    const password = String(req.body?.password || '');
    if (username.length < 3) {
      res.status(400).json({ error: 'Логин должен быть не короче 3 символов.' });
      return;
    }
    if (!email.includes('@')) {
      res.status(400).json({ error: 'Введите корректный email.' });
      return;
    }
    if (password.length < 5) {
      res.status(400).json({ error: 'Пароль должен быть не короче 5 символов.' });
      return;
    }
    if (db.accounts.some((a) => a.email === email || a.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: 'Пользователь с таким логином или email уже существует.' });
      return;
    }

    const mainAdminExists = db.accounts.some(
      (a) => a.id === MAIN_ADMIN_ID || a.adminRank === 'main_administrator',
    );
    const isMainAdminBootstrap =
      !mainAdminExists && username.toLowerCase() === MAIN_ADMIN_USERNAME.toLowerCase();

    if (isMainAdminBootstrap) {
      const envPass = getMainAdminEnvPasscode();
      if (envPass && !verifyPlainTimingSafe(password, envPass)) {
        res.status(403).json({ error: 'Неверный пароль для регистрации Главного администратора.' });
        return;
      }
    }

    const { hash, salt } = hashPassword(password);
    const acc: StoredAccount = {
      id: isMainAdminBootstrap ? MAIN_ADMIN_ID : makeId('acc'),
      username: isMainAdminBootstrap ? MAIN_ADMIN_USERNAME : username,
      email,
      passwordHash: hash,
      salt,
      adminRank: isMainAdminBootstrap ? 'main_administrator' : 'player',
      createdAt: new Date().toISOString(),
    };
    db.accounts.push(acc);
    if (isMainAdminBootstrap) {
      logAdminAction(MAIN_ADMIN_USERNAME, 'Первичная регистрация аккаунта Главного администратора.');
    }
    scheduleSave();

    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, { token, accountId: acc.id, activeCharId: null, createdAt: Date.now() });

    res.json({ token, account: toPublicAccount(acc), characters: [] });
  });

  app.post('/api/auth/login', (req, res) => {
    const login = sanitizeString(req.body?.login || req.body?.email, 80).toLowerCase();
    const password = String(req.body?.password || '');
    const acc = db.accounts.find((a) => a.email === login || a.username.toLowerCase() === login);
    if (!acc) {
      res.status(401).json({ error: 'Неверный логин или пароль.' });
      return;
    }

    let ok = verifyPassword(password, acc.passwordHash, acc.salt);
    if (!ok && acc.id === MAIN_ADMIN_ID) {
      const envPass = getMainAdminEnvPasscode();
      if (envPass) {
        ok = verifyPlainTimingSafe(password, envPass);
      }
    }
    if (!ok) {
      res.status(401).json({ error: 'Неверный логин или пароль.' });
      return;
    }

    const token = crypto.randomBytes(24).toString('hex');
    const chars = db.characters.filter((c) => c.accountId === acc.id);
    sessions.set(token, {
      token,
      accountId: acc.id,
      activeCharId: chars[0]?.id || null,
      createdAt: Date.now(),
    });

    res.json({ token, account: toPublicAccount(acc), characters: chars });
  });

  app.post('/api/auth/guest', (_req, res) => {
    const num = Math.floor(1000 + Math.random() * 9000);
    const username = `Citizen_${num}`;
    const email = `citizen_${num}_${crypto.randomBytes(2).toString('hex')}@gre4ka.local`;
    const { hash, salt } = hashPassword(crypto.randomBytes(12).toString('hex'));
    const acc: StoredAccount = {
      id: makeId('acc'),
      username,
      email,
      passwordHash: hash,
      salt,
      adminRank: 'player',
      createdAt: new Date().toISOString(),
    };
    db.accounts.push(acc);
    scheduleSave();

    const token = crypto.randomBytes(24).toString('hex');
    sessions.set(token, { token, accountId: acc.id, activeCharId: null, createdAt: Date.now() });
    res.json({ token, account: toPublicAccount(acc), characters: [] });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const chars = db.characters.filter((c) => c.accountId === req.account!.id);
    res.json({
      account: toPublicAccount(req.account!),
      characters: chars,
      activeCharId: req.session!.activeCharId,
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = getToken(req);
    if (token) {
      const sess = sessions.get(token);
      if (sess?.activeCharId) {
        onlinePlayers.delete(sess.activeCharId);
        broadcast('player:left', { charId: sess.activeCharId }, token);
      }
      sessions.delete(token);
      const ws = socketsByToken.get(token);
      if (ws) ws.close();
      socketsByToken.delete(token);
    }
    res.json({ ok: true });
  });

  // Characters
  app.post('/api/characters', requireAuth, (req: AuthedRequest, res) => {
    const existing = db.characters.filter((c) => c.accountId === req.account!.id);
    if (existing.length >= 3) {
      res.status(400).json({ error: 'Достигнут лимит: максимум 3 персонажа на аккаунт.' });
      return;
    }
    const firstName = sanitizeString(req.body?.firstName, 20);
    const lastName = sanitizeString(req.body?.lastName, 20);
    if (firstName.length < 2 || lastName.length < 2) {
      res.status(400).json({ error: 'Имя и фамилия должны быть не короче 2 символов.' });
      return;
    }
    const rawApp = req.body?.appearance || {};
    const appearance: CharacterAppearance = {
      gender: rawApp.gender === 'female' ? 'female' : 'male',
      skinColor: sanitizeString(rawApp.skinColor, 12) || '#f1c29b',
      hairStyle: Math.max(0, Math.min(4, Number(rawApp.hairStyle) || 0)),
      hairColor: sanitizeString(rawApp.hairColor, 12) || '#2d2336',
      eyeColor: sanitizeString(rawApp.eyeColor, 12) || '#38bdf8',
      build: ['slim', 'average', 'athletic'].includes(rawApp.build) ? rawApp.build : 'average',
      jacketColor: sanitizeString(rawApp.jacketColor, 12) || '#6d28d9',
      shirtColor: sanitizeString(rawApp.shirtColor, 12) || '#f1f5f9',
      pantsColor: sanitizeString(rawApp.pantsColor, 12) || '#1f2937',
      shoeColor: sanitizeString(rawApp.shoeColor, 12) || '#f8fafc',
      // Accessories are STRICTLY excluded from character registration — purchased only in Clothing Store!
      accessory: 'none',
      hat: 'none',
      glasses: 'none',
      chain: 'none',
      watch: 'none',
      jewelry: 'none',
    };

    const char = buildStarterCharacter(req.account!.id, firstName, lastName, appearance);
    db.characters.push(char);
    req.session!.activeCharId = char.id;
    scheduleSave();
    res.json({ character: char });
  });

  app.post('/api/characters/select', requireAuth, (req: AuthedRequest, res) => {
    const charId = sanitizeString(req.body?.charId, 40);
    const char = db.characters.find((c) => c.id === charId && c.accountId === req.account!.id);
    if (!char) {
      res.status(404).json({ error: 'Персонаж не найден.' });
      return;
    }
    const ban = getActiveBan(char.id);
    if (ban) {
      res.status(403).json({
        error: `Персонаж заблокирован (${ban.type === 'perm_ban' ? 'навсегда' : 'временно'}): ${ban.reason}`,
      });
      return;
    }
    req.session!.activeCharId = char.id;
    res.json({ character: char });
  });

  // World meta
  app.get('/api/world/meta', requireAuth, (_req, res) => {
    res.json(getWorldMeta());
  });

  app.get('/api/chat/history', requireAuth, (_req, res) => {
    res.json({ messages: db.chatHistory.slice(-100) });
  });

  // === OFFICIAL DOCUMENTS (Strictly via NPCs) ===
  app.post('/api/docs/passport', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (char.docs.hasPassport && char.docs.passportId) {
      res.status(400).json({ error: `Паспорт уже оформлен (${char.docs.passportId}).` });
      return;
    }
    const birthDate = sanitizeString(req.body?.birthDate, 16);
    if (!birthDate || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) {
      res.status(400).json({ error: 'Укажите дату рождения в формате ГГГГ-ММ-ДД.' });
      return;
    }
    const passportId = generateUniquePassportId();
    char.docs.hasPassport = true;
    char.docs.passportId = passportId;
    char.docs.passportIssuedAt = new Date().toISOString().slice(0, 10);
    char.docs.birthDate = birthDate;
    char.docs.citizenship = FIXED_CITIZENSHIP_CODE;
    char.docs.passportStatus = 'Действителен';
    ensureSingleItem(char, 'passport_item');
    progressQuest(char, 'q_get_passport', 1);
    checkAchievements(char);
    grantXp(char, 25);
    scheduleSave();
    res.json({ character: char, message: `Паспорт успешно оформлен! Номер: ${passportId}` });
  });

  app.post('/api/docs/medcard', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const price = 150;
    if (char.cash >= price) char.cash -= price;
    else if (char.bank >= price) {
      char.bank -= price;
      addTransaction(char, -price, 'purchase', 'Оформление медкарты и осмотр');
    } else {
      res.status(400).json({ error: 'Требуется $150 для приёма и оформления медкарты.' });
      return;
    }
    char.needs.hp = 100;
    char.needs.cleanliness = Math.min(100, char.needs.cleanliness + 25);
    char.docs.medicalCard = true;
    char.docs.medicalStatus = 'Здоров';
    ensureSingleItem(char, 'medical_card_item');
    scheduleSave();
    res.json({ character: char, message: 'Медицинская карта оформлена! Здоровье восстановлено до 100%.' });
  });

  app.post('/api/docs/driver-license', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.docs.hasPassport) {
      res.status(400).json({ error: 'Сначала оформите паспорт в здании Правительства.' });
      return;
    }
    if (char.docs.driverLicense) {
      res.status(400).json({ error: 'Водительские права уже оформлены.' });
      return;
    }
    const price = 650;
    if (char.cash >= price) char.cash -= price;
    else if (char.bank >= price) {
      char.bank -= price;
      addTransaction(char, -price, 'purchase', 'Обучение и выдача водительских прав');
    } else {
      res.status(400).json({ error: 'Нужно $650 для получения водительского удостоверения.' });
      return;
    }
    char.docs.driverLicense = true;
    char.docs.driverLicenseExp = '2029-12-31';
    ensureSingleItem(char, 'driver_license_item');
    progressQuest(char, 'q_tutorial_license', 1);
    grantXp(char, 30);
    scheduleSave();
    res.json({ character: char, message: 'Водительское удостоверение успешно получено!' });
  });

  app.post('/api/docs/business-license', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.docs.hasPassport) {
      res.status(400).json({ error: 'Сначала оформите паспорт гражданина.' });
      return;
    }
    if (char.docs.businessLicense) {
      res.status(400).json({ error: 'Лицензия на бизнес уже активна.' });
      return;
    }
    const price = 2500;
    if (char.bank < price) {
      res.status(400).json({ error: 'Требуется $2,500 на банковском счёте.' });
      return;
    }
    char.bank -= price;
    char.docs.businessLicense = true;
    addTransaction(char, -price, 'purchase', 'Лицензия на ведение бизнеса');
    scheduleSave();
    res.json({ character: char, message: 'Лицензия на бизнес оформлена!' });
  });

  // Electronics Store: purchase G-Phone
  app.post('/api/electronics/buy-phone', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (char.docs.hasPhone) {
      res.status(400).json({ error: `У вас уже есть смартфон G-Phone (${char.phoneNumber}).` });
      return;
    }
    const payment = req.body?.payment === 'bank' ? 'bank' : 'cash';
    const price = 450;
    if (payment === 'cash' && char.cash < price) {
      res.status(400).json({ error: 'Недостаточно наличных ($450).' });
      return;
    }
    if (payment === 'bank' && char.bank < price) {
      res.status(400).json({ error: 'Недостаточно средств на карте ($450).' });
      return;
    }
    if (!addItemToInventory(char, 'phone_item', 1)) {
      res.status(400).json({ error: 'Недостаточно места в инвентаре.' });
      return;
    }
    if (payment === 'cash') char.cash -= price;
    else {
      char.bank -= price;
      addTransaction(char, -price, 'purchase', 'Покупка смартфона G-Phone');
    }
    char.docs.hasPhone = true;
    char.phoneNumber = generateUniquePhone();
    progressQuest(char, 'q_buy_phone', 1);
    checkAchievements(char);
    grantXp(char, 20);
    scheduleSave();
    res.json({ character: char, message: `Куплен смартфон G-Phone! Ваш номер: ${char.phoneNumber}. Нажмите P.` });
  });

  // Phone real calls & SMS
  app.post('/api/phone/call', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.docs.hasPhone) {
      res.status(400).json({ error: 'Купите смартфон G-Phone в магазине электроники G-Store.' });
      return;
    }
    const target = sanitizeString(req.body?.target, 40);
    if (!target) {
      res.status(400).json({ error: 'Укажите номер или имя абонента.' });
      return;
    }
    const isService = ['911', '103', '555-777-01', '555-000-07'].includes(target);
    const entry = {
      id: makeId('call'),
      peer: target,
      direction: (isService ? 'service' : 'out') as 'out' | 'service',
      timestamp: new Date().toISOString(),
    };
    char.callHistory.unshift(entry);
    if (char.callHistory.length > 30) char.callHistory = char.callHistory.slice(0, 30);

    const peer = db.characters.find(
      (c) => c.id !== char.id && (c.phoneNumber === target || `${c.firstName} ${c.lastName}`.toLowerCase() === target.toLowerCase()),
    );
    if (peer) {
      peer.callHistory.unshift({
        id: makeId('call'),
        peer: `${char.firstName} ${char.lastName} (${char.phoneNumber})`,
        direction: 'in',
        timestamp: new Date().toISOString(),
      });
      pushCharacterUpdate(peer);
      pushNotification(peer.id, `Входящий звонок от ${char.firstName} ${char.lastName} (${char.phoneNumber})`);
    }
    scheduleSave();
    res.json({
      character: char,
      message: isService
        ? `Вызов службы ${target} принят. Метка построена на карте.`
        : peer
          ? `Вы позвонили: ${peer.firstName} ${peer.lastName}`
          : `Вызов на ${target} сохранён в журнале.`,
    });
  });

  app.post('/api/phone/sms', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.docs.hasPhone) {
      res.status(400).json({ error: 'Купите смартфон G-Phone в магазине электроники G-Store.' });
      return;
    }
    const target = sanitizeString(req.body?.target, 40);
    const text = sanitizeString(req.body?.text, 180);
    if (!target || !text) {
      res.status(400).json({ error: 'Заполните номер/имя получателя и текст SMS.' });
      return;
    }
    const peer = db.characters.find(
      (c) => c.id !== char.id && (c.phoneNumber === target || `${c.firstName} ${c.lastName}`.toLowerCase() === target.toLowerCase()),
    );
    const smsEntry = {
      id: makeId('sms'),
      from: char.phoneNumber || char.firstName,
      to: peer ? (peer.phoneNumber || `${peer.firstName} ${peer.lastName}`) : target,
      text,
      timestamp: new Date().toISOString(),
    };
    char.smsHistory.unshift(smsEntry);
    if (char.smsHistory.length > 50) char.smsHistory = char.smsHistory.slice(0, 50);

    if (peer) {
      peer.smsHistory.unshift(smsEntry);
      if (peer.smsHistory.length > 50) peer.smsHistory = peer.smsHistory.slice(0, 50);
      pushCharacterUpdate(peer);
      pushNotification(peer.id, `SMS от ${char.firstName}: ${text.slice(0, 48)}`);
    }
    scheduleSave();
    res.json({ character: char, message: peer ? `SMS доставлено для ${peer.firstName}.` : `SMS отправлено на ${target}.` });
  });

  // Inventory actions
  app.post('/api/inventory/move', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const fromSlot = Number(req.body?.fromSlot);
    const toSlot = Number(req.body?.toSlot);
    if (
      !Number.isInteger(fromSlot) ||
      !Number.isInteger(toSlot) ||
      fromSlot < 0 ||
      toSlot < 0 ||
      fromSlot >= char.maxSlots ||
      toSlot >= char.maxSlots
    ) {
      res.status(400).json({ error: 'Неверные слоты.' });
      return;
    }
    const source = char.inventory.find((i) => i.slot === fromSlot);
    if (!source) {
      res.status(404).json({ error: 'Предмет не найден.' });
      return;
    }
    const target = char.inventory.find((i) => i.slot === toSlot);
    if (!target) {
      source.slot = toSlot;
    } else if (target.defId === source.defId && target.uid !== source.uid) {
      const def = ITEM_CATALOG[source.defId];
      const canAdd = def.maxStack - target.qty;
      if (canAdd > 0) {
        const move = Math.min(canAdd, source.qty);
        target.qty += move;
        source.qty -= move;
        if (source.qty <= 0) char.inventory = char.inventory.filter((i) => i.uid !== source.uid);
      } else {
        target.slot = fromSlot;
        source.slot = toSlot;
      }
    } else {
      target.slot = fromSlot;
      source.slot = toSlot;
    }
    scheduleSave();
    res.json({ character: char });
  });

  app.post('/api/inventory/use', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const uid = sanitizeString(req.body?.uid, 40);
    const item = char.inventory.find((i) => i.uid === uid);
    if (!item) {
      res.status(404).json({ error: 'Предмет не найден.' });
      return;
    }
    const def = ITEM_CATALOG[item.defId];
    if (!def) {
      res.status(400).json({ error: 'Неизвестный тип предмета.' });
      return;
    }

    let message = `Использовано: ${def.name}`;
    let openPhone = false;
    let openDocs = false;

    if (def.id === 'phone_item') {
      if (!char.docs.hasPhone) {
        res.status(400).json({ error: 'Сначала купите смартфон в магазине электроники.' });
        return;
      }
      openPhone = true;
      message = 'Открыт смартфон G-Phone.';
    } else if (def.id === 'passport_item') {
      openDocs = true;
      message = char.docs.passportId
        ? `Паспорт ${char.docs.passportId} — ${char.firstName} ${char.lastName}.`
        : 'Паспорт не оформлен.';
    } else if (def.id === 'driver_license_item' || def.id === 'medical_card_item' || def.id === 'faction_badge') {
      openDocs = true;
      message = `Открыты документы: ${def.name}.`;
    } else if (def.id === 'hoodie_violet') {
      char.appearance.jacketColor = char.appearance.jacketColor === '#7c3aed' ? '#ec4899' : '#7c3aed';
      message = 'Стиль одежды обновлён!';
    } else if (def.id === 'repair_kit') {
      const v = char.vehicles[0];
      if (!v) {
        res.status(400).json({ error: 'У вас нет личного автомобиля.' });
        return;
      }
      v.condition = 100;
      item.qty -= 1;
      message = `Автомобиль ${v.plate} отремонтирован до 100%.`;
    } else if (def.id === 'fuel_can') {
      const v = char.vehicles[0];
      if (!v) {
        res.status(400).json({ error: 'У вас нет личного автомобиля.' });
        return;
      }
      v.fuel = Math.min(100, v.fuel + 40);
      item.qty -= 1;
      message = `Автомобиль ${v.plate} заправлен (+40%).`;
    } else if (def.effects) {
      char.needs.hp = Math.min(100, Math.max(0, char.needs.hp + (def.effects.hp || 0)));
      char.needs.hunger = Math.min(100, Math.max(0, char.needs.hunger + (def.effects.hunger || 0)));
      char.needs.thirst = Math.min(100, Math.max(0, char.needs.thirst + (def.effects.thirst || 0)));
      char.needs.cleanliness = Math.min(100, Math.max(0, char.needs.cleanliness + (def.effects.cleanliness || 0)));
      char.needs.strength = Math.min(100, Math.max(0, char.needs.strength + (def.effects.strength || 0)));
      item.qty -= 1;
      char.stats.itemsUsed += 1;
    } else {
      res.status(400).json({ error: 'Этот предмет нельзя использовать напрямую.' });
      return;
    }

    if (item.qty <= 0) char.inventory = char.inventory.filter((i) => i.uid !== item.uid);
    scheduleSave();
    res.json({ character: char, message, openPhone, openDocs });
  });

  app.post('/api/inventory/split', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const uid = sanitizeString(req.body?.uid, 40);
    const item = char.inventory.find((i) => i.uid === uid);
    if (!item || item.qty < 2) {
      res.status(400).json({ error: 'Недостаточно предметов для разделения.' });
      return;
    }
    const usedSlots = new Set(char.inventory.map((i) => i.slot));
    let freeSlot = -1;
    for (let s = 0; s < char.maxSlots; s++) {
      if (!usedSlots.has(s)) {
        freeSlot = s;
        break;
      }
    }
    if (freeSlot === -1) {
      res.status(400).json({ error: 'Нет свободного слота.' });
      return;
    }
    const half = Math.floor(item.qty / 2);
    item.qty -= half;
    char.inventory.push({ uid: makeId('itm'), defId: item.defId, slot: freeSlot, qty: half });
    scheduleSave();
    res.json({ character: char });
  });

  app.post('/api/inventory/drop', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const uid = sanitizeString(req.body?.uid, 40);
    const item = char.inventory.find((i) => i.uid === uid);
    if (!item) {
      res.status(404).json({ error: 'Предмет не найден.' });
      return;
    }
    const def = ITEM_CATALOG[item.defId];
    if (
      def?.id === 'passport_item' ||
      def?.id === 'phone_item' ||
      def?.id === 'driver_license_item' ||
      def?.id === 'medical_card_item' ||
      def?.id === 'faction_badge'
    ) {
      res.status(400).json({ error: 'Официальные документы и телефон нельзя выбросить.' });
      return;
    }
    char.inventory = char.inventory.filter((i) => i.uid !== uid);
    scheduleSave();
    res.json({ character: char, message: `Выброшено: ${def?.name || 'предмет'}` });
  });

  // Shop (24/7 does NOT sell phone_item — phones are exclusively in Electronics Store G-Store)
  app.post('/api/shop/buy', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const defId = sanitizeString(req.body?.defId, 40);
    if (defId === 'phone_item') {
      res.status(400).json({ error: 'Смартфон G-Phone продаётся только в магазине электроники G-Store.' });
      return;
    }
    const qty = Math.max(1, Math.min(10, Math.floor(Number(req.body?.qty) || 1)));
    const payment = req.body?.payment === 'bank' ? 'bank' : 'cash';
    const def = ITEM_CATALOG[defId];
    if (!def || def.price <= 0) {
      res.status(400).json({ error: 'Товар недоступен для покупки.' });
      return;
    }
    const total = def.price * qty;
    if (payment === 'cash' && char.cash < total) {
      res.status(400).json({ error: 'Недостаточно наличных.' });
      return;
    }
    if (payment === 'bank' && char.bank < total) {
      res.status(400).json({ error: 'Недостаточно средств на карте.' });
      return;
    }
    if (!addItemToInventory(char, defId, qty)) {
      res.status(400).json({ error: 'Недостаточно места или превышен лимит веса.' });
      return;
    }
    if (payment === 'cash') char.cash -= total;
    else {
      char.bank -= total;
      addTransaction(char, -total, 'purchase', `Покупка: ${def.name} ×${qty}`);
    }
    const biz = db.businessStates['biz_market_01'];
    if (biz) {
      biz.cashRegister += Math.round(total * 0.4);
      biz.totalRevenue += total;
      biz.customersServed += 1;
      biz.stock = Math.max(0, biz.stock - qty);
    }
    scheduleSave();
    res.json({ character: char, message: `Куплено: ${def.name} ×${qty} за $${total}` });
  });

  // Banking
  app.post('/api/bank/action', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const action = sanitizeString(req.body?.action, 20);
    const amount = Math.floor(Number(req.body?.amount) || 0);

    if (action === 'deposit') {
      if (amount <= 0 || char.cash < amount) {
        res.status(400).json({ error: 'Недостаточно наличных для пополнения.' });
        return;
      }
      char.cash -= amount;
      char.bank += amount;
      addTransaction(char, amount, 'deposit', 'Пополнение банковского счёта');
    } else if (action === 'withdraw') {
      if (amount <= 0 || char.bank < amount) {
        res.status(400).json({ error: 'Недостаточно средств на банковском счёте.' });
        return;
      }
      char.bank -= amount;
      char.cash += amount;
      addTransaction(char, -amount, 'withdraw', 'Снятие наличных в банкомате');
    } else if (action === 'transfer') {
      const targetQuery = sanitizeString(req.body?.target, 40).toLowerCase();
      if (amount <= 0 || char.bank < amount) {
        res.status(400).json({ error: 'Недостаточно средств для перевода.' });
        return;
      }
      const target = db.characters.find(
        (c) =>
          c.id !== char.id &&
          ((c.phoneNumber && c.phoneNumber === targetQuery) ||
            c.bankCardNumber.replace(/\s+/g, '') === targetQuery.replace(/\s+/g, '') ||
            `${c.firstName} ${c.lastName}`.toLowerCase() === targetQuery),
      );
      if (!target) {
        res.status(404).json({ error: 'Получатель не найден.' });
        return;
      }
      char.bank -= amount;
      target.bank += amount;
      addTransaction(char, -amount, 'transfer_out', `Перевод для ${target.firstName} ${target.lastName}`);
      addTransaction(target, amount, 'transfer_in', `Перевод от ${char.firstName} ${char.lastName}`);
      pushCharacterUpdate(target);
      pushNotification(target.id, `Получен перевод $${amount} от ${char.firstName} ${char.lastName}`);
    } else if (action === 'pay_fines') {
      if (char.fines <= 0) {
        res.status(400).json({ error: 'У вас нет неоплаченных штрафов.' });
        return;
      }
      if (char.bank < char.fines) {
        res.status(400).json({ error: 'Недостаточно средств на счёте.' });
        return;
      }
      const paid = char.fines;
      char.bank -= paid;
      char.fines = 0;
      char.wantedLevel = 0;
      addTransaction(char, -paid, 'fine', 'Оплата городских штрафов');
    } else {
      res.status(400).json({ error: 'Неизвестная операция.' });
      return;
    }

    checkAchievements(char);
    scheduleSave();
    res.json({ character: char });
  });

  // Jobs
  app.post('/api/jobs/hire', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const jobId = sanitizeString(req.body?.jobId, 30);
    const job = JOB_CATALOG.find((j) => j.id === jobId);
    if (!job) {
      res.status(404).json({ error: 'Профессия не найдена.' });
      return;
    }
    if (char.level < job.minLevel) {
      res.status(400).json({ error: `Требуется уровень ${job.minLevel}.` });
      return;
    }
    if (job.needsDriverLicense && !char.docs.driverLicense) {
      res.status(400).json({ error: 'Требуются водительские права (оформите у инструктора в Автошколе).' });
      return;
    }
    char.currentJob = job.id;
    if (!char.jobProgress[job.id]) {
      char.jobProgress[job.id] = { level: 1, xp: 0, completedShifts: 0, totalEarned: 0 };
    }
    scheduleSave();
    res.json({ character: char, message: `Вы устроились на подработку: ${job.name}` });
  });

  app.post('/api/jobs/complete', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const jobId = sanitizeString(req.body?.jobId || char.currentJob, 30);
    const job = JOB_CATALOG.find((j) => j.id === jobId);
    if (!job) {
      res.status(400).json({ error: 'Работа не выбрана.' });
      return;
    }
    if (!checkCooldown(char.id, 'job_complete', 4000)) {
      res.status(429).json({ error: 'Подождите немного перед следующей сдачей заказа.' });
      return;
    }
    const prog = char.jobProgress[job.id] || { level: 1, xp: 0, completedShifts: 0, totalEarned: 0 };
    const payout = job.basePay + Math.round((prog.level - 1) * 75);
    char.bank += payout;
    prog.completedShifts += 1;
    prog.xp += job.xpPerShift;
    prog.totalEarned += payout;
    if (prog.xp >= prog.level * 100 && prog.level < job.ranks.length) {
      prog.xp -= prog.level * 100;
      prog.level += 1;
    }
    char.jobProgress[job.id] = prog;
    char.stats.deliveries += 1;
    char.needs.hunger = Math.max(0, char.needs.hunger - 4);
    char.needs.thirst = Math.max(0, char.needs.thirst - 5);
    char.needs.cleanliness = Math.max(0, char.needs.cleanliness - 3);
    grantXp(char, job.xpPerShift);
    progressQuest(char, 'q_first_job', 1);
    if (!char.achievements.includes('ach_first_job')) char.achievements.push('ach_first_job');
    addTransaction(char, payout, 'salary', `Зарплата: ${job.name} (ранг ${prog.level})`);
    scheduleSave();
    res.json({ character: char, payout, message: `Заказ выполнен! Начислено $${payout} на карту.` });
  });

  // Fishing
  app.post('/api/activity/fish', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!checkCooldown(char.id, 'fish', 3000)) {
      res.status(429).json({ error: 'Заброс ещё идёт...' });
      return;
    }
    if (!addItemToInventory(char, 'fish_perch', 1)) {
      res.status(400).json({ error: 'Инвентарь переполнен!' });
      return;
    }
    const bonusCash = Math.random() < 0.35 ? 120 : 0;
    if (bonusCash) char.cash += bonusCash;
    grantXp(char, 18);
    scheduleSave();
    res.json({
      character: char,
      message: bonusCash ? `Пойман городской окунь + бонус $${bonusCash}!` : 'Пойман городской окунь!',
    });
  });

  // Legacy wrappers delegating cleanly with passport validation
  app.post('/api/cityhall/license', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const kind = sanitizeString(req.body?.kind, 24);
    if (!char.docs.hasPassport) {
      res.status(400).json({ error: 'Сначала оформите паспорт в Правительстве.' });
      return;
    }
    if (kind === 'driver') {
      res.status(403).json({ error: 'Водительские права оформляются лично у инструктора в здании Автошколы.' });
      return;
    }
    if (kind === 'business') {
      if (char.docs.businessLicense) {
        res.status(400).json({ error: 'Лицензия на бизнес уже активна.' });
        return;
      }
      const price = 2500;
      if (char.bank < price) {
        res.status(400).json({ error: 'Требуется $2,500 на банковском счёте.' });
        return;
      }
      char.bank -= price;
      char.docs.businessLicense = true;
      addTransaction(char, -price, 'purchase', 'Лицензия на ведение бизнеса');
      scheduleSave();
      res.json({ character: char, message: 'Лицензия на бизнес оформлена!' });
      return;
    }
    res.status(400).json({ error: 'Неизвестный тип документа.' });
  });

  app.post('/api/hospital/heal', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const price = 150;
    if (char.cash >= price) char.cash -= price;
    else if (char.bank >= price) {
      char.bank -= price;
      addTransaction(char, -price, 'purchase', 'Осмотр и лечение в больнице');
    } else {
      res.status(400).json({ error: 'Требуется $150 для приёма у врача.' });
      return;
    }
    char.needs.hp = 100;
    char.needs.cleanliness = Math.min(100, char.needs.cleanliness + 20);
    char.docs.medicalCard = true;
    char.docs.medicalStatus = 'Здоров';
    ensureSingleItem(char, 'medical_card_item');
    scheduleSave();
    res.json({ character: char, message: 'Вы полностью здоровы! Медицинская карта обновлена.' });
  });

  // Vehicles
  app.post('/api/vehicles/buy', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const modelId = sanitizeString(req.body?.modelId, 32);
    const color = sanitizeString(req.body?.color, 12);
    const def = VEHICLE_CATALOG.find((v) => v.id === modelId);
    if (!def) {
      res.status(404).json({ error: 'Модель автомобиля не найдена.' });
      return;
    }
    if (char.bank < def.price && char.cash < def.price) {
      res.status(400).json({ error: `Недостаточно средств (нужно $${def.price.toLocaleString()}).` });
      return;
    }
    if (char.bank >= def.price) {
      char.bank -= def.price;
      addTransaction(char, -def.price, 'purchase', `Покупка авто: ${def.name}`);
    } else {
      char.cash -= def.price;
    }
    const veh: OwnedVehicle = {
      id: makeId('veh'),
      modelId: def.id,
      plate: generatePlate(),
      color: color || def.defaultColor,
      wheelStyle: 0,
      spoiler: false,
      engineLevel: 1,
      suspension: 0,
      fuel: 100,
      condition: 100,
      mileage: 0,
      insured: true,
      parked: true,
      x: 78 + (Math.random() - 0.5) * 6,
      y: 0,
      z: -4 + (Math.random() - 0.5) * 4,
      rotY: -Math.PI / 2,
      ownersHistory: [`${char.firstName} ${char.lastName}`],
    };
    char.vehicles.push(veh);
    checkAchievements(char);
    scheduleSave();
    res.json({ character: char, vehicle: veh, message: `Поздравляем! Вы приобрели ${def.name} (${veh.plate}).` });
  });

  app.post('/api/vehicles/sell', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const vehicleId = sanitizeString(req.body?.vehicleId, 40);
    const idx = char.vehicles.findIndex((v) => v.id === vehicleId);
    if (idx === -1) {
      res.status(404).json({ error: 'Автомобиль не найден.' });
      return;
    }
    const veh = char.vehicles[idx];
    const def = VEHICLE_CATALOG.find((d) => d.id === veh.modelId);
    const sellPrice = Math.round((def?.price || 5000) * 0.65);
    char.vehicles.splice(idx, 1);
    char.bank += sellPrice;
    addTransaction(char, sellPrice, 'sale', `Продажа авто: ${def?.name || veh.modelId} (${veh.plate})`);
    scheduleSave();
    res.json({ character: char, message: `Транспорт продан за $${sellPrice}.` });
  });

  app.post('/api/vehicles/tune', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const vehicleId = sanitizeString(req.body?.vehicleId, 40);
    const veh = char.vehicles.find((v) => v.id === vehicleId);
    if (!veh) {
      res.status(404).json({ error: 'Автомобиль не найден.' });
      return;
    }
    const op = sanitizeString(req.body?.op, 24);
    let cost = 0;
    let desc = '';

    if (op === 'color') {
      cost = 350;
      veh.color = sanitizeString(req.body?.value, 12) || veh.color;
      desc = 'Покраска кузова';
    } else if (op === 'spoiler') {
      cost = veh.spoiler ? 0 : 850;
      veh.spoiler = !veh.spoiler;
      desc = veh.spoiler ? 'Установка спойлера' : 'Снятие спойлера';
    } else if (op === 'engine') {
      if (veh.engineLevel >= 3) {
        res.status(400).json({ error: 'Двигатель уже на максимальном уровне.' });
        return;
      }
      cost = 1800 * veh.engineLevel;
      veh.engineLevel += 1;
      desc = `Тюнинг двигателя до ур. ${veh.engineLevel}`;
    } else if (op === 'wheels') {
      cost = 600;
      veh.wheelStyle = (veh.wheelStyle + 1) % 3;
      desc = 'Смена колёсных дисков';
    } else if (op === 'repair') {
      cost = 240;
      veh.condition = 100;
      veh.parts = { engine: 100, body: 100, wheels: 100, suspension: 100, lights: 100 };
      desc = 'Полный ремонт автомобиля';
    } else if (op === 'repair_part') {
      const part = sanitizeString(req.body?.value, 20) as 'engine' | 'body' | 'wheels' | 'suspension' | 'lights';
      if (!['engine', 'body', 'wheels', 'suspension', 'lights'].includes(part)) {
        res.status(400).json({ error: 'Неизвестный узел автомобиля.' });
        return;
      }
      if (!veh.parts) veh.parts = { engine: veh.condition, body: veh.condition, wheels: veh.condition, suspension: veh.condition, lights: veh.condition };
      cost = 95;
      veh.parts[part] = 100;
      const vals = Object.values(veh.parts);
      veh.condition = Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
      const partLabels = { engine: 'двигатель', body: 'кузов', wheels: 'колёса', suspension: 'подвеска', lights: 'оптика' };
      desc = `Ремонт узла: ${partLabels[part]}`;
    } else if (op === 'refuel') {
      cost = 110;
      veh.fuel = 100;
      desc = 'Полная заправка бака';
    } else {
      res.status(400).json({ error: 'Неизвестная операция СТО.' });
      return;
    }

    if (cost > 0) {
      if (char.cash >= cost) char.cash -= cost;
      else if (char.bank >= cost) {
        char.bank -= cost;
        addTransaction(char, -cost, 'purchase', `СТО: ${desc}`);
      } else {
        res.status(400).json({ error: `Недостаточно средств (нужно $${cost}).` });
        return;
      }
    }
    const stoBiz = db.businessStates['biz_sto_03'];
    if (stoBiz && cost > 0) {
      stoBiz.cashRegister += Math.round(cost * 0.35);
      stoBiz.totalRevenue += cost;
      stoBiz.customersServed += 1;
    }
    scheduleSave();
    res.json({ character: char, vehicle: veh, message: `${desc} — готово!` });
  });

  // Properties & Businesses
  app.post('/api/properties/buy', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const propId = sanitizeString(req.body?.propertyId, 40);
    const def = PROPERTY_CATALOG.find((p) => p.id === propId);
    const state = db.propertyStates[propId];
    if (!def || !state) {
      res.status(404).json({ error: 'Объект недвижимости не найден.' });
      return;
    }
    if (state.ownerCharId) {
      res.status(400).json({ error: 'Эта недвижимость уже куплена.' });
      return;
    }
    if (char.bank < def.price) {
      res.status(400).json({ error: `Нужно $${def.price.toLocaleString()} на банковском счёте.` });
      return;
    }
    char.bank -= def.price;
    char.ownedPropertyIds.push(def.id);
    state.ownerCharId = char.id;
    state.ownerName = `${char.firstName} ${char.lastName}`;
    state.utilityPaid = true;
    addItemToInventory(char, 'house_key', 1);
    addTransaction(char, -def.price, 'purchase', `Покупка недвижимости: ${def.name}`);
    checkAchievements(char);
    scheduleSave();
    res.json({ character: char, propertyStates: db.propertyStates, message: `Вы купили «${def.name}»!` });
  });

  app.post('/api/businesses/buy', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const bizId = sanitizeString(req.body?.businessId, 40);
    const def = BUSINESS_CATALOG.find((b) => b.id === bizId);
    const state = db.businessStates[bizId];
    if (!def || !state) {
      res.status(404).json({ error: 'Бизнес не найден.' });
      return;
    }
    if (state.ownerCharId) {
      res.status(400).json({ error: 'Бизнес уже принадлежит другому игроку.' });
      return;
    }
    if (!char.docs.businessLicense) {
      res.status(400).json({ error: 'Сначала оформите лицензию на бизнес у специалиста в Правительстве.' });
      return;
    }
    if (char.bank < def.price) {
      res.status(400).json({ error: `Требуется $${def.price.toLocaleString()} на счёте.` });
      return;
    }
    char.bank -= def.price;
    char.ownedBusinessIds.push(def.id);
    state.ownerCharId = char.id;
    state.ownerName = `${char.firstName} ${char.lastName}`;
    addTransaction(char, -def.price, 'purchase', `Покупка бизнеса: ${def.name}`);
    scheduleSave();
    res.json({ character: char, businessStates: db.businessStates, message: `Вы стали владельцем «${def.name}»!` });
  });

  app.post('/api/businesses/collect', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const bizId = sanitizeString(req.body?.businessId, 40);
    const state = db.businessStates[bizId];
    if (!state || state.ownerCharId !== char.id) {
      res.status(403).json({ error: 'Это не ваш бизнес.' });
      return;
    }
    if (state.cashRegister <= 0) {
      res.status(400).json({ error: 'Касса пуста.' });
      return;
    }
    const amt = state.cashRegister;
    state.cashRegister = 0;
    char.bank += amt;
    addTransaction(char, amt, 'sale', 'Выручка бизнеса');
    scheduleSave();
    res.json({ character: char, businessStates: db.businessStates, message: `Снята выручка: $${amt}` });
  });

  // === ORGANIZATIONS / FACTIONS (STRICTLY VIA NPC INTERVIEW!) ===
  app.post('/api/orgs/join', requireChar, (_req, res) => {
    res.status(403).json({
      error: 'Вступление во фракцию через меню запрещено! Посетите здание организации и пройдите собеседование у NPC отдела кадров.',
    });
  });

  app.post('/api/orgs/interview/start', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const orgId = sanitizeString(req.body?.orgId, 32);
    const orgDef = ORGANIZATIONS.find((o) => o.id === orgId);
    if (!orgDef) {
      res.status(404).json({ error: 'Организация не найдена.' });
      return;
    }
    if (!char.docs.hasPassport) {
      res.status(400).json({ error: 'Для прохождения собеседования требуется паспорт гражданина (оформите в Правительстве).' });
      return;
    }
    if (char.organizationId === orgId) {
      res.status(400).json({ error: `Вы уже состоите в организации «${orgDef.name}».` });
      return;
    }

    const lastFail = char.interviewHistory
      .filter((r) => r.orgId === orgId && !r.passed && r.cooldownUntil && r.cooldownUntil > Date.now())
      .sort((a, b) => (b.cooldownUntil || 0) - (a.cooldownUntil || 0))[0];
    if (lastFail && lastFail.cooldownUntil) {
      const waitSec = Math.ceil((lastFail.cooldownUntil - Date.now()) / 1000);
      res.status(429).json({ error: `Вы недавно не прошли собеседование. Повторите попытку через ${waitSec} сек.` });
      return;
    }

    const picked = shuffle(orgDef.interviewQuestions).slice(0, Math.min(5, orgDef.interviewQuestions.length));
    activeInterviews.set(char.id, {
      orgId,
      questionIds: picked.map((q) => q.id),
      startedAt: Date.now(),
    });

    res.json({
      orgId,
      orgName: orgDef.name,
      questions: picked.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
      })),
    });
  });

  app.post('/api/orgs/interview/submit', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const orgId = sanitizeString(req.body?.orgId, 32);
    const answers = req.body?.answers as Record<string, number> | undefined;
    const active = activeInterviews.get(char.id);
    if (!active || active.orgId !== orgId) {
      res.status(400).json({ error: 'Активное собеседование не найдено. Начните заново у NPC.' });
      return;
    }
    const orgDef = ORGANIZATIONS.find((o) => o.id === orgId);
    if (!orgDef) {
      res.status(404).json({ error: 'Организация не найдена.' });
      return;
    }

    let score = 0;
    const total = active.questionIds.length;
    for (const qid of active.questionIds) {
      const q = orgDef.interviewQuestions.find((x) => x.id === qid);
      if (q && answers && Number(answers[qid]) === q.correctIndex) {
        score += 1;
      }
    }
    activeInterviews.delete(char.id);

    const needed = Math.max(1, Math.ceil(total * 0.7));
    const passed = score >= needed;
    const record = {
      orgId,
      passed,
      score,
      total,
      timestamp: new Date().toISOString(),
      cooldownUntil: passed ? undefined : Date.now() + 60_000,
    };
    char.interviewHistory.unshift(record);
    if (char.interviewHistory.length > 30) char.interviewHistory = char.interviewHistory.slice(0, 30);

    if (!passed) {
      scheduleSave();
      res.json({
        passed: false,
        score,
        total,
        needed,
        character: char,
        orgStates: db.orgStates,
        message: `Собеседование не пройдено (${score}/${total}, нужно ${needed}). Повтор через 60 сек.`,
      });
      return;
    }

    // Remove from old org
    if (char.organizationId && db.orgStates[char.organizationId]) {
      const prev = db.orgStates[char.organizationId];
      prev.members = prev.members.filter((m) => m.charId !== char.id);
      if (prev.leaderCharId === char.id) prev.leaderCharId = prev.members[0]?.charId || null;
    }

    char.organizationId = orgDef.id;
    char.organizationRank = 1;
    const os = db.orgStates[orgDef.id];
    const rank1 = orgDef.ranks[0];
    os.members.push({
      charId: char.id,
      name: `${char.firstName} ${char.lastName}`,
      rank: 1,
      joinedAt: new Date().toISOString(),
    });
    if (!os.leaderCharId) {
      os.leaderCharId = char.id;
      char.organizationRank = orgDef.ranks.length;
      const member = os.members.find((m) => m.charId === char.id);
      if (member) member.rank = orgDef.ranks.length;
    }
    const activeRankDef = orgDef.ranks.find((r) => r.level === char.organizationRank) || rank1;
    char.docs.workBadge = `${orgDef.shortName} · ${activeRankDef.title}`;
    char.docs.workBadgeId = `${orgDef.shortName}-${String(1000 + Math.floor(Math.random() * 8999))}`;
    ensureSingleItem(char, 'faction_badge');

    os.logs.unshift({
      id: makeId('olog'),
      text: `${char.firstName} ${char.lastName} успешно прошёл(а) собеседование (${score}/${total}) и принят(а): ${activeRankDef.title}.`,
      timestamp: new Date().toISOString(),
    });
    progressQuest(char, 'q_join_faction', 1);
    checkAchievements(char);
    grantXp(char, 45);
    scheduleSave();

    res.json({
      passed: true,
      score,
      total,
      needed,
      character: char,
      orgStates: db.orgStates,
      message: `Поздравляем! Вы приняты в «${orgDef.name}» на должность «${activeRankDef.title}».`,
    });
  });

  app.post('/api/orgs/leave', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (char.organizationId && db.orgStates[char.organizationId]) {
      const os = db.orgStates[char.organizationId];
      os.members = os.members.filter((m) => m.charId !== char.id);
      if (os.leaderCharId === char.id) os.leaderCharId = os.members[0]?.charId || null;
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} ${char.lastName} уволился(ась) по собственному желанию.`,
        timestamp: new Date().toISOString(),
      });
    }
    char.organizationId = null;
    char.organizationRank = 0;
    char.docs.workBadge = null;
    char.docs.workBadgeId = null;
    char.inventory = char.inventory.filter((i) => i.defId !== 'faction_badge');
    scheduleSave();
    res.json({ character: char, orgStates: db.orgStates, message: 'Вы покинули организацию.' });
  });

  app.post('/api/orgs/salary', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.organizationId) {
      res.status(400).json({ error: 'Вы не состоите в организации.' });
      return;
    }
    if (!checkCooldown(char.id, 'org_salary', 12000)) {
      res.status(429).json({ error: 'Подождите немного перед следующей выплатой жалования.' });
      return;
    }
    const orgDef = ORGANIZATIONS.find((o) => o.id === char.organizationId)!;
    const rankDef = orgDef.ranks.find((r) => r.level === char.organizationRank) || orgDef.ranks[0];
    char.bank += rankDef.salary;
    grantXp(char, 40);
    addTransaction(char, rankDef.salary, 'salary', `Жалование ${orgDef.shortName}: ${rankDef.title}`);
    scheduleSave();
    res.json({ character: char, message: `Получено жалование $${rankDef.salary} (${rankDef.title}).` });
  });

  app.post('/api/orgs/manage', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.organizationId) {
      res.status(400).json({ error: 'Вы не состоите в организации.' });
      return;
    }
    const orgDef = ORGANIZATIONS.find((o) => o.id === char.organizationId)!;
    const os = db.orgStates[char.organizationId];
    const action = sanitizeString(req.body?.action, 24);
    const targetCharId = sanitizeString(req.body?.targetCharId, 40);

    if (action === 'task_complete') {
      const taskId = sanitizeString(req.body?.taskId, 32);
      const task = orgDef.tasks.find((t) => t.id === taskId);
      if (!task) {
        res.status(404).json({ error: 'Служебное задание не найдено.' });
        return;
      }
      if (!checkCooldown(char.id, 'org_task', 10000)) {
        res.status(429).json({ error: 'Подождите немного перед следующим служебным заданием.' });
        return;
      }
      char.bank += task.reward;
      os.warehouseStock = Math.min(500, os.warehouseStock + 5);
      grantXp(char, task.xp);
      addTransaction(char, task.reward, 'salary', `${orgDef.shortName}: ${task.title}`);
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} ${char.lastName} выполнил(а) задание «${task.title}».`,
        timestamp: new Date().toISOString(),
      });
      scheduleSave();
      res.json({ character: char, orgStates: db.orgStates, message: `Задание выполнено! +$${task.reward} и +5 на склад.` });
      return;
    }

    if (action === 'warehouse_take') {
      if (os.warehouseStock < 5) {
        res.status(400).json({ error: 'На складе недостаточно припасов.' });
        return;
      }
      if (!addItemToInventory(char, 'medkit', 1)) {
        res.status(400).json({ error: 'Недостаточно места в инвентаре.' });
        return;
      }
      os.warehouseStock -= 5;
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} ${char.lastName} взял(а) аптечку со склада.`,
        timestamp: new Date().toISOString(),
      });
      scheduleSave();
      res.json({ character: char, orgStates: db.orgStates, message: 'Вы получили аптечку со склада фракции.' });
      return;
    }

    if (action === 'take_camera') {
      if (!['dps', 'police', 'mvd', 'pps'].includes(char.organizationId)) {
        res.status(403).json({ error: 'Камеры скорости доступны только сотрудникам ДПС/ГАИ и полиции.' });
        return;
      }
      if (char.organizationRank < 2) {
        res.status(403).json({ error: 'Переносные камеры выдаются со 2-го ранга.' });
        return;
      }
      if (os.warehouseStock < 10) {
        res.status(400).json({ error: 'На складе недостаточно оборудования.' });
        return;
      }
      if (!addItemToInventory(char, 'speed_camera', 1)) {
        res.status(400).json({ error: 'Недостаточно места в инвентаре.' });
        return;
      }
      os.warehouseStock -= 10;
      os.logs.unshift({ id: makeId('olog'), text: `${char.firstName} ${char.lastName} получил(а) камеру скорости со склада.`, timestamp: new Date().toISOString() });
      scheduleSave();
      res.json({ character: char, orgStates: db.orgStates, message: 'Вы получили переносную камеру скорости со склада.' });
      return;
    }

    if (action === 'set_criteria') {
      const isLeader = os.leaderCharId === char.id || char.organizationRank >= Math.max(2, orgDef.ranks.length - 1);
      if (!isLeader) {
        res.status(403).json({ error: 'Менять критерии повышения может только руководство фракции.' });
        return;
      }
      os.promotionCriteria = {
        minCamerasPlaced: Math.max(0, Math.min(50, Math.round(Number(req.body?.minCamerasPlaced) || 0))),
        minViolationsDetected: Math.max(0, Math.min(200, Math.round(Number(req.body?.minViolationsDetected) || 0))),
        minWorkMinutes: Math.max(0, Math.min(600, Math.round(Number(req.body?.minWorkMinutes) || 0))),
      };
      os.logs.unshift({ id: makeId('olog'), text: `${char.firstName} обновил(а) критерии повышения.`, timestamp: new Date().toISOString() });
      scheduleSave();
      res.json({ character: char, orgStates: db.orgStates, message: 'Критерии повышения обновлены.' });
      return;
    }

    // Leader / Senior rank checks for personnel actions
    const isLeader = os.leaderCharId === char.id || char.organizationRank >= Math.max(2, orgDef.ranks.length - 1);
    if (!isLeader) {
      res.status(403).json({ error: 'Управлять составом может только руководитель или старший офицер.' });
      return;
    }
    const targetMember = os.members.find((m) => m.charId === targetCharId);
    const targetChar = db.characters.find((c) => c.id === targetCharId);
    if (!targetMember || !targetChar) {
      res.status(404).json({ error: 'Сотрудник не найден.' });
      return;
    }

    if (action === 'promote') {
      if (targetMember.rank >= orgDef.ranks.length) {
        res.status(400).json({ error: 'Максимальная должность уже достигнута.' });
        return;
      }
      targetMember.rank += 1;
      targetChar.organizationRank = targetMember.rank;
      const rDef = orgDef.ranks.find((r) => r.level === targetMember.rank) || orgDef.ranks[0];
      targetChar.docs.workBadge = `${orgDef.shortName} · ${rDef.title}`;
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} повысил(а) ${targetMember.name} до «${rDef.title}».`,
        timestamp: new Date().toISOString(),
      });
      pushCharacterUpdate(targetChar);
      pushNotification(targetChar.id, `Вы повышены в ${orgDef.shortName}: ${rDef.title}!`);
    } else if (action === 'demote') {
      if (targetMember.rank <= 1) {
        res.status(400).json({ error: 'Ниже первого ранга понизить нельзя.' });
        return;
      }
      targetMember.rank -= 1;
      targetChar.organizationRank = targetMember.rank;
      const rDef = orgDef.ranks.find((r) => r.level === targetMember.rank) || orgDef.ranks[0];
      targetChar.docs.workBadge = `${orgDef.shortName} · ${rDef.title}`;
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} понизил(а) ${targetMember.name} до «${rDef.title}».`,
        timestamp: new Date().toISOString(),
      });
      pushCharacterUpdate(targetChar);
      pushNotification(targetChar.id, `Ваш ранг в ${orgDef.shortName} изменён: ${rDef.title}.`);
    } else if (action === 'kick') {
      if (targetMember.charId === char.id) {
        res.status(400).json({ error: 'Используйте кнопку выхода для увольнения себя.' });
        return;
      }
      os.members = os.members.filter((m) => m.charId !== targetCharId);
      targetChar.organizationId = null;
      targetChar.organizationRank = 0;
      targetChar.docs.workBadge = null;
      targetChar.docs.workBadgeId = null;
      targetChar.inventory = targetChar.inventory.filter((i) => i.defId !== 'faction_badge');
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} уволил(а) сотрудника ${targetMember.name}.`,
        timestamp: new Date().toISOString(),
      });
      pushCharacterUpdate(targetChar);
      pushNotification(targetChar.id, `Вы уволены из организации «${orgDef.name}».`);
    } else {
      res.status(400).json({ error: 'Неизвестное действие.' });
      return;
    }

    scheduleSave();
    res.json({ character: char, orgStates: db.orgStates, message: 'Состав фракции обновлён.' });
  });

  // Families
  app.post('/api/families/create', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const name = sanitizeString(req.body?.name, 26);
    const tag = sanitizeString(req.body?.tag, 5).toUpperCase();
    const color = sanitizeString(req.body?.color, 12) || '#8b5cf6';
    if (name.length < 3) {
      res.status(400).json({ error: 'Название семьи должно быть от 3 символов.' });
      return;
    }
    const fee = 3000;
    if (char.bank < fee) {
      res.status(400).json({ error: 'Создание семьи стоит $3,000 с банковского счёта.' });
      return;
    }
    char.bank -= fee;
    addTransaction(char, -fee, 'purchase', `Регистрация семьи «${name}»`);
    const fam: FamilyState = {
      id: makeId('fam'),
      name,
      tag: tag || name.slice(0, 3).toUpperCase(),
      color,
      leaderCharId: char.id,
      budget: 0,
      members: [{ charId: char.id, name: `${char.firstName} ${char.lastName}`, rank: 5, role: 'Глава семьи' }],
      createdAt: new Date().toISOString(),
    };
    db.families.push(fam);
    char.familyId = fam.id;
    char.familyRank = 5;
    scheduleSave();
    res.json({ character: char, families: db.families, message: `Семья «${name}» создана!` });
  });

  // Ads (requires phone)
  app.post('/api/ads/create', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!char.docs.hasPhone || !char.phoneNumber) {
      res.status(400).json({ error: 'Для подачи объявлений сначала купите смартфон в G-Store.' });
      return;
    }
    const title = sanitizeString(req.body?.title, 60);
    const body = sanitizeString(req.body?.body, 220);
    const category = ['transport', 'property', 'work', 'service', 'other'].includes(req.body?.category)
      ? req.body.category
      : 'other';
    const price = req.body?.price ? Math.max(0, Math.floor(Number(req.body.price))) : undefined;
    if (title.length < 3 || body.length < 5) {
      res.status(400).json({ error: 'Заполните заголовок и текст объявления.' });
      return;
    }
    const fee = 50;
    if (char.cash >= fee) char.cash -= fee;
    else if (char.bank >= fee) char.bank -= fee;
    else {
      res.status(400).json({ error: 'Размещение объявления стоит $50.' });
      return;
    }
    const ad: ClassifiedAd = {
      id: makeId('ad'),
      authorCharId: char.id,
      authorName: `${char.firstName} ${char.lastName}`,
      phone: char.phoneNumber,
      category,
      title,
      body,
      price,
      createdAt: new Date().toISOString(),
    };
    db.ads.unshift(ad);
    scheduleSave();
    res.json({ character: char, ads: db.ads.slice(0, 40), message: 'Объявление опубликовано!' });
  });

  // Quests
  app.post('/api/quests/claim', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const questId = sanitizeString(req.body?.questId, 40);
    const qp = char.quests.find((q) => q.questId === questId);
    const qdef = QUEST_CATALOG.find((q) => q.id === questId);
    if (!qp || !qdef) {
      res.status(404).json({ error: 'Задание не найдено.' });
      return;
    }
    if (!qp.completed || qp.claimed) {
      res.status(400).json({ error: 'Задание ещё не выполнено или награда уже получена.' });
      return;
    }
    qp.claimed = true;
    char.bank += qdef.rewardCash;
    grantXp(char, qdef.rewardXp);
    addTransaction(char, qdef.rewardCash, 'quest', `Награда за квест: ${qdef.title}`);
    scheduleSave();
    res.json({ character: char, message: `Получена награда: $${qdef.rewardCash} и ${qdef.rewardXp} XP!` });
  });

  // Reports
  app.post('/api/reports/create', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const targetName = sanitizeString(req.body?.targetName, 40);
    const reason = sanitizeString(req.body?.reason, 60);
    const description = sanitizeString(req.body?.description, 320);
    if (!reason || !description) {
      res.status(400).json({ error: 'Укажите причину и описание жалобы.' });
      return;
    }
    const rep: ReportItem = {
      id: makeId('rep'),
      reporterCharId: char.id,
      reporterName: `${char.firstName} ${char.lastName}`,
      targetName: targetName || 'Не указан',
      reason,
      description,
      evidence: sanitizeString(req.body?.evidence, 180),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.reports.unshift(rep);
    // Notify online admins
    for (const [token, sess] of sessions.entries()) {
      const acc = db.accounts.find((a) => a.id === sess.accountId);
      if (acc && ADMIN_RANK_LEVEL[acc.adminRank] >= 1) {
        const ws = socketsByToken.get(token);
        if (ws) sendJson(ws, 'notification', { text: `Новый репорт от ${rep.reporterName}: ${reason}` });
      }
    }
    scheduleSave();
    res.json({ report: rep, message: 'Жалоба отправлена администрации.' });
  });

  // === 9-TIER ADMIN PANEL (RBAC ENFORCED ON SERVER!) ===
  app.get('/api/admin/overview', requireAuth, (req: AuthedRequest, res) => {
    const rank = req.account!.adminRank;
    if (ADMIN_RANK_LEVEL[rank] < 1) {
      res.status(403).json({ error: 'Недостаточно прав доступа.' });
      return;
    }
    const players = db.characters.slice(0, 100).map((c) => {
      const acc = db.accounts.find((a) => a.id === c.accountId);
      return {
        id: c.id,
        accountId: c.accountId,
        name: `${c.firstName} ${c.lastName}`,
        username: acc?.username || '—',
        adminRank: acc?.adminRank || 'player',
        level: c.level,
        cash: c.cash,
        bank: c.bank,
        job: c.currentJob,
        org: c.organizationId,
        orgRank: c.organizationRank,
        frozen: c.frozen,
        docs: c.docs,
        position: c.position,
        online: onlinePlayers.has(c.id),
        punishmentsCount: db.punishments.filter((p) => p.targetCharId === c.id).length,
      };
    });
    res.json({
      rank,
      rankLabel: ADMIN_RANK_LABELS[rank],
      rankLevel: ADMIN_RANK_LEVEL[rank],
      stats: {
        accounts: db.accounts.length,
        characters: db.characters.length,
        online: onlinePlayers.size,
        reportsOpen: db.reports.filter((r) => r.status === 'open').length,
        totalMoney: db.characters.reduce((sum, c) => sum + c.cash + c.bank, 0),
      },
      players,
      admins: db.accounts
        .filter((a) => ADMIN_RANK_LEVEL[a.adminRank] >= 1)
        .map((a) => ({ id: a.id, username: a.username, adminRank: a.adminRank, label: ADMIN_RANK_LABELS[a.adminRank] })),
      reports: db.reports.slice(0, 50),
      punishments: db.punishments.slice(0, 60),
      logs: db.adminLogs.slice(0, 80),
      events: db.events.slice(0, 20),
      world: db.world,
    });
  });

  app.post('/api/admin/action', requireAuth, (req: AuthedRequest, res) => {
    const rank = req.account!.adminRank;
    const level = ADMIN_RANK_LEVEL[rank];
    if (level < 1) {
      res.status(403).json({ error: 'Недостаточно прав.' });
      return;
    }
    const action = sanitizeString(req.body?.action, 32);
    const adminName = req.account!.username;
    const adminChar = req.character;

    const requireLevel = (min: number, msg = 'Недостаточно уровня администратора.'): boolean => {
      if (level < min) {
        res.status(403).json({ error: msg });
        return false;
      }
      return true;
    };

    if (action === 'weather') {
      if (!requireLevel(3)) return;
      const w = req.body?.weather as WeatherType;
      if (['clear', 'cloudy', 'rain', 'fog'].includes(w)) {
        db.world.weather = w;
        logAdminAction(adminName, `Смена погоды на «${w}»`);
        broadcast('world:tick', { ...db.world, onlineCount: onlinePlayers.size, activeEvents: db.events.filter((e) => e.active) });
      }
    } else if (action === 'time') {
      if (!requireLevel(3)) return;
      const mins = Math.max(0, Math.min(1439, Number(req.body?.minutes) || 0));
      db.world.gameTimeMinutes = mins;
      broadcast('world:tick', { ...db.world, onlineCount: onlinePlayers.size, activeEvents: db.events.filter((e) => e.active) });
    } else if (action === 'announce') {
      if (!requireLevel(3)) return;
      const text = sanitizeString(req.body?.text, 200);
      db.world.serverAnnouncement = text || null;
      if (text) {
        const msg: ChatMessage = {
          id: makeId('msg'),
          channel: 'admin',
          senderName: `[${ADMIN_RANK_LABELS[rank]}] ${adminName}`,
          text,
          timestamp: new Date().toISOString(),
        };
        db.chatHistory.push(msg);
        broadcast('chat:message', msg);
        logAdminAction(adminName, `Объявление: ${text}`);
      }
      broadcast('world:tick', { ...db.world, onlineCount: onlinePlayers.size, activeEvents: db.events.filter((e) => e.active) });
    } else if (action === 'event_create') {
      if (!requireLevel(4)) return;
      const title = sanitizeString(req.body?.title, 60);
      const district = sanitizeString(req.body?.district, 40) || 'Центр города';
      const description = sanitizeString(req.body?.description, 180);
      if (title) {
        db.events.unshift({
          id: makeId('evt'),
          title,
          district,
          description: description || 'Городское мероприятие.',
          rewardText: sanitizeString(req.body?.rewardText, 60) || '+$500',
          active: true,
          createdBy: adminName,
          startedAt: new Date().toISOString(),
        });
        logAdminAction(adminName, `Создано событие «${title}»`);
        broadcast('event:updated', db.events.filter((e) => e.active));
      }
    } else if (action === 'report_status') {
      const reportId = sanitizeString(req.body?.reportId, 40);
      const status = req.body?.status;
      const reply = sanitizeString(req.body?.reply, 220);
      const rep = db.reports.find((r) => r.id === reportId);
      if (rep && ['open', 'reviewing', 'resolved', 'rejected'].includes(status)) {
        rep.status = status;
        rep.assignedAdmin = adminName;
        if (reply) rep.adminReply = reply;
        logAdminAction(adminName, `Репорт ${reportId} -> ${status}${reply ? `: ${reply}` : ''}`);
        pushNotification(
          rep.reporterCharId,
          `Ответ по репорту (${status}): ${reply || 'Рассмотрено администрацией.'}`,
        );
      }
    } else if (action === 'punish') {
      const targetCharId = sanitizeString(req.body?.targetCharId, 40);
      const type = req.body?.punishType as PunishmentItem['type'];
      const reason = sanitizeString(req.body?.reason, 120) || 'Нарушение правил RP';
      const target = db.characters.find((c) => c.id === targetCharId);
      if (!target) {
        res.status(404).json({ error: 'Игрок не найден.' });
        return;
      }
      if (type === 'perm_ban' && !requireLevel(6)) return;
      if (type === 'temp_ban' && !requireLevel(4)) return;
      if (type === 'kick' && !requireLevel(3)) return;
      if (type === 'mute' && !requireLevel(2)) return;

      const p: PunishmentItem = {
        id: makeId('pun'),
        targetCharId: target.id,
        targetName: `${target.firstName} ${target.lastName}`,
        type,
        reason,
        adminName,
        durationMinutes: Math.max(1, Math.min(43200, Number(req.body?.durationMinutes) || 15)),
        createdAt: new Date().toISOString(),
        active: true,
      };
      db.punishments.unshift(p);
      logAdminAction(adminName, `${type} для ${p.targetName}: ${reason}`);
      pushNotification(target.id, `Наказание (${type}) от ${adminName}: ${reason}`);
      if (type === 'kick' || type === 'temp_ban' || type === 'perm_ban') {
        const tws = getSocketForChar(target.id);
        if (tws) {
          sendJson(tws, 'player:kick', { reason: `${type}: ${reason}` });
          tws.close();
        }
      }
    } else if (action === 'unban' || action === 'unmute') {
      if (!requireLevel(action === 'unban' ? 5 : 2)) return;
      const targetCharId = sanitizeString(req.body?.targetCharId, 40);
      const types = action === 'unban' ? ['temp_ban', 'perm_ban'] : ['mute'];
      for (const pun of db.punishments) {
        if (pun.targetCharId === targetCharId && types.includes(pun.type)) pun.active = false;
      }
      logAdminAction(adminName, `${action} для ${targetCharId}`);
    } else if (action === 'freeze' || action === 'unfreeze') {
      if (!requireLevel(2)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      if (target) {
        target.frozen = action === 'freeze';
        const rp = onlinePlayers.get(target.id);
        if (rp) rp.frozen = target.frozen;
        const tws = getSocketForChar(target.id);
        if (tws) sendJson(tws, 'player:freeze', { frozen: target.frozen });
        pushCharacterUpdate(target);
        logAdminAction(adminName, `${action} для ${target.firstName} ${target.lastName}`);
      }
    } else if (action === 'teleport_to' && adminChar) {
      if (!requireLevel(2)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      if (target) {
        const aws = getSocketForChar(adminChar.id);
        if (aws) sendJson(aws, 'player:teleport', { x: target.position.x + 1.5, z: target.position.z + 1.5 });
      }
    } else if (action === 'get_here' && adminChar) {
      if (!requireLevel(3)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      if (target) {
        const tws = getSocketForChar(target.id);
        if (tws) sendJson(tws, 'player:teleport', { x: adminChar.position.x + 1.5, z: adminChar.position.z + 1.5 });
        pushNotification(target.id, `Администратор ${adminName} телепортировал вас.`);
      }
    } else if (action === 'set_money') {
      if (!requireLevel(6)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      const amount = Math.max(0, Math.floor(Number(req.body?.amount) || 0));
      if (target) {
        target.bank = amount;
        pushCharacterUpdate(target);
        logAdminAction(adminName, `set_money ${target.firstName} ${target.lastName} -> $${amount}`);
      }
    } else if (action === 'set_level') {
      if (!requireLevel(6)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      const lvl = Math.max(1, Math.min(100, Math.floor(Number(req.body?.level) || 1)));
      if (target) {
        target.level = lvl;
        pushCharacterUpdate(target);
        logAdminAction(adminName, `set_level ${target.firstName} ${target.lastName} -> ${lvl}`);
      }
    } else if (action === 'set_faction') {
      if (!requireLevel(5)) return;
      const target = db.characters.find((c) => c.id === sanitizeString(req.body?.targetCharId, 40));
      const orgId = sanitizeString(req.body?.orgId, 32);
      if (target) {
        if (target.organizationId && db.orgStates[target.organizationId]) {
          db.orgStates[target.organizationId].members = db.orgStates[target.organizationId].members.filter((m) => m.charId !== target.id);
        }
        if (orgId === 'none' || !orgId) {
          target.organizationId = null;
          target.organizationRank = 0;
          target.docs.workBadge = null;
          target.docs.workBadgeId = null;
        } else {
          const od = ORGANIZATIONS.find((o) => o.id === orgId);
          if (od) {
            const newRank = Math.max(1, Math.min(od.ranks.length, Number(req.body?.orgRank) || 1));
            target.organizationId = od.id;
            target.organizationRank = newRank;
            db.orgStates[od.id].members.push({
              charId: target.id,
              name: `${target.firstName} ${target.lastName}`,
              rank: newRank,
              joinedAt: new Date().toISOString(),
            });
            const rd = od.ranks.find((r) => r.level === newRank) || od.ranks[0];
            target.docs.workBadge = `${od.shortName} · ${rd.title}`;
            ensureSingleItem(target, 'faction_badge');
          }
        }
        pushCharacterUpdate(target);
        logAdminAction(adminName, `set_faction ${target.firstName} ${target.lastName} -> ${orgId}`);
      }
    } else if (action === 'set_admin_rank') {
      if (!requireLevel(8, 'Назначать администраторов может только Project Manager или Main Administrator.')) return;
      const targetAccId = sanitizeString(req.body?.accountId, 60);
      const newRank = sanitizeString(req.body?.adminRank, 32) as AdminRank;
      if (targetAccId === MAIN_ADMIN_ID) {
        res.status(403).json({ error: 'Ранг Главного администратора gRe4Ka_oFF неизменяем.' });
        return;
      }
      const targetAcc = db.accounts.find((a) => a.id === targetAccId);
      if (targetAcc && newRank in ADMIN_RANK_LEVEL && newRank !== 'main_administrator') {
        targetAcc.adminRank = newRank;
        logAdminAction(adminName, `Выдан ранг ${ADMIN_RANK_LABELS[newRank]} аккаунту ${targetAcc.username}`);
      }
    }

    scheduleSave();
    res.json({ ok: true, world: db.world });
  });

  // === WORLD DESTRUCTIBLE PROPS SYNC ===
  app.post('/api/world/prop-hit', requireChar, (req: AuthedRequest, res) => {
    const propId = sanitizeString(req.body?.propId, 48);
    const def = DESTRUCTIBLE_PROPS.find((p) => p.id === propId);
    if (!def) {
      res.status(404).json({ error: 'Объект не найден.' });
      return;
    }
    if (db.knockedProps[propId]?.knocked) {
      res.json({ ok: true, alreadyKnocked: true, prop: db.knockedProps[propId] });
      return;
    }
    const dirX = Number(req.body?.fallDirX);
    const dirZ = Number(req.body?.fallDirZ);
    const len = Math.hypot(dirX, dirZ) || 1;
    const state: WorldPropState = {
      id: propId,
      knocked: true,
      fallDirX: Number.isFinite(dirX) ? dirX / len : 0,
      fallDirZ: Number.isFinite(dirZ) ? dirZ / len : 1,
      knockedAt: new Date().toISOString(),
    };
    db.knockedProps[propId] = state;
    broadcast('prop:updated', state);
    scheduleSave();
    res.json({ ok: true, prop: state });
  });

  // === VEHICLE COLLISION DAMAGE SYNC ===
  app.post('/api/vehicles/damage', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const vehicleId = sanitizeString(req.body?.vehicleId, 40);
    const veh = char.vehicles.find((v) => v.id === vehicleId);
    if (!veh) {
      res.status(404).json({ error: 'Автомобиль не найден.' });
      return;
    }
    if (!checkCooldown(char.id, 'veh_dmg', 450)) {
      res.json({ ok: true, character: char });
      return;
    }
    const amount = Math.max(1, Math.min(35, Math.round(Number(req.body?.amount) || 5)));
    const part = sanitizeString(req.body?.part, 20) as 'engine' | 'body' | 'wheels' | 'suspension' | 'lights';
    if (!veh.parts) {
      veh.parts = { engine: veh.condition, body: veh.condition, wheels: veh.condition, suspension: veh.condition, lights: veh.condition };
    }
    const targetPart = ['engine', 'body', 'wheels', 'suspension', 'lights'].includes(part) ? part : 'body';
    veh.parts[targetPart] = Math.max(10, veh.parts[targetPart] - amount);
    if (targetPart === 'body') {
      veh.parts.lights = Math.max(15, veh.parts.lights - Math.round(amount * 0.4));
    } else if (targetPart === 'wheels') {
      veh.parts.suspension = Math.max(15, veh.parts.suspension - Math.round(amount * 0.5));
    }
    const vals = Object.values(veh.parts);
    veh.condition = Math.max(10, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length));
    scheduleSave();
    res.json({ ok: true, vehicle: veh, character: char });
  });

  // === TRAFFIC VIOLATIONS & FINES (Server-validated + anti-spam cooldown) ===
  app.post('/api/traffic/violation', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const rawType = sanitizeString(req.body?.violationType || req.body?.type, 24);
    const type: 'red_light' | 'speeding' = rawType === 'red_light' ? 'red_light' : 'speeding';
    const x = Number.isFinite(Number(req.body?.x)) ? Number(req.body.x) : char.position.x;
    const z = Number.isFinite(Number(req.body?.z)) ? Number(req.body.z) : char.position.z;
    const speedKmh = Math.max(0, Math.min(260, Math.round(Number(req.body?.speedKmh) || 0)));
    const vehiclePlate = sanitizeString(req.body?.vehiclePlate, 16) || (char.vehicles[0]?.plate ?? 'Б/Н');
    const cameraId = sanitizeString(req.body?.cameraId, 48);
    const intersectionId = sanitizeString(req.body?.intersectionId, 48);
    const axisRaw = sanitizeString(req.body?.axis, 8);
    const axis: 'ns' | 'ew' = axisRaw === 'ew' ? 'ew' : 'ns';

    // Prevent fake/duplicate violation spam on same vehicle
    if (!checkCooldown(`${char.id}_${vehiclePlate}`, `viol_${type}`, 10000)) {
      res.status(429).json({ error: 'Нарушение уже зафиксировано недавно.' });
      return;
    }

    const zone = getSpeedLimitAt(x, z);
    let amount = 350;
    let details = '';
    let location = sanitizeString(req.body?.location, 80) || zone.roadLabel;
    let linkedCam: SpeedCamera | undefined;

    if (type === 'red_light') {
      const sig = intersectionId
        ? SIGNAL_INTERSECTIONS.find((s) => s.id === intersectionId)
        : SIGNAL_INTERSECTIONS.find((s) => Math.hypot(x - s.x, z - s.z) <= 24);
      if (!sig || Math.hypot(x - sig.x, z - sig.z) > 24) {
        res.status(400).json({ error: 'Перекрёсток со светофором не подтверждён.' });
        return;
      }
      const nowSec = Date.now() / 1000;
      const wasRedRecently = [0, -1, -2, -3].some(
        (dtSec) => getTrafficSignalState(nowSec + dtSec, sig.offsetSec, axis).car === 'red',
      );
      if (!wasRedRecently) {
        res.status(400).json({ error: 'Запрещающий сигнал светофора не подтверждён сервером.' });
        return;
      }
      amount = 450;
      location = getSpeedLimitAt(sig.x, sig.z).roadLabel;
      details = 'Проезд стоп-линии на запрещающий сигнал светофора';
    } else {
      // Strictly NO map-wide speeding fines! Must be caught by an active, non-faulty camera on one of the 3 fixed spots.
      linkedCam = cameraId
        ? db.speedCameras.find(
            (c) =>
              c.id === cameraId &&
              c.active &&
              !c.faulty &&
              FIXED_CAMERA_SPOTS.some((s) => s.id === c.spotId),
          )
        : undefined;
      if (!linkedCam) {
        res.status(400).json({ error: 'Фиксация скорости возможна только активной камерой ДПС.' });
        return;
      }
      if (Math.hypot(x - linkedCam.x, z - linkedCam.z) > linkedCam.radius + 10) {
        res.status(400).json({ error: 'Транспорт вне зоны действия камеры скорости.' });
        return;
      }
      const over = speedKmh - linkedCam.speedLimit;
      if (over <= 5) {
        res.status(400).json({ error: 'Превышение в пределах допустимой погрешности.' });
        return;
      }
      location = `${linkedCam.locationLabel} (камера ДПС)`;
      amount = over >= 50 ? 950 : over >= 30 ? 600 : 320;
      details = `Скорость ${speedKmh} км/ч при ограничении ${linkedCam.speedLimit} км/ч (+${over} км/ч)`;
    }

    const decreeNumber = `ПОС-${String(100000 + Math.floor(Math.random() * 899999))}`;
    const fine: TrafficFine = {
      id: makeId('fine'),
      decreeNumber,
      charId: char.id,
      charName: `${char.firstName} ${char.lastName}`,
      vehiclePlate,
      violationType: type,
      location,
      details,
      date: new Date().toISOString(),
      amount,
      paid: false,
      cameraId: linkedCam?.id,
    };

    if (!Array.isArray(char.fineRecords)) char.fineRecords = [];
    char.fineRecords.unshift(fine);
    if (char.fineRecords.length > 50) char.fineRecords = char.fineRecords.slice(0, 50);
    db.fines.unshift(fine);
    if (db.fines.length > 200) db.fines = db.fines.slice(0, 200);
    char.fines = char.fineRecords.filter((f) => !f.paid).reduce((sum, f) => sum + f.amount, 0);

    // Update portable DPS camera & officer stats (strictly skip self-violations to prevent abuse!)
    if (linkedCam && linkedCam.placedByCharId !== char.id) {
      linkedCam.totalViolations += 1;
      const officer = db.characters.find((c) => c.id === linkedCam!.placedByCharId);
      if (officer && ['dps', 'police', 'mvd', 'pps'].includes(officer.organizationId || '')) {
        if (!officer.dpsStats) {
          officer.dpsStats = { camerasPlaced: 0, workMinutes: 0, violationsDetected: 0, decreesIssued: 0, activityScore: 0, placedSpotIds: [], maintenanceCount: 0, actionHistory: [] };
        }
        officer.dpsStats.violationsDetected += 1;
        officer.dpsStats.decreesIssued += 1;
        officer.dpsStats.activityScore += 10;
        if (!Array.isArray(officer.dpsStats.actionHistory)) officer.dpsStats.actionHistory = [];
        officer.dpsStats.actionHistory.unshift({
          id: makeId('dpsact'),
          action: 'violation',
          spotId: linkedCam.spotId,
          details: `Фиксация ${vehiclePlate}: ${details}`,
          timestamp: new Date().toISOString(),
        });
        officer.dpsStats.actionHistory = officer.dpsStats.actionHistory.slice(0, 25);
        pushCharacterUpdate(officer);
        pushNotification(officer.id, `Камера зафиксировала нарушение (${vehiclePlate}): +$${amount}.`);
      }
      broadcast('camera:updated', db.speedCameras);
    }

    const msg = type === 'red_light'
      ? `Нарушение ПДД: проезд на запрещающий сигнал светофора (${location}). Штраф: $${amount}.`
      : `Нарушение ПДД: превышение скорости (${details}). Штраф: $${amount}.`;

    scheduleSave();
    res.json({ ok: true, fine, character: char, message: msg });
  });

  app.post('/api/fines/pay', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!Array.isArray(char.fineRecords)) char.fineRecords = [];
    const fineId = sanitizeString(req.body?.fineId, 48);
    const payment = req.body?.payment === 'cash' ? 'cash' : 'bank';

    const targets = fineId === 'all'
      ? char.fineRecords.filter((f) => !f.paid)
      : char.fineRecords.filter((f) => f.id === fineId && !f.paid);

    if (targets.length === 0) {
      res.status(400).json({ error: 'Неоплаченные штрафы не найдены.' });
      return;
    }
    const total = targets.reduce((sum, f) => sum + f.amount, 0);
    if (payment === 'cash' && char.cash < total) {
      res.status(400).json({ error: `Недостаточно наличных ($${total}).` });
      return;
    }
    if (payment === 'bank' && char.bank < total) {
      res.status(400).json({ error: `Недостаточно средств на карте ($${total}).` });
      return;
    }
    if (payment === 'cash') char.cash -= total;
    else {
      char.bank -= total;
      addTransaction(char, -total, 'fine', `Оплата штрафов ПДД (${targets.length} шт.)`);
    }
    for (const f of targets) {
      f.paid = true;
      const globalFine = db.fines.find((gf) => gf.id === f.id);
      if (globalFine) globalFine.paid = true;
    }
    char.fines = char.fineRecords.filter((f) => !f.paid).reduce((sum, f) => sum + f.amount, 0);
    scheduleSave();
    res.json({ ok: true, character: char, message: `Оплачено штрафов на сумму $${total}.` });
  });

  // === DPS FIXED-SPOT SPEED CAMERAS (Strictly 3 prepared roadside sites) ===
  const ensureDpsStats = (c: CharacterData) => {
    if (!c.dpsStats) {
      c.dpsStats = {
        camerasPlaced: 0,
        workMinutes: 0,
        violationsDetected: 0,
        decreesIssued: 0,
        activityScore: 0,
        placedSpotIds: [],
        maintenanceCount: 0,
        actionHistory: [],
      };
    }
    if (!Array.isArray(c.dpsStats.placedSpotIds)) c.dpsStats.placedSpotIds = [];
    if (typeof c.dpsStats.maintenanceCount !== 'number') c.dpsStats.maintenanceCount = 0;
    if (!Array.isArray(c.dpsStats.actionHistory)) c.dpsStats.actionHistory = [];
    return c.dpsStats;
  };

  const pushDpsHistory = (c: CharacterData, action: 'place' | 'maintain' | 'toggle' | 'remove', spotId: string, details: string) => {
    const st = ensureDpsStats(c);
    st.actionHistory!.unshift({
      id: makeId('dpsact'),
      action,
      spotId,
      details,
      timestamp: new Date().toISOString(),
    });
    st.actionHistory = st.actionHistory!.slice(0, 25);
  };

  app.post('/api/dps/camera/place', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    if (!['dps', 'police', 'mvd', 'pps'].includes(char.organizationId || '')) {
      res.status(403).json({ error: 'Установка камер доступна только сотрудникам ДПС/ГАИ и полиции.' });
      return;
    }
    if (char.organizationRank < 2) {
      res.status(403).json({ error: 'Требуется как минимум 2-й ранг в организации.' });
      return;
    }
    const camItemIdx = char.inventory.findIndex((i) => i.defId === 'speed_camera');
    if (camItemIdx === -1) {
      res.status(400).json({ error: 'Возьмите переносную камеру скорости на складе фракции.' });
      return;
    }
    const spotId = sanitizeString(req.body?.spotId, 32);
    const spot = FIXED_CAMERA_SPOTS.find((s) => s.id === spotId);
    if (!spot) {
      res.status(400).json({ error: 'Камеру можно установить только на одном из 3 подготовленных постов ДПС.' });
      return;
    }
    if (db.speedCameras.length >= FIXED_CAMERA_SPOTS.length) {
      res.status(400).json({ error: `Достигнут лимит установленных камер (${FIXED_CAMERA_SPOTS.length}/${FIXED_CAMERA_SPOTS.length}).` });
      return;
    }
    if (db.speedCameras.some((c) => c.spotId === spot.id)) {
      res.status(400).json({ error: `На посту «${spot.name}» уже установлена камера.` });
      return;
    }
    // Officer must stand near the prepared mounting pad (tolerance 12m for sync latency)
    const distToSpot = Math.hypot(char.position.x - spot.x, char.position.z - spot.z);
    if (distToSpot > 12) {
      res.status(400).json({ error: `Подойдите ближе к посту «${spot.name}» (сейчас ${Math.round(distToSpot)} м, нужно до 12 м).` });
      return;
    }

    const speedLimit = Math.max(30, Math.min(120, Math.round(Number(req.body?.speedLimit) || spot.speedLimit)));

    // Consume 1 camera from inventory
    if (char.inventory[camItemIdx].qty > 1) char.inventory[camItemIdx].qty -= 1;
    else char.inventory.splice(camItemIdx, 1);

    const cam: SpeedCamera = {
      id: makeId('cam'),
      spotId: spot.id,
      placedByCharId: char.id,
      placedByName: `${char.firstName} ${char.lastName}`,
      orgId: char.organizationId!,
      x: spot.x,
      z: spot.z,
      rotY: spot.rotY,
      speedLimit,
      radius: spot.radius,
      direction: spot.direction,
      active: true,
      faulty: false,
      lastMaintainedAt: new Date().toISOString(),
      lastMaintainedBy: `${char.firstName} ${char.lastName}`,
      locationLabel: spot.roadLabel,
      totalViolations: 0,
      createdAt: new Date().toISOString(),
    };
    db.speedCameras.push(cam);

    const st = ensureDpsStats(char);
    const isNewSpot = !st.placedSpotIds!.includes(spot.id);
    if (isNewSpot) {
      st.placedSpotIds!.push(spot.id);
      st.camerasPlaced += 1;
      st.activityScore += 15;
    }
    pushDpsHistory(
      char,
      'place',
      spot.id,
      `Установка на ${spot.name} (${speedLimit} км/ч)${isNewSpot ? ' · зачтено в план' : ' · повторный пост'}`,
    );

    const os = db.orgStates[char.organizationId!];
    if (os) {
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} ${char.lastName} установил(а) камеру на посту «${spot.name}» (${speedLimit} км/ч).`,
        timestamp: new Date().toISOString(),
      });
    }
    broadcast('camera:updated', db.speedCameras);
    scheduleSave();
    res.json({
      ok: true,
      camera: cam,
      speedCameras: db.speedCameras,
      character: char,
      message: isNewSpot
        ? `Камера установлена на ${spot.name} (${speedLimit} км/ч). Прогресс повышения обновлён.`
        : `Камера установлена на ${spot.name} (${speedLimit} км/ч). Повторная установка на том же посту не даёт доп. очков.`,
    });
  });

  app.post('/api/dps/camera/update', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const camId = sanitizeString(req.body?.cameraId, 48);
    const cam = db.speedCameras.find((c) => c.id === camId);
    if (!cam) {
      res.status(404).json({ error: 'Камера не найдена.' });
      return;
    }
    const allowed = ['dps', 'police', 'mvd', 'pps'].includes(char.organizationId || '') && char.organizationRank >= 2;
    if (!allowed) {
      res.status(403).json({ error: 'Обслуживать и настраивать камеры могут только сотрудники ДПС/полиции со 2-го ранга.' });
      return;
    }
    const action = sanitizeString(req.body?.action, 20);
    const os = db.orgStates[char.organizationId!];
    let message = 'Параметры камеры обновлены.';

    if (action === 'maintain') {
      const canScore = checkCooldown(char.id, `cam_maint_${cam.spotId}`, 120000);
      cam.faulty = false;
      cam.active = true;
      cam.lastMaintainedAt = new Date().toISOString();
      cam.lastMaintainedBy = `${char.firstName} ${char.lastName}`;
      const st = ensureDpsStats(char);
      if (canScore) {
        st.maintenanceCount = (st.maintenanceCount || 0) + 1;
        st.activityScore += 5;
      }
      pushDpsHistory(char, 'maintain', cam.spotId, `Проверка и обслуживание: ${cam.locationLabel}`);
      if (os) {
        os.logs.unshift({
          id: makeId('olog'),
          text: `${char.firstName} ${char.lastName} обслужил(а) и проверил(а) камеру «${cam.locationLabel}».`,
          timestamp: new Date().toISOString(),
        });
      }
      message = `Камера «${cam.locationLabel}» проверена и работает исправно.`;
    } else {
      if (typeof req.body?.speedLimit !== 'undefined') {
        cam.speedLimit = Math.max(30, Math.min(120, Math.round(Number(req.body.speedLimit) || cam.speedLimit)));
      }
      if (typeof req.body?.active === 'boolean') {
        cam.active = req.body.active;
        pushDpsHistory(
          char,
          'toggle',
          cam.spotId,
          `${cam.active ? 'Включение' : 'Приостановка'}: ${cam.locationLabel}`,
        );
      }
    }
    broadcast('camera:updated', db.speedCameras);
    scheduleSave();
    res.json({ ok: true, camera: cam, speedCameras: db.speedCameras, character: char, message });
  });

  app.post('/api/dps/camera/remove', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const camId = sanitizeString(req.body?.cameraId, 48);
    const idx = db.speedCameras.findIndex((c) => c.id === camId);
    if (idx === -1) {
      res.status(404).json({ error: 'Камера не найдена.' });
      return;
    }
    const allowed = ['dps', 'police', 'mvd', 'pps'].includes(char.organizationId || '') && char.organizationRank >= 2;
    if (!allowed) {
      res.status(403).json({ error: 'Демонтировать камеры могут только сотрудники ДПС/полиции.' });
      return;
    }
    const removed = db.speedCameras[idx];
    db.speedCameras.splice(idx, 1);
    addItemToInventory(char, 'speed_camera', 1);
    pushDpsHistory(char, 'remove', removed.spotId, `Демонтаж с ${removed.locationLabel}`);
    const os = db.orgStates[char.organizationId!];
    if (os) {
      os.logs.unshift({
        id: makeId('olog'),
        text: `${char.firstName} ${char.lastName} демонтировал(а) камеру с «${removed.locationLabel}».`,
        timestamp: new Date().toISOString(),
      });
    }
    broadcast('camera:updated', db.speedCameras);
    scheduleSave();
    res.json({ ok: true, speedCameras: db.speedCameras, character: char, message: 'Камера демонтирована и возвращена в инвентарь.' });
  });

  // === CLOTHING STORE, FITTING ROOM & WARDROBE ===
  app.post('/api/clothing/buy', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const itemId = sanitizeString(req.body?.itemId, 48);
    const item = CLOTHING_CATALOG.find((c) => c.id === itemId);
    if (!item) {
      res.status(404).json({ error: 'Предмет одежды не найден.' });
      return;
    }
    if (!Array.isArray(char.wardrobe)) char.wardrobe = [];
    if (char.wardrobe.includes(item.id)) {
      res.status(400).json({ error: 'Этот предмет уже есть в вашем гардеробе.' });
      return;
    }
    const payment = req.body?.payment === 'bank' ? 'bank' : 'cash';
    if (payment === 'cash' && char.cash < item.price) {
      res.status(400).json({ error: `Недостаточно наличных ($${item.price}).` });
      return;
    }
    if (payment === 'bank' && char.bank < item.price) {
      res.status(400).json({ error: `Недостаточно средств на карте ($${item.price}).` });
      return;
    }
    if (payment === 'cash') char.cash -= item.price;
    else {
      char.bank -= item.price;
      addTransaction(char, -item.price, 'purchase', `Бутик «Стиль»: ${item.name}`);
    }
    char.wardrobe.push(item.id);
    // Auto-equip purchased item
    (char.appearance as unknown as Record<string, unknown>)[item.slotKey] = item.slotValue;
    if (item.slotKey === 'hat') char.appearance.hatColor = item.color;
    if (item.slotKey === 'glasses') char.appearance.glassesColor = item.color;
    pushCharacterUpdate(char);
    scheduleSave();
    res.json({ ok: true, character: char, message: `Куплено и надето: ${item.name}!` });
  });

  app.post('/api/clothing/equip', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const itemId = sanitizeString(req.body?.itemId, 48);
    const clearSlot = sanitizeString(req.body?.clearSlot, 24);
    if (clearSlot && ['hat', 'glasses', 'chain', 'watch', 'jewelry', 'accessory'].includes(clearSlot)) {
      (char.appearance as unknown as Record<string, unknown>)[clearSlot] = 'none';
      pushCharacterUpdate(char);
      scheduleSave();
      res.json({ ok: true, character: char, message: 'Аксессуар снят.' });
      return;
    }
    const item = CLOTHING_CATALOG.find((c) => c.id === itemId);
    if (!item || !(char.wardrobe || []).includes(item.id)) {
      res.status(400).json({ error: 'Сначала купите этот предмет в магазине одежды.' });
      return;
    }
    (char.appearance as unknown as Record<string, unknown>)[item.slotKey] = item.slotValue;
    if (item.slotKey === 'hat') char.appearance.hatColor = item.color;
    if (item.slotKey === 'glasses') char.appearance.glassesColor = item.color;
    pushCharacterUpdate(char);
    scheduleSave();
    res.json({ ok: true, character: char, message: `Надето: ${item.name}` });
  });

  app.post('/api/clothing/outfit/save', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const name = sanitizeString(req.body?.name, 28);
    if (name.length < 2) {
      res.status(400).json({ error: 'Укажите название образа (от 2 символов).' });
      return;
    }
    if (!Array.isArray(char.savedOutfits)) char.savedOutfits = [];
    if (char.savedOutfits.length >= 10) {
      res.status(400).json({ error: 'Максимум 10 сохранённых комплектов.' });
      return;
    }
    char.savedOutfits.push({
      id: makeId('out'),
      name,
      appearance: {
        jacketColor: char.appearance.jacketColor,
        shirtColor: char.appearance.shirtColor,
        pantsColor: char.appearance.pantsColor,
        shoeColor: char.appearance.shoeColor,
        hat: char.appearance.hat,
        hatColor: char.appearance.hatColor,
        glasses: char.appearance.glasses,
        glassesColor: char.appearance.glassesColor,
        chain: char.appearance.chain,
        watch: char.appearance.watch,
        jewelry: char.appearance.jewelry,
        accessory: char.appearance.accessory,
      },
    });
    scheduleSave();
    res.json({ ok: true, character: char, message: `Комплект «${name}» сохранён в гардеробе.` });
  });

  app.post('/api/clothing/outfit/apply', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const outfitId = sanitizeString(req.body?.outfitId, 40);
    const outfit = (char.savedOutfits || []).find((o) => o.id === outfitId);
    if (!outfit) {
      res.status(404).json({ error: 'Комплект не найден.' });
      return;
    }
    char.appearance = { ...char.appearance, ...outfit.appearance };
    pushCharacterUpdate(char);
    scheduleSave();
    res.json({ ok: true, character: char, message: `Надет комплект «${outfit.name}».` });
  });

  app.post('/api/clothing/outfit/delete', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const outfitId = sanitizeString(req.body?.outfitId, 40);
    char.savedOutfits = (char.savedOutfits || []).filter((o) => o.id !== outfitId);
    scheduleSave();
    res.json({ ok: true, character: char, message: 'Комплект удалён.' });
  });

  // === UI SETTINGS PERSISTENCE (Chat & Camera Sensitivity) ===
  app.post('/api/ui/settings', requireChar, (req: AuthedRequest, res) => {
    const char = req.character!;
    const raw = req.body || {};
    char.uiSettings = {
      cameraSensitivity: Math.max(0.2, Math.min(2.5, Number(raw.cameraSensitivity) || 1.0)),
      chatSize: ['sm', 'md', 'lg'].includes(raw.chatSize) ? raw.chatSize : 'md',
      chatOpacity: Math.max(0.15, Math.min(0.95, Number(raw.chatOpacity) || 0.58)),
      chatMaxLines: Math.max(3, Math.min(18, Math.round(Number(raw.chatMaxLines) || 8))),
      chatFontScale: Math.max(0.8, Math.min(1.35, Number(raw.chatFontScale) || 1.0)),
      chatPosition: raw.chatPosition === 'bottom-left' ? 'bottom-left' : 'top-left',
    };
    scheduleSave();
    res.json({ ok: true, uiSettings: char.uiSettings, character: char });
  });

  // HTTP + WebSocket server on port 3000
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '/', `http://localhost:${PORT}`);
    const token = url.searchParams.get('token') || '';
    const sess = sessions.get(token);
    if (!sess || !sess.activeCharId) {
      ws.close(4001, 'Unauthorized');
      return;
    }
    const char = db.characters.find((c) => c.id === sess.activeCharId);
    const acc = db.accounts.find((a) => a.id === sess.accountId);
    if (!char || !acc) {
      ws.close(4004, 'Character not found');
      return;
    }
    const ban = getActiveBan(char.id);
    if (ban) {
      sendJson(ws, 'player:kick', { reason: `Заблокирован: ${ban.reason}` });
      ws.close(4003, 'Banned');
      return;
    }

    socketsByToken.set(token, ws);

    const selfState: RemotePlayerState = {
      charId: char.id,
      name: `${char.firstName} ${char.lastName}`,
      x: char.position.x,
      y: char.position.y,
      z: char.position.z,
      rotY: char.position.rotY,
      moving: false,
      sprinting: false,
      frozen: char.frozen,
      vehicleId: null,
      vehicleModelId: null,
      vehicleColor: null,
      vehicleLights: false,
      appearance: char.appearance,
      organizationId: char.organizationId,
      wantedLevel: char.wantedLevel,
      currentJob: char.currentJob,
    };
    onlinePlayers.set(char.id, selfState);

    sendJson(ws, 'init', {
      selfCharId: char.id,
      players: Array.from(onlinePlayers.values()),
      chatHistory: db.chatHistory.slice(-60),
      world: {
        ...db.world,
        onlineCount: onlinePlayers.size,
        activeEvents: db.events.filter((e) => e.active),
      },
      speedCameras: db.speedCameras,
      knockedProps: db.knockedProps,
    });
    broadcast('player:joined', selfState, token);

    const pushChat = (msg: ChatMessage, targetWs?: WebSocket) => {
      if (targetWs) {
        sendJson(targetWs, 'chat:message', msg);
        if (targetWs !== ws) sendJson(ws, 'chat:message', msg);
        return;
      }
      db.chatHistory.push(msg);
      if (db.chatHistory.length > 200) db.chatHistory = db.chatHistory.slice(-200);
      broadcast('chat:message', msg);
    };

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw)) as { type: string; payload?: Record<string, unknown> };
        if (msg.type === 'ping') {
          sendJson(ws, 'pong', { t: Date.now() });
          return;
        }

        if (msg.type === 'player:move' && msg.payload) {
          const current = onlinePlayers.get(char.id);
          if (!current || char.frozen) return;
          const nx = Number(msg.payload.x);
          const ny = Number(msg.payload.y);
          const nz = Number(msg.payload.z);
          if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)) return;
          const interiorId = typeof msg.payload.interiorId === 'string' ? msg.payload.interiorId : null;
          const validDoor = interiorId ? BUILDING_DOORS.find((d) => d.id === interiorId) : null;
          let cx = nx;
          let cz = nz;
          if (validDoor) {
            const halfW = validDoor.interiorW / 2 - 0.5;
            const halfD = validDoor.interiorD / 2 - 0.5;
            cx = Math.max(validDoor.interiorOriginX - halfW, Math.min(validDoor.interiorOriginX + halfW, nx));
            cz = Math.max(validDoor.interiorOriginZ - halfD, Math.min(validDoor.interiorOriginZ + halfD, nz));
          } else {
            cx = Math.max(-WORLD_HALF_SIZE + 4, Math.min(WORLD_HALF_SIZE - 4, nx));
            cz = Math.max(-WORLD_HALF_SIZE + 4, Math.min(WORLD_HALF_SIZE - 4, nz));
          }
          const cy = Math.max(0, Math.min(20, ny));
          current.x = cx;
          current.y = cy;
          current.z = cz;
          current.rotY = Number(msg.payload.rotY) || 0;
          current.moving = Boolean(msg.payload.moving);
          current.sprinting = Boolean(msg.payload.sprinting);
          current.vehicleId = validDoor ? null : (typeof msg.payload.vehicleId === 'string' ? msg.payload.vehicleId : null);
          current.vehicleModelId = validDoor ? null : (typeof msg.payload.vehicleModelId === 'string' ? msg.payload.vehicleModelId : null);
          current.vehicleColor = validDoor ? null : (typeof msg.payload.vehicleColor === 'string' ? msg.payload.vehicleColor : null);
          current.vehicleLights = Boolean(msg.payload.vehicleLights);
          current.appearance = char.appearance;
          current.organizationId = char.organizationId;
          current.interiorId = validDoor ? validDoor.id : null;

          if (!validDoor) {
            char.position = { x: cx, y: cy, z: cz, rotY: current.rotY };
          }
          broadcast('player:moved', current, token);
          return;
        }

        if (msg.type === 'chat:send' && msg.payload) {
          const mute = isMuted(char.id);
          let text = sanitizeString(msg.payload.text, 240);
          if (!text) return;

          // Allow /help and /admin even while muted
          const isCommand = text.startsWith('/');
          const cmdParts = isCommand ? text.split(/\s+/) : [];
          const cmd = cmdParts[0]?.toLowerCase() || '';
          const args = cmdParts.slice(1);
          const adminLvl = ADMIN_RANK_LEVEL[acc.adminRank];
          const senderFull = `${char.firstName} ${char.lastName}`;

          if (cmd === '/gps') {
            sendJson(ws, 'gps:open', {});
            return;
          }

          if (cmd === '/fines') {
            const unpaid = (char.fineRecords || []).filter((f) => !f.paid);
            pushSystemMsg(
              ws,
              unpaid.length
                ? `Неоплаченные штрафы (${unpaid.length}): $${char.fines}. Оплатить можно в банке или G-Phone.`
                : 'У вас нет неоплаченных штрафов ПДД.',
            );
            return;
          }

          if (cmd === '/radar') {
            const cmdDef = COMMAND_CATALOG.find((c) => c.cmd === '/radar')!;
            if (!canUseCommand(cmdDef, adminLvl, char.organizationId, char.organizationRank)) {
              pushSystemMsg(ws, 'Недостаточно прав: команда /radar доступна сотрудникам ДПС/ГАИ со 2-го ранга.');
              return;
            }
            sendJson(ws, 'radar:open', {});
            return;
          }

          if (cmd === '/help') {
            const avail = COMMAND_CATALOG.filter((c) => canUseCommand(c, adminLvl, char.organizationId, char.organizationRank));
            pushSystemMsg(ws, `Доступные команды: ${avail.map((c) => c.cmd).join(', ')}`);
            return;
          }

          // Strict RBAC check against COMMAND_CATALOG for known commands
          if (isCommand) {
            const knownDef = COMMAND_CATALOG.find((c) => c.cmd === cmd);
            if (knownDef && !canUseCommand(knownDef, adminLvl, char.organizationId, char.organizationRank)) {
              pushSystemMsg(ws, `Недостаточно прав для выполнения команды ${cmd}.`);
              return;
            }
          }

          if (cmd === '/admin') {
            if (adminLvl < 1) {
              pushSystemMsg(ws, 'У вас нет доступа к панели администратора.');
            } else {
              sendJson(ws, 'admin:open', {});
            }
            return;
          }

          if (cmd === '/admins') {
            const list = Array.from(sessions.values())
              .map((s) => {
                const a = db.accounts.find((x) => x.id === s.accountId);
                return a && ADMIN_RANK_LEVEL[a.adminRank] >= 1 ? `${a.username} (${ADMIN_RANK_LABELS[a.adminRank]})` : null;
              })
              .filter(Boolean);
            pushSystemMsg(ws, list.length ? `Администрация онлайн: ${list.join(', ')}` : 'Администрация сейчас не в сети.');
            return;
          }

          if (cmd === '/reports') {
            if (adminLvl < 1) {
              pushSystemMsg(ws, 'Команда доступна только администрации.');
              return;
            }
            const open = db.reports.filter((r) => r.status === 'open').slice(0, 5);
            pushSystemMsg(
              ws,
              open.length
                ? `Открытые жалобы: ${open.map((r) => `${r.reporterName}->${r.targetName} (${r.reason})`).join(' | ')}`
                : 'Открытых жалоб нет.',
            );
            return;
          }

          if (cmd === '/logs') {
            if (adminLvl < 4) {
              pushSystemMsg(ws, 'Недостаточно прав для просмотра логов.');
              return;
            }
            const recent = db.adminLogs.slice(0, 5).map((l) => `${l.adminName}: ${l.text}`).join(' | ');
            pushSystemMsg(ws, recent || 'Лог администратора пуст.');
            return;
          }

          if (cmd === '/goto' || cmd === '/spec') {
            if (adminLvl < 2) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args.join(' '));
            if (!target) { pushSystemMsg(ws, 'Игрок не найден. Использование: /goto <имя>'); return; }
            sendJson(ws, 'player:teleport', { x: target.position.x + 1.5, z: target.position.z + 1.5 });
            pushSystemMsg(ws, `${cmd === '/spec' ? 'Наблюдение' : 'Телепорт'} к игроку ${target.firstName} ${target.lastName}.`);
            return;
          }

          if (cmd === '/gethere') {
            if (adminLvl < 3) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args.join(' '));
            if (!target) { pushSystemMsg(ws, 'Игрок не найден. Использование: /gethere <имя>'); return; }
            const tws = getSocketForChar(target.id);
            if (tws) sendJson(tws, 'player:teleport', { x: char.position.x + 1.5, z: char.position.z + 1.5 });
            pushSystemMsg(ws, `Игрок ${target.firstName} ${target.lastName} телепортирован к вам.`);
            return;
          }

          if (cmd === '/freeze' || cmd === '/unfreeze') {
            if (adminLvl < 2) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args.join(' '));
            if (!target) { pushSystemMsg(ws, 'Игрок не найден.'); return; }
            target.frozen = cmd === '/freeze';
            const tws = getSocketForChar(target.id);
            if (tws) sendJson(tws, 'player:freeze', { frozen: target.frozen });
            pushCharacterUpdate(target);
            logAdminAction(acc.username, `${cmd} ${target.firstName} ${target.lastName}`);
            pushSystemMsg(ws, `${target.firstName} ${target.lastName}: ${target.frozen ? 'заморожен' : 'разморожен'}.`);
            scheduleSave();
            return;
          }

          if (cmd === '/kick' || cmd === '/warn' || cmd === '/mute' || cmd === '/ban') {
            const minLvl = cmd === '/ban' ? 4 : cmd === '/kick' ? 3 : 2;
            if (adminLvl < minLvl) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const tName = args[0];
            if (!tName) { pushSystemMsg(ws, `Использование: ${cmd} <имя> [причина]`); return; }
            const target = findCharacterByQuery(tName);
            if (!target) { pushSystemMsg(ws, 'Игрок не найден.'); return; }
            const duration = cmd === '/mute' || cmd === '/ban' ? Math.max(5, Number(args[1]) || 30) : 0;
            const reasonStart = (cmd === '/mute' || cmd === '/ban') && Number(args[1]) ? 2 : 1;
            const reason = args.slice(reasonStart).join(' ') || 'Нарушение правил сервера';
            const pType: PunishmentItem['type'] =
              cmd === '/ban' ? 'temp_ban' : cmd === '/kick' ? 'kick' : cmd === '/mute' ? 'mute' : 'warn';
            db.punishments.unshift({
              id: makeId('pun'),
              targetCharId: target.id,
              targetName: `${target.firstName} ${target.lastName}`,
              type: pType,
              reason,
              adminName: acc.username,
              durationMinutes: duration || 15,
              createdAt: new Date().toISOString(),
              active: true,
            });
            logAdminAction(acc.username, `${cmd} ${target.firstName} ${target.lastName}: ${reason}`);
            pushChat({
              id: makeId('msg'),
              channel: 'admin',
              senderName: `[${ADMIN_RANK_LABELS[acc.adminRank]}] ${acc.username}`,
              text: `${cmd.toUpperCase()} → ${target.firstName} ${target.lastName}. Причина: ${reason}`,
              timestamp: new Date().toISOString(),
            });
            if (cmd === '/kick' || cmd === '/ban') {
              const tws = getSocketForChar(target.id);
              if (tws) { sendJson(tws, 'player:kick', { reason }); tws.close(); }
            }
            scheduleSave();
            return;
          }

          if (cmd === '/unban' || cmd === '/unmute') {
            if (adminLvl < (cmd === '/unban' ? 5 : 2)) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args.join(' '));
            if (!target) { pushSystemMsg(ws, 'Игрок не найден.'); return; }
            const types = cmd === '/unban' ? ['temp_ban', 'perm_ban'] : ['mute'];
            for (const pun of db.punishments) {
              if (pun.targetCharId === target.id && types.includes(pun.type)) pun.active = false;
            }
            logAdminAction(acc.username, `${cmd} ${target.firstName} ${target.lastName}`);
            pushSystemMsg(ws, `${cmd}: выполнено для ${target.firstName} ${target.lastName}.`);
            scheduleSave();
            return;
          }

          if (cmd === '/setmoney') {
            if (adminLvl < 6) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args[0] || '');
            const amt = Math.max(0, Math.floor(Number(args[1]) || 0));
            if (!target || isNaN(Number(args[1]))) { pushSystemMsg(ws, 'Использование: /setmoney <имя> <сумма>'); return; }
            target.bank = amt;
            pushCharacterUpdate(target);
            logAdminAction(acc.username, `/setmoney ${target.firstName} -> $${amt}`);
            pushSystemMsg(ws, `Баланс ${target.firstName} ${target.lastName} установлен на $${amt}.`);
            scheduleSave();
            return;
          }

          if (cmd === '/setlevel') {
            if (adminLvl < 6) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args[0] || '');
            const lvl = Math.max(1, Math.min(100, Math.floor(Number(args[1]) || 1)));
            if (!target) { pushSystemMsg(ws, 'Использование: /setlevel <имя> <уровень>'); return; }
            target.level = lvl;
            pushCharacterUpdate(target);
            logAdminAction(acc.username, `/setlevel ${target.firstName} -> ${lvl}`);
            pushSystemMsg(ws, `Уровень ${target.firstName} установлен: ${lvl}.`);
            scheduleSave();
            return;
          }

          if (cmd === '/setfaction' || cmd === '/setrank') {
            if (adminLvl < 5) { pushSystemMsg(ws, 'Недостаточно прав.'); return; }
            const target = findCharacterByQuery(args[0] || '');
            if (!target || !args[1]) { pushSystemMsg(ws, `Использование: ${cmd} <имя> <значение>`); return; }
            if (cmd === '/setfaction') {
              const od = ORGANIZATIONS.find((o) => o.id === args[1]);
              if (args[1] === 'none') {
                target.organizationId = null; target.organizationRank = 0; target.docs.workBadge = null;
              } else if (od) {
                target.organizationId = od.id; target.organizationRank = 1;
                target.docs.workBadge = `${od.shortName} · ${od.ranks[0].title}`;
                ensureSingleItem(target, 'faction_badge');
              } else {
                pushSystemMsg(ws, `Неизвестная фракция. Доступны: ${ORGANIZATIONS.map((o) => o.id).join(', ')}`);
                return;
              }
            } else if (target.organizationId) {
              const od = ORGANIZATIONS.find((o) => o.id === target.organizationId)!;
              const nr = Math.max(1, Math.min(od.ranks.length, Number(args[1]) || 1));
              target.organizationRank = nr;
              const rd = od.ranks.find((r) => r.level === nr) || od.ranks[0];
              target.docs.workBadge = `${od.shortName} · ${rd.title}`;
            }
            pushCharacterUpdate(target);
            logAdminAction(acc.username, `${cmd} ${target.firstName} -> ${args[1]}`);
            pushSystemMsg(ws, `Фракция/ранг игрока ${target.firstName} обновлены.`);
            scheduleSave();
            return;
          }

          if (cmd === '/report') {
            const targetName = args[0] || 'Не указан';
            const reason = args.slice(1).join(' ');
            if (!reason) { pushSystemMsg(ws, 'Использование: /report <игрок> <описание>'); return; }
            db.reports.unshift({
              id: makeId('rep'),
              reporterCharId: char.id,
              reporterName: senderFull,
              targetName,
              reason: 'Чат-репорт',
              description: reason,
              evidence: '',
              status: 'open',
              createdAt: new Date().toISOString(),
            });
            pushSystemMsg(ws, 'Жалоба отправлена администрации.');
            scheduleSave();
            return;
          }

          // Block regular chat while muted
          if (mute) {
            sendJson(ws, 'notification', { text: `У вас мут: ${mute.reason}` });
            return;
          }

          // Anti-spam
          let rec = rateLimits.get(char.id);
          if (!rec) { rec = { lastAction: {}, chatWindow: [] }; rateLimits.set(char.id, rec); }
          const now = Date.now();
          rec.chatWindow = rec.chatWindow.filter((t) => now - t < 5000);
          if (rec.chatWindow.length >= 6) {
            sendJson(ws, 'notification', { text: 'Слишком частая отправка сообщений.' });
            return;
          }
          rec.chatWindow.push(now);

          // Private messages
          if (cmd === '/pm' || cmd === '/reply') {
            let targetChar: CharacterData | undefined;
            let body = '';
            if (cmd === '/pm') {
              targetChar = findCharacterByQuery(args[0] || '');
              body = args.slice(1).join(' ').trim();
              if (!targetChar || !body) { pushSystemMsg(ws, 'Использование: /pm <имя> <сообщение>'); return; }
            } else {
              const lastId = lastPmSenderByChar.get(char.id);
              targetChar = lastId ? db.characters.find((c) => c.id === lastId) : undefined;
              body = args.join(' ').trim();
              if (!targetChar || !body) { pushSystemMsg(ws, 'Нет входящего ЛС для ответа или пустой текст.'); return; }
            }
            const tws = getSocketForChar(targetChar.id);
            if (!tws) { pushSystemMsg(ws, 'Игрок сейчас не в сети.'); return; }
            lastPmSenderByChar.set(targetChar.id, char.id);
            pushChat(
              {
                id: makeId('pm'),
                channel: 'pm',
                senderName: senderFull,
                senderCharId: char.id,
                recipientCharId: targetChar.id,
                recipientName: `${targetChar.firstName} ${targetChar.lastName}`,
                text: body,
                timestamp: new Date().toISOString(),
              },
              tws,
            );
            return;
          }

          const requestedChannel = sanitizeString(msg.payload.channel, 16) as ChatChannel;
          let channel: ChatChannel = ['ic', 'ooc', 'local', 'org', 'admin', 'ads'].includes(requestedChannel)
            ? requestedChannel
            : 'ic';
          let rpType: ChatMessage['rpType'] = 'normal';

          if (cmd === '/me') { rpType = 'me'; channel = 'ic'; text = args.join(' ').trim(); }
          else if (cmd === '/do') { rpType = 'do'; channel = 'ic'; text = args.join(' ').trim(); }
          else if (cmd === '/try') {
            rpType = 'try';
            channel = 'ic';
            const ok = Math.random() >= 0.5;
            text = `${args.join(' ').trim()} — ${ok ? '[Успешно]' : '[Неудачно]'}`;
          } else if (cmd === '/b' || cmd === '/ooc') {
            rpType = 'b';
            channel = 'ooc';
            text = args.join(' ').trim();
          } else if (cmd === '/w') {
            rpType = 'whisper';
            channel = 'local';
            text = `(шёпотом) ${args.join(' ').trim()}`;
          } else if (cmd === '/s') {
            rpType = 'shout';
            channel = 'local';
            text = `(кричит) ${args.join(' ').trim().toUpperCase()}`;
          }

          if (!text) return;
          if (channel === 'org' && !char.organizationId) channel = 'ic';
          if (channel === 'admin' && adminLvl < 1) channel = 'ooc';

          const chatMsg: ChatMessage = {
            id: makeId('msg'),
            channel,
            senderName: senderFull,
            senderCharId: char.id,
            text,
            rpType,
            timestamp: new Date().toISOString(),
          };
          pushChat(chatMsg);
          char.stats.messagesSent += 1;
          progressQuest(char, 'q_social_chat', 1);
          sendJson(ws, 'character:updated', char);
          scheduleSave();
        }
      } catch (err) {
        console.error('WS message error:', err);
      }
    });

    ws.on('close', () => {
      socketsByToken.delete(token);
      onlinePlayers.delete(char.id);
      scheduleSave();
      broadcast('player:left', { charId: char.id });
    });
  });

  // Authoritative game clock tick
  setInterval(() => {
    db.world.gameTimeMinutes = (db.world.gameTimeMinutes + 1) % 1440;
    for (const def of BUSINESS_CATALOG) {
      const state = db.businessStates[def.id];
      if (state && state.ownerCharId && db.world.gameTimeMinutes % 15 === 0) {
        state.cashRegister += Math.round(def.baseMargin * 0.08);
      }
    }
    if (socketsByToken.size > 0) {
      broadcast('world:tick', {
        ...db.world,
        onlineCount: onlinePlayers.size,
        activeEvents: db.events.filter((e) => e.active),
      });
    }
  }, 4500);

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`GRE4KA RP server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start GRE4KA RP server:', err);
  process.exit(1);
});
