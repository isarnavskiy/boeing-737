// QRH memory items and non-normal maneuvers, paraphrased in Russian with the
// cockpit labels kept in English as they appear on the panels.
// Each step: control (what you touch) and action (what you do with it).
// distractors are plausible steps that do NOT belong to the item.
// after: what follows from the book, read-and-do, not from memory.
// Reference: 737 NG QRH. The set and wording differ between revisions and on the MAX.

const step = (id, control, action, cond) => ({ id, control, action, cond });

export const MEMORY = [
  {
    id: 'm-ua', deck: 'memory', title: 'AIRSPEED UNRELIABLE', ru: 'Недостоверная скорость',
    trigger: 'Тангаж и тяга не соответствуют скорости и высоте на приборах, шум потока или низкочастотная тряска.',
    steps: [
      step('ap', 'Autopilot', 'отключить', 'если включён'),
      step('at', 'Autothrottle', 'отключить', 'если включён'),
      step('fd', 'F/D switches', 'оба OFF'),
      step('pt-dn', 'Pitch / thrust, закрылки выпущены', '10° и 80 % N1'),
      step('pt-up', 'Pitch / thrust, закрылки убраны', '4° и 75 % N1')
    ],
    distractors: [
      step('x-ads', 'AIR DATA source select', 'ALTERNATE'),
      step('x-toga', 'Pitch / thrust', '15° и TO/GA')
    ],
    after: 'Дальше по QRH: сравнить скорости, найти исправный источник, при необходимости лететь по таблицам Flight With Unreliable Airspeed.',
    src: 'QRH-NNC', ref: 'NNC 10 · Airspeed Unreliable'
  },
  {
    id: 'm-aborted-start', deck: 'memory', title: 'ABORTED ENGINE START', ru: 'Прекращение запуска двигателя',
    trigger: 'Во время запуска на земле: нет роста EGT, быстрый рост EGT к пределу, нет роста N1, нет давления масла и другие признаки из QRH.',
    steps: [step('lever', 'Engine start lever (поражённый)', 'CUTOFF')],
    distractors: [
      step('x-sw', 'ENGINE START switch', 'OFF немедленно'),
      step('x-fire', 'Engine fire switch', 'вытянуть')
    ],
    after: 'Дальше по QRH: холодная прокрутка стартером в течение 60 секунд, затем ENGINE START switch OFF.',
    src: 'QRH-NNC', ref: 'NNC 7 · Aborted Engine Start'
  },
  {
    id: 'm-apu-fire', deck: 'memory', title: 'APU FIRE', ru: 'Пожар APU',
    trigger: 'Пожар в отсеке APU: табло APU fire switch, сигнал FIRE WARN.',
    steps: [
      step('sw', 'APU fire switch', 'подтвердить, вытянуть, повернуть до упора и держать 1 с'),
      step('apu', 'APU switch', 'OFF')
    ],
    distractors: [
      step('x-bleed', 'APU BLEED air switch', 'OFF'),
      step('x-eng', 'Engine fire switches', 'вытянуть оба')
    ],
    after: 'Дальше по QRH, в том числе действия на земле.',
    src: 'QRH-NNC', ref: 'NNC 8 · APU Fire'
  },
  {
    id: 'm-cabin-alt', deck: 'memory', title: 'CABIN ALTITUDE WARNING OR RAPID DEPRESSURIZATION', ru: 'Высота в кабине / быстрая разгерметизация',
    trigger: 'Прерывистая сирена и табло CABIN ALTITUDE в полёте, или быстрая разгерметизация.',
    steps: [
      step('mask', 'Oxygen masks and regulators', 'надеть, 100 %'),
      step('comm', 'Crew communications', 'установить'),
      step('mode', 'Pressurization mode selector', 'MAN'),
      step('ofv', 'Outflow VALVE switch', 'держать в CLOSE, пока клапан не закроется полностью'),
      step('signs', 'Passenger signs', 'ON', 'если высоту в кабине не удаётся удержать'),
      step('pax', 'PASS OXYGEN switch', 'ON', 'если высота в кабине выше или будет выше 14 000 ft')
    ],
    distractors: [
      step('x-thr', 'Thrust levers', 'малый газ, начать снижение'),
      step('x-pack', 'Pack switches', 'HIGH')
    ],
    after: 'Если высоту в кабине удержать нельзя: Emergency Descent — снижение до большей из 10 000 ft и минимальной безопасной высоты.',
    src: 'QRH-NNC', ref: 'NNC 2 · Cabin Altitude Warning or Rapid Depressurization'
  },
  {
    id: 'm-eng-fire', deck: 'memory', title: 'ENGINE FIRE OR ENGINE SEVERE DAMAGE OR SEPARATION', ru: 'Пожар, серьёзное повреждение или отделение двигателя',
    trigger: 'Сигнал пожара двигателя; сильная вибрация планера с ненормальными показаниями двигателя; отделение двигателя.',
    steps: [
      step('at', 'Autothrottle', 'отключить', 'если включён'),
      step('thr', 'Thrust lever (поражённый)', 'подтвердить, малый газ'),
      step('lever', 'Engine start lever (поражённый)', 'подтвердить, CUTOFF'),
      step('pull', 'Engine fire switch (поражённый)', 'подтвердить, вытянуть'),
      step('rot', 'Engine fire switch', 'повернуть до упора, держать 1 с', 'если горит fire switch или ENG OVERHEAT')
    ],
    distractors: [
      step('x-both', 'Thrust levers', 'оба на малый газ'),
      step('x-apu', 'APU', 'запустить немедленно')
    ],
    after: 'Дальше по QRH: если через 30 секунд табло всё ещё горит — повернуть переключатель до другого упора (второй баллон).',
    src: 'QRH-NNC', ref: 'NNC 8 · Engine Fire or Engine Severe Damage or Separation'
  },
  {
    id: 'm-eng-limit', deck: 'memory', title: 'ENGINE LIMIT OR SURGE OR STALL', ru: 'Превышение пределов, помпаж или срыв двигателя',
    trigger: 'Показания двигателя необычны, приближаются к пределу или превышают его; хлопки; нет реакции на РУД.',
    steps: [
      step('at', 'Autothrottle', 'отключить', 'если включён'),
      step('thr', 'Thrust lever (поражённый)', 'подтвердить, убирать, пока параметры не вернутся в пределы или РУД не встанет на малый газ')
    ],
    distractors: [
      step('x-cut', 'Engine start lever', 'CUTOFF сразу'),
      step('x-ign', 'ENGINE START switch', 'GRD')
    ],
    after: 'Дальше по QRH: если параметры не в пределах — выключение двигателя.',
    src: 'QRH-NNC', ref: 'NNC 7 · Engine Limit or Surge or Stall'
  },
  {
    id: 'm-eng-ovht', deck: 'memory', title: 'ENGINE OVERHEAT', ru: 'Перегрев двигателя',
    trigger: 'Табло ENG OVERHEAT.',
    steps: [
      step('at', 'Autothrottle', 'отключить', 'если включён'),
      step('thr', 'Thrust lever (поражённый)', 'подтвердить, малый газ')
    ],
    distractors: [
      step('x-pull', 'Engine fire switch', 'вытянуть сразу'),
      step('x-bleed', 'Engine BLEED air switch', 'OFF')
    ],
    after: 'Дальше по QRH: если ENG OVERHEAT продолжает гореть — чек-лист Engine Fire or Engine Severe Damage or Separation.',
    src: 'QRH-NNC', ref: 'NNC 8 · Engine Overheat'
  },
  {
    id: 'm-dual-eng', deck: 'memory', title: 'LOSS OF THRUST ON BOTH ENGINES', ru: 'Потеря тяги обоих двигателей',
    trigger: 'Оба двигателя одновременно теряют тягу: падение N1/N2, ENG FAIL на обоих.',
    steps: [
      step('sw', 'ENGINE START switches', 'оба FLT'),
      step('cut', 'Engine start levers', 'оба CUTOFF'),
      step('idle', 'Engine start levers', 'оба IDLE detent', 'когда EGT начнёт снижаться')
    ],
    distractors: [
      step('x-apu', 'APU', 'запустить до остальных действий'),
      step('x-thr', 'Thrust levers', 'TO/GA')
    ],
    after: 'Дальше: если EGT достигла 950 °C или не растёт 30 секунд — рычаг этого двигателя CUTOFF, затем снова IDLE. Запуск APU. В ряде ревизий этот шаг тоже входит в memory items.',
    src: 'QRH-NNC', ref: 'NNC 7 · Loss of Thrust on Both Engines'
  },
  {
    id: 'm-runaway', deck: 'memory', title: 'RUNAWAY STABILIZER', ru: 'Самопроизвольная перекладка стабилизатора',
    trigger: 'Непрерывное непредусмотренное движение триммера стабилизатора.',
    steps: [
      step('col', 'Control column', 'держать крепко'),
      step('ap', 'Autopilot', 'отключить, не включать снова', 'если включён'),
      step('at', 'Autothrottle', 'отключить, не включать снова', 'если включён'),
      step('cut', 'STAB TRIM CUTOUT switches', 'оба CUTOUT', 'если перекладка продолжается'),
      step('wheel', 'Stabilizer trim wheel', 'схватить и держать', 'если перекладка продолжается')
    ],
    distractors: [
      step('x-trim', 'Main electric trim', 'противодействовать короткими нажатиями до упора'),
      step('x-flaps', 'Flap lever', 'выпустить закрылки 1')
    ],
    after: 'Дальше по QRH: ручная балансировка штурвальчиком, посадка на ближайшем подходящем аэродроме.',
    src: 'QRH-NNC', ref: 'NNC 9 · Runaway Stabilizer',
    varies: 'На 737 MAX чек-лист отличается. Сверяйтесь с QRH своего борта.'
  }
];

