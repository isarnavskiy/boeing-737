// A simplified 737 primary flight display and engine strip, drawn as SVG
// from a small state object. Not a simulator: just enough instrument
// picture to make each scenario decision feel like it happens in the seat.

const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');

export function pfdSvg(d) {
  const ias = d.ias || 0;
  const alt = d.alt || 0;
  const pitch = d.pitch || 0;
  const bank = d.bank || 0;
  const vs = d.vs || 0;
  const cx = 200, cy = 150;
  const PX_DEG = 4.2;

  // Attitude: ladder every 2.5°, labelled at 10° steps.
  let ladder = '';
  for (let p = -30; p <= 30; p += 2.5) {
    if (p === 0) continue;
    const y = cy - p * PX_DEG;
    const major = p % 10 === 0;
    const minor5 = p % 5 === 0;
    const w = major ? 46 : minor5 ? 26 : 12;
    ladder += `<line x1="${cx - w / 2}" y1="${y}" x2="${cx + w / 2}" y2="${y}" stroke="#fff" stroke-width="1.4"/>`;
    if (major) {
      ladder += `<text x="${cx - w / 2 - 6}" y="${y + 4}" class="pfd-lad" text-anchor="end">${Math.abs(p)}</text>`;
      ladder += `<text x="${cx + w / 2 + 6}" y="${y + 4}" class="pfd-lad">${Math.abs(p)}</text>`;
    }
  }

  // Speed tape: 2.6 px per knot, labels every 20 kt.
  const SPX = 2.6;
  let speed = '';
  const s0 = Math.floor((ias - 45) / 10) * 10;
  for (let v = Math.max(0, s0); v <= ias + 45; v += 10) {
    const y = cy - (v - ias) * SPX;
    speed += `<line x1="84" y1="${y}" x2="94" y2="${y}" stroke="#fff" stroke-width="1.4"/>`;
    if (v % 20 === 0) speed += `<text x="78" y="${y + 5}" class="pfd-tape" text-anchor="end">${v}</text>`;
  }
  let bugMarks = '';
  const bugs = d.bugs || {};
  const bugLabels = { v1: 'V1', vr: 'R', v2: 'V2', vref: 'REF' };
  for (const [key, label] of Object.entries(bugLabels)) {
    const v = bugs[key];
    if (v == null || Math.abs(v - ias) > 44) continue;
    const y = cy - (v - ias) * SPX;
    bugMarks += `<line x1="104" y1="${y}" x2="112" y2="${y}" stroke="var(--pfd-green)" stroke-width="2"/>`;
    bugMarks += `<text x="113" y="${y + 4}" class="pfd-bug">${label}</text>`;
  }
  // Overspeed band above 340 kt.
  if (ias + 45 > 340) {
    const yTop = cy - (ias + 45 - ias) * SPX;
    const yV = cy - (340 - ias) * SPX;
    speed += `<rect x="94" y="${yTop}" width="6" height="${Math.max(0, yV - yTop)}" fill="url(#barber)"/>`;
  }

  // Altitude tape: 0.26 px per foot, labels every 200 ft.
  const APX = 0.26;
  let altTape = '';
  const a0 = Math.floor((alt - 500) / 100) * 100;
  for (let a = a0; a <= alt + 500; a += 100) {
    const y = cy - (a - alt) * APX;
    altTape += `<line x1="306" y1="${y}" x2="316" y2="${y}" stroke="#fff" stroke-width="1.4"/>`;
    if (a % 200 === 0) altTape += `<text x="320" y="${y + 5}" class="pfd-tape">${fmt(a)}</text>`;
  }

  // Vertical speed: non-linear scale like the real VSI (0, 1, 2, 6 thousand fpm).
  const vsY = v => {
    const a = Math.abs(v);
    const off = a <= 1000 ? a / 1000 * 40 : a <= 2000 ? 40 + (a - 1000) / 1000 * 22 : 62 + Math.min(a - 2000, 4000) / 4000 * 22;
    return cy - Math.sign(v) * off;
  };
  let vsi = '';
  for (const v of [-6000, -2000, -1000, -500, 0, 500, 1000, 2000, 6000]) {
    const y = vsY(v);
    vsi += `<line x1="382" y1="${y}" x2="${v % 1000 === 0 ? 390 : 386}" y2="${y}" stroke="#fff" stroke-width="1.2"/>`;
  }
  vsi += `<line x1="398" y1="${cy}" x2="382" y2="${vsY(vs)}" stroke="#fff" stroke-width="2.4"/>`;
  const vsLabel = Math.abs(vs) >= 400 ? `<text x="404" y="${vs > 0 ? 34 : 282}" class="pfd-small" text-anchor="end">${vs > 0 ? '+' : '−'}${fmt(Math.abs(vs))}</text>` : '';

  const fma = (d.fma || ['', '', '']).map((t, i) => `
    <rect x="${118 + i * 56}" y="6" width="54" height="22" fill="none" stroke="#3a4250" stroke-width="1"/>
    <text x="${145 + i * 56}" y="22" class="pfd-fma" text-anchor="middle">${t || ''}</text>`).join('');

  const red = (d.ann || []).filter(a => a.lvl === 'warning' && /WINDSHEAR|PULL UP|STALL/.test(a.t));
  const redText = red.length ? `<text x="${cx}" y="${cy + 66}" class="pfd-red" text-anchor="middle">${red[0].t}</text>` : '';
  const ra = d.radioAlt != null ? `<text x="${cx}" y="${cy + 92}" class="pfd-ra" text-anchor="middle">${fmt(d.radioAlt)}</text>` : '';

  return `
<svg class="pfd" viewBox="0 0 410 300" role="img" aria-label="Пилотажный дисплей: скорость ${Math.round(ias)} узлов, высота ${fmt(alt)} футов, вертикальная ${fmt(vs)} футов в минуту, тангаж ${pitch} градусов">
  <defs>
    <clipPath id="adi-clip"><rect x="122" y="52" width="156" height="196" rx="16"/></clipPath>
    <clipPath id="spd-clip"><rect x="30" y="40" width="74" height="220"/></clipPath>
    <clipPath id="alt-clip"><rect x="300" y="40" width="80" height="220"/></clipPath>
    <pattern id="barber" width="6" height="12" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#e5322d"/><rect y="6" width="6" height="6" fill="#111"/></pattern>
  </defs>
  <rect width="410" height="300" fill="#05070a"/>
  ${fma}
  <g clip-path="url(#adi-clip)">
    <g transform="rotate(${-bank} ${cx} ${cy}) translate(0 ${pitch * PX_DEG})">
      <rect x="-200" y="-600" width="800" height="${600 + cy}" fill="var(--pfd-sky)"/>
      <rect x="-200" y="${cy}" width="800" height="700" fill="var(--pfd-ground)"/>
      <line x1="-200" y1="${cy}" x2="600" y2="${cy}" stroke="#fff" stroke-width="2"/>
      ${ladder}
    </g>
  </g>
  <rect x="122" y="52" width="156" height="196" rx="16" fill="none" stroke="#2a3140" stroke-width="2"/>
  <path d="M ${cx - 70} ${cy} h 34 v 8 h -8 v -2 h -26 z M ${cx + 70} ${cy} h -34 v 8 h 8 v -2 h 26 z" fill="#000" stroke="#fff" stroke-width="2"/>
  <rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="#000" stroke="#fff" stroke-width="2"/>
  <path d="M ${cx} 58 l -7 11 h 14 z" fill="#fff"/>
  ${redText}${ra}
  <g clip-path="url(#spd-clip)"><rect x="30" y="40" width="74" height="220" fill="#343a44"/>${speed}</g>${bugMarks}
  <path d="M 30 ${cy - 16} h 52 l 10 16 l -10 16 h -52 z" fill="#000" stroke="#fff" stroke-width="2"/>
  <text x="76" y="${cy + 8}" class="pfd-box" text-anchor="end">${Math.round(ias)}</text>
  <g clip-path="url(#alt-clip)"><rect x="300" y="40" width="80" height="220" fill="#343a44"/>${altTape}</g>
  <path d="M 380 ${cy - 16} h -64 l -10 16 l 10 16 h 64 z" fill="#000" stroke="#fff" stroke-width="2"/>
  <text x="376" y="${cy + 8}" class="pfd-box" text-anchor="end">${fmt(alt)}</text>
  ${vsi}${vsLabel}
  <text x="70" y="282" class="pfd-small" text-anchor="middle">IAS</text>
  <text x="340" y="282" class="pfd-small" text-anchor="middle">ALT</text>
</svg>`;
}

