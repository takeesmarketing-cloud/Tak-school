/* TAK School — interactions (no libraries) */
// EDIT: the address application and contact emails go to (currently the Takees inbox listed on takees.in)
const TAK_EMAIL = "takeesmarketing@gmail.com";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - Math.pow(1 - t, 3);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* progress of a tall sticky section: 0 when its top hits the viewport top, 1 when its bottom hits the viewport bottom */
/* ?board = static design-board view (for the design PDF): every scroll effect frozen at a representative moment */
const BOARD = new URLSearchParams(location.search).has("board");
if (BOARD) document.documentElement.classList.add("board");
const progress = el => {
  if (BOARD) return el.matches("[data-fcards]") ? 0.2 : 0;
  const r = el.getBoundingClientRect();
  const total = el.offsetHeight - innerHeight;
  return total > 0 ? clamp(-r.top / total) : 0;
};
const inView = el => { if (BOARD) return true; const r = el.getBoundingClientRect(); return r.bottom > -100 && r.top < innerHeight + 100; };

/* ---------- basics ---------- */
$$("[data-year]").forEach(e => (e.textContent = new Date().getFullYear()));
(() => {
  const clean = p => "/" + p.replace(/^\/+|\/+$/g, "").replace(/\.html$/, "").replace(/^index$/, "");   // "/about.html", "/about/" -> "/about"
  const here = clean(location.pathname);
  $$(".nav__links a").forEach(a => { if (clean(a.getAttribute("href")) === here) a.setAttribute("aria-current", "page"); });
})();
const loaded = () => setTimeout(() => document.body.classList.add("is-loaded"), 30);
document.fonts && document.fonts.ready ? document.fonts.ready.then(loaded) : addEventListener("load", loaded);
setTimeout(loaded, 1200);

/* ---------- nav: solid on scroll, hides going down, turns white over dark sections ---------- */
const nav = $("[data-nav]");
let lastY = scrollY;
function updateNav() {
  const y = scrollY;
  nav.classList.toggle("is-scrolled", y > 30);
  nav.classList.toggle("is-hidden", y > lastY && y > 500 && !drawerOpen());
  lastY = y;
}

