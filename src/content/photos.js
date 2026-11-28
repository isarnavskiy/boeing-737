// Real 737 flight deck photographs and the zones marked on them.
// Coordinates are the centre and size of a zone, in percent of the full
// photograph, so they hold at any zoom. Each zone names the controls of the
// interactive cockpit (content/cockpit.js) that sit there: tapping the zone
// during a drill operates those controls. lights: annunciators that make the
// zone glow; lamps: where a single light sits inside the zone (x, y, w, h).

export const PHOTOS = {
  front: {
    label: 'Приборная доска',
    src: 'assets/photos/front.webp', width: 2304, height: 1725,
    alt: 'Приборная доска Boeing 737-800, вид с места между пилотами',
    caption: 'Boeing 737-85R VT-JBE',
    author: 'Kurush Pawar',
    link: 'https://commons.wikimedia.org/wiki/File:VT-JBE_(8050804061).jpg'
  },
  overhead: {
    label: 'Верхняя панель',
    src: 'assets/photos/overhead.webp', width: 2160, height: 1728,
    alt: 'Передняя часть верхней панели Boeing 737 NG',
    caption: 'Boeing 737 NG, Домодедово',
    author: 'Artem Katranzhi',
    link: 'https://commons.wikimedia.org/wiki/File:Domodedovo_IMG_2473_(8062172282).jpg'
  }
};

export const LICENSE = { name: 'CC BY-SA 2.0', link: 'https://creativecommons.org/licenses/by-sa/2.0/' };

const z = (id, photo, x, y, w, h, code, title, text, controls = [], extra = {}) =>
  ({ id, photo, x, y, w, h, code, title, text, controls, ...extra });

