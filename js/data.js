/* PrintEase prototype: static catalog and seed data.
   All prices are SAMPLE RATES for the prototype only. Final prices come from
   supplier canvassing and staff quotation, as stated in the proposal. */

const CATEGORIES = [
  { id: 'documents', name: 'Document & Paper Printing', short: 'Documents',
    blurb: 'Reports, thesis and research papers, booklets, certificates, forms, photocopy and scanning.',
    color: 'var(--c)' },
  { id: 'large', name: 'Large-Format Printing', short: 'Large format',
    blurb: 'Tarpaulins, posters, event banners, backdrops and promotional signage.',
    color: 'var(--m)' },
  { id: 'business', name: 'Business & Marketing Materials', short: 'Business',
    blurb: 'Business cards, flyers, brochures, restaurant menus, catalogs and company stationery.',
    color: 'var(--y)' },
  { id: 'custom', name: 'Customized Printing', short: 'Customized',
    blurb: 'Stickers, labels, invitations, product packaging and personalized printed designs.',
    color: 'var(--k)' }
];

/* Reusable field definitions */
const sel = (k, label, opts) => ({ k, label, type: 'select', opts });
const num = (k, label, min, max, def, step = 1, unit = '') => ({ k, label, type: 'number', min, max, def, step, unit });