/* ---------- drawer ---------- */
const drawer = $("[data-drawer]"), menuBtn = $("[data-menu]");
const drawerOpen = () => drawer && !drawer.hidden;
function setDrawer(open) {
  if (!drawer) return;
  menuBtn.setAttribute("aria-expanded", open);
  if (open) {
    drawer.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => drawer.classList.add("is-open")));
    $$(".drawer__nav a", drawer).forEach((a, i) => (a.style.transitionDelay = 120 + i * 35 + "ms"));
    document.body.style.overflow = "hidden";
    setTimeout(() => $(".drawer__close", drawer).focus(), 50);
  } else {
    drawer.classList.remove("is-open");
    document.body.style.overflow = "";
    setTimeout(() => { drawer.hidden = true; }, reduce ? 0 : 550);
    menuBtn.focus();
  }
}
menuBtn && menuBtn.addEventListener("click", () => setDrawer(true));
$$("[data-close]").forEach(b => b.addEventListener("click", () => setDrawer(false)));
$$(".drawer a").forEach(a => a.addEventListener("click", () => setDrawer(false)));
addEventListener("keydown", e => {
  if (e.key === "Escape" && drawerOpen()) setDrawer(false);
  if (e.key === "Tab" && drawerOpen()) {
    const f = $$("a,button", $(".drawer__panel")); const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- WhatsApp pill: icon only; mouse hover opens it (CSS). On touch, the first tap opens it, the second opens WhatsApp ---------- */
(() => {
  const wa = $("[data-wa]"); if (!wa) return;
  const touch = matchMedia("(hover: none)").matches;
  let timer;
  const close = () => { wa.classList.remove("is-open"); clearTimeout(timer); };
  wa.addEventListener("click", e => {
    if (!touch || wa.classList.contains("is-open")) return;   // mouse, or already open: follow the link
    e.preventDefault();
    wa.classList.add("is-open");
    clearTimeout(timer); timer = setTimeout(close, 4500);      // closes by itself
  });
  document.addEventListener("click", e => { if (!wa.contains(e.target)) close(); });
  addEventListener("scroll", () => { if (wa.classList.contains("is-open")) close(); }, { passive: true });   // scrolling closes it too
})();

/* ---------- footer quick apply: keep the email for the contact form (never in the URL) ---------- */
(() => {
  const f = $("[data-quick-apply]"); if (!f) return;
  f.addEventListener("submit", e => {
    e.preventDefault();
    const v = f.elements.email.value.trim(), msg = $(".ft__form-msg", f);
    if (!/^\S+@\S+\.\S+$/.test(v)) { msg.textContent = "Enter an email we can reply to."; f.elements.email.focus(); return; }
    try { sessionStorage.setItem("tak-email", v); } catch (_) {}
    location.href = "/contact#apply";
  });
})();

/* ---------- hero: photo box grows from the word line to the full screen ---------- */
const hero = $("[data-hero]");
function updateHero() {
  if (!hero || !inView(hero)) return;
  const slot = $("[data-slot]", hero), media = $("[data-media]", hero), stick = $(".hero__stick", hero);
  const s = slot.getBoundingClientRect(), box = stick.getBoundingClientRect();
  const t = ease(clamp(progress(hero) / 0.72));
  const W = box.width, H = box.height;
  media.style.left = lerp(s.left - box.left, 0, t) + "px";
  media.style.top = lerp(s.top - box.top, 0, t) + "px";
  media.style.width = lerp(s.width, W, t) + "px";
  media.style.height = lerp(s.height, H, t) + "px";
  media.style.borderRadius = lerp(14, 0, t) + "px";
  media.style.setProperty("--veil", t);
  media.style.setProperty("--over", clamp((t - 0.72) / 0.28));
  media.toggleAttribute("data-theme", t > 0.6);
  if (t > 0.6) media.setAttribute("data-theme", "dark");
  $("[data-hero-foot]", hero).style.opacity = 1 - clamp(t * 2.2);
}

/* ---------- floating cards fly toward you ---------- */
const fcards = $("[data-fcards]");
function updateCards() {
  if (!fcards || !inView(fcards)) return;
  const p = progress(fcards), small = innerWidth < 700;
  $$(".fc", fcards).forEach(c => {
    const x = +c.dataset.x * (small ? 0.52 : 1), y = +c.dataset.y * (small ? 0.8 : 1), z0 = +c.dataset.z;   // phones: keep cards inside the screen
    const z = z0 + p * 1500;
    const blur = clamp(Math.abs(z - 120) / 110, 0, 14);
    const op = z > 650 ? clamp(1 - (z - 650) / 250) : 1;
    c.style.transform = `translate(-50%,-50%) translate3d(${x}vw,${y}vh,${z}px)`;
    c.style.filter = `blur(${blur.toFixed(1)}px)`;
    c.style.opacity = op;
    c.style.zIndex = z > 0 ? 10 : 1;
  });
  const center = $(".fc-center", fcards);
  center.style.transform = `scale(${lerp(0.9, 1.04, clamp(p * 1.6))})`;
}

/* ---------- roller: one benefit per scroll step ---------- */
const roller = $("[data-roller]");
let rollIdx = -1;
function updateRoller() {
  if (!roller || !inView(roller)) return;
  const n = 4, idx = Math.min(n - 1, Math.floor(progress(roller) * n * 0.9999));
  if (idx === rollIdx) return;
  rollIdx = idx;
  const groups = [$$("[data-r-labels] > *", roller), $$("[data-r-descs] > *", roller), $$(".roller__card img", roller), $$(".roller__num span", roller), $$(".roller__dots i", roller)];
  groups.forEach(g => g.forEach((el, i) => { el.classList.toggle("on", i === idx); el.classList.toggle("past", i < idx); }));
}

/* ---------- story words light up as you read ---------- */
const words = $("[data-words]");
if (words) {
  words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(" ");
}
function updateWords() {
  if (!words || !inView(words)) return;
  const r = words.getBoundingClientRect();
  const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
  const ws = $$(".w", words), lit = BOARD ? ws.length : Math.round(p * ws.length);
  ws.forEach((w, i) => w.classList.toggle("on", i < lit));
}

/* ---------- horizontal scroll panels ---------- */
const hs = $("[data-hscroll]");
function updateH() {
  if (!hs || !inView(hs) || innerWidth <= 700) return;
  const track = $("[data-track]", hs);
  const max = track.scrollWidth - innerWidth + parseFloat(getComputedStyle(track).paddingLeft);
  track.style.transform = `translate3d(${-progress(hs) * Math.max(0, max)}px,0,0)`;
}

/* ---------- type hero: stagger the words in, then select → delete → retype the last word ---------- */
(() => {
  const hero = $("[data-typehero]");
  if (!hero) return;
  $$(".t-hero__inner .w", hero).forEach((w, i) => w.style.setProperty("--i", i));
  const swap = $("[data-swap]", hero);
  if (!swap) return;                                           // no cycling word in this headline
  const text = $(".t-swap__text", swap), pics = $$("[data-pill] img", hero);
  const words = ["projects", "guidance", "experience", "practice"];
  if (reduce || BOARD || !swap) return;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  let k = 0;
  const nextPic = () => { const i = pics.findIndex(p => p.classList.contains("on")); pics[i].classList.remove("on"); pics[(i + 1) % pics.length].classList.add("on"); };
  (async function cycle() {
    await wait(2600);                                          // let the entrance finish and the first word sit
    for (;;) {
      swap.classList.add("is-sel");                            // select the word
      await wait(1100);
      swap.classList.remove("is-sel");
      swap.classList.add("is-typing");
      text.textContent = "";                                   // the selection is "deleted"
      nextPic();
      await wait(260);
      k = (k + 1) % words.length;
      for (const ch of words[k]) { text.textContent += ch; await wait(70 + Math.random() * 60); }   // type the next word
      await wait(500);
      swap.classList.remove("is-typing");
      await wait(2200);                                        // hold before the next round
    }
  })();
})();

/* ---------- type hero: the pill's photo grows from the headline to full screen as you scroll ---------- */
const typeHero = $("[data-typehero]"), grow = $("[data-grow]"), pill = $("[data-pill]");
function updateGrow() {
  if (!typeHero || !grow || !pill || BOARD) return;
  const stick = $(".t-hero__stick", typeHero);
  const t = ease(clamp(progress(typeHero) / 0.7));
  if (t <= 0.001) { grow.classList.remove("on"); pill.classList.remove("is-hidden"); grow.style.setProperty("--grey", 1); return; }
  const cur = $("img.on", pill);                             // show whichever photo the pill shows, at full size
  const img = $("img", grow), src = cur && cur.dataset.full;
  if (src && !grow.hasAttribute("data-fixed") && !img.src.endsWith(src)) img.src = src;   // data-fixed keeps the founder photo
  const s = pill.getBoundingClientRect(), box = stick.getBoundingClientRect();
  grow.style.left = lerp(s.left - box.left, 0, t) + "px";
  grow.style.top = lerp(s.top - box.top, 0, t) + "px";
  grow.style.width = lerp(s.width, box.width, t) + "px";
  grow.style.height = lerp(s.height, box.height, t) + "px";
  grow.style.borderRadius = lerp(16, 0, t) + "px";
  grow.style.setProperty("--veil", t);
  grow.style.setProperty("--grey", (1 - clamp(t / 0.6)).toFixed(3));   // black and white -> full colour over the first 60% of the grow
  grow.style.setProperty("--over", clamp((t - 0.75) / 0.25));
  grow.classList.add("on"); pill.classList.add("is-hidden");
}

/* ---------- loop ---------- */
let ticking = false;
function frame() {
  ticking = false;
  updateHero(); updateGrow(); updateCards(); updateRoller(); updateWords(); updateH(); updateNav();
}
const request = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
addEventListener("scroll", request, { passive: true });
addEventListener("resize", request);
frame();
// keep the hero box glued to its slot while the load animation plays
(function settle(t0) { const run = now => { updateHero(); if (now - t0 < 2200) requestAnimationFrame(run); }; requestAnimationFrame(run); })(performance.now());
[600, 1300, 2000, 3000].forEach(ms => setTimeout(updateHero, ms));
const slotEl = $("[data-slot]"); slotEl && slotEl.addEventListener("transitionend", updateHero);

/* ---------- reveal on scroll + fan ---------- */
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add(e.target.matches("[data-fan]") ? "is-open" : "in"); io.unobserve(e.target); }
}), { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
$$("[data-reveal], [data-fan]").forEach((el, i) => { if (el.matches("[data-reveal]")) el.style.transitionDelay = (i % 3) * 80 + "ms"; io.observe(el); });

/* ---------- glass "deal" cards: the group starts as a fanned stack and deals out (desktop); one by one on phones ---------- */
(() => {
  const groups = $$("[data-deal]");
  if (!groups.length) return;
  const phone = matchMedia("(max-width: 700px)");
  const deal = card => card.classList.add("is-dealt", "in");
  const measure = g => {                       // how far each card sits from the middle of its group
    const cards = $$(":scope > .glass", g), mid = (cards.length - 1) / 2;
    const cx = g.clientWidth / 2, cy = g.clientHeight / 2;
    cards.forEach((c, k) => {
      c.style.setProperty("--k", k); c.style.setProperty("--mid", mid); c.style.setProperty("--side", k % 2 ? 1 : -1);
      // closed = a hand of cards: pulled in just enough to overlap (like the Learning Method fan), not stacked
      c.style.setProperty("--dx", Math.round((cx - (c.offsetLeft + c.offsetWidth / 2)) * .22) + "px");
      c.style.setProperty("--dy", Math.round((cy - (c.offsetTop + c.offsetHeight / 2)) * .22) + "px");
    });
    return cards;
  };
  if (BOARD || matchMedia("(prefers-reduced-motion: reduce)").matches) { groups.forEach(g => $$(":scope > .glass", g).forEach(deal)); return; }
  const gio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    if (e.target.matches("[data-deal]")) $$(":scope > .glass", e.target).forEach(deal); else deal(e.target);
    gio.unobserve(e.target);
  }), { threshold: 0.2, rootMargin: "0px 0px -8% 0px" });
  groups.forEach(g => {
    const cards = measure(g);
    g.classList.add("deal-ready");
    if (phone.matches) cards.forEach(c => gio.observe(c)); else gio.observe(g);
  });
  addEventListener("resize", () => groups.forEach(measure), { passive: true });
})();

