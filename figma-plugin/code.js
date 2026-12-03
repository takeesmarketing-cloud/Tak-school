// TAK School - Build Home Page
// Draws the current home page (site/index.html) as one editable 1440px desktop frame,
// in TASA Orbiter, and fills the photos/logos from the local preview server (http://localhost:5510).
// Run from Figma desktop: Plugins > Development > TAK School - Build Home Page.

const SITE = 'http://localhost:5510/';
const NAME = 'Home — Desktop (current site)';

async function build() {
  const page = figma.currentPage;
  // put it inside the "TAK School Website" section if this file has it, otherwise to the right of everything
  let host = page;
  let x0 = 0, y0 = 0;
  const sec = await figma.getNodeByIdAsync('482:745');
  if (sec && sec.type === 'SECTION' && sec.parent && sec.parent.id === page.id) {
    host = sec; x0 = 3340; y0 = 100;
  } else {
    let right = 0;
    for (const n of page.children) right = Math.max(right, n.x + n.width);
    x0 = Math.round(right + 400); y0 = 0;
  }
  for (const c of [...host.children]) if (c.name === NAME) c.remove();

  const F = 'TASA Orbiter';
  let fam = F;
  try {
    await figma.loadFontAsync({ family: F, style: 'Regular' });
    await figma.loadFontAsync({ family: F, style: 'Bold' });
  } catch (e) {
    fam = 'Inter';
    await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
    await figma.loadFontAsync({ family: 'Inter', style: 'Bold' });
  }

  const hex = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return { r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 }; };
  const solid = (h, o = 1) => [{ type: 'SOLID', color: hex(h), opacity: o }];
  const C = { lime: '#8FD91F', amber: '#F3AF22', purple: '#8F42C0', blue: '#1F61AE', red: '#F25037', magenta: '#D61B7B', char: '#242424', mist: '#ECECEC', soft: '#B3B3B3' };
  const grad = stops => [{ type: 'GRADIENT_LINEAR', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: stops.map((h, i) => ({ position: i / (stops.length - 1), color: Object.assign({}, hex(h), { a: 1 }) })) }];
  const slots = [];

  function T(str, size, o = {}) {
    const t = figma.createText();
    t.fontName = { family: fam, style: o.bold ? 'Bold' : 'Regular' };
    t.characters = str; t.fontSize = size;
    t.fills = o.fills || solid(o.color || '#FFFFFF', o.op == null ? 1 : o.op);
    t.lineHeight = { unit: 'PERCENT', value: (o.lh || 1.4) * 100 };
    if (o.ls != null) t.letterSpacing = { unit: 'PERCENT', value: o.ls * 100 };
    if (o.align) t.textAlignHorizontal = o.align;
    if (o.upper) t.textCase = 'UPPER';
    if (o.w) { t.resize(o.w, t.height); t.textAutoResize = 'HEIGHT'; }
    if (o.name) t.name = o.name;
    return t;
  }
  function AL(dir, props = {}) {
    const f = figma.createFrame();
    f.layoutMode = dir; f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'AUTO';
    f.fills = []; f.clipsContent = false;
    for (const k in props) f[k] = props[k];
    return f;
  }
  function add(parent, node, fill) { parent.appendChild(node); if (fill === 'w' || fill === 'both') node.layoutSizingHorizontal = 'FILL'; if (fill === 'h' || fill === 'both') node.layoutSizingVertical = 'FILL'; return node; }
  function wrapText(parent, t) { parent.appendChild(t); t.textAutoResize = 'HEIGHT'; t.layoutSizingHorizontal = 'FILL'; return t; }
  function slot(key, file, w, h, r = 0) { const f = figma.createFrame(); f.name = 'IMG · ' + key; f.resize(w, h); f.cornerRadius = r; f.fills = solid('#1C1C1C'); f.clipsContent = true; slots.push({ node: f, file }); return f; }
  function btn(label, fill) {
    const b = AL('HORIZONTAL', { name: 'Button / ' + label, paddingLeft: 26, paddingRight: 26, paddingTop: 15, paddingBottom: 15, itemSpacing: 10, cornerRadius: 999, counterAxisAlignItems: 'CENTER' });
    if (fill) b.fills = solid('#FFFFFF'); else { b.strokes = solid('#FFFFFF', 0.35); b.strokeWeight = 1; }
    b.appendChild(T(label, 16, { bold: true, color: fill ? '#000000' : '#FFFFFF', lh: 1.2 }));
    return b;
  }
  function section(name, o = {}) {
    const s = AL(o.dir || 'VERTICAL', { name, paddingTop: o.pt == null ? 140 : o.pt, paddingBottom: o.pb == null ? 140 : o.pb, paddingLeft: o.px == null ? 120 : o.px, paddingRight: o.px == null ? 120 : o.px, itemSpacing: o.gap == null ? 40 : o.gap, counterAxisAlignItems: o.align || 'MIN' });
    if (o.bg) s.fills = solid(o.bg);
    add(main, s, 'w'); return s;
  }
  function kickerHead(parent, kicker, title) {
    const g = AL('VERTICAL', { name: 'Heading', itemSpacing: 14 });
    g.appendChild(T(kicker, 15, { color: C.soft }));
    g.appendChild(T(title, 80, { bold: true, lh: 1.02, ls: -0.045 }));
    parent.appendChild(g); return g;
  }

  // ---------- page frame ----------
  const main = AL('VERTICAL', { name: NAME, itemSpacing: 0 });
  main.fills = solid('#000000');
  host.appendChild(main);
  main.counterAxisSizingMode = 'FIXED'; main.resize(1440, 100); main.primaryAxisSizingMode = 'AUTO';
  main.x = x0; main.y = y0;

  // 1 nav
  const nav = AL('HORIZONTAL', { name: 'Nav', paddingLeft: 40, paddingRight: 40, paddingTop: 26, paddingBottom: 26, primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' });
  add(main, nav, 'w');
  nav.appendChild(slot('logo-white', 'assets/logo-white.png', 146, 25));
  const links = AL('HORIZONTAL', { name: 'Links', itemSpacing: 34 });
  ['Home', 'About', 'Programs', 'Projects', 'Contact'].forEach((l, i) => links.appendChild(T(l, 16, { op: i === 0 ? 1 : 0.6, lh: 1.2 })));
  nav.appendChild(links);
  const navR = AL('HORIZONTAL', { name: 'Right', itemSpacing: 22, counterAxisAlignItems: 'CENTER' });
  navR.appendChild(slot('dotoo (animated: float + gradient wave)', 'assets/dotoo.webp', 92, 30));
  const menu = figma.createFrame(); menu.name = 'Menu icon'; menu.resize(18, 18); menu.fills = [];
  [[0, 0], [11, 0], [0, 11], [11, 11]].forEach(([x, y]) => { const r = figma.createRectangle(); r.resize(7, 7); r.x = x; r.y = y; r.cornerRadius = 1.5; r.fills = solid('#FFFFFF'); menu.appendChild(r); });
  navR.appendChild(menu);
  nav.appendChild(navR);

  // 2 hero
  const hero = section('Hero', { pt: 120, pb: 150, align: 'CENTER', gap: 0 });
  hero.appendChild(T('Tak School.', 150, { bold: true, lh: 1, ls: -0.05, align: 'CENTER', name: 'Title line 1' }));
  const l2 = AL('HORIZONTAL', { name: 'Title line 2', itemSpacing: 26, counterAxisAlignItems: 'CENTER' });
  l2.appendChild(T('Do', 150, { bold: true, lh: 1, ls: -0.05 }));
  l2.appendChild(slot('pill photo (cycles 4 photos, grows full screen on scroll)', 'assets/img/photo-f202190152-500.jpg', 300, 128, 999));
  l2.appendChild(T('Too.', 150, { bold: true, lh: 1, ls: -0.05, fills: grad([C.lime, C.amber, C.magenta]) }));
  hero.appendChild(l2);
  const heroCopy = AL('VERTICAL', { name: 'Copy', itemSpacing: 14, counterAxisAlignItems: 'CENTER', paddingTop: 34 });
  heroCopy.appendChild(T('A live agency internship program powered by Takees Marketing.', 26, { bold: true, ls: -0.02, align: 'CENTER' }));
  heroCopy.appendChild(T('Learn by working on real client projects, not practice assignments. Choose Marketing or Creative and start your career in a working agency.', 18, { color: C.soft, align: 'CENTER', w: 600, lh: 1.55 }));
  hero.appendChild(heroCopy);
  const acts = AL('HORIZONTAL', { name: 'Actions', itemSpacing: 12, paddingTop: 30 });
  acts.appendChild(btn('Apply Now  →', true)); acts.appendChild(btn('Explore Internships', false));
  hero.appendChild(acts);

  // 3 hero, scroll state
  const grow = figma.createFrame(); grow.name = 'Hero · scroll state (pill grown to full screen)'; grow.resize(1440, 810); grow.fills = solid('#111111'); grow.clipsContent = true;
  add(main, grow, 'w');
  grow.appendChild(slot('grown photo', 'assets/img/photo-f202190152.jpg', 1440, 810));
  const veil = figma.createRectangle(); veil.name = 'Veil'; veil.resize(1440, 810); veil.fills = solid('#000000', 0.45); grow.appendChild(veil);
  const over = AL('VERTICAL', { name: 'Overlay', itemSpacing: 26, counterAxisAlignItems: 'CENTER' });
  over.appendChild(slot('logo-white (overlay)', 'assets/logo-white.png', 620, 106));
  over.appendChild(T('Learn by doing, with people who work in the industry every day.', 22, { align: 'CENTER' }));
  grow.appendChild(over); over.x = (1440 - over.width) / 2; over.y = (810 - over.height) / 2;

  // 4 floating cards
  const fcs = figma.createFrame(); fcs.name = 'Floating cards'; fcs.resize(1440, 900); fcs.fills = solid('#000000'); fcs.clipsContent = true;
  add(main, fcs, 'w');
  const cards = [['Real client work', C.lime, '#000000', -34, -30, -300], ['Mentors from the Takees team', C.amber, '#000000', 33, -26, -80], ['Skills you can show', C.purple, '#FFFFFF', -38, 26, -20], ['A working agency', C.blue, '#FFFFFF', 36, 30, -420], ['Marketing', C.red, '#FFFFFF', 2, -44, -600], ['Creative', C.magenta, '#FFFFFF', -4, 40, -700], ['Learn by doing', C.mist, '#000000', -40, -2, -900], ['Takees Marketing', C.char, '#FFFFFF', 40, 0, -1000]];
  for (const [label, c, ink, x, y, z] of cards) {
    const s = 1 + z / 2600;
    const card = AL('HORIZONTAL', { name: 'Card / ' + label, paddingLeft: 26 * s, paddingRight: 26 * s, paddingTop: 20 * s, paddingBottom: 20 * s, cornerRadius: 20 * s });
    card.fills = solid(c); card.opacity = Math.max(0.55, 1 + z / 2200);
    card.appendChild(T(label, 24 * s, { bold: true, color: ink, lh: 1.1, ls: -0.02 }));
    fcs.appendChild(card);
    card.x = 720 + x / 100 * 1440 * 0.75 - card.width / 2; card.y = 450 + y / 100 * 900 * 0.9 - card.height / 2;
  }
  const fcc = AL('VERTICAL', { name: 'Centre line', counterAxisAlignItems: 'CENTER', itemSpacing: 4 });
  fcc.appendChild(T('Learn by doing.', 68, { bold: true, lh: 1, ls: -0.04 }));
  fcc.appendChild(T('Do Too.', 68, { bold: true, lh: 1, ls: -0.04, fills: grad([C.lime, C.amber, C.magenta]) }));
  fcs.appendChild(fcc); fcc.x = (1440 - fcc.width) / 2; fcc.y = (900 - fcc.height) / 2;

  // 5 what is tak school
  const story = section('What is Tak School?', { pt: 170, pb: 170, gap: 36 });
  story.appendChild(T('What is Tak School?', 28, { bold: true, color: '#8A8A8A' }));
  const sg = AL('HORIZONTAL', { name: 'Grid', itemSpacing: 90, counterAxisAlignItems: 'MAX' });
  add(story, sg, 'w');
  sg.appendChild(T('Tak School is a live agency internship program by Takees Marketing. Most courses teach theory. We put you on real client work from the start.', 56, { bold: true, upper: true, lh: 1.02, ls: -0.03, w: 860 }));
  const side = AL('VERTICAL', { name: 'Side', itemSpacing: 10 });
  side.appendChild(T('You learn by doing.', 34, { upper: true, lh: 1.08, w: 300 }));
  side.appendChild(T('People who work in the industry every day guide you.', 21, { color: C.soft, lh: 1.3, w: 300 }));
  sg.appendChild(side);

  // 6 choose your internship
  const offer = section('Choose Your Internship', { gap: 56, bg: '#000000' });
  offer.strokes = solid('#1F1F1F'); offer.strokeTopWeight = 1; offer.strokeBottomWeight = 0; offer.strokeLeftWeight = 0; offer.strokeRightWeight = 0;
  const oh = AL('HORIZONTAL', { name: 'Head', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'MAX' });
  add(offer, oh, 'w');
  kickerHead(oh, 'Internships', 'Choose Your Internship');
  oh.appendChild(T('Pick the path that fits you. Both run inside a working agency.', 20, { color: C.soft, w: 400, lh: 1.55 }));
  const orow = AL('HORIZONTAL', { name: 'Cards', itemSpacing: 20 });
  add(offer, orow, 'w');
  const icons = {
    mega: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11v2a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
    pen: '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m12 19 7-7 3 3-7 7-3-3Z"/><path d="m18 13-1.5-7.5L2 2l3.5 14.5L13 18l5-5Z"/><path d="m2 2 7.6 7.6"/><circle cx="11" cy="11" r="2"/></svg>'
  };
  for (const [title, body, tags, c, ic] of [
    ['Marketing Internship', 'For people who want to grow brands online. You work on real campaigns for real clients.', ['SEO', 'Social media', 'Content writing', 'Paid ads', 'Reporting'], C.red, 'mega'],
    ['Creative Internship', 'For people who love to design and create. You work on live creative projects for client brands.', ['Graphic design', 'Social media creatives', 'Video', 'Branding'], C.purple, 'pen']]) {
    const card = AL('VERTICAL', { name: 'Card / ' + title, paddingLeft: 40, paddingRight: 40, paddingTop: 40, paddingBottom: 40, itemSpacing: 18, cornerRadius: 26 });
    card.fills = solid('#101010'); card.strokes = solid('#222222'); card.strokeWeight = 1;
    add(orow, card, 'w');
    const ib = AL('HORIZONTAL', { name: 'Icon', paddingLeft: 17, paddingRight: 17, paddingTop: 17, paddingBottom: 17, cornerRadius: 16 }); ib.fills = solid(c);
    ib.appendChild(figma.createNodeFromSvg(icons[ic])); card.appendChild(ib);
    card.appendChild(T(title, 38, { bold: true, lh: 1.05, ls: -0.03 }));
    wrapText(card, T(body, 18, { color: C.soft, lh: 1.55 }));
    card.appendChild(T('You will get hands-on with', 14, { color: '#8A8A8A' }));
    const tg = AL('HORIZONTAL', { name: 'Tags', itemSpacing: 8 });
    add(card, tg, 'w'); tg.layoutWrap = 'WRAP'; tg.counterAxisSpacing = 8;
    for (const t of tags) { const p = AL('HORIZONTAL', { name: 'Tag', paddingLeft: 14, paddingRight: 14, paddingTop: 7, paddingBottom: 7, cornerRadius: 999 }); p.fills = solid('#141414'); p.strokes = solid('#2A2A2A'); p.strokeWeight = 1; p.appendChild(T(t, 14, { color: '#E6E6E6', lh: 1.2 })); tg.appendChild(p); }
    const sp = figma.createFrame(); sp.name = 'Spacer'; sp.fills = []; sp.resize(10, 12); card.appendChild(sp);
    card.appendChild(T('Know More  →', 16, { bold: true }));
  }

  // 7 why learn (one point per scroll step)
  const roll = section('Why Learn at Tak School?', { pt: 120, pb: 140, gap: 60, align: 'CENTER' });
  roll.appendChild(T('Why Learn at Tak School?', 17, { bold: true, align: 'CENTER' }));
  const rg = AL('HORIZONTAL', { name: 'Grid', itemSpacing: 60, counterAxisAlignItems: 'CENTER' });
  add(roll, rg, 'w');
  rg.appendChild(T('Real client work', 52, { bold: true, lh: 1.05, ls: -0.035, w: 300 }));
  const rmid = AL('VERTICAL', { name: 'Card + dots', itemSpacing: 28, counterAxisAlignItems: 'CENTER' });
  const rc = slot('roller photo 01', 'assets/img/photo-f61684334-960.jpg', 560, 350, 22);
  rmid.appendChild(rc);
  const dots = AL('HORIZONTAL', { name: 'Dots', itemSpacing: 8 });
  [[C.lime, 56, 1], [C.amber, 28, 0], [C.blue, 28, 0], [C.magenta, 28, 0]].forEach(([c, w, on]) => { const d = figma.createRectangle(); d.resize(w, 5); d.cornerRadius = 9; d.fills = on ? solid(c) : solid('#262626'); dots.appendChild(d); });
  rmid.appendChild(dots);
  add(rg, rmid, 'w');
  rg.appendChild(T('No mock projects. What you make goes live for real businesses.', 17, { color: C.soft, w: 280, lh: 1.55 }));
  roll.appendChild(T('One point per scroll step: Real client work · Mentors from the Takees team · Learn by doing · Skills you can show', 13, { color: '#555555', align: 'CENTER' }));

  // 8 how it works (glass cards, tilted in turn)
  const steps = section('How It Works', { gap: 56 });
  kickerHead(steps, 'From application to portfolio', 'How It Works');
  const list = AL('HORIZONTAL', { name: 'Steps (glass, tilted)', itemSpacing: 14, paddingTop: 24, paddingBottom: 24 });
  add(steps, list, 'w');
  const cols = [C.lime, C.amber, C.purple, C.blue, C.magenta];
  const stepData = [['Apply', 'Fill in the short form or message us on WhatsApp.', -2], ['Talk to us', 'We learn about your goals and help you pick Marketing or Creative.', 1.5], ['Join the team', 'Start your internship with the Takees team.', -1], ['Work on real projects', 'Learn with mentors beside you.', 2], ['Leave with proof', 'Take your portfolio and real experience with you.', -1.5]];
  stepData.forEach(([h, p, tilt], i) => {
    const st = AL('VERTICAL', { name: 'Step 0' + (i + 1), paddingLeft: 26, paddingRight: 26, paddingTop: 26, paddingBottom: 26, itemSpacing: 10, cornerRadius: 24, primaryAxisAlignItems: 'SPACE_BETWEEN' });
    st.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0.8, 0.6, 0], [-0.6, 0.8, 0.3]], gradientStops: [{ position: 0, color: { r: 1, g: 1, b: 1, a: 0.12 } }, { position: 0.5, color: { r: 1, g: 1, b: 1, a: 0.04 } }, { position: 1, color: { r: 1, g: 1, b: 1, a: 0.02 } }] }, { type: 'SOLID', color: hex('#0A0A0A'), opacity: 0.35 }];
    st.strokes = solid('#FFFFFF', 0.14); st.strokeWeight = 1;
    st.effects = [{ type: 'BACKGROUND_BLUR', radius: 22, visible: true }];
    list.appendChild(st); st.layoutSizingHorizontal = 'FILL'; st.layoutSizingVertical = 'FIXED'; st.resize(st.width, 290);
    st.appendChild(T('0' + (i + 1), 72, { bold: true, lh: 1, ls: -0.04, color: cols[i] }));
    const tx = AL('VERTICAL', { name: 'Text', itemSpacing: 8 }); add(st, tx, 'w');
    wrapText(tx, T(h, 24, { bold: true, lh: 1.15, ls: -0.02 }));
    wrapText(tx, T(p, 16, { color: C.soft, lh: 1.5 }));
    st.rotation = -tilt;
  });
  // soft brand glow behind the glass (absolute, at the back)
  cols.forEach((c, i) => { const e = figma.createEllipse(); e.name = 'Glow'; e.resize(420, 320); e.fills = solid(c, 0.42); e.effects = [{ type: 'LAYER_BLUR', radius: 90, visible: true }]; list.insertChild(0, e); e.layoutPositioning = 'ABSOLUTE'; e.x = i * 240 - 40; e.y = 0; });
  const scta = AL('HORIZONTAL', { name: 'CTA' }); scta.appendChild(btn('Apply Now  →', true)); steps.appendChild(scta);

  // 9 panels (scroll sideways on the site)
  const pan = section('Powered by Takees · Internships · Who can join (sideways scroll)', { pt: 40, pb: 150, gap: 20, dir: 'HORIZONTAL' });
  function panel(name, bg, border) {
    const p = AL('VERTICAL', { name, paddingLeft: 34, paddingRight: 34, paddingTop: 34, paddingBottom: 34, itemSpacing: 20, cornerRadius: 30, primaryAxisAlignItems: 'SPACE_BETWEEN' });
    p.fills = solid(bg); if (border) { p.strokes = solid('#222222'); p.strokeWeight = 1; }
    pan.appendChild(p); p.layoutSizingHorizontal = 'FILL'; p.layoutSizingVertical = 'FIXED'; p.resize(p.width, 620);
    return p;
  }
  const p1 = panel('Panel / Powered by Takees', '#000000', true);
  const t1 = AL('VERTICAL', { name: 'Text', itemSpacing: 16 }); add(p1, t1, 'w');
  t1.appendChild(T('Powered by Takees Marketing', 14, { op: 0.7 }));
  wrapText(t1, T('Learn how an agency really runs, from the team that runs one.', 32, { bold: true, lh: 1.05, ls: -0.03 }));
  wrapText(t1, T('Tak School runs inside Takees Marketing, a digital marketing agency in Kannur. Your mentors are the same people who handle our client work.', 16, { op: 0.85, lh: 1.55 }));
  t1.appendChild(T('Visit takees.in  →', 16, { bold: true }));
  p1.appendChild(slot('powered by takees', 'assets/takees-crop.png', 300, 54));
  const p2 = panel('Panel / Internships', C.mist);
  const t2 = AL('VERTICAL', { name: 'Text', itemSpacing: 6 }); add(p2, t2, 'w');
  t2.appendChild(T('Internships', 14, { color: '#000000', op: 0.7 }));
  t2.appendChild(T('2', 170, { bold: true, color: '#000000', lh: 1, ls: -0.05 }));
  wrapText(t2, T('Marketing and Creative.', 32, { bold: true, color: '#000000', lh: 1.05, ls: -0.03 }));
  wrapText(t2, T('Pick the path that fits you. Both run inside a working agency.', 16, { color: '#000000', op: 0.8, lh: 1.55 }));
  const blocks = AL('HORIZONTAL', { name: 'Blocks', itemSpacing: 8 }); add(p2, blocks, 'w');
  [['Marketing', C.red, '#FFFFFF'], ['Creative', C.purple, '#FFFFFF'], ['Do Too.', C.lime, '#000000']].forEach(([l, c, ink]) => { const b = AL('VERTICAL', { name: l, paddingLeft: 14, paddingRight: 14, paddingTop: 14, paddingBottom: 14, cornerRadius: 14, primaryAxisAlignItems: 'MAX' }); b.fills = solid(c); blocks.appendChild(b); b.layoutSizingHorizontal = 'FILL'; b.layoutSizingVertical = 'FIXED'; b.resize(b.width, 110); b.appendChild(T(l, 16, { bold: true, color: ink, lh: 1.1 })); });
  const p3 = panel('Panel / Who can join', C.amber);
  const t3 = AL('VERTICAL', { name: 'Text', itemSpacing: 16 }); add(p3, t3, 'w');
  t3.appendChild(T('Who can join?', 14, { color: '#000000', op: 0.7 }));
  wrapText(t3, T('Students, fresh graduates and career starters.', 32, { bold: true, color: '#000000', lh: 1.05, ls: -0.03 }));
  wrapText(t3, T('So can anyone who wants to move into marketing or creative work.', 16, { color: '#000000', op: 0.8, lh: 1.55 }));
  const pic = slot('students photo', 'assets/img/photo-f133699570-960.jpg', 300, 220, 18); p3.appendChild(pic); pic.layoutSizingHorizontal = 'FILL';

  // 10 common questions
  const faq = section('Common Questions', { dir: 'HORIZONTAL', gap: 100, pt: 150, pb: 150 });
  faq.strokes = solid('#1F1F1F'); faq.strokeTopWeight = 1; faq.strokeBottomWeight = 0; faq.strokeLeftWeight = 0; faq.strokeRightWeight = 0;
  const fl = kickerHead(faq, 'FAQ', 'Common Questions'); fl.counterAxisSizingMode = 'FIXED'; fl.resize(440, fl.height);
  const fq = AL('VERTICAL', { name: 'Questions' }); add(faq, fq, 'w');
  [['What is Tak School?', 'Tak School is a live agency internship program by Takees Marketing.', true], ['Which internships do you offer?', 'We offer two categories: Marketing and Creative.'], ['Is this a normal course?', 'No. You work on real client projects with guidance from our team.'], ['How do I apply?', 'Click Apply Now or call us on +91 88483 30091.']].forEach(([q, a, open]) => {
    const it = AL('VERTICAL', { name: 'Q / ' + q, paddingTop: 22, paddingBottom: open ? 24 : 22, itemSpacing: 14 });
    it.strokes = solid('#222222'); it.strokeTopWeight = 0; it.strokeLeftWeight = 0; it.strokeRightWeight = 0; it.strokeBottomWeight = 1;
    add(fq, it, 'w');
    const row = AL('HORIZONTAL', { name: 'Row', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' }); add(it, row, 'w');
    row.appendChild(T(q, 24, { bold: true, ls: -0.02, lh: 1.25 }));
    const ib = AL('HORIZONTAL', { name: 'Toggle', primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 10 }); ib.fills = solid(open ? C.lime : '#161616'); ib.strokes = solid(open ? C.lime : '#2A2A2A'); ib.strokeWeight = 1;
    row.appendChild(ib); ib.primaryAxisSizingMode = 'FIXED'; ib.counterAxisSizingMode = 'FIXED'; ib.resize(34, 34);
    ib.appendChild(T(open ? '–' : '+', 20, { bold: true, color: open ? '#000000' : '#FFFFFF', lh: 1 }));
    if (open) wrapText(it, T(a, 17, { color: C.soft, lh: 1.55 }));
  });

  // 11 footer
  const ft = AL('VERTICAL', { name: 'Footer' }); ft.fills = solid('#0A0A0A'); add(main, ft, 'w');
  const cta = figma.createFrame(); cta.name = 'CTA (drifting brand glow)'; cta.resize(1440, 640); cta.fills = []; cta.clipsContent = true; add(ft, cta, 'w');
  [[C.blue, -90], [C.purple, 200], [C.magenta, 490], [C.amber, 750], [C.lime, 1040]].forEach(([c, x]) => { const e = figma.createEllipse(); e.name = 'Glow blob'; e.resize(500, 600); e.x = x; e.y = -330; e.fills = solid(c, 0.95); e.effects = [{ type: 'LAYER_BLUR', radius: 80, visible: true }]; cta.appendChild(e); });
  const fade = figma.createRectangle(); fade.name = 'Fade'; fade.resize(1440, 360); fade.y = 280; fade.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: { r: 0.04, g: 0.04, b: 0.04, a: 0 } }, { position: 1, color: { r: 0.04, g: 0.04, b: 0.04, a: 1 } }] }]; cta.appendChild(fade);
  const cc = AL('VERTICAL', { name: 'Content', counterAxisAlignItems: 'CENTER', itemSpacing: 16 });
  cc.appendChild(T('Ready to Start Your Career?', 82, { lh: 1.02, ls: -0.035, align: 'CENTER' }));
  cc.appendChild(T('Admission is open. Pick your internship and join a working agency.', 18, { align: 'CENTER', op: 0.9 }));
  const cb = AL('VERTICAL', { name: 'Actions', itemSpacing: 12, counterAxisAlignItems: 'CENTER', paddingTop: 14 });
  cb.appendChild(btn('Apply Now  →', true));
  const call = T('Call or WhatsApp: +91 88483 30091', 14, { align: 'CENTER' }); call.textDecoration = 'UNDERLINE'; cb.appendChild(call);
  cc.appendChild(cb);
  cta.appendChild(cc); cc.x = (1440 - cc.width) / 2; cc.y = 170;

  const fwrap = AL('VERTICAL', { name: 'Main + base', paddingLeft: 120, paddingRight: 120 }); add(ft, fwrap, 'w');
  const fm = AL('HORIZONTAL', { name: 'Columns', paddingTop: 70, paddingBottom: 40, itemSpacing: 32 });
  fm.strokes = solid('#1D1D1D'); fm.strokeTopWeight = 1; fm.strokeBottomWeight = 0; fm.strokeLeftWeight = 0; fm.strokeRightWeight = 0;
  add(fwrap, fm, 'w');
  const lg = AL('VERTICAL', { name: 'Logo' }); add(fm, lg, 'w'); lg.appendChild(slot('stacked-white', 'assets/stacked-white.png', 104, 70));
  for (const [h, ls] of [['Programs', ['Marketing', 'Creative', 'Apply now']], ['Explore', ['About', 'Learning Method', 'Achievements', 'Student Projects']], ['Connect', ['Instagram', 'LinkedIn', 'Facebook', 'WhatsApp']], ['Takees family', ['Takees Marketing', 'Takees Cowork', 'Takees Estates']]]) {
    const col = AL('VERTICAL', { name: 'Col / ' + h, itemSpacing: 16 }); add(fm, col, 'w');
    col.appendChild(T(h, 14, { color: '#7A7A7A' }));
    ls.forEach(l => col.appendChild(T(l, 15, { color: '#F2F2F2', lh: 1.2 })));
  }
  const news = AL('HORIZONTAL', { name: 'Quick apply', paddingTop: 20, paddingBottom: 56, itemSpacing: 32, counterAxisAlignItems: 'CENTER' }); add(fwrap, news, 'w');
  const nsp = figma.createFrame(); nsp.name = 'Offset'; nsp.fills = []; nsp.resize(10, 10); add(news, nsp, 'w');
  const nl = AL('HORIZONTAL', { name: 'Label' }); add(news, nl, 'w'); nl.appendChild(T('Start your application', 16, { color: '#F2F2F2' }));
  const field = AL('HORIZONTAL', { name: 'Email field', paddingLeft: 18, paddingRight: 8, primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER', cornerRadius: 12 });
  field.fills = solid('#121212'); field.strokes = solid('#262626'); field.strokeWeight = 1;
  add(news, field, 'w'); field.counterAxisSizingMode = 'FIXED'; field.resize(field.width, 54);
  field.appendChild(T('Email address', 15, { color: '#777777' }));
  const go = AL('HORIZONTAL', { name: 'Submit', primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 999 }); go.strokes = solid('#FFFFFF'); go.strokeWeight = 1.5;
  field.appendChild(go); go.primaryAxisSizingMode = 'FIXED'; go.counterAxisSizingMode = 'FIXED'; go.resize(38, 38); go.appendChild(T('→', 16, { lh: 1 }));
  const base = AL('HORIZONTAL', { name: 'Base', paddingTop: 24, paddingBottom: 34, itemSpacing: 32 }); add(fwrap, base, 'w');
  const vs = AL('VERTICAL', { name: 'V2 logo slot (waiting for file)' }); add(base, vs, 'w');
  for (const t of ['takeesmarketing@gmail.com\n+91 88483 30091', 'Takees Park, Airport Road, Kannur', '© 2026 TAK School.\nA Takees initiative.']) { const b = AL('VERTICAL', { name: 'Base text' }); add(base, b, 'w'); b.appendChild(T(t, 12.5, { color: '#8A8A8A', lh: 1.9 })); }
  const bsp = AL('VERTICAL', { name: 'Spacer' }); add(base, bsp, 'w');

  // WhatsApp floating button (collapsed), bottom-right of the first screen
  const wa = AL('HORIZONTAL', { name: 'WhatsApp button (collapsed)', primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'CENTER', cornerRadius: 16 });
  wa.fills = [{ type: 'GRADIENT_LINEAR', gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: Object.assign({}, hex('#5BF675'), { a: 1 }) }, { position: 1, color: Object.assign({}, hex('#1FAE3D'), { a: 1 }) }] }];
  main.appendChild(wa); wa.layoutPositioning = 'ABSOLUTE'; wa.primaryAxisSizingMode = 'FIXED'; wa.counterAxisSizingMode = 'FIXED'; wa.resize(58, 58);
  wa.appendChild(figma.createNodeFromSvg('<svg width="30" height="30" viewBox="0 0 24 24"><path fill="#FFFFFF" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-3.9-4.7-4.1-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.3 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.1.1.6-.1 1.2Z"/></svg>'));
  wa.x = 1440 - 58 - 28; wa.y = 900 - 58 - 28;

  // the "01" sits on top of the roller photo once the image is in
  const num = T('01', 140, { bold: true, lh: 1, ls: -0.05, align: 'CENTER' }); rc.appendChild(num); num.x = (560 - num.width) / 2; num.y = (350 - num.height) / 2;

  if (host.type === 'SECTION') {
    const right = main.x + main.width + 100, bottom = main.y + main.height + 100;
    if (host.width < right || host.height < bottom) host.resizeWithoutConstraints(Math.max(host.width, right), Math.max(host.height, bottom));
  }
  figma.viewport.scrollAndZoomIntoView([main]);
  figma.currentPage.selection = [main];

  // photos and logos from the local preview server
  let ok = 0, failed = [];
  await Promise.all(slots.map(async s => {
    try {
      const img = await figma.createImageAsync(SITE + s.file);
      s.node.fills = [{ type: 'IMAGE', imageHash: img.hash, scaleMode: /logo|takees-crop|stacked|dotoo/.test(s.file) ? 'FIT' : 'FILL' }];
      ok++;
    } catch (e) { failed.push(s.file); }
  }));
  return { ok, failed, fam };
}

build().then(r => {
  const msg = 'TAK School home page built (' + r.fam + '). Images: ' + r.ok + ' placed' + (r.failed.length ? ', ' + r.failed.length + ' missing — start the site preview on localhost:5510 and run again' : '') + '.';
  figma.closePlugin(msg);
}).catch(e => figma.closePlugin('Build failed: ' + (e && e.message ? e.message : e)));
