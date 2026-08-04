'use strict';
/* =========================================================
   PAITHRUKAM TOUR PLANNERS — main.js
   All content is loaded from data/*.json (edit those files).
   Vanilla JS + GSAP (CDN) only.
========================================================= */
var qs = function (s, c) { return (c || document).querySelector(s); };
var qsa = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
var esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); };

var LANG = localStorage.getItem('ptpLang') || 'en';
function L(o) { if (o == null) return ''; if (typeof o === 'string') return o; return o[LANG] || o.en || ''; }

var SITE = null, PKG = null, GAL = null, TES = null;
var wordTimer = null, slideTimer = null, slideIdx = 0, activeCat = 'all', lbIdx = 0, revealIO = null;

var LOGO = '<svg class="logo-svg" viewBox="0 0 100 100" aria-hidden="true">' +
  '<circle cx="50" cy="50" r="40" fill="none" stroke="#1c2757" stroke-width="7" stroke-linecap="round" stroke-dasharray="213 39" transform="rotate(-55 50 50)"/>' +
  '<circle cx="50" cy="50" r="29" fill="none" stroke="#5fb0bc" stroke-width="6" stroke-linecap="round" stroke-dasharray="150 33" transform="rotate(120 50 50)"/>' +
  '<circle cx="50" cy="50" r="18" fill="none" stroke="#96c25c" stroke-width="5" stroke-linecap="round" stroke-dasharray="88 26" transform="rotate(-30 50 50)"/></svg>';

var PAGES = { home: 'index.html', packages: 'packages.html', gallery: 'gallery.html', about: 'about.html', contact: 'contact.html' };
var PLACEHOLDER_IMG = 'assets/placeholder.svg';

function imgTag(src, alt) {
  return '<img loading="lazy" src="' + (src || PLACEHOLDER_IMG) + '" alt="' + esc(alt || '') + '" onerror="this.onerror=null;this.src=\'' + PLACEHOLDER_IMG + '\';">';
}

function loadJSON(file) {
  return fetch('data/' + file, { cache: 'no-store' }).then(function (r) {
    if (!r.ok) throw new Error('Failed to load ' + file);
    return r.json();
  });
}

window.addEventListener('DOMContentLoaded', function () {
  Promise.all([loadJSON('site.json'), loadJSON('packages.json'), loadJSON('gallery.json'), loadJSON('testimonials.json')])
    .then(function (res) {
      SITE = res[0]; PKG = res[1]; GAL = res[2]; TES = res[3];
      document.documentElement.lang = LANG;
      buildHeader(); buildFooter(); buildFloat();
      renderPage();
      setupReveals();
      hidePreloader();
    })
    .catch(function () {
      var box = qs('#dataError');
      if (box) {
        box.hidden = false;
        box.innerHTML = '<strong>Could not load the JSON data files.</strong> If you opened this file directly (file://), serve the folder instead — e.g. run <code>python -m http.server 8000</code> and open <code>http://localhost:8000</code>. On any hosting it works as-is.<br><span>ഡാറ്റ ഫയലുകൾ ലോഡ് ആയില്ല. ഈ ഫോൾഡർ ഒരു ലോക്കൽ സെർവർ വഴി തുറക്കുക (ഉദാ: python -m http.server 8000).</span>';
      }
      hidePreloader();
    });
});

function hidePreloader() {
  var p = qs('#preloader');
  if (!p) return;
  p.classList.add('done');
  setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 800);
}

/* ---------- header / footer / float ---------- */
function buildHeader() {
  var h = qs('#siteHeader'); if (!h || !SITE) return;
  var s = SITE.strings;
  var links = SITE.nav.map(function (n) {
    return '<a class="nav-link' + (n.page === document.body.dataset.page ? ' active' : '') + '" href="' + PAGES[n.page] + '">' + esc(L(n.label)) + '</a>';
  }).join('');
  h.innerHTML =
    '<div class="container header-in">' +
      '<a class="brand" href="index.html">' + LOGO +
        '<span class="brand-text"><strong>' + esc(SITE.brand.name) + '</strong><em>' + esc(L(SITE.brand.tagline)) + '</em></span></a>' +
      '<nav class="nav" id="mainNav">' + links +
        '<div class="nav-actions">' +
          '<button class="lang-btn" data-action="lang">' + (LANG === 'en' ? 'മലയാളം' : 'English') + '</button>' +
          '<a class="btn btn-gold btn-sm" href="tel:' + SITE.contact.phone + '">' + esc(L(s.callNow)) + '</a>' +
        '</div>' +
      '</nav>' +
      '<button class="burger" data-action="menu" aria-label="Menu"><span></span><span></span><span></span></button>' +
    '</div>';
}