export const SPOTS = [
  // Front panel: glareshield
  z('glareL', 'front', 19.1, 36.6, 4.6, 3.2, 'FIRE WARN · MASTER CAUTION', 'Табло на козырьке КВС',
    'Красное FIRE WARN загорается со звонком при любом пожаре или перегреве. Жёлтое MASTER CAUTION — вместе с табло системы на повторителе. Нажатие гасит табло и звонок, но ничего не выключает.',
    ['fireWarnL', 'cautionL'], { lights: ['fireWarn', 'masterCaution'], lamps: { fireWarn: [18.2, 36.6, 1.6, 2.2], masterCaution: [20, 36.6, 1.6, 2.2] } }),
  z('mcp', 'front', 48.5, 35.9, 41, 6, 'MCP', 'Панель управления режимами',
    'Слева направо: F/D КВС, A/T ARM, скорость, курс, высота, кнопки автопилота CMD A и CMD B, F/D второго пилота. Что на самом деле включено, проверяют по строке FMA на PFD.',
    ['atArm', 'fdL', 'cmdA', 'fdR']),
  z('glareR', 'front', 78.7, 36.6, 4.6, 3.2, 'MASTER CAUTION · FIRE WARN', 'Табло на козырьке второго пилота',
    'Те же табло у второго пилота, в зеркальном порядке.', ['cautionR', 'fireWarnR'], { lights: ['fireWarn', 'masterCaution'], lamps: { masterCaution: [77.9, 36.6, 1.6, 2.2], fireWarn: [79.6, 36.6, 1.6, 2.2] } }),

  // Front panel: captain's side and displays
  z('yoke', 'front', 11, 60, 13, 17, 'CONTROL COLUMN', 'Штурвал КВС',
    'На внешнем роге штурвала — кнопка отключения автопилота, под большим пальцем — переключатель электротриммера. При перекладке стабилизатора штурвал держат крепко: руль высоты парирует стабилизатор.',
    ['column', 'apDisc']),
  z('pfd', 'front', 22.6, 52.6, 9, 11, 'PFD', 'Основной пилотажный дисплей',
    'Авиагоризонт, лента скорости слева, высоты и вертикальной скорости справа, строка режимов FMA сверху. По нему устанавливают тангаж в memory items.',
    ['pitchThrust']),
  z('nd', 'front', 33.6, 53, 9.5, 11, 'ND', 'Навигационный дисплей',
    'Маршрут, курс, ветер, метеорадар и цели TCAS. Масштаб и режим выбирают на пульте EFIS над ним.'),
  z('isfd', 'front', 41.8, 51, 4.6, 5.6, 'ISFD', 'Резервный пилотажный прибор',
    'Резервные авиагоризонт, скорость и высота от своих датчиков. Третий независимый указатель при недостоверной скорости. Под ним — RMI.'),
  z('eicas', 'front', 49.8, 53, 9.5, 11, 'UPPER DU', 'Индикация двигателей',
    'N1 и EGT обоих двигателей, табло отказов. Здесь видно, какой двигатель горит, перегрет или вышел за пределы: сначала сверяют, потом трогают РУД.',
    [], { lights: ['engFail'] }),
  z('gear', 'front', 56.8, 49, 2.6, 10, 'GEAR', 'Рычаг шасси',
    'UP, OFF, DN. Над рычагом — зелёные и красные табло положения шасси.'),

  // Front panel: pedestal
  z('spdbrk', 'front', 43.6, 68, 2.6, 6, 'SPEED BRAKE', 'Рычаг интерцепторов',
    'ARMED — автоматический выпуск на пробеге. При прерванном взлёте и выводе из сдвига ветра положение интерцепторов — отдельный пункт.'),
  z('thrust', 'front', 48.8, 78, 9.5, 5.4, 'THRUST LEVERS', 'РУД',
    'Левый РУД — двигатель 1, правый — двигатель 2. Кнопки A/T DISENGAGE на внешних торцах рукояток отключают автомат тяги, TO/GA — под ними.',
    ['thr1', 'thr2', 'atDisc']),
  z('flap', 'front', 54.8, 68.4, 2.6, 5.4, 'FLAP', 'Рычаг закрылков', 'Положения UP, 1, 2, 5, 10, 15, 25, 30, 40 по шкале рядом с рычагом.'),
  z('trim', 'front', 40.3, 82, 2.8, 13, 'STAB TRIM WHEEL', 'Штурвальчик триммера',
    'Вращается вместе со стабилизатором. При самопроизвольной перекладке его останавливают рукой и дальше триммируют вручную.',
    ['trimWheel']),
  z('park', 'front', 44.8, 87.6, 3.6, 3.6, 'PARKING BRAKE', 'Стояночный тормоз', 'Ручка PULL и красное табло стояночного тормоза.'),
  z('start', 'front', 48.4, 91.6, 4.4, 6, 'START LEVERS', 'Стоп-краны',
    'Под РУД, у надписей IDLE и CUTOFF. Левый — двигатель 1, правый — двигатель 2. CUTOFF перекрывает топливо и выключает двигатель.',
    ['start1', 'start2']),
  z('stab', 'front', 53.3, 91.6, 5.2, 5, 'STAB TRIM', 'Отключение электротриммера',
    'Два переключателя под крышками: MAIN ELECT и AUTO PILOT. CUTOUT обесточивает электротриммирование стабилизатора.',
    ['stabMain', 'stabAp']),
  z('fire', 'front', 48.5, 97.9, 14, 4.2, 'FIRE', 'Ручки пожара 1 · APU · 2',
    'Красные T-образные ручки: двигатель 1, APU, двигатель 2. Над ними табло ENG OVERHEAT. Ручку сначала вытягивают, потом поворачивают до упора — разряжается баллон.',
    ['fire1', 'fireApu', 'fire2'], { lights: ['fire1', 'fireApu', 'fire2', 'engOvht1', 'engOvht2'], lamps: { fire1: [43.6, 97.6, 3.6, 5], fireApu: [48.4, 97.6, 3.6, 5], fire2: [53.3, 97.6, 3.6, 5] } }),

  // Overhead panel
  z('fltctl', 'overhead', 10.5, 23, 20, 24, 'FLT CONTROL', 'Управление полётом',
    'Питание рулей от гидросистем A и B, резервная гидросистема, выпуск закрылков от электропривода (ALTERNATE FLAPS), демпфер рыскания.'),
  z('elec', 'overhead', 33, 38, 18, 26, 'ELEC', 'Электросистема',
    'Указатели тока и напряжения, переключатели аккумулятора, генераторов и наземного питания.'),
  z('fuel', 'overhead', 24, 80, 15, 14, 'FUEL', 'Топливная система',
    'Кран кольцевания и подкачивающие насосы баков. Табло LOW PRESSURE горят у выключенных насосов.'),
  z('hyd', 'overhead', 60.5, 59, 16, 6, 'HYD PUMPS', 'Гидронасосы', 'Насосы систем A и B: два с приводом от двигателей и два электрических.'),
  z('heat', 'overhead', 63, 26, 18, 14, 'WINDOW · PROBE HEAT', 'Обогрев стёкол и датчиков', 'Обогрев лобовых и боковых стёкол, датчиков полного давления и температуры.'),
  z('air', 'overhead', 78, 62, 15, 20, 'AIR COND · BLEED', 'Кондиционирование и отбор воздуха',
    'Отбор от двигателей и APU, кондиционеры (PACK), изолирующий клапан, давление в магистралях.'),
  z('belts', 'overhead', 48.5, 70.5, 7, 6, 'PASS SIGNS', 'Табло для пассажиров',
    'Переключатели NO SMOKING и FASTEN BELTS: OFF, AUTO, ON.', ['belts']),
  z('cabalt', 'overhead', 56, 80, 8, 15, 'CABIN ALT', 'Высота и перепад давления в кабине',
    'Сверху — высотомер кабины и перепад давления, снизу — вариометр кабины. Рост высоты в кабине — первый признак разгерметизации.'),
  z('press', 'overhead', 74.5, 78, 16, 13, 'PRESSURIZATION', 'Наддув кабины',
    'FLT ALT и LAND ALT, переключатель режима AUTO / ALTN / MAN, переключатель выпускного клапана и его указатель.',
    ['pressMode', 'outflow'], { lights: ['cabinAlt'] }),
  z('apu', 'overhead', 42.2, 89, 3.6, 6, 'APU', 'Переключатель APU', 'OFF, ON, START. Выше — указатель EGT APU.', ['apuSw']),
  z('engstart1', 'overhead', 46.8, 89.2, 4, 6, 'ENGINE START 1', 'Запуск двигателя 1', 'GRD, OFF, CONT, FLT.', ['engStart1']),
  z('engstart2', 'overhead', 57.2, 89.2, 4, 6, 'ENGINE START 2', 'Запуск двигателя 2', 'GRD, OFF, CONT, FLT.', ['engStart2'])
];

// Controls that are not in either photograph: where to find them.
export const OFF_FRAME = [
  { id: 'oxygen', code: 'OXYGEN MASK', title: 'Кислородная маска и связь', controls: ['mask', 'interphone'],
    text: 'Маска быстрого надевания — в ящике сбоку от кресла КВС, микрофон маски выбирают на пульте связи. Оба вне кадра.' },
  { id: 'paxoxy', code: 'PASS OXY', title: 'Кислород пассажирам', controls: ['paxOxy'],
    text: 'Переключатель под крышкой на задней части верхней панели, за кадром этой фотографии.' }
];

export function spotById(id) {
  return SPOTS.find(s => s.id === id) || OFF_FRAME.find(s => s.id === id) || null;
}

/** The zone where a control sits, on a photo or off frame. */
export function spotOf(ctl) {
  return SPOTS.find(s => s.controls.includes(ctl)) || OFF_FRAME.find(s => s.controls.includes(ctl)) || null;
}
