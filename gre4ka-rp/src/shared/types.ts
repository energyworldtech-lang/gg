export type Gender = 'male' | 'female';
export type WeatherType = 'clear' | 'cloudy' | 'rain' | 'fog';
export type TimePreset = 'morning' | 'day' | 'sunset' | 'evening' | 'night';
export type GraphicsQuality = 'low' | 'medium' | 'high';

export type AdminRank =
  | 'player'
  | 'helper'
  | 'junior_moderator'
  | 'moderator'
  | 'senior_moderator'
  | 'administrator'
  | 'senior_administrator'
  | 'head_administrator'
  | 'project_manager'
  | 'main_administrator';

export const ADMIN_RANK_LEVEL: Record<AdminRank, number> = {
  player: 0,
  helper: 1,
  junior_moderator: 2,
  moderator: 3,
  senior_moderator: 4,
  administrator: 5,
  senior_administrator: 6,
  head_administrator: 7,
  project_manager: 8,
  main_administrator: 9,
};

export const ADMIN_RANK_LABELS: Record<AdminRank, string> = {
  player: 'Игрок',
  helper: 'Helper',
  junior_moderator: 'Junior Moderator',
  moderator: 'Moderator',
  senior_moderator: 'Senior Moderator',
  administrator: 'Administrator',
  senior_administrator: 'Senior Administrator',
  head_administrator: 'Head Administrator',
  project_manager: 'Project Manager',
  main_administrator: 'Main Administrator',
};

export type ItemCategory =
  | 'food'
  | 'drink'
  | 'clothing'
  | 'document'
  | 'tool'
  | 'material'
  | 'car_part'
  | 'key'
  | 'work'
  | 'quest'
  | 'electronics';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  weight: number;
  maxStack: number;
  description: string;
  icon: string;
  price: number;
  effects?: {
    hp?: number;
    hunger?: number;
    thirst?: number;
    cleanliness?: number;
    strength?: number;
  };
}

export interface InventoryItem {
  uid: string;
  defId: string;
  slot: number;
  qty: number;
  meta?: Record<string, string | number | boolean>;
}

export type ClothingCategory =
  | 'outerwear'
  | 'tshirt'
  | 'pants'
  | 'shoes'
  | 'hat'
  | 'glasses'
  | 'chain'
  | 'watch'
  | 'jewelry'
  | 'accessory';

export interface ClothingItemDef {
  id: string;
  name: string;
  category: ClothingCategory;
  price: number;
  color: string;
  secondaryColor?: string;
  slotKey: 'jacketColor' | 'shirtColor' | 'pantsColor' | 'shoeColor' | 'hat' | 'glasses' | 'chain' | 'watch' | 'jewelry' | 'accessory';
  slotValue: string;
  description: string;
}

export interface SavedOutfit {
  id: string;
  name: string;
  appearance: Partial<CharacterAppearance>;
}

export interface CharacterAppearance {
  gender: Gender;
  skinColor: string;
  hairStyle: number;
  hairColor: string;
  eyeColor: string;
  build: 'slim' | 'average' | 'athletic';
  jacketColor: string;
  shirtColor?: string;
  pantsColor: string;
  shoeColor: string;
  accessory: 'none' | 'glasses' | 'cap' | 'headphones' | 'bag';
  hat?: 'none' | 'cap' | 'beanie' | 'fedora' | 'bucket';
  hatColor?: string;
  glasses?: 'none' | 'classic' | 'aviator' | 'cyber';
  glassesColor?: string;
  chain?: 'none' | 'silver' | 'gold' | 'violet';
  watch?: 'none' | 'sport' | 'gold' | 'smart';
  jewelry?: 'none' | 'ring' | 'earrings';
}

export interface CharacterNeeds {
  hp: number;
  hunger: number;
  thirst: number;
  cleanliness: number;
  strength: number;
}

export const FIXED_CITIZENSHIP_CODE = 'USG' as const;
export const FIXED_CITIZENSHIP_LABEL = 'USG — United States of Gre4ka' as const;

export interface CharacterDocs {
  hasPassport: boolean;
  passportId: string | null;
  passportIssuedAt: string | null;
  birthDate: string | null;
  citizenship: typeof FIXED_CITIZENSHIP_CODE;
  passportStatus: 'Не оформлен' | 'Действителен' | 'Приостановлен';
  hasPhone: boolean;
  driverLicense: boolean;
  driverLicenseExp: string;
  medicalCard: boolean;
  medicalStatus: 'Не оформлена' | 'Здоров' | 'Утомление' | 'Требуется осмотр';
  businessLicense: boolean;
  workBadge: string | null;
  workBadgeId: string | null;
}

