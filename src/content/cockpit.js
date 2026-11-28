// The interactive flight deck: every control a 737 NG memory item touches,
// where it sits, which positions it has, and the drills that walk through
// each memory item on those controls.
//
// Control types: toggle (2–3 positions), rotary (knob), guarded (switch under
// a cover), button (momentary or latching), lever (thrust / start levers),
// fire (T-handle: pull, then rotate), select (a target set on the PFD).

export const PANELS = {
  overhead: 'Верхняя панель (overhead)',
  glare: 'Козырёк и MCP',
  main: 'Приборная доска',
  pedestal: 'Центральный пульт',
  side: 'Боковая консоль КВС'
};

const c = (panel, type, label, ru, positions, init, info, extra = {}) =>
  ({ panel, type, label, ru, positions, init, info, ...extra });

export const CONTROLS = {
  // Overhead
  engStart1: c('overhead', 'rotary', 'ENGINE START 1', 'Переключатель запуска двигателя 1', ['GRD', 'OFF', 'CONT', 'FLT'], 'OFF',
    'GRD — запуск на земле стартером. CONT — непрерывное зажигание. FLT — оба воспламенителя для запуска в полёте.', { group: 'ENGINE START' }),
  engStart2: c('overhead', 'rotary', 'ENGINE START 2', 'Переключатель запуска двигателя 2', ['GRD', 'OFF', 'CONT', 'FLT'], 'OFF',
    'GRD — запуск на земле стартером. CONT — непрерывное зажигание. FLT — оба воспламенителя для запуска в полёте.', { group: 'ENGINE START' }),
  apuSw: c('overhead', 'rotary', 'APU', 'Переключатель APU', ['OFF', 'ON', 'START'], 'OFF',
    'START — запуск, затем переключатель возвращается в ON. OFF — выключение с охлаждением.', { group: 'APU' }),
  pressMode: c('overhead', 'rotary', 'PRESS MODE', 'Режим системы наддува', ['AUTO', 'ALTN', 'MAN'], 'AUTO',
    'AUTO и ALTN — автоматические контроллеры. MAN — пилот управляет выпускным клапаном вручную.', { group: 'PRESSURIZATION' }),
  outflow: c('overhead', 'toggle', 'OUTFLOW VALVE', 'Выпускной клапан (ручное управление)', ['OPEN', 'NEUTRAL', 'CLOSE'], 'NEUTRAL',
    'Работает в режиме MAN. Переключатель подпружинен в нейтраль: держат, пока клапан не придёт в нужное положение.', { group: 'PRESSURIZATION', momentary: true }),
  belts: c('overhead', 'toggle', 'FASTEN BELTS', 'Табло «Пристегните ремни»', ['OFF', 'AUTO', 'ON'], 'AUTO',
    'Пассажирские табло. В AUTO включаются по положению закрылков и шасси.', { group: 'PASS SIGNS' }),
  paxOxy: c('overhead', 'guarded', 'PASS OXY', 'Кислород пассажирам', ['NORMAL', 'ON'], 'NORMAL',
    'Под крышкой. ON — принудительно выбрасывает маски пассажиров. Автоматически маски выпадают около 14 000 ft в кабине.', { group: 'OXYGEN' }),

  // Glareshield & MCP
  fireWarnL: c('glare', 'button', 'FIRE WARN', 'Табло пожара (КВС)', ['—', 'PRESSED'], '—',
    'Горит при любом сигнале пожара. Нажатие выключает звонок и табло, но не тушит пожар.', { neutral: true, light: 'fireWarn', lightColor: 'red' }),
  cautionL: c('glare', 'button', 'MASTER CAUTION', 'Табло общего предупреждения (КВС)', ['—', 'PRESSED'], '—',
    'Горит вместе с табло системы на повторителе. Нажатие гасит его и готовит к следующему отказу.', { neutral: true, light: 'masterCaution', lightColor: 'amber' }),
  atArm: c('glare', 'toggle', 'A/T ARM', 'Переключатель автомата тяги', ['OFF', 'ARM'], 'ARM',
    'ARM — автомат тяги готов к работе. OFF — отключает автомат тяги (как и кнопки на РУД).', { group: 'MCP' }),
  fdL: c('glare', 'toggle', 'F/D L', 'Директор КВС', ['OFF', 'ON'], 'ON', 'Включает планки директора на PFD КВС.', { group: 'MCP' }),
  cmdA: c('glare', 'button', 'CMD A', 'Автопилот A', ['OFF', 'ENGAGED'], 'OFF',
    'Включает автопилот A. Нажатие на горящую кнопку отключает автопилот.', { group: 'MCP', latch: true }),
  fdR: c('glare', 'toggle', 'F/D R', 'Директор второго пилота', ['OFF', 'ON'], 'ON', 'Включает планки директора на PFD второго пилота.', { group: 'MCP' }),
  fireWarnR: c('glare', 'button', 'FIRE WARN', 'Табло пожара (второй пилот)', ['—', 'PRESSED'], '—',
    'То же табло у второго пилота.', { neutral: true, light: 'fireWarn', lightColor: 'red' }),
  cautionR: c('glare', 'button', 'MASTER CAUTION', 'Табло общего предупреждения (второй пилот)', ['—', 'PRESSED'], '—',
    'То же табло у второго пилота.', { neutral: true, light: 'masterCaution', lightColor: 'amber' }),

  // Main panel
  column: c('main', 'button', 'CONTROL COLUMN', 'Штурвал', ['—', 'HELD'], '—',
    'При перекладке стабилизатора штурвал держат крепко: руль высоты парирует стабилизатор.', { latch: true }),
  apDisc: c('main', 'button', 'A/P DISENGAGE', 'Кнопка отключения автопилота на штурвале', ['—', 'PRESSED'], '—',
    'Отключает автопилот. Второе нажатие гасит сигнализацию отключения.'),
  pitchThrust: c('main', 'select', 'PITCH / THRUST', 'Тангаж и режим двигателей', ['—', '10° / 80% N1', '4° / 75% N1', '15° / TO/GA'], '—',
    'Пилот устанавливает тангаж по авиагоризонту и N1 по индикатору двигателей.'),

  // Pedestal
  thr1: c('pedestal', 'lever', 'THRUST LEVER 1', 'РУД левого двигателя', ['TO/GA', 'CLB', 'IDLE'], 'CLB', 'Задаёт тягу левого двигателя. IDLE — малый газ.'),
  thr2: c('pedestal', 'lever', 'THRUST LEVER 2', 'РУД правого двигателя', ['TO/GA', 'CLB', 'IDLE'], 'CLB', 'Задаёт тягу правого двигателя. IDLE — малый газ.'),
  atDisc: c('pedestal', 'button', 'A/T DISENGAGE', 'Кнопки отключения автомата тяги на РУД', ['—', 'PRESSED'], '—',
    'Отключают автомат тяги. Обычный способ при memory items.'),
  start1: c('pedestal', 'lever', 'START LEVER 1', 'Стоп-кран левого двигателя', ['IDLE', 'CUTOFF'], 'IDLE',
    'IDLE — подача топлива и зажигание. CUTOFF — прекращает подачу топлива, двигатель выключается.'),
  start2: c('pedestal', 'lever', 'START LEVER 2', 'Стоп-кран правого двигателя', ['IDLE', 'CUTOFF'], 'IDLE',
    'IDLE — подача топлива и зажигание. CUTOFF — прекращает подачу топлива, двигатель выключается.'),
  stabMain: c('pedestal', 'guarded', 'MAIN ELECT', 'Отключение электротриммера (STAB TRIM)', ['NORMAL', 'CUTOUT'], 'NORMAL',
    'Обесточивает основной электротриммер стабилизатора.', { group: 'STAB TRIM' }),
  stabAp: c('pedestal', 'guarded', 'AUTO PILOT', 'Отключение триммирования от автопилота (STAB TRIM)', ['NORMAL', 'CUTOUT'], 'NORMAL',
    'Отключает триммирование стабилизатора автопилотом.', { group: 'STAB TRIM' }),
  trimWheel: c('pedestal', 'button', 'STAB TRIM WHEEL', 'Штурвальчик триммера стабилизатора', ['—', 'HELD'], '—',
    'Механически связан со стабилизатором. Его можно остановить рукой и триммировать вручную.', { latch: true }),
  fire1: c('pedestal', 'fire', 'ENG 1', 'Ручка пожара левого двигателя', ['IN', 'PULLED', 'ROTATED'], 'IN',
    'Вытянуть — закрыть топливо, гидравлику, отбор и отключить генератор. Повернуть до упора — разрядить баллон.', { group: 'FIRE', light: 'fire1', lightColor: 'red' }),
  fireApu: c('pedestal', 'fire', 'APU', 'Ручка пожара APU', ['IN', 'PULLED', 'ROTATED'], 'IN',
    'Вытянуть — выключить APU и закрыть топливо. Повернуть до упора — разрядить баллон.', { group: 'FIRE', light: 'fireApu', lightColor: 'red' }),
  fire2: c('pedestal', 'fire', 'ENG 2', 'Ручка пожара правого двигателя', ['IN', 'PULLED', 'ROTATED'], 'IN',
    'Вытянуть — закрыть топливо, гидравлику, отбор и отключить генератор. Повернуть до упора — разрядить баллон.', { group: 'FIRE', light: 'fire2', lightColor: 'red' }),

  // Captain's side console
  mask: c('side', 'button', 'OXYGEN MASK', 'Кислородная маска КВС', ['STOWED', 'ON 100%'], 'STOWED',
    'Маска быстрого надевания. Регулятор в 100 % — чистый кислород.', { latch: true }),
  interphone: c('side', 'button', 'INTERPHONE', 'Связь экипажа через маски', ['—', 'ESTABLISHED'], '—',
    'После надевания масок связь проверяют по интерфону: в масках голосом друг друга не слышно.', { latch: true })
};