function buildFooter() {
  var f = qs('#siteFooter'); if (!f || !SITE) return;
  var s = SITE.strings, c = SITE.contact;
  var catLinks = PKG ? PKG.categories.map(function (cat) {
    return '<a href="packages.html?cat=' + cat.id + '">' + esc(L(cat.label)) + '</a>';
  }).join('') : '';
  f.innerHTML =
    '<div class="container footer-grid">' +
      '<div class="f-col">' + LOGO +
        '<h3>' + esc(SITE.brand.name) + '</h3>' +
        '<p class="f-tag">' + esc(L(SITE.brand.tagline)) + '</p>' +
        '<p class="f-about">' + esc(L(s.footerAbout)) + '</p>' +
        '<div class="socials">' +
          '<a target="_blank" rel="noopener" href="' + SITE.social.facebook + '" aria-label="Facebook">f</a>' +
          '<a target="_blank" rel="noopener" href="' + SITE.social.instagram + '" aria-label="Instagram">ig</a>' +
          '<a target="_blank" rel="noopener" href="' + SITE.social.youtube + '" aria-label="YouTube">yt</a>' +
        '</div></div>' +
      '<div class="f-col"><h4>' + esc(L(s.quickLinks)) + '</h4>' +
        SITE.nav.map(function (n) { return '<a href="' + PAGES[n.page] + '">' + esc(L(n.label)) + '</a>'; }).join('') + '</div>' +
      '<div class="f-col"><h4>' + esc(L(s.ourPackages)) + '</h4>' + catLinks + '</div>' +
      '<div class="f-col"><h4>' + esc(L(s.reachUs)) + '</h4>' +
        '<a href="tel:' + c.phone + '">📞 ' + esc(c.phoneDisplay) + '</a>' +
        '<a href="mailto:' + c.email + '">✉️ ' + esc(c.email) + '</a>' +
        '<a href="#">📍 ' + esc(L(c.location)) + '</a>' +
        '<a href="#">🕘 ' + esc(L(s.officeHours)) + '</a>' +
      '</div>' +
    '</div>' +
    '<div class="footer-bottom"><div class="container">© ' + new Date().getFullYear() + ' ' + esc(SITE.brand.name) + '. ' + esc(L(s.rights)) + '</div></div>';
}

function buildFloat() {
  var w = qs('#waFloat'); if (!w || !SITE) return;
  w.href = 'https://wa.me/' + SITE.contact.whatsapp + '?text=' + encodeURIComponent(L(SITE.strings.waHello));
}

/* ---------- page router ---------- */
function renderPage() {
  var page = document.body.dataset.page;
  if (page === 'home') renderHome();
  else if (page === 'packages') renderPackages();
  else if (page === 'gallery') renderGallery();
  else if (page === 'about') renderAbout();
  else if (page === 'contact') renderContact();
}

function setLang(next) {
  LANG = next;
  localStorage.setItem('ptpLang', LANG);
  document.documentElement.lang = LANG;
  buildHeader(); buildFooter(); buildFloat();
  renderPage();
  setupReveals();
}