export interface BankTransaction {
  id: string;
  timestamp: string;
  amount: number;
  type: 'deposit' | 'withdraw' | 'transfer_in' | 'transfer_out' | 'salary' | 'purchase' | 'sale' | 'tax' | 'fine' | 'quest';
  description: string;
  balanceAfter: number;
}

export interface JobProgress {
  level: number;
  xp: number;
  completedShifts: number;
  totalEarned: number;
}

export interface QuestProgress {
  questId: string;
  progress: number;
  goal: number;
  completed: boolean;
  claimed: boolean;
}

export interface VehicleParts {
  engine: number;
  body: number;
  wheels: number;
  suspension: number;
  lights: number;
}

export interface OwnedVehicle {
  id: string;
  modelId: string;
  plate: string;
  color: string;
  wheelStyle: number;
  spoiler: boolean;
  engineLevel: number;
  suspension: number;
  fuel: number;
  condition: number;
  parts?: VehicleParts;
  mileage: number;
  insured: boolean;
  parked: boolean;
  x: number;
  y: number;
  z: number;
  rotY: number;
  ownersHistory: string[];
}

export interface InterviewRecord {
  orgId: string;
  passed: boolean;
  score: number;
  total: number;
  timestamp: string;
  cooldownUntil?: number;
}

export interface CallLogEntry {
  id: string;
  peer: string;
  direction: 'out' | 'in' | 'service';
  timestamp: string;
}

export interface SmsEntry {
  id: string;
  from: string;
  to: string;
  text: string;
  timestamp: string;
}

export interface TrafficFine {
  id: string;
  decreeNumber: string;
  charId: string;
  charName: string;
  vehiclePlate: string;
  violationType: 'red_light' | 'speeding';
  location: string;
  details: string;
  date: string;
  amount: number;
  paid: boolean;
  cameraId?: string;
}

export interface FixedCameraSpotDef {
  id: 'cam_spot_1' | 'cam_spot_2' | 'cam_spot_3';
  number: 1 | 2 | 3;
  name: string;
  roadLabel: string;
  laneDesc: string;
  x: number;
  z: number;
  rotY: number;
  direction: 'both' | 'ns' | 'ew';
  speedLimit: number;
  radius: number;
  roadAxisCoord: number; // centerline x (for ns) or z (for ew)
}

export interface SpeedCamera {
  id: string;
  spotId: 'cam_spot_1' | 'cam_spot_2' | 'cam_spot_3';
  placedByCharId: string;
  placedByName: string;
  orgId: string;
  x: number;
  z: number;
  rotY: number;
  speedLimit: number;
  radius: number;
  direction: 'both' | 'ns' | 'ew';
  active: boolean;
  faulty?: boolean;
  lastMaintainedAt?: string;
  lastMaintainedBy?: string;
  locationLabel: string;
  totalViolations: number;
  createdAt: string;
}

export interface WorldPropState {
  id: string;
  knocked: boolean;
  fallDirX: number;
  fallDirZ: number;
  knockedAt?: string;
}

export interface DpsActionLog {
  id: string;
  action: 'place' | 'maintain' | 'toggle' | 'remove' | 'violation';
  spotId?: string;
  details: string;
  timestamp: string;
}

export interface DpsStats {
  camerasPlaced: number;
  placedSpotIds?: string[];
  maintenanceCount?: number;
  actionHistory?: DpsActionLog[];
  workMinutes: number;
  violationsDetected: number;
  decreesIssued: number;
  activityScore: number;
}

export interface PromotionCriteria {
  minCamerasPlaced: number;
  minViolationsDetected: number;
  minWorkMinutes: number;
}

export interface UiSettings {
  cameraSensitivity: number;
  chatSize: 'sm' | 'md' | 'lg';
  chatOpacity: number;
  chatMaxLines: number;
  chatFontScale: number;
  chatPosition: 'top-left' | 'bottom-left';
}

export interface CharacterData {
  id: string;
  accountId: string;
  firstName: string;
  lastName: string;
  appearance: CharacterAppearance;
  wardrobe?: string[];
  savedOutfits?: SavedOutfit[];
  level: number;
  xp: number;
  reputation: number;
  cash: number;
  bank: number;
  bankCardNumber: string;
  needs: CharacterNeeds;
  inventory: InventoryItem[];
  maxWeight: number;
  maxSlots: number;
  docs: CharacterDocs;
  currentJob: string | null;
  jobProgress: Record<string, JobProgress>;
  organizationId: string | null;
  organizationRank: number;
  familyId: string | null;
  familyRank: number;
  wantedLevel: number;
  fines: number;
  fineRecords?: TrafficFine[];
  dpsStats?: DpsStats;
  uiSettings?: UiSettings;
  frozen: boolean;
  ownedPropertyIds: string[];
  ownedBusinessIds: string[];
  vehicles: OwnedVehicle[];
  transactions: BankTransaction[];
  quests: QuestProgress[];
  achievements: string[];
  interviewHistory: InterviewRecord[];
  position: { x: number; y: number; z: number; rotY: number };
  stats: {
    playMinutes: number;
    deliveries: number;
    messagesSent: number;
    distanceKm: number;
    itemsUsed: number;
  };
  contacts: Array<{ id: string; name: string; phone: string }>;
  callHistory: CallLogEntry[];
  smsHistory: SmsEntry[];
  phoneNumber: string | null;
}

