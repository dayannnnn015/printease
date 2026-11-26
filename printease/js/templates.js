/* PrintEase design templates.
   6 layout styles x 6 color schemes, drawn as SVG for each print format.
   Customers pick a style, type their own text and see a live preview.
   The designer then finalizes the layout and sends a proof before printing. */
const TPL = (() => {
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const PAL = [
    { id: 'sunset', name: 'Sunset', bg: '#FFF4EC', ink: '#1C2428', a: '#F26A1B', b: '#FFD200', on: '#FFFFFF' },
    { id: 'ocean', name: 'Ocean', bg: '#EAF6FB', ink: '#0D2C3A', a: '#0D4A5E', b: '#00A3E0', on: '#FFFFFF' },
    { id: 'berry', name: 'Berry', bg: '#FFF0F7', ink: '#2A1424', a: '#D6006F', b: '#7A2B8F', on: '#FFFFFF' },
    { id: 'forest', name: 'Forest', bg: '#F0F6EF', ink: '#173322', a: '#2E7D4F', b: '#C7A24A', on: '#FFFFFF' },
    { id: 'mono', name: 'Mono', bg: '#FFFFFF', ink: '#111111', a: '#1C2428', b: '#9AA5AA', on: '#FFFFFF' },
    { id: 'royal', name: 'Royal', bg: '#14213D', ink: '#FFFFFF', a: '#FCA311', b: '#E5E5E5', on: '#14213D' }
  ];
  const STYLES = [
    { id: 'bold', name: 'Bold Block', mood: 'Eye-catching', pal: 'sunset' },
    { id: 'minimal', name: 'Clean Minimal', mood: 'Professional', pal: 'mono' },
    { id: 'elegant', name: 'Elegant Frame', mood: 'Formal', pal: 'royal' },
    { id: 'wave', name: 'Fresh Wave', mood: 'Friendly', pal: 'ocean' },
    { id: 'confetti', name: 'Playful Confetti', mood: 'Festive', pal: 'berry' },
    { id: 'split', name: 'Modern Split', mood: 'Modern', pal: 'forest' }
  ];
  const FAM = {
    card: { W: 350, H: 200, hs: 30, ss: 14, ds: 11, labels: ['Name', 'Title or business', 'Contact details'] },
    portrait: { W: 240, H: 340, hs: 30, ss: 14, ds: 11, labels: ['Headline', 'Subheading', 'Date, place or details'] },
    banner: { W: 420, H: 200, hs: 38, ss: 16, ds: 12, labels: ['Headline', 'Subheading', 'Date, place or details'] },
    cert: { W: 340, H: 240, hs: 28, ss: 13, ds: 11, labels: ['Recipient name', 'Award or title', 'Given by and date'] },
    label: { W: 240, H: 240, hs: 28, ss: 13, ds: 11, labels: ['Brand or product name', 'Tagline', 'Small text'] }
  };
  const PRODUCT_FAM = {
    'business-cards': 'card', flyers: 'portrait', brochures: 'portrait', menus: 'portrait', catalogs: 'portrait', stationery: 'portrait',
    poster: 'portrait', invitations: 'portrait', signage: 'portrait', personalized: 'portrait',
    tarpaulin: 'banner', backdrop: 'banner', stickers: 'label', labels: 'label', packaging: 'label'
  };
  /* Sample text so every preview looks real. Names and businesses are fictional. */
  const SAMPLE = {
    'business-cards': ['Juan dela Cruz', 'Owner, Pine Ridge Café', '0917 123 4567 · Baguio City'],
    flyers: ['Grand Opening', 'Pine Ridge Café', 'Dec 5 · Session Road, Baguio'],
    brochures: ['Discover Baguio', 'Day trips and city tours', 'Book at 0917 123 4567'],
    menus: ['Our Menu', 'Pine Ridge Café', 'Coffee · Pastries · Meals'],
    catalogs: ['Product Catalog', 'Benguet Crafts Co.', 'Handmade in the Cordillera'],
    stationery: ['Benguet Crafts Co.', 'Handmade goods', 'Km. 5, La Trinidad, Benguet'],
    poster: ['Research Forum', 'College of Engineering', 'Dec 12 · Main Auditorium'],
    invitations: ["Maria's Debut", 'Join us as we celebrate', 'Dec 20 · 6 PM · Baguio City'],
    signage: ['Now Open', 'Pine Ridge Café', 'Coffee and pastries inside'],
    booklet: ['Graduation Program', 'Class of 2026', 'Saturday, March 28'],
    personalized: ['The Santos Family', 'Home sweet home', 'Est. 2019'],
    certificates: ['Juan dela Cruz', 'Certificate of Recognition', 'Student Council · Nov 2026'],
    tarpaulin: ['Congratulations, Ana!', 'Class of 2026', 'From your family with love'],
    backdrop: ['Happy 50th Anniversary', 'Ramon & Elena', 'December 2026'],
    stickers: ['Pine Ridge', 'Café · Baguio', 'Est. 2026'],
    labels: ['Strawberry Jam', 'Benguet Farms', 'Net wt. 250 g'],
    packaging: ['Benguet Crafts', 'Handmade with care', 'La Trinidad']
  };
  const SANS = 'Poppins, Arial, sans-serif', BODY = 'Inter, Arial, sans-serif', SERIF = "Georgia, 'Times New Roman', serif";
  let uid = 0;

  const fit = (s, maxW, base, k) => Math.max(8, Math.min(base, maxW / (Math.max(1, String(s).length) * k)));
  const txt = (x, y, s, size, fill, anchor, weight, font, extra = '') =>
    s ? `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size.toFixed(1)}" font-family="${font}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" ${extra}>${esc(s)}</text>` : '';
  const DOTS = [[.07, .1, 7, 'a'], [.18, .05, 4, 'b'], [.9, .08, 9, 'b'], [.8, .16, 4, 'a'], [.05, .32, 5, 'b'], [.95, .36, 6, 'a'],
    [.1, .9, 8, 'b'], [.25, .95, 4, 'a'], [.88, .9, 7, 'a'], [.72, .95, 4, 'b'], [.94, .62, 4, 'ink'], [.04, .66, 4, 'ink'], [.5, .06, 3, 'ink'], [.5, .95, 3, 'ink']];

  function render(fam, sid, pid, t = {}, cls = 'tpl-svg') {
    const F = FAM[fam] || FAM.portrait, P = PAL.find(p => p.id === pid) || PAL[0], st = STYLES.find(s => s.id === sid) || STYLES[0];
    const W = F.W, H = F.H, round = fam === 'label', tall = fam === 'portrait';
    const a = t.a || '', b = t.b || '', c = t.c || '';
    const id = 'tc' + (++uid);
    let g = '';
    let L = { x: W * 0.08, anchor: 'start', w: W * 0.84, ya: H * 0.45, yb: H * 0.57, yc: H * 0.82, ca: P.ink, cb: P.a, cc: P.ink, fa: SANS, wa: 700, ka: 0.6, it: '' };
    switch (sid) {
      case 'bold': {
        const bh = H * (tall ? 0.56 : 0.6);
        g = `<rect width="${W}" height="${bh}" fill="${P.a}"/><circle cx="${W * 0.84}" cy="${bh * 0.26}" r="${Math.min(W, H) * 0.13}" fill="${P.b}"/>
          <rect x="${round ? W * 0.41 : W * 0.08}" y="${H * 0.9}" width="${W * 0.18}" height="4" rx="2" fill="${P.b}"/>`;
        L = { ...L, ya: bh * 0.62, yb: bh * 0.86, yc: H * 0.79, ca: P.on, cb: P.on, cc: P.ink };
        break;
      }
      case 'minimal':
        g = `<rect x="${W * 0.08}" y="${H * 0.22}" width="3" height="${H * 0.56}" fill="${P.a}"/><rect x="${W * 0.85}" y="${H * 0.1}" width="${W * 0.06}" height="${W * 0.06}" fill="${P.b}"/>`;
        L = { ...L, x: W * 0.13, w: W * 0.74, ya: H * 0.47, yb: H * 0.59, yc: H * 0.8, wa: 600, ka: 0.56 };
        break;
      case 'elegant': {
        const dia = (x, y) => `<path d="M${x} ${y - 6}l6 6-6 6-6-6z" fill="${P.a}"/>`;
        g = `<rect x="9" y="9" width="${W - 18}" height="${H - 18}" fill="none" stroke="${P.a}" stroke-width="2"/>
          <rect x="15" y="15" width="${W - 30}" height="${H - 30}" fill="none" stroke="${P.a}" stroke-width=".8"/>
          ${dia(W / 2, 15)}${dia(W / 2, H - 15)}<path d="M${W / 2 - 34} ${H * 0.575}h68" stroke="${P.a}" stroke-width="1.2"/>`;
        L = { ...L, x: W / 2, anchor: 'middle', w: W * 0.74, ya: H * 0.5, yb: H * 0.67, yc: H * 0.8, cb: P.a, fa: SERIF, wa: 400, ka: 0.5, it: 'font-style="italic"' };
        break;
      }
      case 'wave':
        g = `<circle cx="${W * 0.1}" cy="${H * 0.1}" r="${Math.min(W, H) * 0.16}" fill="${P.b}" opacity=".25"/>
          <path d="M0 ${H * 0.66} C${W * 0.3} ${H * 0.56} ${W * 0.62} ${H * 0.82} ${W} ${H * 0.62}V${H}H0z" fill="${P.b}" opacity=".55"/>
          <path d="M0 ${H * 0.74} C${W * 0.32} ${H * 0.64} ${W * 0.6} ${H * 0.9} ${W} ${H * 0.72}V${H}H0z" fill="${P.a}"/>`;
        L = { ...L, x: W / 2, anchor: 'middle', w: W * 0.8, ya: H * 0.38, yb: H * 0.5, yc: H * 0.91, cc: P.on };
        break;
      case 'confetti':
        g = DOTS.map(([fx, fy, r, k]) => `<circle cx="${fx * W}" cy="${fy * H}" r="${r * Math.min(W, H) / 200}" fill="${P[k]}" opacity="${k === 'ink' ? .35 : .9}"/>`).join('') +
          (c ? (() => { const fc = fit(c, W * 0.76, F.ds, 0.55), pw = Math.min(W * 0.86, String(c).length * fc * 0.56 + 24), ph = Math.max(16, F.ds * 1.9);
            return `<rect x="${(W - pw) / 2}" y="${H * 0.69}" width="${pw}" height="${ph}" rx="${ph / 2}" fill="${P.b}" opacity=".18"/>`; })() : '');
        L = { ...L, x: W / 2, anchor: 'middle', w: W * 0.76, ya: H * 0.47, yb: H * 0.6, yc: H * 0.69 + Math.max(16, F.ds * 1.9) * 0.68, ca: P.a, cb: P.ink };
        break;
      case 'split': {
        const init = (a.trim()[0] || 'P').toUpperCase();
        if (tall || round) {
          const ph = H * 0.42, fs = ph * 0.62;
          g = `<rect width="${W}" height="${ph}" fill="${P.a}"/><circle cx="${W / 2}" cy="${ph / 2}" r="${ph * 0.34}" fill="${P.b}" opacity=".9"/>
            ${txt(W / 2, ph / 2 + fs * 0.35, init, fs, P.on, 'middle', 700, SANS)}`;
          L = { ...L, x: W / 2, anchor: 'middle', w: W * 0.8, ya: H * 0.6, yb: H * 0.71, yc: H * 0.84 };
        } else {
          const pw = W * 0.36, fs = Math.min(pw, H) * 0.55;
          g = `<rect width="${pw}" height="${H}" fill="${P.a}"/><circle cx="${pw / 2}" cy="${H / 2}" r="${Math.min(pw, H) * 0.3}" fill="${P.b}" opacity=".9"/>
            ${txt(pw / 2, H / 2 + fs * 0.35, init, fs, P.on, 'middle', 700, SANS)}`;
          L = { ...L, x: W * 0.43, w: W * 0.51, ya: H * 0.46, yb: H * 0.58, yc: H * 0.8 };
        }
        break;
      }
    }
    if (round) { L.x = W / 2; L.anchor = 'middle'; L.w = W * 0.66; }
    const ha = fit(a, L.w, F.hs, L.ka), hb = fit(b, L.w, F.ss, 0.55), hc = fit(c, L.w, F.ds, 0.55);
    const text = txt(L.x, L.ya, a, ha, L.ca, L.anchor, L.wa, L.fa, L.it) + txt(L.x, L.yb, b, hb, L.cb, L.anchor, 600, BODY) +
      txt(L.x, L.yc, c, hc, L.cc, L.anchor, 400, BODY, 'fill-opacity=".8"');
    const clip = round ? `<clipPath id="${id}"><circle cx="${W / 2}" cy="${H / 2}" r="${W / 2 - 2}"/></clipPath>` : `<clipPath id="${id}"><rect width="${W}" height="${H}" rx="${fam === 'card' ? 8 : 2}"/></clipPath>`;
    const edge = round ? `<circle cx="${W / 2}" cy="${H / 2}" r="${W / 2 - 2}" fill="none" stroke="#9AA5AA" stroke-width="1.5" stroke-dasharray="5 4"/>`
      : `<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="${fam === 'card' ? 8 : 2}" fill="none" stroke="rgba(0,0,0,.1)"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" class="${cls} fam-${fam}" role="img" aria-label="${esc(st.name)} template in ${esc(P.name)} colors"><defs>${clip}</defs>
      <g clip-path="url(#${id})"><rect width="${W}" height="${H}" fill="${P.bg}"/>${g}${text}</g>${edge}</svg>`;
  }

  return {
    PAL, STYLES, FAM,
    familyOf: pid => PRODUCT_FAM[pid] || null,
    sample: pid => { const s = SAMPLE[pid] || ['Your headline', 'Your subheading', 'Details']; return { a: s[0], b: s[1], c: s[2] }; },
    style: id => STYLES.find(s => s.id === id) || STYLES[0],
    pal: id => PAL.find(p => p.id === id) || PAL[0],
    render
  };
})();