// Lights that are not controls themselves.
export const LIGHTS = {
  engOvht1: { label: 'ENG 1 OVERHEAT', panel: 'pedestal', color: 'amber' },
  engOvht2: { label: 'ENG 2 OVERHEAT', panel: 'pedestal', color: 'amber' },
  cabinAlt: { label: 'CABIN ALTITUDE', panel: 'overhead', color: 'red' },
  stabTrim: { label: 'STAB OUT OF TRIM', panel: 'main', color: 'amber' },
  engFail: { label: 'ENG FAIL', panel: 'main', color: 'amber' }
};

// A step is complete when the control reaches the position (to).
// any: one of several ways counts (A/T buttons or A/T ARM switch).
// all: several controls, in any order (both F/D switches).
// wrong: specific mistakes with their own explanation.
// event: what happens in the airplane once the step is done.
const at = { any: [{ ctl: 'atDisc', to: 'PRESSED' }, { ctl: 'atArm', to: 'OFF' }], say: 'Autothrottle — отключить' };
const ap = { any: [{ ctl: 'apDisc', to: 'PRESSED' }, { ctl: 'cmdA', to: 'OFF' }], say: 'Autopilot — отключить' };
const goodEngine = n => `Это ${n === 1 ? 'левый' : 'правый'} двигатель, он исправен. Выключение исправного двигателя — классическая ошибка при memory items: поэтому каждое действие с РУД, стоп-краном и ручкой пожара подтверждают вслух со вторым пилотом.`;