export interface AccountPublic {
  id: string;
  username: string;
  email: string;
  adminRank: AdminRank;
  createdAt: string;
}

export interface RemotePlayerState {
  charId: string;
  name: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  moving: boolean;
  sprinting: boolean;
  frozen: boolean;
  vehicleId: string | null;
  vehicleModelId: string | null;
  vehicleColor: string | null;
  vehicleLights: boolean;
  appearance: CharacterAppearance;
  organizationId: string | null;
  wantedLevel: number;
  currentJob: string | null;
  interiorId?: string | null;
}

export type ChatChannel =
  | 'ic'
  | 'ooc'
  | 'local'
  | 'org'
  | 'admin'
  | 'ads'
  | 'system'
  | 'pm';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderName: string;
  senderCharId?: string;
  recipientCharId?: string;
  recipientName?: string;
  text: string;
  rpType?: 'me' | 'do' | 'try' | 'b' | 'whisper' | 'shout' | 'normal';
  timestamp: string;
}

export interface ClassifiedAd {
  id: string;
  authorCharId: string;
  authorName: string;
  phone: string;
  category: 'transport' | 'property' | 'work' | 'service' | 'other';
  title: string;
  body: string;
  price?: number;
  createdAt: string;
}

export interface NewsItem {
  id: string;
  title: string;
  body: string;
  author: string;
  createdAt: string;
}

export interface ReportItem {
  id: string;
  reporterCharId: string;
  reporterName: string;
  targetName: string;
  reason: string;
  description: string;
  evidence: string;
  status: 'open' | 'reviewing' | 'resolved' | 'rejected';
  adminReply?: string;
  adminNote?: string;
  assignedAdmin?: string;
  createdAt: string;
}

export interface PunishmentItem {
  id: string;
  targetCharId: string;
  targetName: string;
  type: 'warn' | 'mute' | 'kick' | 'temp_ban' | 'perm_ban';
  reason: string;
  adminName: string;
  durationMinutes: number;
  createdAt: string;
  active: boolean;
}

export interface CityEvent {
  id: string;
  title: string;
  district: string;
  description: string;
  rewardText: string;
  active: boolean;
  createdBy: string;
  startedAt: string;
}