/* ---------- HOME ---------- */
function renderHome() {
  var s = SITE.strings, h = SITE.hero;
  var bg = qs('#heroBg'); if (bg) bg.style.backgroundImage = 'url(' + h.image + ')';
  setText('#heroKicker', L(h.kicker));
  var title = qs('#heroTitle');
  if (title) title.innerHTML = esc(L(h.titlePre)) + ' <span class="morph-word" id="morphWord">' + esc(L(h.words[0])) + '</span>';
  setText('#heroSub', L(h.sub));
  var cta = qs('#heroCta');
  if (cta) cta.innerHTML =
    '<a class="btn btn-gold" href="packages.html">' + esc(L(s.explorePackages)) + '</a>' +
    '<a class="btn btn-outline" target="_blank" rel="noopener" href="https://wa.me/' + SITE.contact.whatsapp + '?text=' + encodeURIComponent(L(s.waHello)) + '">' + esc(L(s.talkToUs)) + '</a>';
  var stats = qs('#heroStats');
  if (stats) stats.innerHTML = SITE.stats.map(function (st) {
    return '<div class="stat" data-reveal><strong data-count="' + st.value + '">0</strong><span>' + st.suffix + '</span><em>' + esc(L(st.label)) + '</em></div>';
  }).join('');

  var a = SITE.about;
  var aImg = qs('#aboutImg'); if (aImg) { aImg.src = a.image || PLACEHOLDER_IMG; aImg.onerror = function () { this.src = PLACEHOLDER_IMG; }; }
  setText('#aboutKicker', L(s.aboutKicker));
  setText('#aboutTitle', L(a.title));
  var story = qs('#aboutStory');
  if (story) story.innerHTML = a.story.slice(0, 2).map(function (p) { return '<p>' + esc(L(p)) + '</p>'; }).join('');
  var pts = qs('#aboutPoints');
  if (pts) pts.innerHTML = a.points.map(function (p) { return '<li>' + esc(L(p)) + '</li>'; }).join('');
  var aCta = qs('#aboutCta');
  if (aCta) aCta.innerHTML = '<a class="btn btn-navy" href="about.html">' + esc(L(s.moreAbout)) + '</a><a class="btn btn-gold" href="contact.html">' + esc(L(s.planTrip)) + '</a>';

  setText('#catKicker', L(s.catKicker)); setText('#catTitle', L(s.catTitle)); setText('#catSub', L(s.catSub));
  var cg = qs('#catGrid');
  if (cg) cg.innerHTML = PKG.categories.map(function (cat) {
    var count = PKG.packages.filter(function (p) { return p.category === cat.id; }).length;
    return '<a class="cat-card" data-reveal href="packages.html?cat=' + cat.id + '"><span class="cat-icon">' + cat.icon + '</span><strong>' + esc(L(cat.label)) + '</strong><em>' + count + ' ' + esc(L(s.toursLabel)) + '</em></a>';
  }).join('');

  setText('#featTitle', L(s.featTitle)); setText('#featSub', L(s.featSub));
  var fg = qs('#featGrid');
  if (fg) {
    fg.innerHTML = PKG.packages.slice(0, 3).map(function (p) { return packageCard(p); }).join('');
    revealize(fg);
  }
  var fm = qs('#featMore');
  if (fm) fm.innerHTML = '<a class="btn btn-navy" href="packages.html">' + esc(L(s.viewAll)) + '</a>';

  setText('#testiTitle', L(s.testiTitle)); setText('#testiSub', L(s.testiSub));
  buildSlider();

  setText('#ctaTitle', L(s.ctaTitle)); setText('#ctaSub', L(s.ctaSub));
  var cb = qs('#ctaBtns');
  if (cb) cb.innerHTML =
    '<a class="btn btn-gold" href="contact.html">' + esc(L(s.planTrip)) + '</a>' +
    '<a class="btn btn-outline" href="tel:' + SITE.contact.phone + '">📞 ' + esc(SITE.contact.phoneDisplay) + '</a>';

  startWordMorph();
}