// Any of these on the healthy engine is a dangerous mistake at any point of the drill.
const goodEngineControls = n => ({
  [`thr${n}:IDLE`]: goodEngine(n),
  [`start${n}:CUTOFF`]: goodEngine(n),
  [`fire${n}:PULLED`]: goodEngine(n)
});

export const DRILLS = [
  {
    id: 'm-eng-fire', title: 'ENGINE FIRE', ru: 'Пожар левого двигателя в наборе', forbid: goodEngineControls(2),
    brief: 'Набор высоты 6000 ft после взлёта, автопилот включён. Звонок, горят FIRE WARN и ручка ENG 1.',
    setup: { cmdA: 'ENGAGED' }, lights: ['fireWarn', 'masterCaution', 'fire1'], aural: 'FIRE BELL',
    display: { phase: 'CLIMB', ias: 250, alt: 6000, vs: 1500, pitch: 8, n1: [89.5, 89.4], egt: [905, 860], fma: ['N1', 'LNAV', 'VNAV SPD'] },
    steps: [
      at,
      { ctl: 'thr1', to: 'IDLE', say: 'Thrust lever 1 — подтвердить, IDLE' },
      { ctl: 'start1', to: 'CUTOFF', say: 'Start lever 1 — подтвердить, CUTOFF', display: { n1: [12, 89.4], egt: [520, 860] } },
      { ctl: 'fire1', to: 'PULLED', say: 'Fire switch ENG 1 — подтвердить, вытянуть', event: 'Ручка ENG 1 продолжает гореть.' },
      { ctl: 'fire1', to: 'ROTATED', say: 'Fire switch ENG 1 — повернуть до упора, держать 1 с', event: 'Баллон разряжен. Через несколько секунд ручка гаснет: пожар потушен.', lightsOff: ['fire1', 'fireWarn'] }
    ],
    after: 'Дальше по QRH: если через 30 секунд ручка горит — повернуть до другого упора (второй баллон).'
  },
  {
    id: 'm-apu-fire', title: 'APU FIRE', ru: 'Пожар APU на стоянке',
    brief: 'Стоянка, APU работает. Звонок, горят FIRE WARN и ручка APU.',
    setup: { apuSw: 'ON', atArm: 'OFF' }, lights: ['fireWarn', 'masterCaution', 'fireApu'], aural: 'FIRE BELL',
    display: { phase: 'GROUND', ias: 0, alt: 640, vs: 0, pitch: 0, n1: [0, 0], egt: [20, 20], fma: ['', '', ''] },
    steps: [
      { ctl: 'fireApu', to: 'PULLED', say: 'APU fire switch — подтвердить, вытянуть', wrong: { 'fire1:PULLED': 'Горит ручка APU, а не двигателя.', 'fire2:PULLED': 'Горит ручка APU, а не двигателя.' } },
      { ctl: 'fireApu', to: 'ROTATED', say: 'APU fire switch — повернуть до упора, держать 1 с', lightsOff: ['fireApu', 'fireWarn'] },
      { ctl: 'apuSw', to: 'OFF', say: 'APU switch — OFF' }
    ],
    after: 'Дальше по QRH: действия на земле, при необходимости эвакуация.'
  },
  {
    id: 'm-eng-ovht', title: 'ENGINE OVERHEAT', ru: 'Перегрев левого двигателя', forbid: goodEngineControls(2),
    brief: 'Крейсерский полёт FL350. Горит ENG 1 OVERHEAT на пульте и MASTER CAUTION.',
    setup: { cmdA: 'ENGAGED' }, lights: ['masterCaution', 'engOvht1'],
    display: { phase: 'CRUISE', ias: 262, alt: 35000, vs: 0, pitch: 2, n1: [86, 86], egt: [840, 790], fma: ['N1', 'LNAV', 'VNAV PTH'] },
    steps: [
      at,
      { ctl: 'thr1', to: 'IDLE', say: 'Thrust lever 1 — подтвердить, IDLE', event: 'Табло ENG 1 OVERHEAT погасло.', lightsOff: ['engOvht1'], display: { n1: [32, 86], egt: [500, 790] } }
    ],
    after: 'Если бы табло продолжало гореть — чек-лист ENGINE FIRE OR ENGINE SEVERE DAMAGE OR SEPARATION.'
  },
  {
    id: 'm-eng-limit', title: 'ENGINE LIMIT OR SURGE OR STALL', ru: 'Превышение EGT правого двигателя', forbid: goodEngineControls(1),
    brief: 'Набор FL240. Хлопки справа, EGT правого двигателя в красной зоне.',
    setup: { cmdA: 'ENGAGED' }, lights: ['masterCaution'],
    display: { phase: 'CLIMB', ias: 280, alt: 24000, vs: 1200, pitch: 5, n1: [91, 88], egt: [880, 985], fma: ['N1', 'LNAV', 'VNAV SPD'] },
    steps: [
      at,
      { ctl: 'thr2', to: 'IDLE', say: 'Thrust lever 2 — подтвердить, убирать до возврата в пределы', wrong: { 'start2:CUTOFF': 'Сначала убирают РУД: двигатель может вернуться в пределы и продолжить работу. Выключение — только если не возвращается.' }, event: 'EGT вернулась в пределы.', display: { n1: [91, 34], egt: [880, 540] } }
    ],
    after: 'Дальше по QRH: если параметры не возвращаются в пределы — выключение двигателя.'
  },
  {
    id: 'm-dual-eng', title: 'LOSS OF THRUST ON BOTH ENGINES', ru: 'Отказ обоих двигателей',
    brief: 'FL330, ночь, ливневые осадки. Оба двигателя теряют тягу, горит ENG FAIL.',
    setup: {}, lights: ['masterCaution', 'engFail'],
    display: { phase: 'CRUISE', ias: 240, alt: 33000, vs: -1800, pitch: 0, n1: [16, 15], egt: [610, 600], fma: ['', 'LNAV', ''] },
    steps: [
      { all: [{ ctl: 'engStart1', to: 'FLT' }, { ctl: 'engStart2', to: 'FLT' }], say: 'ENGINE START switches — оба FLT' },
      { all: [{ ctl: 'start1', to: 'CUTOFF' }, { ctl: 'start2', to: 'CUTOFF' }], say: 'Start levers — оба CUTOFF', event: 'EGT начала снижаться.', display: { egt: [420, 410] } },
      { all: [{ ctl: 'start1', to: 'IDLE' }, { ctl: 'start2', to: 'IDLE' }], say: 'Start levers — оба IDLE', event: 'Двигатели запускаются: EGT и N2 растут.', lightsOff: ['engFail'], display: { n1: [24, 23], egt: [640, 650] } }
    ],
    after: 'Дальше: если EGT достигла 950 °C или не растёт 30 секунд — рычаг CUTOFF и снова IDLE. Запуск APU.'
  },
  {
    id: 'm-runaway', title: 'RUNAWAY STABILIZER', ru: 'Самопроизвольная перекладка стабилизатора',
    brief: 'Набор 9000 ft на автопилоте. Штурвальчик триммера непрерывно вращается, нос опускается.',
    setup: { cmdA: 'ENGAGED' }, lights: ['stabTrim'], aural: 'TRIM WHEEL CLACKING',
    display: { phase: 'CLIMB', ias: 270, alt: 9000, vs: 400, pitch: 3, n1: [90, 90], egt: [830, 832], fma: ['N1', 'LNAV', 'VNAV SPD'] },
    steps: [
      { ctl: 'column', to: 'HELD', say: 'Control column — держать крепко' },
      ap,
      at,
      { all: [{ ctl: 'stabMain', to: 'CUTOUT' }, { ctl: 'stabAp', to: 'CUTOUT' }], say: 'STAB TRIM CUTOUT — оба CUTOUT', before: 'Перекладка продолжается.', event: 'Штурвальчик всё ещё вращается.' },
      { ctl: 'trimWheel', to: 'HELD', say: 'Stabilizer trim wheel — схватить и держать', event: 'Штурвальчик остановлен.', lightsOff: ['stabTrim'] }
    ],
    after: 'Дальше по QRH: ручная балансировка штурвальчиком, посадка на ближайшем подходящем аэродроме.'
  },
  {
    id: 'm-cabin-alt', title: 'CABIN ALTITUDE WARNING', ru: 'Разгерметизация на FL370',
    brief: 'FL370. Прерывистая сирена, горит CABIN ALTITUDE, высота в кабине 11 000 ft и растёт.',
    setup: { cmdA: 'ENGAGED' }, lights: ['cabinAlt'], aural: 'CABIN ALTITUDE HORN',
    display: { phase: 'CRUISE', ias: 258, alt: 37000, vs: 0, pitch: 2, n1: [86, 86], egt: [790, 791], fma: ['SPD', 'LNAV', 'VNAV PTH'] },
    steps: [
      { ctl: 'mask', to: 'ON 100%', say: 'Oxygen masks — надеть, 100 %' },
      { ctl: 'interphone', to: 'ESTABLISHED', say: 'Crew communications — установить' },
      { ctl: 'pressMode', to: 'MAN', say: 'Pressurization mode — MAN' },
      { ctl: 'outflow', to: 'CLOSE', say: 'Outflow valve — держать CLOSE до полного закрытия', event: 'Высота в кабине продолжает расти: 15 000 ft.' },
      { ctl: 'belts', to: 'ON', say: 'Passenger signs — ON' },
      { ctl: 'paxOxy', to: 'ON', say: 'PASS OXYGEN — ON', event: 'Маски пассажиров выброшены. Дальше — Emergency Descent.' }
    ],
    after: 'Высоту в кабине не удержать: чек-лист Emergency Descent, снижение до 10 000 ft или MSA, что выше.'
  },
  {
    id: 'm-ua', title: 'AIRSPEED UNRELIABLE', ru: 'Недостоверная скорость, закрылки убраны',
    brief: 'Набор FL180, закрылки убраны. Скорость КВС растёт, у второго пилота падает, сигнал превышения скорости.',
    setup: { cmdA: 'ENGAGED' }, lights: ['masterCaution'], aural: 'OVERSPEED CLACKER',
    display: { phase: 'CLIMB', ias: 330, alt: 18000, vs: 3800, pitch: 12, n1: [92, 92], egt: [860, 862], fma: ['N1', 'LNAV', 'VNAV SPD'] },
    steps: [
      ap,
      at,
      { all: [{ ctl: 'fdL', to: 'OFF' }, { ctl: 'fdR', to: 'OFF' }], say: 'F/D switches — оба OFF' },
      { ctl: 'pitchThrust', to: '4° / 75% N1', say: 'Pitch / thrust (закрылки убраны) — 4° и 75 % N1', wrong: { 'pitchThrust:10° / 80% N1': '10° и 80 % N1 — для выпущенных закрылков. Здесь закрылки убраны.', 'pitchThrust:15° / TO/GA': 'Это не уход на второй круг. На эшелоне такой режим быстро выведет за пределы.' }, display: { pitch: 4, n1: [75, 75], vs: 500 } }
    ],
    after: 'Дальше по QRH: сравнить три указателя скорости и при необходимости лететь по таблицам.'
  },
  {
    id: 'm-aborted-start', title: 'ABORTED ENGINE START', ru: 'Горячий запуск правого двигателя', forbid: goodEngineControls(1),
    brief: 'Запуск правого двигателя на земле. EGT растёт слишком быстро и подходит к 725 °C.',
    setup: { engStart2: 'GRD', apuSw: 'ON', atArm: 'OFF', thr1: 'IDLE', thr2: 'IDLE' }, lights: [],
    display: { phase: 'GROUND', ias: 0, alt: 640, vs: 0, pitch: 0, n1: [21, 14], egt: [450, 715], fma: ['', '', ''] },
    steps: [
      { ctl: 'start2', to: 'CUTOFF', say: 'Start lever 2 — CUTOFF', event: 'Подача топлива прекращена, EGT падает.', display: { egt: [450, 520] } }
    ],
    after: 'Дальше по QRH: прокрутка стартером 60 секунд, затем ENGINE START switch — OFF.'
  }
];

export function drillById(id) {
  return DRILLS.find(d => d.id === id) || null;
}
