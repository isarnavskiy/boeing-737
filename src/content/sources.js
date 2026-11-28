// Where every figure comes from. Each card names one of these documents and a
// chapter, so a pilot can check it against the revision their operator uses.

export const SOURCES = {
  'FCOM-L': {
    title: 'FCOM, том 1, глава L · Limitations',
    doc: 'Boeing 737 Flight Crew Operations Manual (D6-27370-*)',
    note: 'Ограничения AFM и эксплуатационные ограничения. Значения, помеченные #, пилот обязан знать наизусть.'
  },
  'FCOM-NP': {
    title: 'FCOM, том 1, глава NP · Normal Procedures',
    doc: 'Boeing 737 FCOM',
    note: 'Нормальные процедуры, в том числе критерии решения о прерванном взлёте.'
  },
  'FCOM-SP': {
    title: 'FCOM, том 1, глава SP · Supplementary Procedures',
    doc: 'Boeing 737 FCOM',
    note: 'Дополнительные процедуры: обледенение, турбулентность, работа в холодную погоду.'
  },
  'FCOM-SYS': {
    title: 'FCOM, том 2 · Systems Description',
    doc: 'Boeing 737 FCOM',
    note: 'Описание систем: наддув, кислород, автоматическое торможение.'
  },
  'QRH-NNC': {
    title: 'QRH · Non-Normal Checklists',
    doc: 'Boeing 737 Quick Reference Handbook',
    note: 'Пункты в рамке выполняются по памяти (memory items). Состав зависит от ревизии QRH и модели (NG или MAX).'
  },
  'QRH-MAN': {
    title: 'QRH · Non-Normal Maneuvers',
    doc: 'Boeing 737 QRH, раздел MAN',
    note: 'Манёвры, которые выполняются по памяти: сваливание, сдвиг ветра, уход от земли, TCAS RA, выход из сложного положения.'
  },
  'FCTM': {
    title: 'FCTM · Flight Crew Training Manual',
    doc: 'Boeing 737 Flight Crew Training Manual',
    note: 'Техника пилотирования и критерии стабилизированного захода.'
  },
  'AC-120-71B': {
    title: 'FAA AC 120-71B · Standard Operating Procedures',
    doc: 'FAA Advisory Circular 120-71B',
    note: 'Рекомендации FAA по стабилизированному заходу и обязанностям PF/PM.'
  }
};

export function sourceTitle(id) {
  return SOURCES[id] ? SOURCES[id].title : id;
}
