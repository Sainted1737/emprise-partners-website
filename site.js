{
 /* ------------------------------------------------------------------
    FORM CONNECTION — edit these two lines to connect your company app.
    Each form posts JSON to its own address. Leave one blank ('') to
    keep that form in "not connected" mode. See README.md for details.
    ------------------------------------------------------------------ */
 const FORM_ENDPOINTS = {
  vendor:  'https://emprise-partners-ops-division.lovable.app/api/public/website-leads',   // Trade partner interest form (partners.html)
  inquiry: 'https://emprise-partners-ops-division.lovable.app/api/public/website-leads'    // Agency / client inquiry form (contact.html)
 };
 // Optional: extra headers your app requires (for example an API key or anon key).
 const FORM_HEADERS = {};


 // Motion: header shadow on scroll, and sections fade up as they come into view.
 const head = document.querySelector('header');
 const onScroll = () => head && head.classList.toggle('scrolled', scrollY > 8);
 addEventListener('scroll', onScroll, { passive: true }); onScroll();
 if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const sel = 'main section:not(.hero):not(.phero) :is(h2, .lede, .tile, .proj, .svc, .facts > div, .cols > div, .trades > div, .steps li, .checks li, .codes, details, .info > div, .agencies, .aboutimg)';
  // Reveal with a one-time animation, then remove the reveal classes so hover effects work normally.
  const show = el => {
   el.classList.add('in');
   const done = e => { if (e.target !== el) return; el.removeEventListener('animationend', done); el.classList.remove('rv', 'in'); el.style.animationDelay = ''; };
   el.addEventListener('animationend', done);
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { show(e.target); io.unobserve(e.target); } }), { rootMargin: '0px 0px -15% 0px' });
  const seen = new Map();
  for (const el of document.querySelectorAll(sel)) {
   if (el.closest('form') || el.parentElement.closest('.rv')) continue;
   const n = seen.get(el.parentElement) || 0; seen.set(el.parentElement, n + 1);
   el.style.animationDelay = Math.min(n, 5) * 150 + 'ms';
   el.classList.add('rv');
   // Anything already on screen when the page opens shows right away, so no gaps appear.
   if (el.getBoundingClientRect().top < innerHeight) show(el); else io.observe(el);
  }
 }
 // Hero photo follows the visitor's local time: day 6am-6pm, night otherwise.
 const hero = document.querySelector('.hero');
 if (hero) { const h = new Date().getHours(); if (h < 6 || h >= 18) hero.classList.add('night'); }
 // Motion: hold the opening animation until the banner photo has loaded, so visitors see it play.
 const banner = document.querySelector('.hero, .phero');
 if (banner) {
  document.documentElement.classList.add('wait');
  const go = () => document.documentElement.classList.remove('wait');
  const url = (getComputedStyle(banner).backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
  if (url) { const im = new Image(); im.onload = im.onerror = () => requestAnimationFrame(go); im.src = url; } else go();
  setTimeout(go, 2500);
 }

 // Mobile menu
 const menu = document.getElementById('menu'), links = document.getElementById('links');
 if (menu) {
  menu.addEventListener('click', () => { const o = links.classList.toggle('open'); menu.setAttribute('aria-expanded', o); });
  links.addEventListener('click', e => { if (e.target.tagName === 'A') { links.classList.remove('open'); menu.setAttribute('aria-expanded', false); } });
 }

 // Vendor form: "Other" trade reveals a required "Your service" field.
 for (const sel of document.querySelectorAll('select[name=trade]')) {
  const box = sel.form.querySelector('.other-trade'), inp = box && box.querySelector('input');
  if (!box) continue;
  const sync = () => { const on = sel.value === 'Other'; box.hidden = !on; inp.required = on; if (!on) inp.value = ''; };
  sel.addEventListener('change', sync); sel.form.addEventListener('reset', () => setTimeout(sync)); sync();
 }

 // Form submission
 const loadedAt = Date.now();
 for (const f of document.querySelectorAll('form[data-form]')) {
  f.addEventListener('submit', async e => {
   e.preventDefault();
   const thanks = f.dataset.form === 'inquiry' ? 'Thank you. Emprise Partners will respond within one business day.' : 'Thank you. Emprise Partners will be in touch soon.';
   const ok = f.querySelector('.ok'), btn = f.querySelector('button[type=submit]');
   if (!f.checkValidity()) { f.reportValidity(); return; }
   // Spam trap: bots fill the hidden "website" field or submit instantly; pretend success and drop it.
   if ((f.querySelector('[name=website]')?.value || '') !== '' || Date.now() - loadedAt < 3000) {
    ok.textContent = thanks; ok.classList.add('show'); f.reset(); return;
   }
   const fd = new FormData(f);
   const data = Object.fromEntries(fd);
   delete data.website;
   if (!(data.company_website || '').trim()) delete data.company_website; else data.company_website = data.company_website.trim();
   // Your app expects trade "Other" plus the typed service in other_trade.
   if (data.trade === 'Other') data.other_trade = (data.other_trade || '').trim();
   else delete data.other_trade;
   data.consent = fd.has('consent');
   data.form = f.dataset.form;                 // "vendor" or "inquiry"
   data.submitted_at = new Date().toISOString();
   data.page = location.pathname;
   const url = FORM_ENDPOINTS[data.form];
   const show = msg => { ok.textContent = msg; ok.classList.add('show'); };
   if (!url) { show('This form is not connected yet, so nothing was sent. Please call 800.254.0658 or email info@emprise-partners.com.'); return; }
   btn.disabled = true;
   try {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', ...FORM_HEADERS }, body: JSON.stringify(data) });
    if (!r.ok) {
     const j = await r.json().catch(() => null);
     if (r.status === 400 && j && j.error) { show(j.error); return; }
     throw new Error(r.status);
    }
    show(thanks);
    f.reset();
   } catch (err) {
    show('Something went wrong. Please call 800.254.0658 or email info@emprise-partners.com.');
   } finally { btn.disabled = false; }
  });
 }

 // Help widget: three paths that point visitors to the right page.
 const hw = document.getElementById('hw');
 if (hw) {
  const panel = document.getElementById('hw-panel'), launch = document.getElementById('hw-launch'), label = launch.querySelector('span');
  const show = name => { for (const el of panel.querySelectorAll('[data-hw-screen]')) el.hidden = el.dataset.hwScreen !== name; };
  const setOpen = o => {
   panel.hidden = !o; launch.setAttribute('aria-expanded', o); label.textContent = o ? 'Close' : 'How can we help?';
   if (o) { show('home'); panel.querySelector('.hw-path').focus(); }
  };
  launch.addEventListener('click', () => setOpen(panel.hidden));
  panel.querySelector('[data-hw-close]').addEventListener('click', () => { setOpen(false); launch.focus(); });
  panel.addEventListener('click', e => {
   const b = e.target.closest('[data-hw-go]'); if (!b) return;
   show(b.dataset.hwGo); const s = panel.querySelector(`[data-hw-screen="${b.dataset.hwGo}"]`); (s.querySelector('.hw-path, .hw-back') || s).focus();
  });
  panel.addEventListener('click', e => { if (e.target.closest('a[href*="#"]')) setOpen(false); });
  hw.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { setOpen(false); launch.focus(); } });
 }
}
