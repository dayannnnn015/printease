/* PrintEase illustration library: flat outlined SVG art in the logo's style
   (dark outline, orange, ink teal, CMYK accents). No images are loaded from the internet. */
const ART = (() => {
  const O = '#F26A1B', T = '#0D4A5E', C = '#00A3E0', M = '#E6007E', Y = '#FFD200', K = '#1C2428', W = '#FFFFFF', G = '#C4CDD1', L = '#EEF3F4';
  const wrap = (body, vb = '0 0 200 130', cls = 'art') =>
    `<svg viewBox="${vb}" class="${cls}" aria-hidden="true" focusable="false"><g stroke="${K}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
  const sh = (cx, cy, rx) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="5" fill="${K}" opacity=".13" stroke="none"/>`;
  const ln = (x, y, w, n = 3, gap = 9, col = G) => Array.from({ length: n }, (_, i) =>
    `<path d="M${x} ${y + i * gap}h${i % 3 === 2 ? w * 0.65 : w}" stroke="${col}" stroke-width="4"/>`).join('');
  const r = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
  const c = (x, y, rad, fill, extra = '') => `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" ${extra}/>`;
  const p = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

  const product = {
    'doc-print': () => sh(100, 121, 56) + r(56, 26, 72, 92, W, 'transform="rotate(-8 92 72)"') + r(68, 18, 72, 92, W) +
      r(78, 28, 52, 16, O) + ln(78, 56, 52, 5, 9),
    photocopy: () => sh(100, 118, 64) + r(46, 52, 108, 58, L, 'rx="8"') + r(42, 40, 116, 16, T, 'rx="5"') +
      r(58, 62, 84, 7, C, 'stroke="none" opacity=".85"') + c(136, 92, 5, O) + c(122, 92, 5, Y) + r(140, 70, 46, 34, W) + ln(148, 80, 30, 2, 9),
    thesis: () => sh(100, 120, 60) + r(38, 98, 124, 16, O, 'rx="2"') + r(64, 16, 74, 84, T, 'rx="3"') + r(56, 20, 10, 80, '#0A3C4D') +
      r(138, 20, 6, 76, W) + r(78, 34, 46, 6, Y, 'stroke="none"') + r(84, 46, 34, 4, Y, 'stroke="none"') + c(101, 76, 11, 'none', `stroke="${Y}"`),
    booklet: () => sh(100, 120, 60) + p('M100 30L46 20v84l54 10z', W) + p('M100 30l54-10v84l-54 10z', W) +
      r(56, 34, 34, 26, O, 'transform="skewY(-10) translate(0 10)"') + ln(110, 42, 34, 5, 10) + r(97, 52, 6, 8, K) + r(97, 82, 6, 8, K),
    certificates: () => sh(100, 120, 62) + r(38, 20, 124, 88, '#FFF8E6') + r(46, 28, 108, 72, 'none', `stroke="${Y}" stroke-width="2"`) +
      r(70, 38, 60, 7, K, 'stroke="none"') + ln(62, 56, 76, 3, 9) + p('M128 98l-5 22 9-6 7 6-3-22z', M) + c(134, 92, 13, O) + c(134, 92, 6, Y),
    tarpaulin: () => sh(100, 122, 74) + r(26, 14, 7, 108, G) + r(167, 14, 7, 108, G) + r(33, 22, 134, 66, O) + c(140, 46, 11, Y) +
      r(46, 34, 72, 13, W, 'stroke="none"') + r(46, 54, 100, 6, W, 'stroke="none" opacity=".8"') + r(46, 66, 80, 6, W, 'stroke="none" opacity=".8"') +
      [[39, 28], [161, 28], [39, 82], [161, 82]].map(([x, y]) => c(x, y, 3, W)).join(''),
    poster: () => sh(100, 122, 46) + r(62, 12, 76, 104, W) + r(70, 20, 60, 54, T) + c(116, 34, 8, Y) + p('M70 74l20-26 14 16 8-8 18 18z', C) +
      r(70, 82, 44, 8, K, 'stroke="none"') + ln(70, 98, 60, 2, 9) + c(100, 12, 4, M),
    backdrop: () => sh(100, 122, 78) + p('M30 104l-10 18M170 104l10 18', 'none') + r(26, 14, 148, 90, T) +
      c(56, 40, 12, O) + c(146, 34, 9, Y) + c(152, 82, 13, M) + c(44, 84, 8, C) + r(72, 42, 56, 14, W, 'stroke="none"') + r(80, 62, 40, 7, W, 'stroke="none" opacity=".8"'),
    signage: () => sh(100, 122, 64) + r(54, 112, 56, 8, K, 'rx="3"') + r(60, 14, 44, 98, W) + r(56, 10, 52, 6, K, 'rx="2"') +
      r(60, 14, 44, 40, O) + c(82, 34, 9, Y) + ln(66, 64, 32, 4, 10) + r(122, 60, 54, 56, Y, 'transform="rotate(7 149 88)"') + r(132, 72, 34, 10, K, 'stroke="none" transform="rotate(7 149 88)"'),
    'business-cards': () => sh(100, 120, 62) + r(52, 48, 96, 56, K, 'rx="5" transform="rotate(-14 100 76)"') + r(52, 44, 96, 56, O, 'rx="5" transform="rotate(-5 100 72)"') +
      r(54, 40, 96, 56, W, 'rx="5" transform="rotate(5 102 68)"') +
      `<g transform="rotate(5 102 68)">${r(64, 50, 6, 36, O, 'stroke="none"')}${r(78, 52, 40, 8, K, 'stroke="none"')}${ln(78, 70, 50, 2, 8)}${r(122, 74, 18, 14, T, 'stroke="none"')}</g>`,
    flyers: () => sh(100, 121, 60) + r(44, 26, 70, 92, W, 'transform="rotate(-10 79 72)"') + r(90, 20, 70, 94, W, 'transform="rotate(6 125 67)"') +
      `<g transform="rotate(6 125 67)">${r(98, 28, 54, 38, M, 'stroke="none"')}${c(140, 38, 7, Y, 'stroke="none"')}${r(98, 74, 40, 8, K, 'stroke="none"')}${ln(98, 90, 54, 2, 9)}</g>` +
      `<g transform="rotate(-10 79 72)">${r(52, 34, 54, 30, C, 'stroke="none"')}${ln(52, 76, 54, 3, 9)}</g>`,
    brochures: () => sh(100, 120, 64) + p('M38 30l40-10v92l-40-10z', W) + p('M78 20l44 10v82l-44-10z', L) + p('M122 30l40-10v92l-40-10z', W) +
      r(44, 36, 28, 22, O, 'stroke="none"') + ln(44, 70, 28, 3, 9) + ln(86, 40, 28, 5, 10) + c(142, 50, 12, T) + ln(130, 76, 26, 2, 9),
    menus: () => sh(100, 120, 60) + p('M54 112l30-88h70l-30 88z', W) + p('M124 112l30-88 16 80z', L) +
      r(86, 34, 44, 9, K, 'stroke="none" transform="skewX(-19) translate(18 0)"') +
      `<g transform="skewX(-19) translate(30 0)">${c(86, 64, 11, O)}${ln(102, 58, 32, 2, 10)}${c(86, 92, 11, Y)}${ln(102, 86, 32, 2, 10)}</g>`,
    catalogs: () => sh(100, 121, 50) + r(58, 18, 88, 100, W, 'transform="rotate(4 102 68)"') + r(54, 14, 88, 100, W) + r(64, 24, 52, 9, K, 'stroke="none"') +
      r(64, 42, 30, 26, O) + r(102, 42, 30, 26, C) + r(64, 76, 30, 26, Y) + r(102, 76, 30, 26, M),
    stationery: () => sh(104, 121, 70) + r(36, 12, 74, 102, W) + r(36, 12, 74, 10, O, 'stroke="none"') + r(44, 30, 28, 6, K, 'stroke="none"') + ln(44, 48, 56, 5, 10) +
      r(94, 58, 92, 56, '#F7F2E8') + p('M94 58l46 32 46-32', 'none') + r(104, 96, 30, 6, T, 'stroke="none"'),
    stickers: () => sh(100, 122, 54) + r(52, 12, 96, 106, W, 'rx="4"') + c(78, 40, 15, M) + p('M122 25l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', Y) +
      r(64, 66, 30, 24, O, 'rx="7"') + c(122, 80, 14, C) + c(160, 108, 15, W) + c(160, 108, 11, O) + p('M154 108l5 5 8-9', 'none', `stroke="${W}" stroke-width="3"`),
    labels: () => sh(100, 122, 44) + r(64, 36, 72, 82, '#D7EEF5', 'rx="16"') + r(66, 92, 68, 24, M, 'stroke="none" opacity=".55" rx="10"') + r(68, 22, 64, 18, K, 'rx="5"') +
      r(64, 56, 72, 36, W) + c(84, 74, 10, O) + ln(100, 68, 26, 2, 10),
    invitations: () => sh(100, 121, 62) + p('M34 60l52-34 52 34z', '#F8D2E5') + r(48, 28, 76, 64, W) + p('M86 44c-6-8-18-2-12 8l12 10 12-10c6-10-6-16-12-8z', M) +
      ln(60, 70, 52, 2, 9, Y) + r(34, 60, 104, 58, '#FDE7F2') + p('M34 60l52 32 52-32', 'none') + r(134, 34, 50, 66, W, 'transform="rotate(10 159 67)"') +
      `<g transform="rotate(10 159 67)">${ln(142, 50, 34, 4, 10, Y)}</g>`,
    packaging: () => sh(100, 122, 68) + p('M40 64l40-16 40 16-40 16z', '#FF9A5C') + p('M40 64v42l40 16V80z', O) + p('M80 80v42l40-16V64z', '#D9530A') +
      c(60, 92, 8, W, 'stroke="none"') + p('M126 106c0-24 10-40 30-40s30 16 30 40c-10 6-50 6-60 0z', T) + p('M134 74c10 8 34 8 44 0', 'none', `stroke="${Y}"`),
    personalized: () => sh(100, 121, 66) + r(34, 26, 60, 72, W, 'transform="rotate(-8 64 62)"') + r(40, 32, 48, 44, C, 'transform="rotate(-8 64 62)"') +
      r(82, 22, 60, 72, W, 'transform="rotate(5 112 58)"') + `<g transform="rotate(5 112 58)">${r(88, 28, 48, 44, '#9AD7EA')}${c(124, 40, 6, Y, 'stroke="none"')}${p('M88 72l16-20 10 12 8-6 14 14z', T, 'stroke="none"')}</g>` +
      r(132, 70, 50, 34, W, 'rx="5"') + r(132, 70, 50, 10, O, 'stroke="none"') + r(140, 88, 34, 6, K, 'stroke="none"') + p('M157 70V50', 'none', `stroke="${M}"`)
  };

  /* Large category pictures reuse the strongest product scene */
  const categoryPick = { documents: 'thesis', large: 'tarpaulin', business: 'business-cards', custom: 'stickers' };

  /* Ordering steps (64 x 64) */
  const s = (b) => wrap(b, '0 0 64 64', 'art step-art');
  const steps = [
    s(r(6, 12, 52, 34, W, 'rx="4"') + r(2, 46, 60, 6, G, 'rx="3"') + r(12, 18, 12, 10, O) + r(26, 18, 12, 10, C) + r(40, 18, 12, 10, Y) + r(12, 32, 12, 8, M) + r(26, 32, 12, 8, T)),
    s(p('M10 18h44M10 32h44M10 46h44', 'none', `stroke="${G}" stroke-width="4"`) + c(22, 18, 6, O) + c(42, 32, 6, C) + c(30, 46, 6, M)),
    s(p('M16 8h22l10 10v38H16z', W) + p('M38 8v10h10', 'none') + p('M32 46V26M24 34l8-8 8 8', 'none', `stroke="${O}" stroke-width="3.5"`)),
    s(p('M14 6h36v52l-6-4-6 4-6-4-6 4-6-4-6 4z', W) + `<text x="32" y="34" text-anchor="middle" font-family="Poppins, Arial" font-weight="700" font-size="18" fill="${O}" stroke="none">₱</text>` + ln(22, 42, 20, 1, 0)),
    s(r(18, 4, 28, 56, K, 'rx="6"') + r(22, 10, 20, 40, W, 'rx="2"') + c(32, 30, 8, '#5BD08F') + p('M28 30l3 3 5-6', 'none', `stroke="${W}" stroke-width="2.5"`)),
    s(r(14, 8, 36, 20, W) + r(6, 26, 52, 22, O, 'rx="5"') + r(18, 40, 28, 18, W) + ln(23, 46, 18, 2, 6) + c(14, 33, 2, K)),
    s(p('M8 26l24-12 24 12v26L32 62 8 52z', '#F7C89F') + p('M8 26l24 12 24-12M32 38v24', 'none') + c(48, 16, 10, '#5BD08F') + p('M43 16l4 4 7-7', 'none', `stroke="${W}" stroke-width="2.5"`))
  ];

  /* Audiences (64 x 64) */
  const who = [
    s(p('M4 24L32 12l28 12-28 12z', T) + p('M16 30v14c8 8 24 8 32 0V30', W) + p('M56 26v16', 'none') + c(56, 44, 3, Y)),
    s(r(10, 26, 44, 32, W) + p('M6 26l6-14h40l6 14z', O) + p('M6 26c0 6 9 6 9 0 0 6 9 6 9 0 0 6 8 6 8 0 0 6 9 6 9 0 0 6 9 6 9 0 0 6 9 6 9 0', 'none') + r(18, 36, 12, 22, C) + r(36, 36, 12, 10, Y)),
    s(p('M6 24L32 8l26 16z', T) + r(10, 24, 44, 6, W) + r(14, 30, 6, 22, W) + r(29, 30, 6, 22, W) + r(44, 30, 6, 22, W) + r(8, 52, 48, 6, G)),
    s(c(22, 20, 12, M) + c(42, 16, 11, Y) + c(36, 34, 10, C) + p('M22 32l6 24M42 27l-8 29M36 44l-2 12', 'none'))
  ];

  /* Before and after comparison icons (48 x 48) */
  const mini = (b) => wrap(b, '0 0 48 48', 'art mini-art');
  const hassle = [
    mini(c(24, 10, 6, W) + p('M24 16v14l-8 12M24 30l8 12M14 24h20', 'none')),
    mini(r(6, 8, 36, 24, W, 'rx="8"') + p('M14 32l-4 8 12-8', W) + `<text x="24" y="26" text-anchor="middle" font-family="Poppins, Arial" font-weight="700" font-size="16" fill="${K}" stroke="none">?</text>`),
    mini(r(12, 4, 24, 40, K, 'rx="5"') + r(15, 9, 18, 26, W) + r(18, 14, 12, 4, C, 'stroke="none"') + r(18, 22, 9, 4, G, 'stroke="none"')),
    mini(c(24, 24, 18, W) + p('M24 12v12l8 6', 'none')),
    mini(r(6, 10, 36, 24, W, 'rx="8"') + p('M14 34l-4 8 12-8', W) + `<text x="24" y="27" text-anchor="middle" font-family="Poppins, Arial" font-weight="700" font-size="13" fill="${K}" stroke="none">...</text>`)
  ];
  const ease = [
    mini(r(4, 8, 40, 28, W, 'rx="4"') + r(10, 14, 12, 8, O) + r(26, 14, 12, 8, C) + r(10, 26, 28, 4, G, 'stroke="none"')),
    mini(p('M10 4h20l8 8v32H10z', W) + c(24, 28, 8, '#5BD08F') + p('M20 28l3 3 5-6', 'none', `stroke="${W}"`)),
    mini(p('M6 18l18-10 18 10v20L24 46 6 38z', '#F7C89F') + p('M6 18l18 10 18-10M24 28v18', 'none'))
  ];

  /* Service area (illustrative, not to scale) */
  const map = () => `<svg viewBox="0 0 320 210" class="map-art" role="img" aria-label="Illustrative map of the PrintEase service area: Baguio City with nearby Benguet municipalities">
    <path d="M40 60c20-40 90-50 140-40s110 0 120 40-10 80-40 110-100 40-150 30S20 150 18 110s8-30 22-50z" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.35)" stroke-width="2" stroke-dasharray="6 6"/>
    <g stroke="rgba(255,255,255,.25)" stroke-width="2" fill="none"><path d="M160 112L150 52M160 112L235 140M160 112L95 145M160 112L82 72M160 112L210 62"/></g>
    <circle cx="160" cy="112" r="34" fill="${O}" opacity=".22"/><circle cx="160" cy="112" r="18" fill="${O}"/>
    <path d="M160 101c-5 0-9 4-9 9 0 7 9 15 9 15s9-8 9-15c0-5-4-9-9-9z" fill="#fff"/><circle cx="160" cy="110" r="3.4" fill="${O}"/>
    ${[[150, 52, 'La Trinidad'], [235, 140, 'Itogon'], [95, 145, 'Tuba'], [82, 72, 'Sablan'], [210, 62, 'Tublay']].map(([x, y, n]) =>
      `<circle cx="${x}" cy="${y}" r="7" fill="#fff"/><circle cx="${x}" cy="${y}" r="3" fill="${T}"/><text x="${x}" y="${y - 13}" text-anchor="middle" font-family="Inter, Arial" font-size="12" font-weight="600" fill="#fff">${n}</text>`).join('')}
    <text x="160" y="160" text-anchor="middle" font-family="Poppins, Arial" font-size="14" font-weight="700" fill="#fff">Baguio City</text>
    <text x="160" y="176" text-anchor="middle" font-family="Inter, Arial" font-size="11" fill="rgba(255,255,255,.75)">PrintEase facility</text></svg>`;

  /* Storefront for the About page */
  const storefront = () => wrap(
    sh(200, 262, 180) + r(30, 70, 340, 190, W) + r(20, 40, 360, 36, T, 'rx="4"') +
    `<text x="200" y="66" text-anchor="middle" font-family="Poppins, Arial" font-size="22" font-weight="700" fill="#fff" stroke="none">Print<tspan fill="${O}">Ease</tspan></text>` +
    Array.from({ length: 9 }, (_, i) => p(`M${30 + i * 37.8} 76h37.8v22c0 10-37.8 10-37.8 0z`, i % 2 ? W : O)).join('') +
    r(50, 120, 130, 100, '#D7EEF5') + r(62, 132, 40, 54, W) + r(66, 136, 32, 22, M, 'stroke="none"') + r(112, 140, 56, 40, W) + r(116, 144, 48, 18, O, 'stroke="none"') +
    r(66, 194, 100, 10, G, 'stroke="none"') + r(200, 120, 70, 140, T) + c(258, 192, 4, Y) + r(286, 120, 66, 100, '#D7EEF5') +
    r(296, 134, 46, 46, W) + r(300, 138, 38, 14, C, 'stroke="none"') + ln(302, 160, 32, 2, 9) + r(10, 256, 380, 8, G, 'stroke="none"') +
    `<g transform="translate(206 148)">${r(10, 0, 40, 14, W)}${r(4, 14, 52, 24, O, 'rx="4"')}${r(14, 30, 32, 16, W)}</g>`,
    '0 0 400 270', 'art store-art');

  const mission = () => wrap(c(32, 32, 26, W) + c(32, 32, 17, O) + c(32, 32, 8, W) + c(32, 32, 3, K) + p('M32 32l24-24M50 6l6 2 2 6', 'none'), '0 0 64 64', 'art step-art');
  const vision = () => wrap(p('M4 32c8-14 18-20 28-20s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z', W) + c(32, 32, 11, T) + c(32, 32, 4, K) + c(36, 28, 2.5, W, 'stroke="none"'), '0 0 64 64', 'art step-art');

  /* Size preview: print area against a 5 ft 6 in person for scale */
  function sizePreview(wFt, hFt) {
    const w = Math.max(0.5, Number(wFt) || 0), h = Math.max(0.5, Number(hFt) || 0), person = 5.5;
    const maxW = Math.max(w + person * 0.5 + 1, 6), maxH = Math.max(h, person) + 0.6;
    const sc = Math.min(260 / maxW, 150 / maxH), base = 166;
    const bw = w * sc, bh = h * sc, bx = 20, by = base - bh, px = bx + bw + 18, ph = person * sc;
    const fig = `<g transform="translate(${px} ${base - ph}) scale(${ph / 100})" fill="#1C2428"><circle cx="15" cy="9" r="8"/><path d="M5 22h20l3 38h-6l-2 40h-5l-0-38h-0l-0 38h-5l-2-40H2z"/></g>`;
    return `<svg viewBox="0 0 300 186" class="size-art" role="img" aria-label="Print size ${w} by ${h} feet next to a 5.5 foot person">
      <path d="M8 ${base}h284" stroke="#C4CDD1" stroke-width="2"/>
      <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" fill="${O}" stroke="#1C2428" stroke-width="2"/>
      ${bw > 46 && bh > 22 ? `<text x="${bx + bw / 2}" y="${by + bh / 2 + 5}" text-anchor="middle" font-family="Poppins, Arial" font-weight="700" font-size="14" fill="#1C2428">${w} × ${h} ft</text>` : ''}
      ${fig}<text x="${px + ph * 0.15}" y="${base + 16}" text-anchor="middle" font-family="Inter, Arial" font-size="11" fill="#56656B">5.5 ft</text></svg>`;
  }

  /* Status donut for the dashboard */
  function donut(parts, label) {
    const total = parts.reduce((a, x) => a + x.v, 0) || 1, R = 54, CIRC = 2 * Math.PI * R;
    let off = 0;
    const arcs = parts.filter(x => x.v).map(x => {
      const len = x.v / total * CIRC, a = `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${x.c}" stroke-width="22" stroke-dasharray="${len} ${CIRC - len}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`;
      off += len; return a;
    }).join('');
    return `<svg viewBox="0 0 140 140" class="donut" role="img" aria-label="${label}">${arcs}
      <text x="70" y="68" text-anchor="middle" font-family="Poppins, Arial" font-weight="700" font-size="26" fill="currentColor">${total}</text>
      <text x="70" y="88" text-anchor="middle" font-family="Inter, Arial" font-size="12" fill="currentColor" opacity=".7">orders</text></svg>`;
  }

  return {
    product: id => wrap((product[id] || product['doc-print'])()),
    category: id => wrap(product[categoryPick[id]]()),
    steps, who, hassle, ease, map, storefront, mission, vision, sizePreview, donut
  };
})();
