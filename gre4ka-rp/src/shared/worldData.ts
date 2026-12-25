import { FixedNpcDef, InterviewQuestionDef, ItemDef, OrganizationDef } from './types';
import { BUILDING_DOORS } from './trafficAndNav';

function anchorNpc(
  def: Omit<FixedNpcDef, 'x' | 'z'>,
): FixedNpcDef {
  const b = BUILDING_DOORS.find((d) => d.id === def.interiorId);
  return {
    ...def,
    x: (b ? b.interiorOriginX : 0) + def.localX,
    z: (b ? b.interiorOriginZ : 0) + def.localZ,
  };
}

export interface DistrictDef {
  id: string;
  name: string;
  color: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  description: string;
}

export interface PointOfInterest {
  id: string;
  name: string;
  shortLabel: string;
  type:
    | 'shop'
    | 'electronics'
    | 'bank'
    | 'atm'
    | 'dealership'
    | 'sto'
    | 'gas'
    | 'hospital'
    | 'police'
    | 'cityhall'
    | 'drivingschool'
    | 'jobs'
    | 'cafe'
    | 'warehouse'
    | 'property'
    | 'business'
    | 'entertainment'
    | 'fishing'
    | 'clothing'
    | 'faction_hq';
  orgId?: string;
  district: string;
  x: number;
  y: number;
  z: number;
  color: string;
  actionLabel: string;
}

export interface JobDef {
  id: string;
  name: string;
  difficulty: 'Лёгкая' | 'Средняя' | 'Сложная';
  minLevel: number;
  needsDriverLicense: boolean;
  basePay: number;
  xpPerShift: number;
  hqX: number;
  hqZ: number;
  vehicleModelId: string | null;
  description: string;
  ranks: string[];
  color: string;
}

export interface VehicleDef {
  id: string;
  name: string;
  class:
    | 'Эконом'
    | 'Средний класс'
    | 'Бизнес-класс'
    | 'Премиум'
    | 'Спорткар'
    | 'Внедорожник'
    | 'Грузовой'
    | 'Автобус'
    | 'Спецтранспорт';
  price: number;
  maxSpeed: number;
  accel: number;
  handling: number;
  fuelCapacity: number;
  defaultColor: string;
  length: number;
  width: number;
  height: number;
  bodyStyle: 'sedan' | 'coupe' | 'suv' | 'hatch' | 'truck' | 'bus' | 'police' | 'ambulance';
}

export interface PropertyDef {
  id: string;
  name: string;
  type: 'Комната' | 'Квартира' | 'Дом' | 'Коттедж' | 'Особняк' | 'Офис' | 'Склад';
  district: string;
  price: number;
  rentPerDay: number;
  utilityCost: number;
  garageSlots: number;
  storageSlots: number;
  x: number;
  z: number;
  description: string;
}

export interface BusinessDef {
  id: string;
  name: string;
  type: 'Магазин' | 'Кафе' | 'Ресторан' | 'Автомастерская' | 'Автомойка' | 'Заправка';
  district: string;
  price: number;
  baseMargin: number;
  x: number;
  z: number;
  description: string;
}

export interface QuestDef {
  id: string;
  title: string;
  category: 'Обучение' | 'Сюжетный' | 'Ежедневный' | 'Рабочий' | 'Социальный';
  description: string;
  goal: number;
  rewardCash: number;
  rewardXp: number;
  targetPoiId?: string;
}

export const WORLD_HALF_SIZE = 180;

export const DISTRICTS: DistrictDef[] = [
  { id: 'downtown', name: 'Центр города', color: '#8b5cf6', minX: -55, maxX: 55, minZ: -55, maxZ: 55, description: 'Высотные офисы, банк, магазин электроники, СМИ и площадь.' },
  { id: 'auto', name: 'Автомобильный район', color: '#f472b6', minX: 55, maxX: 145, minZ: -55, maxZ: 55, description: 'Автосалон с неоновой вывеской, СТО, автошкола, таксопарк и АЗС.' },
  { id: 'gov', name: 'Государственный квартал', color: '#38bdf8', minX: -145, maxX: -55, minZ: -55, maxZ: 55, description: 'Правительство, Полиция, ППС, ДПС, МВД, Следственный отдел, Минздрав, Больница и Армия.' },
  { id: 'residential', name: 'Жилой район', color: '#f59e0b', minX: -55, maxX: 55, minZ: 55, maxZ: 145, description: 'Спокойные дворы, маркет 24/7, автобусная остановка и биржа труда.' },
  { id: 'rich', name: 'Квартал Вилл', color: '#a78bfa', minX: 55, maxX: 145, minZ: 55, maxZ: 145, description: 'Особняки, виллы, декоративные скверы и частная охрана.' },
  { id: 'industrial', name: 'Промышленный район', color: '#fb923c', minX: -145, maxX: -55, minZ: -145, maxZ: -55, description: 'Заводы, склады, логистический терминал.' },
  { id: 'entertainment', name: 'Развлекательный квартал', color: '#e879f9', minX: -55, maxX: 55, minZ: -145, maxZ: -55, description: 'Сцена, променад и место встреч игроков.' },
  { id: 'suburb', name: 'Пригород и набережная', color: '#4ade80', minX: 55, maxX: 145, minZ: -145, maxZ: -55, description: 'Частные коттеджи, пригородная АЗС и пирс для рыбалки.' },
];