const PRODUCTS = [
  // ---------- Documents
  { id: 'doc-print', cat: 'documents', name: 'Document printing', lead: 1,
    desc: 'Modules, reports, forms and handouts in black and white or full color.',
    basis: 'per page', qty: { label: 'Total pages (pages × copies)', min: 1, def: 50, step: 1 },
    fields: [sel('size', 'Paper size', ['A4', 'Letter (8.5 × 11 in)', 'Legal (8.5 × 13 in)', 'A3']),
             sel('color', 'Color', ['Black & white', 'Full color']),
             sel('stock', 'Paper stock', ['70 gsm bond', '80 gsm bond', '100 gsm bond']),
             sel('sides', 'Sides', ['Single-sided', 'Double-sided'])],
    price: (s, q) => q * (s.color === 'Full color' ? 8 : 2.5) * (s.size === 'A3' ? 2 : 1) + (s.stock === '100 gsm bond' ? q : 0) },
  { id: 'photocopy', cat: 'documents', name: 'Photocopy & scanning', lead: 1,
    desc: 'Copies of printed originals, or scanning to PDF delivered by email.',
    basis: 'per page', qty: { label: 'Total pages', min: 1, def: 30, step: 1 },
    fields: [sel('service', 'Service', ['Photocopy (black & white)', 'Photocopy (color)', 'Scan to PDF']),
             sel('size', 'Paper size', ['A4', 'Letter (8.5 × 11 in)', 'Legal (8.5 × 13 in)'])],
    price: (s, q) => q * ({ 'Photocopy (black & white)': 2, 'Photocopy (color)': 7, 'Scan to PDF': 5 })[s.service] },
  { id: 'thesis', cat: 'documents', name: 'Thesis & research binding', lead: 3,
    desc: 'Printing and binding of thesis, capstone and research manuscripts.',
    basis: 'per copy', qty: { label: 'Copies', min: 1, def: 3, step: 1 },
    fields: [num('pages', 'Pages per copy', 20, 600, 120, 1, 'pages'),
             sel('color', 'Page color', ['Mostly black & white', 'With color pages']),
             sel('binding', 'Binding', ['Hardbound (gold-stamped)', 'Softbound', 'Ring binding'])],
    price: (s, q) => q * (Number(s.pages) * (s.color === 'With color pages' ? 4 : 2.5) + ({ 'Hardbound (gold-stamped)': 350, 'Softbound': 120, 'Ring binding': 60 })[s.binding]) },
  { id: 'booklet', cat: 'documents', name: 'Booklets', lead: 3,
    desc: 'Saddle-stitched programs, souvenir booklets and manuals.',
    basis: 'per copy', qty: { label: 'Copies', min: 10, def: 50, step: 1 },
    fields: [sel('size', 'Size', ['A5 (saddle-stitched)', 'A4 (saddle-stitched)']),
             num('pages', 'Pages (multiple of 4)', 8, 64, 16, 4, 'pages'),
             sel('color', 'Color', ['Full color', 'Black & white inside, color cover']),
             sel('cover', 'Cover', ['Same paper as inside', 'Glossy 200 gsm cover'])],
    price: (s, q) => q * (Number(s.pages) * (s.color === 'Full color' ? 6 : 2.5) * (s.size.startsWith('A4') ? 1.6 : 1) + (s.cover.startsWith('Glossy') ? 15 : 0)) },
  { id: 'certificates', cat: 'documents', name: 'Certificates & forms', lead: 2,
    desc: 'Certificates of recognition, attendance and school or office forms.',
    basis: 'per piece', qty: { label: 'Pieces', min: 10, def: 50, step: 1 },
    fields: [sel('size', 'Size', ['A4', 'Letter (8.5 × 11 in)']),
             sel('stock', 'Paper stock', ['Parchment 90 gsm', 'Glossy 250 gsm', 'Linen textured 250 gsm'])],
    price: (s, q) => q * ({ 'Parchment 90 gsm': 25, 'Glossy 250 gsm': 35, 'Linen textured 250 gsm': 40 })[s.stock] },

  // ---------- Large format
  { id: 'tarpaulin', cat: 'large', name: 'Tarpaulin', lead: 2,
    desc: 'Birthday, graduation, store and event tarpaulins in any size.',
    basis: 'per sq ft', qty: { label: 'Pieces', min: 1, def: 1, step: 1 },
    fields: [num('w', 'Width', 2, 30, 3, 0.5, 'ft'), num('h', 'Height', 2, 30, 2, 0.5, 'ft'),
             sel('material', 'Material', ['Standard tarpaulin (10 oz)', 'Heavy-duty tarpaulin (13 oz)']),
             sel('finish', 'Finishing', ['Eyelets on all sides', 'Pole pocket (top & bottom)', 'No finishing'])],
    price: (s, q) => q * Number(s.w) * Number(s.h) * (s.material.startsWith('Heavy') ? 25 : 18) },
  { id: 'poster', cat: 'large', name: 'Posters', lead: 2,
    desc: 'Event, campaign and research posters on photo paper.',
    basis: 'per piece', qty: { label: 'Pieces', min: 1, def: 5, step: 1 },
    fields: [sel('size', 'Size', ['A3', 'A2', 'A1', '18 × 24 in', '24 × 36 in']),
             sel('stock', 'Paper', ['Matte photo paper', 'Glossy photo paper', 'Sticker-backed'])],
    price: (s, q) => q * ({ 'A3': 60, 'A2': 120, 'A1': 220, '18 × 24 in': 180, '24 × 36 in': 350 })[s.size] * (s.stock === 'Sticker-backed' ? 1.3 : 1) },
  { id: 'backdrop', cat: 'large', name: 'Event backdrops & banners', lead: 3,
    desc: 'Stage backdrops, photo walls and hanging event banners.',
    basis: 'per sq ft', qty: { label: 'Pieces', min: 1, def: 1, step: 1 },
    fields: [num('w', 'Width', 4, 40, 8, 0.5, 'ft'), num('h', 'Height', 3, 20, 6, 0.5, 'ft'),
             sel('material', 'Material', ['Tarpaulin 13 oz', 'Matte fabric']),
             sel('finish', 'Finishing', ['Eyelets', 'Pole pocket', 'Hemmed edges only'])],
    price: (s, q) => q * Number(s.w) * Number(s.h) * (s.material === 'Matte fabric' ? 45 : 25) },
  { id: 'signage', cat: 'large', name: 'Promotional signage', lead: 3,
    desc: 'Store signs, directional boards and roll-up standees.',
    basis: 'per piece', qty: { label: 'Pieces', min: 1, def: 2, step: 1 },
    fields: [sel('type', 'Type', ['Sintra board 3 mm', 'Foam board 5 mm', 'Roll-up standee (2 × 5 ft)']),
             sel('size', 'Size (boards only)', ['12 × 18 in', '18 × 24 in', '24 × 36 in'])],
    price: (s, q) => q * (s.type.startsWith('Roll') ? 1450 : ({ '12 × 18 in': 220, '18 × 24 in': 380, '24 × 36 in': 650 })[s.size] * (s.type.startsWith('Foam') ? 0.8 : 1)) },

  // ---------- Business
  { id: 'business-cards', cat: 'business', name: 'Business cards', lead: 2,
    desc: 'Standard 2 × 3.5 in calling cards in sets of 100.',
    basis: 'per 100 cards', qty: { label: 'Cards', min: 100, def: 100, step: 100 },
    fields: [sel('stock', 'Card stock', ['Matte 300 gsm', 'Glossy 300 gsm', 'Linen textured 300 gsm']),
             sel('sides', 'Sides', ['Single-sided', 'Double-sided']),
             sel('finish', 'Finishing', ['None', 'Rounded corners', 'Matte lamination'])],
    price: (s, q) => (q / 100) * (({ 'Matte 300 gsm': 350, 'Glossy 300 gsm': 380, 'Linen textured 300 gsm': 450 })[s.stock] + (s.sides === 'Double-sided' ? 80 : 0) + (s.finish === 'None' ? 0 : 60)) },
  { id: 'flyers', cat: 'business', name: 'Flyers', lead: 2,
    desc: 'Promo flyers, leaflets and handbills.',
    basis: 'per piece', qty: { label: 'Pieces', min: 50, def: 100, step: 50 },
    fields: [sel('size', 'Size', ['A6', 'A5', 'A4']),
             sel('stock', 'Paper', ['80 gsm bond', '120 gsm glossy', '150 gsm glossy']),
             sel('sides', 'Sides', ['Single-sided', 'Double-sided'])],
    price: (s, q) => q * (({ A6: 3, A5: 5, A4: 9 })[s.size] + (s.stock === '80 gsm bond' ? 0 : 1.5) + (s.sides === 'Double-sided' ? 2 : 0)) },
  { id: 'brochures', cat: 'business', name: 'Brochures', lead: 3,
    desc: 'Folded brochures for products, services and school programs.',
    basis: 'per piece', qty: { label: 'Pieces', min: 50, def: 100, step: 50 },
    fields: [sel('fold', 'Fold', ['Tri-fold A4', 'Bi-fold A4']), sel('stock', 'Paper', ['120 gsm glossy', '150 gsm matte'])],
    price: (s, q) => q * (s.fold.startsWith('Tri') ? 20 : 18) },
  { id: 'menus', cat: 'business', name: 'Restaurant menus', lead: 3,
    desc: 'Dine-in menus, table tents and take-out menus.',
    basis: 'per piece', qty: { label: 'Pieces', min: 5, def: 20, step: 1 },
    fields: [sel('type', 'Format', ['Single sheet A4', 'Bi-fold A3', 'Table tent']), sel('finish', 'Finishing', ['Laminated', 'Not laminated'])],
    price: (s, q) => q * (({ 'Single sheet A4': 45, 'Bi-fold A3': 90, 'Table tent': 35 })[s.type] + (s.finish === 'Laminated' ? 20 : 0)) },
  { id: 'catalogs', cat: 'business', name: 'Product catalogs', lead: 4,
    desc: 'Saddle-stitched product catalogs and price lists.',
    basis: 'per copy', qty: { label: 'Copies', min: 20, def: 50, step: 1 },
    fields: [sel('size', 'Size', ['A5', 'A4']), num('pages', 'Pages (multiple of 4)', 8, 48, 12, 4, 'pages')],
    price: (s, q) => q * (Number(s.pages) * (s.size === 'A4' ? 8 : 5) + 30) },
  { id: 'stationery', cat: 'business', name: 'Company stationery', lead: 3,
    desc: 'Letterheads, long envelopes and branded notepads.',
    basis: 'per piece', qty: { label: 'Pieces', min: 50, def: 100, step: 50 },
    fields: [sel('item', 'Item', ['Letterhead', 'Long envelope', 'Notepad (50 sheets)'])],
    price: (s, q) => q * ({ 'Letterhead': 4, 'Long envelope': 8, 'Notepad (50 sheets)': 60 })[s.item] },

  // ---------- Customized
  { id: 'stickers', cat: 'custom', name: 'Stickers', lead: 2,
    desc: 'Logo, product and decorative stickers on A4 sheets.',
    basis: 'per sheet', qty: { label: 'A4 sheets', min: 5, def: 20, step: 1 },
    fields: [sel('material', 'Material', ['Glossy sticker paper', 'Matte sticker paper', 'Waterproof vinyl']),
             sel('cut', 'Cutting', ['Kiss-cut to shape', 'Square cut', 'Uncut sheet'])],
    price: (s, q) => q * ((s.material === 'Waterproof vinyl' ? 85 : 45) + ({ 'Kiss-cut to shape': 15, 'Square cut': 5, 'Uncut sheet': 0 })[s.cut]) },
  { id: 'labels', cat: 'custom', name: 'Product labels', lead: 3,
    desc: 'Labels for jars, bottles and packaging of local products.',
    basis: 'per piece', qty: { label: 'Pieces', min: 100, def: 200, step: 50 },
    fields: [sel('shape', 'Shape', ['Round', 'Rectangle', 'Custom shape']), sel('size', 'Size', ['1 in', '2 in', '3 in']),
             sel('material', 'Material', ['Glossy paper', 'Waterproof vinyl'])],
    price: (s, q) => q * (({ '1 in': 2.5, '2 in': 4, '3 in': 6 })[s.size] * (s.material === 'Waterproof vinyl' ? 1.6 : 1) + (s.shape === 'Custom shape' ? 0.5 : 0)) },
  { id: 'invitations', cat: 'custom', name: 'Invitations', lead: 3,
    desc: 'Wedding, debut, baptism and event invitations.',
    basis: 'per piece', qty: { label: 'Pieces', min: 20, def: 100, step: 10 },
    fields: [sel('size', 'Size', ['5 × 7 in', '4 × 6 in', 'A5']),
             sel('stock', 'Card stock', ['Glossy 250 gsm', 'Pearl metallic 250 gsm', 'Linen textured 250 gsm']),
             sel('envelope', 'Envelope', ['No envelope', 'With plain envelope'])],
    price: (s, q) => q * (({ 'Glossy 250 gsm': 25, 'Pearl metallic 250 gsm': 35, 'Linen textured 250 gsm': 30 })[s.stock] + (s.envelope === 'No envelope' ? 0 : 8)) },
  { id: 'packaging', cat: 'custom', name: 'Product packaging', lead: 5,
    desc: 'Printed pillow boxes, small cartons and sleeves for small businesses.',
    basis: 'per piece', qty: { label: 'Pieces', min: 50, def: 100, step: 50 },
    fields: [sel('type', 'Type', ['Pillow box (small)', 'Folding carton (small)', 'Paper sleeve or band']),
             sel('stock', 'Board', ['300 gsm ivory board', '350 gsm kraft board'])],
    price: (s, q) => q * ({ 'Pillow box (small)': 22, 'Folding carton (small)': 28, 'Paper sleeve or band': 8 })[s.type] },
  { id: 'personalized', cat: 'custom', name: 'Personalized prints', lead: 2,
    desc: 'Photo prints, laminated name tags and custom wall prints.',
    basis: 'per piece', qty: { label: 'Pieces', min: 1, def: 10, step: 1 },
    fields: [sel('item', 'Item', ['Photo print 4R', 'Photo print 5R', 'Name tag (laminated)', 'Custom wall print A3'])],
    price: (s, q) => q * ({ 'Photo print 4R': 12, 'Photo print 5R': 18, 'Name tag (laminated)': 25, 'Custom wall print A3': 120 })[s.item] }
];