/* ---------- project filters (projects page) ---------- */
(() => {
  const chips = $$("[data-filter]"); if (!chips.length) return;
  chips.forEach(c => c.addEventListener("click", () => {
    chips.forEach(x => x.setAttribute("aria-pressed", x === c));
    const f = c.dataset.filter;
    $$("[data-cat]").forEach(card => { card.hidden = f !== "all" && card.dataset.cat !== f; });
  }));
})();

/* ---------- forms (contact page) ---------- */
$$("form[data-mail]").forEach(form => {
  const note = $(".form__note", form);
  const say = (el, msg) => { const f = el.closest(".field"); f.classList.toggle("err", !!msg); $("small", f).textContent = msg || ""; };
  // preselect a program from ?program=
  const want = new URLSearchParams(location.search).get("program");
  if (want && form.elements.program) form.elements.program.value = want;
  // prefill the email typed into the footer's quick-apply box
  try { const saved = sessionStorage.getItem("tak-email"); if (saved && form.elements.email && !form.elements.email.value) { form.elements.email.value = saved; sessionStorage.removeItem("tak-email"); } } catch (_) {}
  if (form.elements.started) form.elements.started.value = Date.now();   // spam check in send.php
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (form.classList.contains("is-sending")) return;
    let ok = true;
    $$("[required], input[type=url], input[type=email]", form).forEach(el => {
      let msg = "";
      if (el.required && !el.value.trim()) msg = el.dataset.msg || "Please fill this in.";
      else if (el.type === "email" && el.value && !/^\S+@\S+\.\S+$/.test(el.value)) msg = "Enter an email we can reply to.";
      else if (el.type === "url" && el.value && !el.checkValidity()) msg = "That link doesn't look right. Start it with https://";
      say(el, msg); if (msg) ok = false;
    });
    if (!ok) { $(".field.err input, .field.err select, .field.err textarea", form).focus(); return; }
    const show = (msg, cls) => { note.textContent = msg; note.classList.remove("is-ok", "is-err"); if (cls) note.classList.add(cls); };

    // 1) send straight to Gmail through FormSubmit (no server code or mailbox needed)
    if (form.elements.website && form.elements.website.value) { form.reset(); show("Thanks, we got your application.", "is-ok"); return; }   // spam bot
    form.classList.add("is-sending");
    show("Sending your application…");
    try {
      const v = n => (form.elements[n] && form.elements[n].value.trim()) || "";
      const program = v("program");
      const payload = {
        "Name": v("name"), "email": v("email"), "Phone": v("phone") || "-", "Program": program || "Not chosen",
        "College and course": v("study") || "-", "Portfolio or LinkedIn": v("link") || "-", "Why do you want to join?": v("message"),
        _subject: `${form.dataset.mail || "Message"}${program ? ": " + program : ""} - ${v("name")}`,
        _template: "table", _captcha: "false", _honey: ""
      };
      const res = await fetch(`https://formsubmit.co/ajax/${TAK_EMAIL}`, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload)
      });
      const out = await res.json().catch(() => null);
      if (res.ok && out && String(out.success) === "true") {
        const who = v("name");
        form.reset();
        show(`Thanks${who ? ", " + who : ""}. We got your application and will reply by email.`, "is-ok");
        form.classList.remove("is-sending");
        return;
      }
      if (out && out.message) {   // FormSubmit answered but didn't deliver (e.g. the form still needs its one-time activation)
        console.warn("FormSubmit:", out.message);
        show(/activat/i.test(out.message)
          ? "Almost ready: the Tak School inbox needs a one-time activation before applications arrive. Please try again soon or message us on WhatsApp."
          : out.message, "is-err");
        form.classList.remove("is-sending");
        return;
      }
    } catch (_) { /* offline or blocked: fall back below */ }
    form.classList.remove("is-sending");

    // 2) fallback: open the visitor's email app with the message ready to send
    const lines = $$("input, select, textarea", form).filter(el => el.name && el.closest(".field") && !el.closest(".form__trap"))
      .map(el => `${el.closest(".field").querySelector("label").textContent.replace(/\(optional\)/, "").trim()}: ${el.value || "-"}`);
    const subject = (form.dataset.mail || "Message") + (form.elements.program ? ": " + form.elements.program.value : "");
    location.href = `mailto:${TAK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join("\n"))}`;
    show("We couldn't send it from the site, so your email app should open with the message ready. Press send there.", "is-err");
  });
});