/* ---------- package cards / modal ---------- */
function catLabel(id) {
  var cat = PKG.categories.filter(function (c) { return c.id === id; })[0];
  return cat ? L(cat.label) : id;
}
function waLinkFor(pkg) {
  return 'https://wa.me/' + SITE.contact.whatsapp + '?text=' + encodeURIComponent(L(SITE.strings.waAbout) + ' ' + L(pkg.title));
}
function packageCard(p) {
  var s = SITE.strings;
  return '<article class="card">' +
    '<div class="card-media">' + imgTag(p.image, L(p.title)) + '<span class="tag">' + esc(catLabel(p.category)) + '</span></div>' +
    '<div class="card-body"><h3>' + esc(L(p.title)) + '</h3>' +
    '<p class="card-meta">🗓 ' + p.days + ' ' + esc(L(s.days)) + ' / ' + p.nights + ' ' + esc(L(s.nights)) + '</p>' +
    '<p class="card-desc">' + esc(L(p.desc)) + '</p>' +
    '<div class="card-foot"><p class="price"><em>' + esc(L(s.from)) + '</em>₹' + Number(p.price).toLocaleString('en-IN') + '</p>' +
    '<div class="card-btns"><button class="btn btn-navy btn-sm" data-action="open-modal" data-id="' + p.id + '">' + esc(L(s.details)) + '</button>' +
    '<a class="btn btn-wa btn-sm" target="_blank" rel="noopener" href="' + waLinkFor(p) + '">' + esc(L(s.enquire)) + '</a></div></div></div></article>';
}
function openModal(id) {
  var p = PKG.packages.filter(function (x) { return x.id === id; })[0];
  if (!p) return;
  var s = SITE.strings;
  var body = qs('#modalBody');
  body.innerHTML =
    '<div class="modal-media">' + imgTag(p.image, L(p.title)) + '</div>' +
    '<div class="modal-body"><span class="tag" style="position:static;display:inline-block;margin-bottom:.6rem">' + esc(catLabel(p.category)) + '</span>' +
    '<h3>' + esc(L(p.title)) + '</h3>' +
    '<p class="card-meta">🗓 ' + p.days + ' ' + esc(L(s.days)) + ' / ' + p.nights + ' ' + esc(L(s.nights)) + '</p>' +
    '<p style="margin-top:.7rem">' + esc(L(p.desc)) + '</p>' +
    '<h4 style="margin-top:1rem;color:var(--navy)">' + esc(L(s.highlights)) + '</h4>' +
    '<ul class="hl-list">' + p.highlights.map(function (hl) { return '<li>' + esc(L(hl)) + '</li>'; }).join('') + '</ul>' +
    '<p class="price"><em>' + esc(L(s.from)) + '</em>₹' + Number(p.price).toLocaleString('en-IN') + '</p>' +
    '<div class="btn-row" style="margin-top:1.1rem">' +
      '<a class="btn btn-wa" target="_blank" rel="noopener" href="' + waLinkFor(p) + '">' + esc(L(s.enquire)) + '</a>' +
      '<a class="btn btn-navy" href="tel:' + SITE.contact.phone + '">' + esc(L(s.callNow)) + '</a>' +
    '</div></div>';
  var m = qs('#pkgModal');
  m.hidden = false;
  m.style.display = 'flex';
  m.style.pointerEvents = 'auto';
  document.body.style.overflow = 'hidden';
  requestAnimationFrame(function () { m.classList.add('open'); });
}
function closeModal() {
  var m = qs('#pkgModal'); if (!m || m.hidden) return;
  m.classList.remove('open');
  m.style.pointerEvents = 'none';
  document.body.style.overflow = '';
  setTimeout(function () { m.hidden = true; m.style.display = 'none'; }, 320);
}

/* ---------- PACKAGES page ---------- */
function renderPackages() {
  var s = SITE.strings;
  setText('#pgTitle', L(s.pkgPageTitle)); setText('#pgSub', L(s.pkgPageSub));
  var params = new URLSearchParams(window.location.search);
  if (params.get('cat')) activeCat = params.get('cat');
  renderChips();
  renderPackageGrid(true);
}
function renderChips() {
  var s = SITE.strings, box = qs('#chips'); if (!box) return;
  var html = '<button class="chip' + (activeCat === 'all' ? ' active' : '') + '" data-action="chip" data-cat="all">' + esc(L(s.all)) + '</button>';
  html += PKG.categories.map(function (cat) {
    return '<button class="chip' + (activeCat === cat.id ? ' active' : '') + '" data-action="chip" data-cat="' + cat.id + '">' + cat.icon + ' ' + esc(L(cat.label)) + '</button>';
  }).join('');
  box.innerHTML = html;
}
function renderPackageGrid(animate) {
  var grid = qs('#pkgGrid'); if (!grid) return;
  var list = PKG.packages.filter(function (p) { return activeCat === 'all' || p.category === activeCat; });
  grid.innerHTML = list.map(function (p) { return packageCard(p); }).join('');
  if (animate && window.gsap) {
    gsap.fromTo('#pkgGrid .card', { y: 28, opacity: 0 }, { y: 0, opacity: 1, stagger: 0.08, duration: 0.55, ease: 'power2.out', clearProps: 'all' });
  }
}