export interface InterviewQuestionDef {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

export interface OrganizationDef {
  id: string;
  name: string;
  shortName: string;
  type: 'gov' | 'private';
  color: string;
  description: string;
  requirements: string;
  duties: string;
  charter: string;
  interiorDesc: string;
  ranks: Array<{ level: number; title: string; salary: number }>;
  hqX: number;
  hqZ: number;
  district: string;
  tasks: Array<{ id: string; title: string; reward: number; xp: number }>;
  interviewQuestions: InterviewQuestionDef[];
}

export interface OrganizationState {
  id: string;
  budget: number;
  leaderCharId: string | null;
  warehouseStock: number;
  promotionCriteria?: PromotionCriteria;
  members: Array<{ charId: string; name: string; rank: number; joinedAt: string }>;
  logs: Array<{ id: string; text: string; timestamp: string }>;
}

export type NpcRole =
  | 'passport_officer'
  | 'faction_recruiter'
  | 'hospital_registrar'
  | 'electronics_seller'
  | 'shop_seller'
  | 'driving_instructor'
  | 'mechanic_master'
  | 'dealership_manager'
  | 'clothing_seller';

export interface FixedNpcDef {
  id: string;
  name: string;
  title: string;
  role: NpcRole;
  orgId?: string;
  district: string;
  // Centralized building anchor (local coordinates relative to building interior origin)
  interiorId: string;
  localX: number;
  localZ: number;
  // Computed fallback/world coordinates (synced from interiorOrigin + local offset)
  x: number;
  z: number;
  rotY: number;
  interactionType: 'dialog' | 'shop' | 'interview' | 'documents' | 'clothing' | 'dealership' | 'driving';
  availabilityCondition: 'always' | 'has_passport' | 'member_only';
  accentColor: string;
  appearance: CharacterAppearance;
  greeting: string;
}

export interface CollisionShape {
  id: string;
  kind: 'box' | 'cylinder';
  tag: 'building' | 'wall' | 'furniture' | 'pillar' | 'prop' | 'container' | 'vehicle' | 'door' | 'stage' | 'fountain' | 'barrier' | 'traffic_light' | 'decorative';
  buildingId?: string;
  dynamicDoorId?: string;
  passThrough?: boolean;
  // For 'box'
  cx?: number;
  cz?: number;
  w?: number;
  d?: number;
  rotY?: number;
  // For 'cylinder'
  radius?: number;
  // Vertical bounds (defaults: 0..10)
  minY?: number;
  maxY?: number;
}

export interface ElevationSurface {
  id: string;
  label: string;
  kind: 'slab' | 'ramp' | 'cylinder';
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx?: number;
  cz?: number;
  radius?: number;
  topY: number;
  rampAxis?: 'x' | 'z';
  rampFromY?: number;
  rampToY?: number;
}

export interface InteriorRoomDef {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  floorColor?: string;
}

export interface InteriorWallSegment {
  id: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  h?: number;
  color?: string;
  isGlass?: boolean;
  isDoorway?: boolean;
  passThrough?: boolean;
}

export interface InteriorFurnitureDef {
  id: string;
  kind:
    | 'desk'
    | 'counter'
    | 'shelf'
    | 'chair'
    | 'bench'
    | 'bed'
    | 'sofa'
    | 'table'
    | 'wardrobe'
    | 'kitchen_unit'
    | 'toilet'
    | 'sink'
    | 'shower'
    | 'bars'
    | 'vault'
    | 'podium'
    | 'lift'
    | 'mirror'
    | 'rack'
    | 'crate'
    | 'cabinet'
    | 'monitor'
    | 'cross'
    | 'plant'
    | 'pillar';
  x: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color?: string;
  emissive?: string;
  solid: boolean;
  y?: number;
}

export interface InteriorWindowDef {
  side: 'north' | 'south' | 'east' | 'west';
  offset: number;
  width: number;
  height: number;
  sillY: number;
}

export interface InteriorLayoutDef {
  id: string;
  hasFloor: boolean;
  hasCeiling: boolean;
  rooms: InteriorRoomDef[];
  walls: InteriorWallSegment[];
  furniture: InteriorFurnitureDef[];
  windows: InteriorWindowDef[];
  actionStation?: { x: number; z: number; label: string };
}

export interface WorldIntegrityIssue {
  severity: 'error' | 'warning';
  code:
    | 'missing_interior'
    | 'incomplete_interior'
    | 'npc_outside_building'
    | 'npc_inside_collider'
    | 'npc_missing_anchor'
    | 'duplicate_npc'
    | 'missing_collider'
    | 'door_unreachable'
    | 'blocked_passage'
    | 'prop_overlap'
    | 'poi_mismatch'
    | 'camera_spot_count'
    | 'camera_spot_overlap'
    | 'camera_spot_too_close';
  objectId: string;
  buildingName: string;
  coords: string;
  message: string;
}

export interface WorldIntegrityReport {
  checkedAt: string;
  summary: {
    buildingsTotal: number;
    interiorsComplete: number;
    npcsTotal: number;
    npcsAnchored: number;
    collidersExterior: number;
    collidersInterior: number;
    destructibleProps: number;
    errors: number;
    warnings: number;
    passed: boolean;
  };
  issues: WorldIntegrityIssue[];
}

export interface FamilyState {
  id: string;
  name: string;
  tag: string;
  color: string;
  leaderCharId: string;
  budget: number;
  members: Array<{ charId: string; name: string; rank: number; role: string }>;
  createdAt: string;
}

export interface PropertyState {
  id: string;
  ownerCharId: string | null;
  ownerName: string | null;
  rentedUntil: string | null;
  locked: boolean;
  utilityPaid: boolean;
}

export interface BusinessState {
  id: string;
  ownerCharId: string | null;
  ownerName: string | null;
  cashRegister: number;
  stock: number;
  priceMultiplier: number;
  totalRevenue: number;
  customersServed: number;
  popularity: number;
  employees: string[];
}

export interface ServerWorldState {
  gameTimeMinutes: number;
  weather: WeatherType;
  onlineCount: number;
  activeEvents: CityEvent[];
  serverAnnouncement: string | null;
}

export interface ActiveJobMission {
  jobId: string;
  title: string;
  description: string;
  pickupX: number;
  pickupZ: number;
  targetX: number;
  targetZ: number;
  stage: 'pickup' | 'deliver';
  reward: number;
  xpReward: number;
  startedAt: number;
}