export const ITEM_CATALOG: Record<string, ItemDef> = {
  burger: { id: 'burger', name: 'Гречка Бургер', category: 'food', rarity: 'common', weight: 0.4, maxStack: 10, description: 'Горячий фирменный бургер. Восстанавливает голод и немного HP.', icon: 'utensils', price: 45, effects: { hunger: 38, hp: 10 } },
  pizza: { id: 'pizza', name: 'Слайс пиццы', category: 'food', rarity: 'common', weight: 0.3, maxStack: 10, description: 'Свежая пицца из городского кафе.', icon: 'pizza', price: 35, effects: { hunger: 26, hp: 5 } },
  water: { id: 'water', name: 'Минеральная вода', category: 'drink', rarity: 'common', weight: 0.5, maxStack: 12, description: 'Прохладная вода 0.5 л. Утоляет жажду.', icon: 'droplet', price: 20, effects: { thirst: 40 } },
  coffee: { id: 'coffee', name: 'Двойной латте', category: 'drink', rarity: 'uncommon', weight: 0.35, maxStack: 8, description: 'Бодрящий кофе. Повышает тонус и жажду.', icon: 'coffee', price: 55, effects: { thirst: 28, strength: 12, hp: 4 } },
  medkit: { id: 'medkit', name: 'Аптечка первой помощи', category: 'tool', rarity: 'rare', weight: 0.8, maxStack: 5, description: 'Восстанавливает 65 HP.', icon: 'heart-pulse', price: 180, effects: { hp: 65, cleanliness: 10 } },
  soap: { id: 'soap', name: 'Гигиенический набор', category: 'tool', rarity: 'common', weight: 0.4, maxStack: 6, description: 'Восстанавливает чистоту персонажа.', icon: 'sparkles', price: 40, effects: { cleanliness: 55 } },
  energy_bar: { id: 'energy_bar', name: 'Протеиновый батончик', category: 'food', rarity: 'uncommon', weight: 0.2, maxStack: 15, description: 'Укрепляет выносливость и силу.', icon: 'dumbbell', price: 65, effects: { strength: 30, hunger: 16 } },
  repair_kit: { id: 'repair_kit', name: 'Ремкомплект авто', category: 'car_part', rarity: 'rare', weight: 2.2, maxStack: 3, description: 'Ремонтирует личный автомобиль до 100%.', icon: 'wrench', price: 320 },
  speed_camera: { id: 'speed_camera', name: 'Камера скорости ДПС', category: 'work', rarity: 'rare', weight: 3.5, maxStack: 2, description: 'Переносной радар контроля скорости для сотрудников ДПС/ГАИ.', icon: 'camera', price: 0 },
  fuel_can: { id: 'fuel_can', name: 'Канистра топлива (20 л)', category: 'car_part', rarity: 'uncommon', weight: 3.0, maxStack: 3, description: 'Заправляет автомобиль на +40% бака.', icon: 'fuel', price: 140 },
  passport_item: { id: 'passport_item', name: 'Паспорт гражданина', category: 'document', rarity: 'epic', weight: 0.1, maxStack: 1, description: 'Официальный документ личности GRE4KA RP. Оформляется в Правительстве.', icon: 'id-card', price: 0 },
  driver_license_item: { id: 'driver_license_item', name: 'Водительское удостоверение', category: 'document', rarity: 'rare', weight: 0.05, maxStack: 1, description: 'Выдаётся инструктором в Автошколе.', icon: 'id-card', price: 0 },
  medical_card_item: { id: 'medical_card_item', name: 'Медицинская карта', category: 'document', rarity: 'rare', weight: 0.05, maxStack: 1, description: 'Выдаётся регистратором в Городской больнице.', icon: 'heart-pulse', price: 0 },
  faction_badge: { id: 'faction_badge', name: 'Служебное удостоверение', category: 'document', rarity: 'epic', weight: 0.05, maxStack: 1, description: 'Подтверждает должность и принадлежность к фракции.', icon: 'award', price: 0 },
  phone_item: { id: 'phone_item', name: 'Смартфон G-Phone', category: 'electronics', rarity: 'epic', weight: 0.2, maxStack: 1, description: 'Открывает связь, звонки, SMS, GPS, банк и объявления (клавиша P).', icon: 'smartphone', price: 450 },
  fish_perch: { id: 'fish_perch', name: 'Городской окунь', category: 'food', rarity: 'uncommon', weight: 0.7, maxStack: 10, description: 'Свежий улов с пирса пригорода.', icon: 'fish', price: 85, effects: { hunger: 22, hp: 5 } },
  hoodie_violet: { id: 'hoodie_violet', name: 'Худи Sunset Edition', category: 'clothing', rarity: 'rare', weight: 0.6, maxStack: 1, description: 'Фирменный фиолетовый стиль района.', icon: 'shirt', price: 450 },
  house_key: { id: 'house_key', name: 'Связка ключей', category: 'key', rarity: 'uncommon', weight: 0.1, maxStack: 5, description: 'Личные ключи от недвижимости.', icon: 'key-round', price: 120 },
  welcome_token: { id: 'welcome_token', name: 'Памятный жетон', category: 'quest', rarity: 'epic', weight: 0.05, maxStack: 1, description: 'Жетон нового жителя GRE4KA RP.', icon: 'award', price: 0 },
};

const RP_QUESTIONS: InterviewQuestionDef[] = [
  {
    id: 'rp_def',
    question: 'Что означает понятие RolePlay (RP)?',
    options: ['Отыгрыш роли своего персонажа в игровом мире', 'Нарушение правил сервера ради веселья', 'Использование багов и читов'],
    correctIndex: 0,
  },
  {
    id: 'rp_mg',
    question: 'Что такое MG (MetaGaming)?',
    options: ['Использование информации из реального мира (OOC) в IC-процессе', 'Убийство без причины', 'Возвращение на место гибели'],
    correctIndex: 0,
  },
  {
    id: 'rp_dm',
    question: 'Что такое DM (DeathMatch)?',
    options: ['Вождение по встречной полосе', 'Нанесение урона или убийство без IC-причины', 'Реклама других проектов'],
    correctIndex: 1,
  },
  {
    id: 'rp_pg',
    question: 'Что такое PG (PowerGaming)?',
    options: ['Изображение из себя супергероя, нереалистичное поведение', 'Оплата налогов в банке', 'Покупка автомобиля в кредит'],
    correctIndex: 0,
  },
  {
    id: 'rp_rk',
    question: 'Что такое RK (RevengeKill)?',
    options: ['Помощь пострадавшим на дороге', 'Возвращение на место гибели и месть обидчику', 'Выезд на красный сигнал светофора'],
    correctIndex: 1,
  },
];