function gauge(x, value, max, red, label, digits) {
  const r = 26, cy = 40;
  const startA = Math.PI * 0.95, sweep = Math.PI * 1.25;
  const frac = Math.max(0, Math.min(1, value / max));
  const ang = startA + sweep * frac;
  const px = (a, rr = r) => [x + Math.cos(a) * rr, cy + Math.sin(a) * rr];
  const [sx, sy] = px(startA);
  const [ex, ey] = px(ang);
  const large = sweep * frac > Math.PI ? 1 : 0;
  const redA = startA + sweep * (red / max);
  const [r1x, r1y] = px(redA, r - 6);
  const [r2x, r2y] = px(redA, r + 4);
  const over = value >= red;
  return `
    <circle cx="${x}" cy="${cy}" r="${r}" fill="none" stroke="#222a35" stroke-width="2"/>
    ${frac > 0.001 ? `<path d="M ${x} ${cy} L ${sx} ${sy} A ${r} ${r} 0 ${large} 1 ${ex} ${ey} Z" fill="${over ? 'var(--red)' : '#5d6672'}" opacity=".55"/>` : ''}
    <line x1="${x}" y1="${cy}" x2="${ex}" y2="${ey}" stroke="#fff" stroke-width="2"/>
    <line x1="${r1x}" y1="${r1y}" x2="${r2x}" y2="${r2y}" stroke="var(--red)" stroke-width="3"/>
    <rect x="${x - 4}" y="${cy - 30}" width="38" height="17" fill="#000" stroke="#aab" stroke-width="1"/>
    <text x="${x + 31}" y="${cy - 17}" class="eng-val ${over ? 'eng-over' : ''}" text-anchor="end">${digits}</text>
    <text x="${x}" y="${cy + 38}" class="eng-lbl" text-anchor="middle">${label}</text>`;
}

export function engineSvg(d) {
  const n1 = d.n1 || [0, 0];
  const egt = d.egt || [0, 0];
  return `
<svg class="eng" viewBox="0 0 410 92" role="img" aria-label="Двигатели: N1 ${n1[0]} и ${n1[1]} процентов, EGT ${egt[0]} и ${egt[1]} градусов">
  <rect width="410" height="92" fill="#05070a"/>
  ${gauge(52, n1[0], 110, 104, 'N1', n1[0].toFixed(1))}
  ${gauge(140, n1[1], 110, 104, 'N1', n1[1].toFixed(1))}
  ${gauge(252, egt[0], 1100, 950, 'EGT', Math.round(egt[0]))}
  ${gauge(340, egt[1], 1100, 950, 'EGT', Math.round(egt[1]))}
</svg>`;
}