/* Order status workflow (Proposal section 4.4) */
const STATUSES = [
  { id: 'pending',    label: 'Pending quotation',        cust: 'We received your request. Staff are reviewing your files and specifications.' },
  { id: 'quoted',     label: 'Quotation sent',           cust: 'Your quotation is ready. Please approve or decline it.' },
  { id: 'paypending', label: 'Payment pending',          cust: 'Quotation approved. Send your payment and enter the reference number.' },
  { id: 'paid',       label: 'Payment verified',         cust: 'Payment confirmed. Your job is queued for production.' },
  { id: 'preparing',  label: 'Preparing for production', cust: 'Files, proofs and materials are being prepared.' },
  { id: 'printing',   label: 'Printing in progress',     cust: 'Your order is on the press.' },
  { id: 'qc',         label: 'Quality checking',         cust: 'Staff are inspecting the output against your approved specifications.' },
  { id: 'ready',      label: 'Ready for pickup / delivery', cust: 'Your order is ready.' },
  { id: 'completed',  label: 'Completed',                cust: 'Order received. Thank you for choosing PrintEase.' }
];

const AREAS = ['Baguio City', 'La Trinidad', 'Itogon', 'Tuba', 'Sablan', 'Tublay', 'Other Benguet municipality'];
const PAY_METHODS = ['GCash', 'Maya', 'Bank transfer', 'Cash on pickup'];
const ACCEPT_EXT = ['pdf', 'jpg', 'jpeg', 'png', 'docx', 'pptx', 'ai', 'psd', 'svg'];
const MAX_FILE_MB = 25;
const MAX_FILES = 5;