/* ---------- GALLERY ---------- */
function renderGallery() {
  var s = SITE.strings;
  setText('#galTitle', L(s.galTitle)); setText('#galSub', L(s.galSub));
  var grid = qs('#galGrid'); if (!grid) return;
  grid.innerHTML = GAL.items.map(function (g, i) {
    return '<figure class="gal-item" data-action="lightbox" data-idx="' + i + '">' + imgTag(g.src, L(g.caption)) + '<figcaption>' + esc(L(g.caption)) + '</figcaption></figure>';
  }).join('');
  revealize(grid);
}
function openLightbox(i) {
  if (!GAL) return;
  lbIdx = (i + GAL.items.length) % GAL.items.length;
  var item = GAL.items[lbIdx];
  qs('#lbImg').src = item.src;
  qs('#lbCap').textContent = L(item.caption);
  var lb = qs('#lightbox');
  lb.hidden = false;
  lb.style.display = 'flex';
  lb.style.pointerEvents = 'auto';
  requestAnimationFrame(function () { lb.classList.add('open'); });
}
function closeLightbox() {
  var lb = qs('#lightbox'); if (!lb || lb.hidden) return;
  lb.classList.remove('open');
  lb.style.pointerEvents = 'none';
  setTimeout(function () { lb.hidden = true; lb.style.display = 'none'; }, 300);
}

/* ---------- ABOUT ---------- */
function renderAbout() {
  var s = SITE.strings, a = SITE.about;
  setText('#abPageTitle', L(s.aboutPageTitle)); setText('#abPageSub', L(s.aboutPageSub));
  var img = qs('#abImg'); if (img) { img.src = a.image || PLACEHOLDER_IMG; img.onerror = function () { this.src = PLACEHOLDER_IMG; }; }
  setText('#abKicker', L(s.aboutKicker)); setText('#abTitle', L(a.title));
  var story = qs('#abStory');
  if (story) story.innerHTML = a.story.map(function (p) { return '<p style="margin-bottom:.8rem">' + esc(L(p)) + '</p>'; }).join('');
  var pts = qs('#abPoints');
  if (pts) pts.innerHTML = a.points.map(function (p) { return '<li>' + esc(L(p)) + '</li>'; }).join('');
  setText('#whyTitle', L(s.whyTitle));
  var wg = qs('#whyGrid');
  if (wg) wg.innerHTML = SITE.whyUs.map(function (w) {
    return '<div class="cat-card" data-reveal><span class="cat-icon">' + w.icon + '</span><strong>' + esc(L(w.title)) + '</strong><p>' + esc(L(w.text)) + '</p></div>';
  }).join('');
  setText('#safeKicker', L(s.safeKicker)); setText('#safeTitle', L(s.safeTitle));
  var sl = qs('#safeList');
  if (sl) sl.innerHTML = SITE.safety.map(function (x) { return '<li>' + esc(L(x)) + '</li>'; }).join('');
  var st = qs('#aboutStats');
  if (st) st.innerHTML = SITE.stats.map(function (x) {
    return '<div class="stat" data-reveal><strong data-count="' + x.value + '">0</strong><span>' + x.suffix + '</span><em>' + esc(L(x.label)) + '</em></div>';
  }).join('');
}