export const MANEUVERS = [
  {
    id: 'v-stall', deck: 'maneuvers', title: 'APPROACH TO STALL OR STALL RECOVERY', ru: 'Выход из сваливания',
    trigger: 'Вибратор штурвала, тряска или другой признак приближения к сваливанию.',
    steps: [
      step('col', 'Control column', 'держать крепко'),
      step('apat', 'Autopilot и autothrottle', 'отключить'),
      step('pitch', 'Pitch', 'плавно от себя, пока не прекратятся тряска и вибратор (уменьшить угол атаки)'),
      step('trim', 'Stabilizer trim', 'на пикирование, если нужно'),
      step('roll', 'Roll', 'кратчайшим путём к нулевому крену, если нужно'),
      step('thr', 'Thrust', 'увеличить, если нужно'),
      step('sb', 'Speedbrakes', 'убрать'),
      step('cfg', 'Gear и flaps', 'не менять (исключение: на отрыве с убранными закрылками — закрылки 1)')
    ],
    distractors: [
      step('x-toga', 'Thrust levers', 'TO/GA до опускания носа'),
      step('x-flap', 'Flaps', 'убрать на одно положение')
    ],
    after: 'После выхода вернуть самолёт на заданную траекторию, не допуская повторного срабатывания вибратора.',
    src: 'QRH-MAN', ref: 'MAN · Approach to Stall or Stall Recovery'
  },
  {
    id: 'v-terrain', deck: 'maneuvers', title: 'TERRAIN AVOIDANCE', ru: 'Уход от земли (PULL UP)',
    trigger: 'PULL UP, TERRAIN AHEAD PULL UP, OBSTACLE PULL UP или другая угроза столкновения с землёй.',
    steps: [
      step('apat', 'Autopilot и autothrottle', 'отключить'),
      step('thr', 'Thrust', 'резко до максимальной'),
      step('pitch', 'Roll / pitch', 'одновременно крен в ноль и тангаж 20°'),
      step('sb', 'Speedbrakes', 'убрать'),
      step('more', 'Pitch', 'увеличивать до PLI или вибратора', 'если угроза сохраняется'),
      step('cfg', 'Gear и flaps', 'не менять, пока безопасное превышение не обеспечено')
    ],
    distractors: [
      step('x-gear', 'Gear', 'убрать немедленно'),
      step('x-turn', 'Heading', 'отвернуть по карте рельефа до набора')
    ],
    after: 'Набирать, пока сигнал не прекратится и радиовысота не начнёт устойчиво расти. Сообщить диспетчеру.',
    src: 'QRH-MAN', ref: 'MAN · Terrain Avoidance'
  },
  {
    id: 'v-windshear', deck: 'maneuvers', title: 'WINDSHEAR ESCAPE', ru: 'Выход из сдвига ветра',
    trigger: 'Сигнал WINDSHEAR или неконтролируемые отклонения скорости и траектории на малой высоте.',
    steps: [
      step('ap', 'Autopilot', 'отключить (при ручном пилотировании)'),
      step('toga', 'TO/GA switch', 'нажать'),
      step('thr', 'Thrust', 'резко до максимальной'),
      step('roll', 'Roll', 'крен в ноль'),
      step('pitch', 'Pitch', 'к начальному тангажу 15°, затем по директору или до PLI/вибратора'),
      step('sb', 'Speedbrakes', 'убрать'),
      step('cfg', 'Gear и flaps', 'не менять, пока сдвиг ветра не перестанет быть фактором')
    ],
    distractors: [
      step('x-f15', 'Flaps', '15, как при обычном уходе'),
      step('x-gear', 'Gear', 'убрать при положительной вертикальной')
    ],
    after: 'PM контролирует вертикальную скорость и высоту и называет тенденцию. После выхода из сдвига — обычный набор и смена конфигурации.',
    src: 'QRH-MAN', ref: 'MAN · Windshear Escape'
  },
  {
    id: 'v-tcas', deck: 'maneuvers', title: 'TRAFFIC AVOIDANCE (TCAS RA)', ru: 'Расхождение по TCAS RA',
    trigger: 'Решающее указание TCAS: CLIMB, DESCEND, ADJUST VERTICAL SPEED, MONITOR VERTICAL SPEED и другие.',
    steps: [
      step('ap', 'Autopilot', 'отключить'),
      step('at', 'Autothrottle', 'отключить'),
      step('pitch', 'Pitch и thrust', 'плавно выполнить указание: вывести вертикальную из красной зоны в зелёную'),
      step('lat', 'Lateral path', 'выдерживать по плану, не отворачивать по TCAS'),
      step('atc', 'ATC', 'доложить «TCAS RA», когда позволит загрузка'),
      step('coc', 'CLEAR OF CONFLICT', 'вернуться к разрешению диспетчера, включить автоматику')
    ],
    distractors: [
      step('x-turn', 'Heading', 'отвернуть от цели на ND'),
      step('x-atc', 'ATC instruction', 'выполнить, даже если она противоречит RA')
    ],
    after: 'Если указание противоречит команде диспетчера — выполняют RA. Вибратор штурвала, сдвиг ветра и PULL UP имеют приоритет над RA.',
    src: 'QRH-MAN', ref: 'MAN · Traffic Avoidance'
  },
  {
    id: 'v-rto', deck: 'maneuvers', title: 'REJECTED TAKEOFF (CAPTAIN)', ru: 'Прерванный взлёт, действия КВС',
    trigger: 'КВС решил прервать взлёт до V1.',
    steps: [
      step('thr', 'Thrust levers', 'малый газ'),
      step('at', 'Autothrottle', 'отключить'),
      step('brk', 'Brakes', 'максимальное ручное торможение или контроль автоторможения RTO'),
      step('sb', 'SPEED BRAKE lever', 'UP'),
      step('rev', 'Reverse thrust', 'насколько позволяют условия')
    ],
    distractors: [
      step('x-cut', 'Engine start levers', 'CUTOFF до торможения'),
      step('x-flap', 'Flap lever', 'UP')
    ],
    after: 'Тормозить, пока остановка на ВПП не станет очевидной. Затем оценка ситуации и при необходимости эвакуация.',
    src: 'FCOM-NP', ref: 'NP.21 · Rejected Takeoff / QRH MAN'
  },
  {
    id: 'v-upset-high', deck: 'maneuvers', title: 'UPSET RECOVERY · NOSE HIGH', ru: 'Выход из сложного положения: нос высоко',
    trigger: 'Большой тангаж на кабрирование, скорость падает.',
    steps: [
      step('apat', 'Autopilot и autothrottle', 'отключить'),
      step('pitch', 'Pitch', 'от себя, вплоть до полного, для вращения носа вниз'),
      step('trim', 'Stabilizer trim', 'на пикирование, если нужно'),
      step('thr', 'Thrust', 'уменьшить, если нужно'),
      step('roll', 'Roll', 'накренить до 60°, если нос не опускается'),
      step('rec', 'Recovery', 'у горизонта крен в ноль, проверить скорость, установить тягу')
    ],
    distractors: [
      step('x-toga', 'Thrust', 'TO/GA'),
      step('x-rud', 'Rudder', 'полностью в сторону крена')
    ],
    after: 'Избегайте резких движений рулём направления. Следите за перегрузкой при выводе.',
    src: 'FCTM', ref: 'Ch.7 · Upset Recovery'
  },
  {
    id: 'v-upset-low', deck: 'maneuvers', title: 'UPSET RECOVERY · NOSE LOW', ru: 'Выход из сложного положения: нос низко',
    trigger: 'Тангаж на пикирование, скорость быстро растёт, возможен большой крен.',
    steps: [
      step('apat', 'Autopilot и autothrottle', 'отключить'),
      step('stall', 'Stall', 'сначала выйти из сваливания, если оно есть'),
      step('roll', 'Roll', 'кратчайшим путём в ноль (при крене больше 90° — разгрузить и вращать)'),
      step('thr', 'Thrust и drag', 'уменьшить тягу, при необходимости интерцепторы'),
      step('pitch', 'Pitch', 'вывести в горизонт, не превышая перегрузку и не допуская сваливания')
    ],
    distractors: [
      step('x-pull', 'Pitch', 'тянуть на себя до вывода крена'),
      step('x-gear', 'Gear', 'выпустить для торможения')
    ],
    after: 'Сначала крен, потом тангаж: подъёмная сила должна быть направлена вверх, иначе вывод только закручивает спираль.',
    src: 'FCTM', ref: 'Ch.7 · Upset Recovery'
  }
];

export const SEQUENCES = [...MEMORY, ...MANEUVERS];