const SEED_INVENTORY = [
  { id: 'inv1', name: 'Bond paper A4 80 gsm', unit: 'reams', qty: 42, reorder: 20 },
  { id: 'inv2', name: 'Bond paper Legal 80 gsm', unit: 'reams', qty: 18, reorder: 15 },
  { id: 'inv3', name: 'Glossy paper 150 gsm', unit: 'packs', qty: 6, reorder: 10 },
  { id: 'inv4', name: 'Card stock 300 gsm', unit: 'packs', qty: 9, reorder: 8 },
  { id: 'inv5', name: 'Tarpaulin roll 10 oz', unit: 'ft', qty: 180, reorder: 100 },
  { id: 'inv6', name: 'Sticker paper A4', unit: 'sheets', qty: 120, reorder: 150 },
  { id: 'inv7', name: 'Ink set (CMYK)', unit: 'sets', qty: 3, reorder: 4 },
  { id: 'inv8', name: 'Binding covers', unit: 'pcs', qty: 60, reorder: 40 }
];

/* Seed orders are generated relative to "now" so the demo always looks current.
   Names and businesses are fictional sample data. */
function buildSeed() {
  const day = 864e5, now = Date.now();
  const d = (n) => new Date(now + n * day).toISOString();
  const ymd = (n) => d(n).slice(0, 10);
  const hist = (upTo, start, from = 0) => STATUSES.slice(from, upTo + 1).map((s, i) => ({ status: i + from, at: d(start + i * 0.4), by: i === 0 ? 'Customer' : 'Staff' }));
  const fixed = (amount, del = 0) => ({ amount: amount + del, sub: amount, del, note: 'Fixed price' });
  const mk = (o) => Object.assign({ pricing: 'quote', files: [], design: false, designNotes: '', notes: '', messages: [], proof: 'none', payment: null, quote: null, area: 'Baguio City', address: '' }, o);
  return [
    mk({ id: 'PE-1042', name: 'Juan dela Cruz', email: 'juan@example.com', phone: '09171234567', product: 'tarpaulin',
      spec: { w: 6, h: 3, material: 'Standard tarpaulin (10 oz)', finish: 'Eyelets on all sides' }, qty: 1,
      files: [{ name: 'graduation-tarp.pdf', size: 3.2e6 }], deadline: ymd(4), fulfillment: 'pickup',
      status: 5, createdAt: d(-3), history: hist(5, -3, 2), pricing: 'fixed', quote: { ...fixed(324), eta: ymd(2) },
      payment: { method: 'GCash', ref: '1029384756', verified: true },
      messages: [{ from: 'Staff', text: 'File checked. Colors look good for print.', at: d(-2.5) }] }),
    mk({ id: 'PE-1047', name: 'Juan dela Cruz', email: 'juan@example.com', phone: '09171234567', product: 'business-cards',
      spec: { stock: 'Matte 300 gsm', sides: 'Double-sided', finish: 'None' }, qty: 200, design: true,
      designNotes: '', designMode: 'template', tpl: { id: 'split', pal: 'forest', a: 'Juan dela Cruz', b: 'Owner, Pine Ridge Café', c: '0917 123 4567 · Baguio City' }, deadline: ymd(6), fulfillment: 'delivery',
      area: 'La Trinidad', address: 'Km. 5, La Trinidad (sample)', status: 1, createdAt: d(-1), history: hist(1, -1),
      quote: { amount: 1060, eta: ymd(4), note: 'Includes ₱200 layout fee for design assistance. Delivery ₱80.' } }),
    mk({ id: 'PE-1031', name: 'Juan dela Cruz', email: 'juan@example.com', phone: '09171234567', product: 'thesis',
      spec: { pages: 140, color: 'Mostly black & white', binding: 'Hardbound (gold-stamped)' }, qty: 4,
      files: [{ name: 'thesis-final.pdf', size: 8.4e6 }], deadline: ymd(-9), fulfillment: 'pickup', status: 8,
      createdAt: d(-16), history: hist(8, -16, 2), completedAt: d(-10), pricing: 'fixed', quote: { ...fixed(2800), eta: ymd(-11) },
      payment: { method: 'Cash on pickup', ref: 'Paid at counter', verified: true } }),
    mk({ id: 'PE-1048', name: 'Pine Ridge Café (sample)', email: 'pineridge@example.com', phone: '09181112233', product: 'menus',
      spec: { type: 'Bi-fold A3', finish: 'Laminated' }, qty: 15, files: [{ name: 'menu-dec.pdf', size: 5.1e6 }],
      deadline: ymd(5), fulfillment: 'pickup', status: 0, createdAt: d(-0.2), history: hist(0, -0.2),
      design: true, designMode: 'custom', designNotes: 'Redesign our dine-in menu with the new holiday items. Rustic look with pine green and cream.' }),
    mk({ id: 'PE-1046', name: 'Maria Santos', email: 'maria@example.com', phone: '09221234567', product: 'invitations',
      spec: { size: '5 × 7 in', stock: 'Pearl metallic 250 gsm', envelope: 'With plain envelope' }, qty: 120, design: true,
      designNotes: '', designMode: 'template', tpl: { id: 'elegant', pal: 'royal', a: "Maria's Debut", b: 'Join us as we celebrate', c: 'Dec 20 · 6 PM · Baguio City' }, deadline: ymd(10), fulfillment: 'pickup', status: 4,
      createdAt: d(-4), history: hist(4, -4), proof: 'sent', quote: { amount: 5600, eta: ymd(7), note: 'Includes design.' },
      payment: { method: 'Maya', ref: 'MY88231', verified: true } }),
    mk({ id: 'PE-1045', name: 'Carlo Reyes', email: 'carlo@example.com', phone: '09981234567', product: 'stickers',
      spec: { material: 'Waterproof vinyl', cut: 'Kiss-cut to shape' }, qty: 30, files: [{ name: 'logo-stickers.ai', size: 2.2e6 }],
      deadline: ymd(3), fulfillment: 'delivery', area: 'Baguio City', address: 'Session Road (sample)', status: 2,
      createdAt: d(-2), history: hist(2, -2, 2), pricing: 'fixed', quote: { ...fixed(3000, 80), eta: ymd(3) },
      payment: { method: 'GCash', ref: '5566778899', verified: false } }),
    mk({ id: 'PE-1044', name: 'Student Council (sample)', email: 'council@example.com', phone: '09271239876', product: 'certificates',
      spec: { size: 'A4', stock: 'Glossy 250 gsm' }, qty: 150, files: [{ name: 'certs-merged.pdf', size: 12.6e6 }],
      deadline: ymd(1), fulfillment: 'pickup', status: 6, createdAt: d(-5), history: hist(6, -5, 2), pricing: 'fixed',
      quote: { ...fixed(5250), eta: ymd(1) }, payment: { method: 'Bank transfer', ref: 'BT-22019', verified: true } }),
    mk({ id: 'PE-1043', name: 'Ana Lim', email: 'ana@example.com', phone: '09175550000', product: 'flyers',
      spec: { size: 'A5', stock: '120 gsm glossy', sides: 'Single-sided' }, qty: 500, files: [{ name: 'promo-flyer.png', size: 4.0e6 }],
      deadline: ymd(-1), fulfillment: 'pickup', status: 8, createdAt: d(-7), history: hist(8, -7, 2), completedAt: d(-2), pricing: 'fixed',
      quote: { ...fixed(3250), eta: ymd(-2) }, payment: { method: 'GCash', ref: '4433221100', verified: true } }),
    mk({ id: 'PE-1040', name: 'Ben Ocampo', email: 'ben@example.com', phone: '09170001111', product: 'poster',
      spec: { size: 'A1', stock: 'Matte photo paper' }, qty: 2, files: [{ name: 'research-poster.pdf', size: 9.2e6 }],
      deadline: ymd(-6), fulfillment: 'pickup', status: 8, createdAt: d(-12), history: hist(8, -12, 2), completedAt: d(-5), pricing: 'fixed',
      quote: { ...fixed(440), eta: ymd(-7) }, payment: { method: 'Cash on pickup', ref: 'Paid at counter', verified: true } }),
    mk({ id: 'PE-1041', name: 'Lea Bautista', email: 'lea@example.com', phone: '09190002222', product: 'labels',
      spec: { shape: 'Round', size: '2 in', material: 'Glossy paper' }, qty: 300, deadline: ymd(-4), fulfillment: 'pickup',
      design: true, designMode: 'custom', designNotes: 'Strawberry jam labels with a hand-drawn strawberry', status: 1, declined: true, createdAt: d(-8), history: hist(1, -8),
      quote: { amount: 1500, eta: ymd(-5), note: '' } })
  ];
}

const SEED_USERS = [
  { email: 'juan@example.com', pass: 'demo123', name: 'Juan dela Cruz', phone: '09171234567', role: 'customer' },
  { email: 'staff@printease.ph', pass: 'admin123', name: 'PrintEase Staff', phone: '', role: 'staff' }
];