/* ---------- CONTACT ---------- */
function renderContact() {
  var s = SITE.strings, c = SITE.contact;
  setText('#ctPageTitle', L(s.contactPageTitle)); setText('#ctPageSub', L(s.contactPageSub));
  var cards = qs('#contactCards');
  if (cards) cards.innerHTML =
    '<a class="info-card" href="tel:' + c.phone + '"><span class="ic">📞</span><strong>' + esc(L(s.callNow)) + '</strong><span>' + esc(c.phoneDisplay) + '</span></a>' +
    '<a class="info-card" target="_blank" rel="noopener" href="https://wa.me/' + c.whatsapp + '"><span class="ic">💬</span><strong>WhatsApp</strong><span>' + esc(c.phoneDisplay) + '</span></a>' +
    '<a class="info-card" href="mailto:' + c.email + '"><span class="ic">✉️</span><strong>Email</strong><span>' + esc(c.email) + '</span></a>' +
    '<div class="info-card"><span class="ic">📍</span><strong>' + esc(L(s.reachUs)) + '</strong><span>' + esc(L(c.location)) + '</span></div>';
  setText('#formTitle', L(s.formTitle)); setText('#formSub', L(s.formSub));
  setText('#lbName', L(s.form.name)); setText('#lbPhone', L(s.form.phone)); setText('#lbEmail', L(s.form.email));
  setText('#lbDate', L(s.form.date)); setText('#lbPkg', L(s.form.pkg)); setText('#lbMsg', L(s.form.msg));
  setText('#btnSendEmail', L(s.form.sendEmail)); setText('#btnSendWa', L(s.form.sendWa));
  var sel = qs('#fPkg');
  if (sel) sel.innerHTML = '<option value="general">' + esc(L(s.form.general)) + '</option>' +
    PKG.packages.map(function (p) { return '<option value="' + p.id + '">' + esc(L(p.title)) + '</option>'; }).join('');
  var img = qs('#ctImg'); if (img) { img.src = SITE.hero.image || PLACEHOLDER_IMG; img.onerror = function () { this.src = PLACEHOLDER_IMG; }; }
  var form = qs('#enquiryForm');
  if (form) form.onsubmit = function (e) {
    e.preventDefault();
    window.location.href = mailtoFromForm();
  };
}
function formText() {
  var s = SITE.strings;
  var pkgSel = qs('#fPkg');
  var pkgName = pkgSel.value === 'general' ? L(s.form.general) : L((PKG.packages.filter(function (p) { return p.id === pkgSel.value; })[0] || {}).title || '');
  return {
    subject: 'Tour Enquiry — ' + qs('#fName').value,
    body: [
      L(s.form.name) + ': ' + qs('#fName').value,
      L(s.form.phone) + ': ' + qs('#fPhone').value,
      L(s.form.email) + ': ' + (qs('#fEmail').value || '-'),
      L(s.form.date) + ': ' + (qs('#fDate').value || '-'),
      L(s.form.pkg) + ': ' + pkgName,
      L(s.form.msg) + ': ' + (qs('#fMsg').value || '-')
    ].join('\n')
  };
}
function mailtoFromForm() {
  var t = formText();
  return 'mailto:' + SITE.contact.email + '?subject=' + encodeURIComponent(t.subject) + '&body=' + encodeURIComponent(t.body);
}
function sendWaFromForm() {
  var t = formText();
  window.open('https://wa.me/' + SITE.contact.whatsapp + '?text=' + encodeURIComponent(t.body), '_blank');
}

/* ---------- testimonials slider ---------- */
function buildSlider() {
  var box = qs('#testiSlider'), dots = qs('#testiDots');
  if (!box || !TES) return;
  slideIdx = 0;
  box.innerHTML = TES.items.map(function (t, i) {
    return '<blockquote class="slide' + (i === 0 ? ' current' : '') + '"><p>“' + esc(L(t.text)) + '”</p>' +
      '<footer><strong>' + esc(t.name) + '</strong><em>' + esc(L(t.place)) + '</em></footer>' +
      '<span class="stars">' + '★'.repeat(t.rating || 5) + '</span></blockquote>';
  }).join('');
  if (dots) dots.innerHTML = TES.items.map(function (t, i) {
    return '<button class="dot' + (i === 0 ? ' active' : '') + '" data-action="dot" data-idx="' + i + '" aria-label="Slide ' + (i + 1) + '"></button>';
  }).join('');
  if (slideTimer) clearInterval(slideTimer);
  slideTimer = setInterval(function () { stepSlide(1); }, 5200);
}
function stepSlide(d) {
  var slides = qsa('.slide'), dots = qsa('.dot');
  if (!slides.length) return;
  slides[slideIdx].classList.remove('current');
  if (dots[slideIdx]) dots[slideIdx].classList.remove('active');
  slideIdx = (slideIdx + d + slides.length) % slides.length;
  slides[slideIdx].classList.add('current');
  if (dots[slideIdx]) dots[slideIdx].classList.add('active');
}