/* ---------- board view: reveal everything and add the hero's scrolled state as its own frame ---------- */
if (BOARD) {
  document.body.classList.add("is-loaded");
  $$("[data-reveal]").forEach(el => el.classList.add("in"));
  $$("[data-fan]").forEach(el => el.classList.add("is-open"));
  if (hero) {
    const stick = $(".hero__stick", hero);
    const done = stick.cloneNode(true);
    done.classList.add("hero__stick--done");
    for (const sel of [".hero__words", "[data-hero-foot]"]) { const n = $(sel, done); if (n) n.replaceWith(); }
    const m = $("[data-media]", done);
    m.removeAttribute("data-media");
    Object.assign(m.style, { left: "0px", top: "0px", width: "100%", height: "100%", borderRadius: "0px" });
    m.style.setProperty("--veil", 1); m.style.setProperty("--over", 1);
    hero.appendChild(done);
  }
  requestAnimationFrame(frame);
}

/* ---------- Tak School character: springs in on arrival, then leans toward the pointer ---------- */
(() => {
  const b = $("[data-buddy]");
  if (!b) return;
  if (BOARD || matchMedia("(prefers-reduced-motion: reduce)").matches) { b.classList.add("is-still"); return; }
  new IntersectionObserver((es, io) => es.forEach(e => {
    if (e.isIntersecting) { b.classList.add("is-in"); io.disconnect(); }
  }), { threshold: 0.35 }).observe(b);
  if (!matchMedia("(hover: hover)").matches) return;           // lean only follows a mouse
  let raf = 0, x = 0;
  addEventListener("pointermove", e => {
    x = e.clientX;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = b.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const lean = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / (innerWidth / 2)));
      b.style.setProperty("--lean", lean.toFixed(3));
    });
  }, { passive: true });
})();