export const ORGANIZATIONS: OrganizationDef[] = [
  // === ГОСУДАРСТВЕННЫЕ ФРАКЦИИ ===
  {
    id: 'government',
    name: 'Правительство',
    shortName: 'GOV',
    type: 'gov',
    color: '#a78bfa',
    description: 'Высший орган управления городом: паспорта, лицензии, законы, бюджет и контроль городских служб.',
    requirements: 'Паспорт гражданина, знание базовых терминов RP, возраст персонажа от 18 лет.',
    duties: 'Оформление документов, приём граждан, ведение реестра лицензий и городских программ.',
    charter: 'Служите жителям честно, соблюдайте законы города и поддерживайте прозрачность власти.',
    interiorDesc: 'Просторный холл с мраморными колоннами, стойкой паспортного стола и залом заседаний.',
    hqX: -84,
    hqZ: 34,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Стажёр администрации', salary: 700 },
      { level: 2, title: 'Секретарь', salary: 900 },
      { level: 3, title: 'Специалист паспортного стола', salary: 1150 },
      { level: 4, title: 'Инспектор лицензирования', salary: 1400 },
      { level: 5, title: 'Советник министра', salary: 1750 },
      { level: 6, title: 'Заместитель губернатора', salary: 2300 },
      { level: 7, title: 'Губернатор', salary: 3200 },
    ],
    tasks: [
      { id: 'gov_docs', title: 'Проверка реестра паспортов', reward: 850, xp: 60 },
      { id: 'gov_budget', title: 'Подготовка отчёта по бюджету', reward: 1100, xp: 75 },
    ],
    interviewQuestions: [
      {
        id: 'gov_1',
        question: 'Где гражданин обязан оформлять свой первый паспорт?',
        options: ['В здании Правительства у сотрудника паспортного стола', 'В магазине электроники', 'На автозаправке'],
        correctIndex: 0,
      },
      {
        id: 'gov_2',
        question: 'Какую главную задачу выполняет Правительство города?',
        options: ['Управление городом, выдача документов и контроль порядка', 'Нелегальная продажа авто', 'Участие в уличных гонках'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 3),
    ],
  },
  {
    id: 'police',
    name: 'Полиция',
    shortName: 'POLICE',
    type: 'gov',
    color: '#38bdf8',
    description: 'Центральное управление полиции GRE4KA. Защита закона, патрулирование, задержание нарушителей.',
    requirements: 'Паспорт, медкарта, водительские права, знание RP (MG, PG, DM, RK).',
    duties: 'Патрулирование, проверка документов, реагирование на вызовы, оформление дел.',
    charter: 'Закон един для всех. Вежливое обращение с гражданами и строгое соблюдение субординации.',
    interiorDesc: 'Дежурная часть, стойка приёма заявлений, кабинеты руководства и оружейная комната.',
    hqX: -88,
    hqZ: -12,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Курсант', salary: 650 },
      { level: 2, title: 'Рядовой', salary: 780 },
      { level: 3, title: 'Сержант', salary: 920 },
      { level: 4, title: 'Старший сержант', salary: 1060 },
      { level: 5, title: 'Старшина', salary: 1200 },
      { level: 6, title: 'Лейтенант', salary: 1400 },
      { level: 7, title: 'Старший лейтенант', salary: 1620 },
      { level: 8, title: 'Капитан', salary: 1850 },
      { level: 9, title: 'Майор', salary: 2150 },
      { level: 10, title: 'Подполковник', salary: 2500 },
      { level: 11, title: 'Полковник', salary: 2900 },
      { level: 12, title: 'Начальник управления', salary: 3500 },
    ],
    tasks: [
      { id: 'pol_patrol', title: 'Пеший патруль центрального бульвара', reward: 950, xp: 70 },
      { id: 'pol_case', title: 'Разбор обращений в дежурной части', reward: 1250, xp: 85 },
    ],
    interviewQuestions: [
      {
        id: 'pol_1',
        question: 'Как сотрудник полиции обязан обращаться к гражданину?',
        options: ['Вежливо, на «Вы», представившись по форме', 'На «ты» и без представления', 'Молча требовать деньги'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 4),
    ],
  },
  {
    id: 'pps',
    name: 'ППС',
    shortName: 'ППС',
    type: 'gov',
    color: '#0ea5e9',
    description: 'Патрульно-постовая служба. Обеспечение общественного порядка на улицах и площадях города.',
    requirements: 'Паспорт, медкарта, отличное знание RP и правил обращения с гражданами.',
    duties: 'Дежурство на постах, патрулирование кварталов, профилактика правонарушений.',
    charter: 'Порядок начинается с вежливого слова и внимательности на посту.',
    interiorDesc: 'Постовой пункт ППС, карта патрульных квадратов и зал инструктажа.',
    hqX: -72,
    hqZ: -12,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Курсант ППС', salary: 620 },
      { level: 2, title: 'Рядовой ППС', salary: 760 },
      { level: 3, title: 'Младший сержант', salary: 900 },
      { level: 4, title: 'Сержант ППС', salary: 1080 },
      { level: 5, title: 'Старший сержант', salary: 1280 },
      { level: 6, title: 'Лейтенант ППС', salary: 1550 },
      { level: 7, title: 'Командир батальона ППС', salary: 2400 },
    ],
    tasks: [
      { id: 'pps_post', title: 'Дежурство на площади у банка', reward: 880, xp: 65 },
    ],
    interviewQuestions: [
      {
        id: 'pps_1',
        question: 'Как расшифровывается аббревиатура ППС?',
        options: ['Патрульно-постовая служба', 'Противопожарная служба', 'Почтово-перевозочная система'],
        correctIndex: 0,
      },
      {
        id: 'pps_2',
        question: 'Какую основную обязанность выполняет сотрудник ППС?',
        options: ['Охрана общественного порядка на улицах и постах', 'Выдача водительских прав', 'Ремонт автомобилей на СТО'],
        correctIndex: 0,
      },
      {
        id: 'pps_3',
        question: 'Как необходимо обращаться к гражданам при проверке?',
        options: ['Корректно, на «Вы», назвать звание и цель обращения', 'Кричать и угрожать', 'Игнорировать вопросы'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 2),
    ],
  },
  {
    id: 'dps',
    name: 'ДПС',
    shortName: 'ДПС',
    type: 'gov',
    color: '#2563eb',
    description: 'Дорожно-патрульная служба. Безопасность на дорогах, контроль ПДД, оформление ДТП.',
    requirements: 'Паспорт, медкарта, водительские права, знание ПДД и терминов RP.',
    duties: 'Контроль скоростного режима, проверка прав, оформление аварий и штрафов.',
    charter: 'Безопасная дорога — обязанность каждого водителя и инспектора.',
    interiorDesc: 'Пост ДПС с дорожной картой, терминалом проверки номеров и гаражом патрулей.',
    hqX: -72,
    hqZ: -32,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Стажёр ДПС', salary: 640 },
      { level: 2, title: 'Инспектор ДПС', salary: 850 },
      { level: 3, title: 'Старший инспектор', salary: 1120 },
      { level: 4, title: 'Лейтенант ДПС', salary: 1420 },
      { level: 5, title: 'Капитан ДПС', salary: 1800 },
      { level: 6, title: 'Начальник ДПС', salary: 2550 },
    ],
    tasks: [
      { id: 'dps_road', title: 'Проверка документов на перекрёстке', reward: 920, xp: 68 },
    ],
    interviewQuestions: [
      {
        id: 'dps_1',
        question: 'Как расшифровывается ДПС?',
        options: ['Дорожно-патрульная служба', 'Департамент пожарной службы', 'Диспетчерский пункт связи'],
        correctIndex: 0,
      },
      {
        id: 'dps_2',
        question: 'Что обязан иметь водитель при управлении автомобилем?',
        options: ['Действующие водительские права и паспорт', 'Только билет на автобус', 'Ничего'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(1, 4),
    ],
  },
  {
    id: 'investigation',
    name: 'Следственный отдел',
    shortName: 'СО',
    type: 'gov',
    color: '#6366f1',
    description: 'Расследование сложных RP-дел, сбор улик, допросы и взаимодействие с полицией и МВД.',
    requirements: 'Паспорт, медкарта, знание RP и IC/OOC границ.',
    duties: 'Ведение дел, анализ отчётов, составление протоколов и координация следствия.',
    charter: 'Объективность, факты и процессуальная точность.',
    interiorDesc: 'Кабинеты следователей, доска улик и архив уголовных дел.',
    hqX: -102,
    hqZ: -38,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Помощник следователя', salary: 800 },
      { level: 2, title: 'Следователь', salary: 1150 },
      { level: 3, title: 'Старший следователь', salary: 1550 },
      { level: 4, title: 'Руководитель следственного отдела', salary: 2650 },
    ],
    tasks: [{ id: 'inv_file', title: 'Разбор архивного дела №42', reward: 1150, xp: 80 }],
    interviewQuestions: [
      {
        id: 'inv_1',
        question: 'Чем отличается команда /me от команды /do?',
        options: ['/me описывает действие персонажа, /do — ситуацию и окружение', 'Они полностью одинаковы', '/me используется для OOC-чата'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 4),
    ],
  },
  {
    id: 'mvd',
    name: 'Министерство внутренних дел',
    shortName: 'МВД',
    type: 'gov',
    color: '#1d4ed8',
    description: 'Координация всех подразделений правопорядка: Полиция, ППС, ДПС и Следственный отдел.',
    requirements: 'Паспорт, медкарта, высокий уровень дисциплины и знание RP.',
    duties: 'Контроль подразделений, служебные проверки, подготовка указов.',
    charter: 'Честь мундира и ответственность перед гражданами.',
    interiorDesc: 'Штабной этаж МВД с залом совещаний и центром оперативной связи.',
    hqX: -102,
    hqZ: -6,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Референт МВД', salary: 900 },
      { level: 2, title: 'Инспектор МВД', salary: 1350 },
      { level: 3, title: 'Заместитель министра', salary: 2200 },
      { level: 4, title: 'Министр внутренних дел', salary: 3400 },
    ],
    tasks: [{ id: 'mvd_audit', title: 'Проверка сводок отделов', reward: 1300, xp: 90 }],
    interviewQuestions: [...RP_QUESTIONS],
  },
  {
    id: 'minzdrav',
    name: 'Министерство здравоохранения',
    shortName: 'Минздрав',
    type: 'gov',
    color: '#f43f5e',
    description: 'Контроль качества медицины, санитарные проверки, лицензии врачей и программы здоровья.',
    requirements: 'Паспорт, медицинская карта, знание RP.',
    duties: 'Инспекция медучреждений, координация врачей, выпуск рекомендаций.',
    charter: 'Здоровье жителей — главный приоритет города.',
    interiorDesc: 'Административный корпус с переговорной и медицинским архивом.',
    hqX: -104,
    hqZ: 24,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Специалист Минздрава', salary: 820 },
      { level: 2, title: 'Инспектор здравоохранения', salary: 1200 },
      { level: 3, title: 'Заместитель министра', salary: 2050 },
      { level: 4, title: 'Министр здравоохранения', salary: 3100 },
    ],
    tasks: [{ id: 'mz_check', title: 'Санитарный аудит района', reward: 1000, xp: 70 }],
    interviewQuestions: [
      {
        id: 'mz_1',
        question: 'Какой документ подтверждает состояние здоровья персонажа?',
        options: ['Медицинская карта', 'Чек из кофейни', 'Листовка автосалона'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 3),
    ],
  },
  {
    id: 'ems',
    name: 'Скорая помощь',
    shortName: 'EMS',
    type: 'gov',
    color: '#ef4444',
    description: 'Оперативная медицинская помощь, выдача медкарт и приём пациентов в Городской больнице.',
    requirements: 'Паспорт, медкарта, базовые знания первой помощи и RP.',
    duties: 'Лечение граждан, осмотры, оформление медицинских карт, выезды по вызовам.',
    charter: 'Своевременная помощь каждому обратившемуся.',
    interiorDesc: 'Приёмное отделение больницы, регистратура, процедурные кабинеты и палаты.',
    hqX: -116,
    hqZ: 24,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Интерн', salary: 620 },
      { level: 2, title: 'Фельдшер', salary: 840 },
      { level: 3, title: 'Терапевт', salary: 1100 },
      { level: 4, title: 'Хирург', salary: 1450 },
      { level: 5, title: 'Заведующий отделением', salary: 1900 },
      { level: 6, title: 'Главный врач', salary: 2600 },
    ],
    tasks: [{ id: 'ems_shift', title: 'Приём пациентов в регистратуре', reward: 900, xp: 65 }],
    interviewQuestions: [
      {
        id: 'ems_1',
        question: 'Что обязан сделать врач при обращении пациента?',
        options: ['Провести осмотр, уточнить жалобы и оказать помощь', 'Отправить его без осмотра', 'Требовать взятку'],
        correctIndex: 0,
      },
      {
        id: 'ems_2',
        question: 'Где оформляется медицинская карта гражданина?',
        options: ['В регистратуре Городской больницы', 'В автосалоне', 'На пирсе'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 3),
    ],
  },
  {
    id: 'army',
    name: 'Армия',
    shortName: 'АРМИЯ',
    type: 'gov',
    color: '#22c55e',
    description: 'Вооружённые силы. Охрана стратегических объектов, дисциплина, строевая подготовка и поставки.',
    requirements: 'Паспорт, медкарта, дисциплина и знание RP.',
    duties: 'Несение караульной службы, тренировки, охрана складов и колонн.',
    charter: 'Приказ, честь, выдержка и защита города.',
    interiorDesc: 'КПП части, казарма, учебный плац и штаб командования.',
    hqX: -124,
    hqZ: -16,
    district: 'Государственный квартал',
    ranks: [
      { level: 1, title: 'Рядовой', salary: 680 },
      { level: 2, title: 'Ефрейтор', salary: 820 },
      { level: 3, title: 'Сержант', salary: 1050 },
      { level: 4, title: 'Прапорщик', salary: 1300 },
      { level: 5, title: 'Лейтенант', salary: 1600 },
      { level: 6, title: 'Капитан', salary: 1950 },
      { level: 7, title: 'Полковник', salary: 2550 },
      { level: 8, title: 'Генерал', salary: 3300 },
    ],
    tasks: [{ id: 'army_guard', title: 'Караул у северного КПП', reward: 1050, xp: 75 }],
    interviewQuestions: [
      {
        id: 'army_1',
        question: 'Что главное в службе в Армии?',
        options: ['Дисциплина, субординация и соблюдение устава', 'Нарушение приказов', 'Игнорирование старших по званию'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 4),
    ],
  },
  // === ЧАСТНЫЕ ФРАКЦИИ ===
  {
    id: 'autoshop',
    name: 'Автомастерская «Вектор»',
    shortName: 'СТО',
    type: 'private',
    color: '#fb923c',
    description: 'Частный автосервис и тюнинг-ателье в автомобильном районе.',
    requirements: 'Паспорт гражданина и интерес к технике.',
    duties: 'Ремонт, диагностика, покраска и тюнинг автомобилей клиентов.',
    charter: 'Качественный ремонт и честная цена для каждого водителя.',
    interiorDesc: 'Просторный ремонтный бокс с подъёмниками и стойкой приёма заказов.',
    hqX: 88,
    hqZ: 18,
    district: 'Автомобильный район',
    ranks: [
      { level: 1, title: 'Ученик механика', salary: 580 },
      { level: 2, title: 'Автомеханик', salary: 850 },
      { level: 3, title: 'Мастер тюнинга', salary: 1200 },
      { level: 4, title: 'Директор СТО', salary: 1900 },
    ],
    tasks: [{ id: 'sto_diag', title: 'Плановая диагностика авто', reward: 780, xp: 55 }],
    interviewQuestions: [
      {
        id: 'sto_1',
        question: 'Какую услугу выполняет автомастерская?',
        options: ['Ремонт, покраска, диагностика и тюнинг авто', 'Выдача паспортов', 'Лечение пациентов'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 2),
    ],
  },
  {
    id: 'taxipark',
    name: 'Таксопарк GRE4KA',
    shortName: 'ТАКСИ',
    type: 'private',
    color: '#eab308',
    description: 'Городская служба такси. Перевозка жителей по районам с комфортом.',
    requirements: 'Паспорт и водительские права.',
    duties: 'Приём заказов, вежливое общение, безопасное вождение.',
    charter: 'Пассажир всегда в безопасности и прибывает вовремя.',
    interiorDesc: 'Диспетчерская, комната отдыха водителей и стоянка автомобилей.',
    hqX: 68,
    hqZ: -2,
    district: 'Автомобильный район',
    ranks: [
      { level: 1, title: 'Водитель эконом', salary: 550 },
      { level: 2, title: 'Водитель комфорт', salary: 780 },
      { level: 3, title: 'Старший диспетчер', salary: 1100 },
      { level: 4, title: 'Директор таксопарка', salary: 1800 },
    ],
    tasks: [{ id: 'taxi_route', title: 'Выезд на контрольный рейс', reward: 720, xp: 52 }],
    interviewQuestions: [
      {
        id: 'taxi_1',
        question: 'Нужны ли водительские права для работы в таксопарке?',
        options: ['Да, обязательно', 'Нет, можно без прав', 'Нужна только удочка'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 2),
    ],
  },
  {
    id: 'security',
    name: 'Частная охрана «Щит»',
    shortName: 'ЧОП',
    type: 'private',
    color: '#64748b',
    description: 'Частное охранное предприятие. Сопровождение грузов и охрана объектов.',
    requirements: 'Паспорт, медкарта, уравновешенный характер и знание RP.',
    duties: 'Охрана частных вилл, мероприятий и бизнес-объектов.',
    charter: 'Надёжность, сдержанность и соблюдение закона.',
    interiorDesc: 'Офис службы безопасности с мониторами и инструктажной зоной.',
    hqX: 96,
    hqZ: 92,
    district: 'Квартал Вилл',
    ranks: [
      { level: 1, title: 'Охранник', salary: 600 },
      { level: 2, title: 'Старший смены', salary: 880 },
      { level: 3, title: 'Начальник охраны', salary: 1250 },
      { level: 4, title: 'Директор ЧОП', salary: 1950 },
    ],
    tasks: [{ id: 'sec_patrol', title: 'Обход охраняемого квартала вилл', reward: 820, xp: 60 }],
    interviewQuestions: [
      {
        id: 'sec_1',
        question: 'Имеет ли частный охранник право нарушать закон города?',
        options: ['Нет, он обязан действовать строго в рамках закона', 'Да, всегда', 'Только по выходным'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 2),
    ],
  },
  {
    id: 'media',
    name: 'СМИ «GRE4KA News»',
    shortName: 'СМИ',
    type: 'private',
    color: '#ec4899',
    description: 'Городское новостное агентство. Репортажи, объявления, интервью и освещение событий.',
    requirements: 'Паспорт, грамотность и знание правил общения.',
    duties: 'Публикация новостей, модерация объявлений, проведение эфиров.',
    charter: 'Только проверенные факты и уважение к аудитории.',
    interiorDesc: 'Светлая студия эфиров, редакционный стол и переговорная.',
    hqX: -24,
    hqZ: -18,
    district: 'Центр города',
    ranks: [
      { level: 1, title: 'Стажёр редакции', salary: 580 },
      { level: 2, title: 'Репортёр', salary: 860 },
      { level: 3, title: 'Главный редактор', salary: 1300 },
      { level: 4, title: 'Директор СМИ', salary: 2000 },
    ],
    tasks: [{ id: 'media_news', title: 'Подготовка вечерней сводки', reward: 800, xp: 58 }],
    interviewQuestions: [
      {
        id: 'media_1',
        question: 'Чем занимается сотрудник СМИ?',
        options: ['Сбором и публикацией новостей, интервью и объявлений', 'Задержанием преступников', 'Продажей топлива'],
        correctIndex: 0,
      },
      ...RP_QUESTIONS.slice(0, 2),
    ],
  },
];

// === ЦЕНТРАЛИЗОВАННАЯ СИСТЕМА РАЗМЕЩЕНИЯ NPC ВНУТРИ ЗДАНИЙ (ЛОКАЛЬНЫЕ КООРДИНАТЫ!) ===
export const FIXED_NPCS: FixedNpcDef[] = [
  // Правительство (int_government): паспортный стол + отдел кадров
  anchorNpc({
    id: 'npc_gov_passport', name: 'Елена Соколова', title: 'Специалист паспортного стола',
    role: 'passport_officer', orgId: 'government', district: 'Государственный квартал',
    interiorId: 'int_government', localX: -1.8, localZ: 0.1, rotY: 0,
    interactionType: 'documents', availabilityCondition: 'always',
    accentColor: '#a78bfa',
    greeting: 'Здравствуйте! Здесь вы можете официально оформить паспорт гражданина GRE4KA RP и бизнес-лицензию.',
    appearance: { gender: 'female', skinColor: '#f4ccb0', hairStyle: 1, hairColor: '#5b3a29', eyeColor: '#38bdf8', build: 'slim', jacketColor: '#4c1d95', pantsColor: '#1e293b', shoeColor: '#111827', accessory: 'glasses' },
  }),
  anchorNpc({
    id: 'npc_gov_recruiter', name: 'Дмитрий Власов', title: 'Отдел кадров Правительства',
    role: 'faction_recruiter', orgId: 'government', district: 'Государственный квартал',
    interiorId: 'int_government', localX: 1.8, localZ: 0.1, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#a78bfa',
    greeting: 'Добро пожаловать в Правительство. Ознакомьтесь с требованиями и начните собеседование.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 2, hairColor: '#241c2c', eyeColor: '#475569', build: 'average', jacketColor: '#312e81', pantsColor: '#0f172a', shoeColor: '#0f172a', accessory: 'none' },
  }),
  // Полиция + Следственный отдел + МВД (int_police)
  anchorNpc({
    id: 'npc_police_recruiter', name: 'Полковник Морозов', title: 'Отдел кадров Полиции',
    role: 'faction_recruiter', orgId: 'police', district: 'Государственный квартал',
    interiorId: 'int_police', localX: 0, localZ: 0.6, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#38bdf8',
    greeting: 'Дежурная часть Полиции GRE4KA. Приём на службу строго через собеседование.',
    appearance: { gender: 'male', skinColor: '#f4ccb0', hairStyle: 0, hairColor: '#241c2c', eyeColor: '#38bdf8', build: 'athletic', jacketColor: '#0f2942', pantsColor: '#0f172a', shoeColor: '#111827', accessory: 'cap' },
  }),
  anchorNpc({
    id: 'npc_inv_recruiter', name: 'Ирина Волкова', title: 'Следственный отдел',
    role: 'faction_recruiter', orgId: 'investigation', district: 'Государственный квартал',
    interiorId: 'int_police', localX: -6.8, localZ: -3.2, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#6366f1',
    greeting: 'Следственный отдел. Требуются внимательные и грамотные сотрудники.',
    appearance: { gender: 'female', skinColor: '#f4ccb0', hairStyle: 3, hairColor: '#241c2c', eyeColor: '#6366f1', build: 'slim', jacketColor: '#3730a3', pantsColor: '#111827', shoeColor: '#111827', accessory: 'glasses' },
  }),
  anchorNpc({
    id: 'npc_mvd_recruiter', name: 'Генерал Громов', title: 'Штаб МВД',
    role: 'faction_recruiter', orgId: 'mvd', district: 'Государственный квартал',
    interiorId: 'int_police', localX: 0, localZ: -3.8, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#1d4ed8',
    greeting: 'Штаб Министерства внутренних дел. Ознакомьтесь с требованиями к кандидатам.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 0, hairColor: '#64748b', eyeColor: '#38bdf8', build: 'athletic', jacketColor: '#172554', pantsColor: '#0f172a', shoeColor: '#0f172a', accessory: 'none' },
  }),
  // ППС и ДПС (int_dps)
  anchorNpc({
    id: 'npc_pps_recruiter', name: 'Капитан Белов', title: 'Набор в ППС',
    role: 'faction_recruiter', orgId: 'pps', district: 'Государственный квартал',
    interiorId: 'int_dps', localX: -1.5, localZ: 0.2, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#0ea5e9',
    greeting: 'Патрульно-постовая служба. Готовы пройти собеседование на службу?',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 0, hairColor: '#5b3a29', eyeColor: '#1e293b', build: 'athletic', jacketColor: '#075985', pantsColor: '#1e293b', shoeColor: '#0f172a', accessory: 'none' },
  }),
  anchorNpc({
    id: 'npc_dps_recruiter', name: 'Майор Ковалёв', title: 'Набор в ДПС',
    role: 'faction_recruiter', orgId: 'dps', district: 'Государственный квартал',
    interiorId: 'int_dps', localX: 1.5, localZ: 0.2, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#2563eb',
    greeting: 'Пост ДПС. Принимаем сотрудников со знанием ПДД и RolePlay.',
    appearance: { gender: 'male', skinColor: '#f4ccb0', hairStyle: 2, hairColor: '#241c2c', eyeColor: '#2563eb', build: 'average', jacketColor: '#1e40af', pantsColor: '#0f172a', shoeColor: '#111827', accessory: 'glasses' },
  }),
  // Больница + Минздрав + Скорая помощь (int_hospital)
  anchorNpc({
    id: 'npc_mz_recruiter', name: 'Анна Лебедева', title: 'Министерство здравоохранения',
    role: 'faction_recruiter', orgId: 'minzdrav', district: 'Государственный квартал',
    interiorId: 'int_hospital', localX: 7.0, localZ: -3.8, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#f43f5e',
    greeting: 'Минздрав GRE4KA RP. Открыт приём инспекторов и специалистов.',
    appearance: { gender: 'female', skinColor: '#f8dfd0', hairStyle: 1, hairColor: '#c29252', eyeColor: '#0ea5e9', build: 'slim', jacketColor: '#9f1239', pantsColor: '#f8fafc', shoeColor: '#cbd5e1', accessory: 'none' },
  }),
  anchorNpc({
    id: 'npc_hosp_registrar', name: 'Доктор Смирнов', title: 'Регистратор больницы',
    role: 'hospital_registrar', orgId: 'ems', district: 'Государственный квартал',
    interiorId: 'int_hospital', localX: -1.6, localZ: 0.2, rotY: 0,
    interactionType: 'documents', availabilityCondition: 'always',
    accentColor: '#ef4444',
    greeting: 'Здравствуйте! Оформлю медицинскую карту или проведу полный осмотр.',
    appearance: { gender: 'male', skinColor: '#f4ccb0', hairStyle: 2, hairColor: '#5b3a29', eyeColor: '#22c55e', build: 'average', jacketColor: '#f1f5f9', pantsColor: '#cbd5e1', shoeColor: '#f8fafc', accessory: 'glasses' },
  }),
  anchorNpc({
    id: 'npc_ems_recruiter', name: 'Мария Орлова', title: 'Отдел кадров Скорой помощи',
    role: 'faction_recruiter', orgId: 'ems', district: 'Государственный квартал',
    interiorId: 'int_hospital', localX: 1.6, localZ: 0.2, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#ef4444',
    greeting: 'Скорая помощь ищет внимательных врачей и фельдшеров.',
    appearance: { gender: 'female', skinColor: '#f4ccb0', hairStyle: 1, hairColor: '#9e3333', eyeColor: '#38bdf8', build: 'average', jacketColor: '#dc2626', pantsColor: '#f8fafc', shoeColor: '#f8fafc', accessory: 'none' },
  }),
  // Армия (int_army)
  anchorNpc({
    id: 'npc_army_recruiter', name: 'Полковник Соколов', title: 'Приём в Армию',
    role: 'faction_recruiter', orgId: 'army', district: 'Государственный квартал',
    interiorId: 'int_army', localX: 0, localZ: -0.1, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#22c55e',
    greeting: 'КПП воинской части. Заступление на службу проводится через собеседование.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 0, hairColor: '#241c2c', eyeColor: '#475569', build: 'athletic', jacketColor: '#166534', pantsColor: '#14532d', shoeColor: '#111827', accessory: 'cap' },
  }),
  // Магазин электроники (int_electronics)
  anchorNpc({
    id: 'npc_electronics', name: 'Артём Ким', title: 'Продавец электроники',
    role: 'electronics_seller', district: 'Центр города',
    interiorId: 'int_electronics', localX: 0, localZ: -4.9, rotY: 0,
    interactionType: 'shop', availabilityCondition: 'always',
    accentColor: '#06b6d4',
    greeting: 'Магазин электроники G-Store. Здесь можно купить смартфон G-Phone для связи, SMS и GPS.',
    appearance: { gender: 'male', skinColor: '#f4ccb0', hairStyle: 2, hairColor: '#241c2c', eyeColor: '#06b6d4', build: 'slim', jacketColor: '#0e7490', pantsColor: '#1e293b', shoeColor: '#f1f5f9', accessory: 'headphones' },
  }),
  // Магазин 24/7 (int_shop)
  anchorNpc({
    id: 'npc_shop_seller', name: 'Ольга Петрова', title: 'Продавец 24/7 «Орбита»',
    role: 'shop_seller', district: 'Жилой район',
    interiorId: 'int_shop', localX: 0, localZ: -0.3, rotY: 0,
    interactionType: 'shop', availabilityCondition: 'always',
    accentColor: '#f59e0b',
    greeting: 'Добро пожаловать в маркет 24/7! Свежая еда, вода, аптечки и инструменты.',
    appearance: { gender: 'female', skinColor: '#f8dfd0', hairStyle: 3, hairColor: '#c29252', eyeColor: '#475569', build: 'average', jacketColor: '#d97706', pantsColor: '#374151', shoeColor: '#f8fafc', accessory: 'none' },
  }),
  // Автошкола (int_drivingschool)
  anchorNpc({
    id: 'npc_driving_instructor', name: 'Сергей Новиков', title: 'Инструктор автошколы',
    role: 'driving_instructor', district: 'Автомобильный район',
    interiorId: 'int_drivingschool', localX: 0, localZ: -0.1, rotY: 0,
    interactionType: 'driving', availabilityCondition: 'has_passport',
    accentColor: '#38bdf8',
    greeting: 'Автошкола GRE4KA. Для оформления водительских прав потребуется паспорт гражданина.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 2, hairColor: '#5b3a29', eyeColor: '#38bdf8', build: 'average', jacketColor: '#0369a1', pantsColor: '#1e293b', shoeColor: '#111827', accessory: 'glasses' },
  }),
  // Автосалон (int_dealership)
  anchorNpc({
    id: 'npc_dealership', name: 'Виктория Рейс', title: 'Менеджер Car Dealership',
    role: 'dealership_manager', district: 'Автомобильный район',
    interiorId: 'int_dealership', localX: 0, localZ: -6.3, rotY: 0,
    interactionType: 'dealership', availabilityCondition: 'always',
    accentColor: '#f472b6',
    greeting: 'Car Dealership приветствует вас! Выбирайте автомобиль любого класса.',
    appearance: { gender: 'female', skinColor: '#f4ccb0', hairStyle: 1, hairColor: '#241c2c', eyeColor: '#ec4899', build: 'slim', jacketColor: '#be185d', pantsColor: '#0f172a', shoeColor: '#111827', accessory: 'none' },
  }),
  // Автомастерская СТО (int_sto)
  anchorNpc({
    id: 'npc_sto_recruiter', name: 'Виктор Шмель', title: 'Шеф-механик «Вектор»',
    role: 'faction_recruiter', orgId: 'autoshop', district: 'Автомобильный район',
    interiorId: 'int_sto', localX: 0, localZ: -0.6, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#fb923c',
    greeting: 'СТО «Вектор». Можно устроиться механиком через собеседование или обслужить машину.',
    appearance: { gender: 'male', skinColor: '#c68a63', hairStyle: 0, hairColor: '#241c2c', eyeColor: '#f59e0b', build: 'athletic', jacketColor: '#c2410c', pantsColor: '#1f2937', shoeColor: '#111827', accessory: 'cap' },
  }),
  // Таксопарк (int_taxipark)
  anchorNpc({
    id: 'npc_taxi_recruiter', name: 'Игорь Таксов', title: 'Диспетчер таксопарка',
    role: 'faction_recruiter', orgId: 'taxipark', district: 'Автомобильный район',
    interiorId: 'int_taxipark', localX: 0, localZ: -0.2, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#eab308',
    greeting: 'Таксопарк GRE4KA. Проходите собеседование для работы водителем.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 2, hairColor: '#241c2c', eyeColor: '#475569', build: 'average', jacketColor: '#a16207', pantsColor: '#1e293b', shoeColor: '#111827', accessory: 'none' },
  }),
  // Частная охрана ЧОП (int_security)
  anchorNpc({
    id: 'npc_security_recruiter', name: 'Олег Барсов', title: 'Директор ЧОП «Щит»',
    role: 'faction_recruiter', orgId: 'security', district: 'Квартал Вилл',
    interiorId: 'int_security', localX: 0, localZ: 0.1, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#64748b',
    greeting: 'Частная охрана «Щит». Собеседование на должность охранника.',
    appearance: { gender: 'male', skinColor: '#e8b38c', hairStyle: 0, hairColor: '#241c2c', eyeColor: '#334155', build: 'athletic', jacketColor: '#1e293b', pantsColor: '#0f172a', shoeColor: '#0f172a', accessory: 'glasses' },
  }),
  // СМИ (int_media)
  anchorNpc({
    id: 'npc_media_recruiter', name: 'Алина Кравцова', title: 'Главред GRE4KA News',
    role: 'faction_recruiter', orgId: 'media', district: 'Центр города',
    interiorId: 'int_media', localX: 0, localZ: 0.1, rotY: 0,
    interactionType: 'interview', availabilityCondition: 'always',
    accentColor: '#ec4899',
    greeting: 'Редакция GRE4KA News! Ищем репортёров и редакторов.',
    appearance: { gender: 'female', skinColor: '#f8dfd0', hairStyle: 1, hairColor: '#7c3aed', eyeColor: '#ec4899', build: 'slim', jacketColor: '#9d174d', pantsColor: '#1e293b', shoeColor: '#f8fafc', accessory: 'headphones' },
  }),
  // Бутик одежды «Стиль» (int_clothing)
  anchorNpc({
    id: 'npc_clothing_seller', name: 'Вероника Стил', title: 'Стилист · Бутик «Стиль»',
    role: 'clothing_seller', district: 'Центр города',
    interiorId: 'int_clothing', localX: 0, localZ: 0.9, rotY: 0,
    interactionType: 'clothing', availabilityCondition: 'always',
    accentColor: '#e879f9',
    greeting: 'Добро пожаловать в бутик «Стиль»! Выберите одежду и аксессуары в примерочной.',
    appearance: { gender: 'female', skinColor: '#f4ccb0', hairStyle: 3, hairColor: '#c29252', eyeColor: '#a855f7', build: 'slim', jacketColor: '#6d28d9', pantsColor: '#1e293b', shoeColor: '#f8fafc', accessory: 'none', glasses: 'aviator' },
  }),
];

export const JOB_CATALOG: JobDef[] = [
  { id: 'courier', name: 'Курьер', difficulty: 'Лёгкая', minLevel: 1, needsDriverLicense: false, basePay: 420, xpPerShift: 35, hqX: 16, hqZ: 68, vehicleModelId: null, description: 'Доставка посылок между районами.', ranks: ['Стажёр', 'Курьер', 'Экспресс-курьер', 'Логист'], color: '#f59e0b' },
  { id: 'warehouse', name: 'Работник склада', difficulty: 'Лёгкая', minLevel: 1, needsDriverLicense: false, basePay: 480, xpPerShift: 38, hqX: -94, hqZ: -92, vehicleModelId: null, description: 'Сортировка и перемещение грузов в промзоне.', ranks: ['Грузчик', 'Сортировщик', 'Кладовщик', 'Бригадир'], color: '#fb923c' },
  { id: 'builder', name: 'Строитель', difficulty: 'Средняя', minLevel: 2, needsDriverLicense: false, basePay: 720, xpPerShift: 50, hqX: -76, hqZ: -115, vehicleModelId: null, description: 'Обслуживание строящихся объектов.', ranks: ['Разнорабочий', 'Монтажник', 'Мастер', 'Прораб'], color: '#a78bfa' },
  { id: 'bus', name: 'Водитель автобуса', difficulty: 'Средняя', minLevel: 2, needsDriverLicense: true, basePay: 850, xpPerShift: 60, hqX: -12, hqZ: 90, vehicleModelId: 'cityline_bus', description: 'Маршрутные рейсы по остановкам.', ranks: ['Стажёр', 'Водитель', 'Инструктор'], color: '#22c55e' },
  { id: 'trucker', name: 'Дальнобойщик', difficulty: 'Сложная', minLevel: 3, needsDriverLicense: true, basePay: 1250, xpPerShift: 80, hqX: -115, hqZ: -78, vehicleModelId: 'atlas_cargo', description: 'Крупные перевозки по всему городу.', ranks: ['Категория C', 'Экспедитор', 'Мастер трассы'], color: '#ef4444' },
];

export const VEHICLE_CATALOG: VehicleDef[] = [
  { id: 'vespa_compact', name: 'Gre4ka Nova', class: 'Эконом', price: 4500, maxSpeed: 24, accel: 11, handling: 2.5, fuelCapacity: 45, defaultColor: '#60a5fa', length: 3.9, width: 1.75, height: 1.42, bodyStyle: 'hatch' },
  { id: 'aurora_s', name: 'Aurora Sedan', class: 'Средний класс', price: 11500, maxSpeed: 29, accel: 14, handling: 2.4, fuelCapacity: 55, defaultColor: '#e2e8f0', length: 4.5, width: 1.85, height: 1.42, bodyStyle: 'sedan' },
  { id: 'violet_coupe', name: 'Kestrel GT', class: 'Спорткар', price: 28000, maxSpeed: 38, accel: 20, handling: 2.8, fuelCapacity: 60, defaultColor: '#a855f7', length: 4.55, width: 1.95, height: 1.24, bodyStyle: 'coupe' },
  { id: 'rose_apex', name: 'Solstice Apex', class: 'Премиум', price: 42000, maxSpeed: 42, accel: 22, handling: 2.9, fuelCapacity: 62, defaultColor: '#ec4899', length: 4.6, width: 1.98, height: 1.2, bodyStyle: 'coupe' },
  { id: 'nord_suv', name: 'Tundra X7', class: 'Внедорожник', price: 22000, maxSpeed: 28, accel: 13, handling: 2.1, fuelCapacity: 78, defaultColor: '#334155', length: 4.75, width: 2.02, height: 1.78, bodyStyle: 'suv' },
  { id: 'atlas_cargo', name: 'Atlas Cargo', class: 'Грузовой', price: 31000, maxSpeed: 22, accel: 9, handling: 1.7, fuelCapacity: 110, defaultColor: '#d97706', length: 6.2, width: 2.2, height: 2.55, bodyStyle: 'truck' },
  { id: 'cityline_bus', name: 'CityLine 40', class: 'Автобус', price: 48000, maxSpeed: 21, accel: 8, handling: 1.5, fuelCapacity: 130, defaultColor: '#0ea5e9', length: 8.2, width: 2.4, height: 2.75, bodyStyle: 'bus' },
  { id: 'spd_cruiser', name: 'Патруль SPD', class: 'Спецтранспорт', price: 36000, maxSpeed: 34, accel: 18, handling: 2.6, fuelCapacity: 68, defaultColor: '#1e293b', length: 4.6, width: 1.9, height: 1.48, bodyStyle: 'police' },
  { id: 'ems_van', name: 'Скорая Помощь', class: 'Спецтранспорт', price: 34000, maxSpeed: 29, accel: 14, handling: 2.2, fuelCapacity: 82, defaultColor: '#f8fafc', length: 5.4, width: 2.05, height: 2.35, bodyStyle: 'ambulance' },
];

export const PROPERTY_CATALOG: PropertyDef[] = [
  { id: 'prop_room_01', name: 'Комната на Закатной, 4', type: 'Комната', district: 'Жилой район', price: 12000, rentPerDay: 240, utilityCost: 85, garageSlots: 1, storageSlots: 10, x: -26, z: 78, description: 'Скромное стартовое жильё с видом на бульвар.' },
  { id: 'prop_apt_02', name: 'Квартира-лофт «Север»', type: 'Квартира', district: 'Центр города', price: 34000, rentPerDay: 620, utilityCost: 190, garageSlots: 2, storageSlots: 24, x: 24, z: 28, description: 'Просторная квартира рядом с банком и G-Store.' },
  { id: 'prop_house_03', name: 'Дом у сосен', type: 'Дом', district: 'Пригород и набережная', price: 58000, rentPerDay: 950, utilityCost: 260, garageSlots: 3, storageSlots: 36, x: 84, z: -86, description: 'Тёплый загородный дом рядом с пирсом.' },
  { id: 'prop_villa_04', name: 'Вилла «Аметист»', type: 'Особняк', district: 'Квартал Вилл', price: 135000, rentPerDay: 2100, utilityCost: 520, garageSlots: 5, storageSlots: 60, x: 96, z: 92, description: 'Флагманский особняк с закрытым гаражом.' },
  { id: 'prop_wh_05', name: 'Складской бокс №7', type: 'Склад', district: 'Промышленный район', price: 42000, rentPerDay: 700, utilityCost: 220, garageSlots: 2, storageSlots: 80, x: -116, z: -112, description: 'Коммерческое помещение для хранения товаров.' },
];

export const BUSINESS_CATALOG: BusinessDef[] = [
  { id: 'biz_market_01', name: 'Маркет 24/7 «Орбита»', type: 'Магазин', district: 'Жилой район', price: 65000, baseMargin: 1400, x: -18, z: 70, description: 'Продуктовый магазин у главной остановки.' },
  { id: 'biz_cafe_02', name: 'Кофейня «Закат»', type: 'Кафе', district: 'Центр города', price: 78000, baseMargin: 1750, x: -24, z: -18, description: 'Популярное место встреч с кофе и бургерами.' },
  { id: 'biz_sto_03', name: 'Автосервис «Вектор»', type: 'Автомастерская', district: 'Автомобильный район', price: 112000, baseMargin: 2450, x: 88, z: 18, description: 'СТО прямо напротив автосалона.' },
  { id: 'biz_gas_04', name: 'АЗС «Пульс»', type: 'Заправка', district: 'Пригород и набережная', price: 92000, baseMargin: 1950, x: 78, z: -42, description: 'Автозаправка на пересечении шоссе.' },
];

export const QUEST_CATALOG: QuestDef[] = [
  { id: 'q_get_passport', title: 'Получение паспорта', category: 'Обучение', description: 'Посетите Правительство и оформите паспорт у специалиста паспортного стола.', goal: 1, rewardCash: 400, rewardXp: 50, targetPoiId: 'poi_cityhall' },
  { id: 'q_buy_phone', title: 'Покупка смартфона', category: 'Обучение', description: 'Приобретите смартфон G-Phone в магазине электроники G-Store.', goal: 1, rewardCash: 350, rewardXp: 45, targetPoiId: 'poi_electronics' },
  { id: 'q_tutorial_license', title: 'Водительские права', category: 'Обучение', description: 'Получите права у инструктора Автошколы (после оформления паспорта).', goal: 1, rewardCash: 500, rewardXp: 60, targetPoiId: 'poi_drivingschool' },
  { id: 'q_join_faction', title: 'Собеседование во фракцию', category: 'Сюжетный', description: 'Придите к рекрутеру любой фракции и пройдите собеседование.', goal: 1, rewardCash: 800, rewardXp: 90, targetPoiId: 'poi_police' },
  { id: 'q_first_job', title: 'Первая смена', category: 'Рабочий', description: 'Устройтесь на любую подработку и выполните 1 заказ.', goal: 1, rewardCash: 750, rewardXp: 85, targetPoiId: 'poi_jobs_hub' },
  { id: 'q_social_chat', title: 'Голос города', category: 'Социальный', description: 'Отправьте 3 сообщения или RP-команды (/me, /do) в чат.', goal: 3, rewardCash: 300, rewardXp: 45 },
];

export const POINTS_OF_INTEREST: PointOfInterest[] = [
  { id: 'poi_cityhall', name: 'Правительство (Паспортный стол)', shortLabel: 'Правительство', type: 'cityhall', orgId: 'government', district: 'Государственный квартал', x: -82, y: 0, z: 36, color: '#a78bfa', actionLabel: 'Паспортный стол' },
  { id: 'poi_electronics', name: 'Магазин электроники G-Store', shortLabel: 'Электроника', type: 'electronics', district: 'Центр города', x: 14, y: 0, z: -12, color: '#06b6d4', actionLabel: 'Купить телефон' },
  { id: 'poi_bank', name: 'Центральный Банк', shortLabel: 'Банк', type: 'bank', district: 'Центр города', x: 22, y: 0, z: -24, color: '#22c55e', actionLabel: 'Открыть банк' },
  { id: 'poi_shop', name: 'Маркет 24/7 «Орбита»', shortLabel: 'Магазин', type: 'shop', district: 'Жилой район', x: -18, y: 0, z: 70, color: '#f59e0b', actionLabel: 'Открыть магазин' },
  { id: 'poi_drivingschool', name: 'Автошкола GRE4KA', shortLabel: 'Автошкола', type: 'drivingschool', district: 'Автомобильный район', x: 68, y: 0, z: 24, color: '#38bdf8', actionLabel: 'Оформить права' },
  { id: 'poi_dealership', name: 'Автосалон Car Dealership', shortLabel: 'Автосалон', type: 'dealership', district: 'Автомобильный район', x: 86, y: 0, z: -14, color: '#f472b6', actionLabel: 'Открыть автосалон' },
  { id: 'poi_sto', name: 'Автомастерская «Вектор»', shortLabel: 'СТО', type: 'sto', orgId: 'autoshop', district: 'Автомобильный район', x: 88, y: 0, z: 18, color: '#fb923c', actionLabel: 'Гараж и СТО' },
  { id: 'poi_gas', name: 'АЗС «Пульс»', shortLabel: 'АЗС', type: 'gas', district: 'Пригород и набережная', x: 78, y: 0, z: -42, color: '#ef4444', actionLabel: 'Заправить транспорт' },
  { id: 'poi_police', name: 'Полиция GRE4KA', shortLabel: 'Полиция', type: 'police', orgId: 'police', district: 'Государственный квартал', x: -88, y: 0, z: -12, color: '#38bdf8', actionLabel: 'Собеседование Полиция' },
  { id: 'poi_hospital', name: 'Городская больница (EMS)', shortLabel: 'Больница', type: 'hospital', orgId: 'ems', district: 'Государственный квартал', x: -112, y: 0, z: 20, color: '#ef4444', actionLabel: 'Медкарта и лечение' },
  { id: 'poi_jobs_hub', name: 'Центр занятости', shortLabel: 'Работа', type: 'jobs', district: 'Жилой район', x: 16, y: 0, z: 68, color: '#eab308', actionLabel: 'Биржа труда' },
  { id: 'poi_warehouse', name: 'Логистический терминал', shortLabel: 'Склад', type: 'warehouse', district: 'Промышленный район', x: -94, y: 0, z: -92, color: '#fb923c', actionLabel: 'Задания склада' },
  { id: 'poi_property_hub', name: 'Агентство недвижимости', shortLabel: 'Жильё', type: 'property', district: 'Квартал Вилл', x: 96, y: 0, z: 92, color: '#a78bfa', actionLabel: 'Недвижимость' },
  { id: 'poi_entertainment', name: 'Площадь Событий', shortLabel: 'Сцена', type: 'entertainment', district: 'Развлекательный квартал', x: 0, y: 0, z: -88, color: '#e879f9', actionLabel: 'Городские события' },
  { id: 'poi_fishing', name: 'Пирс для рыбалки', shortLabel: 'Рыбалка', type: 'fishing', district: 'Пригород и набережная', x: 118, y: 0, z: -88, color: '#2dd4bf', actionLabel: 'Рыбачить' },
  { id: 'poi_clothing', name: 'Магазин одежды «Стиль»', shortLabel: 'Одежда', type: 'clothing', district: 'Центр города', x: 15, y: 0, z: 26, color: '#e879f9', actionLabel: 'Открыть примерочную' },
];

export const ACHIEVEMENTS: Array<{ id: string; title: string; description: string }> = [
  { id: 'ach_welcome', title: 'Новый житель', description: 'Создайте первого персонажа в GRE4KA RP.' },
  { id: 'ach_passport', title: 'Гражданин города', description: 'Оформите официальный паспорт в Правительстве.' },
  { id: 'ach_phone', title: 'На связи', description: 'Приобретите смартфон G-Phone в магазине электроники.' },
  { id: 'ach_faction', title: 'На службе', description: 'Пройдите собеседование и вступите во фракцию.' },
  { id: 'ach_first_job', title: 'Трудовой стаж', description: 'Выполните первую рабочую смену.' },
  { id: 'ach_first_car', title: 'Свои колёса', description: 'Приобретите первый автомобиль.' },
  { id: 'ach_first_home', title: 'Собственный угол', description: 'Купите первую недвижимость.' },
];

export function getDistrictAt(x: number, z: number): DistrictDef {
  for (const d of DISTRICTS) {
    if (x >= d.minX && x <= d.maxX && z >= d.minZ && z <= d.maxZ) {
      return d;
    }
  }
  return DISTRICTS[0];
}

export function formatMoney(amount: number): string {
  return '$' + Math.floor(amount).toLocaleString('en-US');
}

export function formatGameTime(minutes: number): string {
  const norm = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