/* ---------- morph word cycle ---------- */
function startWordMorph() {
  if (wordTimer) clearInterval(wordTimer);
  var el = qs('#morphWord');
  if (!el || !SITE) return;
  var words = SITE.hero.words, i = 0;
  wordTimer = setInterval(function () {
    el.classList.add('out');
    setTimeout(function () {
      i = (i + 1) % words.length;
      el.textContent = L(words[i]);
      el.classList.remove('out');
      el.classList.add('in');
      setTimeout(function () { el.classList.remove('in'); }, 460);
    }, 420);
  }, 2800);
}

/* ---------- reveal + counters ---------- */
function setupReveals() {
  if (!revealIO && 'IntersectionObserver' in window) {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add('in');
          revealIO.unobserve(en.target);
          qsa('[data-count]', en.target).forEach(animateCount);
          if (en.target.hasAttribute('data-count')) animateCount(en.target);
        }
      });
    }, { threshold: 0.15 });
  }
  qsa('[data-reveal]').forEach(function (el) {
    if (el.classList.contains('in')) return;
    if (revealIO) revealIO.observe(el); else el.classList.add('in');
  });
}
function revealize(container) {
  qsa('.card, .gal-item', container).forEach(function (el) { el.setAttribute('data-reveal', ''); });
  setupReveals();
}
function animateCount(el) {
  if (el.dataset.done) return;
  el.dataset.done = '1';
  var target = parseInt(el.getAttribute('data-count'), 10) || 0;
  var t0 = null, dur = 1600;
  function step(t) {
    if (!t0) t0 = t;
    var k = Math.min(1, (t - t0) / dur);
    var eased = 1 - Math.pow(1 - k, 3);
    el.textContent = Math.round(target * eased).toLocaleString('en-IN');
    if (k < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

/* ---------- helpers / events ---------- */
function setText(sel, txt) { var el = qs(sel); if (el) el.textContent = txt; }

document.addEventListener('click', function (e) {
  var overlay = e.target.classList && e.target.classList.contains('modal');
  if (overlay) {
    if (e.target.id === 'pkgModal') closeModal();
    if (e.target.id === 'lightbox') closeLightbox();
    return;
  }
  var t = e.target.closest ? e.target.closest('[data-action]') : null;
  if (!t) return;
  var a = t.getAttribute('data-action');
  if (a === 'menu') { var nv = qs('#mainNav'); if (nv) nv.classList.toggle('open'); }
  else if (a === 'lang') { setLang(LANG === 'en' ? 'ml' : 'en'); }
  else if (a === 'open-modal') { openModal(t.getAttribute('data-id')); }
  else if (a === 'close-modal') { closeModal(); }
  else if (a === 'chip') { activeCat = t.getAttribute('data-cat'); renderChips(); renderPackageGrid(true); }
  else if (a === 'lightbox') { openLightbox(parseInt(t.getAttribute('data-idx'), 10)); }
  else if (a === 'lb-close') { closeLightbox(); }
  else if (a === 'lb-prev') { openLightbox(lbIdx - 1); }
  else if (a === 'lb-next') { openLightbox(lbIdx + 1); }
  else if (a === 'dot') { var d = parseInt(t.getAttribute('data-idx'), 10); var diff = d - slideIdx; stepSlide(diff); }
  else if (a === 'wa-send') { sendWaFromForm(); }
});

document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') { closeModal(); closeLightbox(); }
  if (!qs('#lightbox') || qs('#lightbox').hidden) return;
  if (e.key === 'ArrowLeft') openLightbox(lbIdx - 1);
  if (e.key === 'ArrowRight') openLightbox(lbIdx + 1);
});