/* ---------- clean address bar: /contact#apply or /contact?program=Creative shows as /contact ----------
   Links still carry the section and program across pages; once the page has used them they are dropped
   from the address bar. Links to a section on the same page scroll there without touching the address. */
(() => {
  if (BOARD) return;
  const smooth = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  const go = (id, behavior) => { const el = id && document.getElementById(decodeURIComponent(id)); if (el) el.scrollIntoView({ behavior, block: "start" }); return !!el; };
  const tidy = () => { if (location.hash || location.search) history.replaceState(history.state, "", location.pathname); };

  const id = location.hash.slice(1);
  tidy();
  if (id && go(id, "auto")) {
    // images and fonts can still resize the page after the jump: keep the section in place
    // for a few seconds, unless the visitor starts scrolling themselves
    let hold = true;
    const stop = () => { hold = false; ro.disconnect(); };
    const ro = new ResizeObserver(() => { if (hold) go(id, "auto"); });
    ro.observe(document.body);
    ["wheel", "touchstart", "keydown", "pointerdown"].forEach(t => addEventListener(t, stop, { once: true, passive: true }));
    addEventListener("load", () => { if (hold) go(id, "auto"); setTimeout(stop, 1500); }, { once: true });
    setTimeout(stop, 6000);
  }

  addEventListener("hashchange", () => { go(location.hash.slice(1), smooth); tidy(); });   // a #section typed or followed on the same page

  document.addEventListener("click", e => {
    const a = e.target.closest("a[href*='#']");
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target === "_blank") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname !== location.pathname || !url.hash) return;
    if (go(url.hash.slice(1), smooth)) {
      e.preventDefault(); tidy();
      const el = document.getElementById(decodeURIComponent(url.hash.slice(1)));        // keep keyboard focus with the jump (skip link)
      if (!el.matches("a,button,input,select,textarea,[tabindex]")) el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
    }
  });
})();
