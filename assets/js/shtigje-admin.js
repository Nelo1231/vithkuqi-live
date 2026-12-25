/* Krijimi i shtigjeve nga paneli: ndjekja e rrugëve të hartës, skedar GPX/KML/GeoJSON dhe regjistrimi duke ecur.
   Ngarkohet vetëm te redaktuesi i hartës, pas shtigje.js. */
window.VKShtegAdmin = tools => {
  'use strict';
  const {pane, status, limit, inZone, finish} = tools;
  const S = window.VKShteg, KEY = 'vk_shteg_ecje', MAX = 2000;
  const read = () => { try { const rows = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(rows) ? rows : []; } catch { return []; } };
  // Regjistrimi ruhet vetëm në këtë pajisje, që një telefon i mbyllur gjatë rrugës të mos e humbë.
  const keep = rows => { try { rows.length ? localStorage.setItem(KEY, JSON.stringify(rows)) : localStorage.removeItem(KEY); } catch {} };
  const fit = points => { let gap = 1.5, rows = S.simplify(points, gap); while (rows.length > MAX) rows = S.simplify(points, gap *= 1.6); return rows.map(p => p.map(v => +v.toFixed(6))); };
  function take(points, name) {
    if (points.length < 2) return status('Duhen të paktën dy pika.');
    const outside = points.filter(p => !inZone(p)).length;
    if (outside) return status(outside === points.length ? 'Shtegu nuk është në zonën e Vithkuqit.' : outside + ' pika dalin jashtë zonës së hartës. Prite skedarin te kufiri dhe provo sërish.');
    finish(fit(points), name);
    return true;
  }
  async function file(blob) {
    if (!blob) return;
    if (blob.size > 12_000_000) return status('Skedari është mbi 12 MB. Eksporto vetëm këtë shteg dhe provo sërish.');
    if (!blob.size) return status('Skedari është bosh.');
    try {
      const found = S.read(await blob.text());
      if (take(found.points, found.name) && found.parts > 1) limit('Skedari ka ' + found.parts + ' vija të ndara. U mor më e gjata.');
    } catch (error) { status([SyntaxError, TypeError, RangeError].some(kind => error instanceof kind) || error?.name === 'NotReadableError' ? 'Skedari nuk lexohet. Duhet GPX, KML ose GeoJSON.' : error.message); }
  }

  let watch = null, lock = null, rows = read(), used = false;
  const length = () => rows.reduce((sum, p, i) => i ? sum + S.near(p, rows[i - 1]) : 0, 0);
  async function awake() { try { lock = await navigator.wakeLock?.request('screen'); } catch {} }
  const again = () => { if (watch !== null && !document.hidden) awake(); };
  function stop() {
    if (watch === null) return;
    navigator.geolocation.clearWatch(watch); watch = null;
    lock?.release?.().catch(() => {}); lock = null; document.removeEventListener('visibilitychange', again); label();
  }
  const {walk, done, drop} = pane;
  function label() {
    const on = watch !== null, saved = rows.length > 1;
    walk.textContent = on ? 'Pusho' : saved ? 'Vazhdo regjistrimin' : 'Regjistro duke ecur';
    walk.setAttribute('aria-pressed', String(on));
    done.hidden = drop.hidden = !saved; pane.others.forEach(el => { el.disabled = on; });
  }
  function start() {
    if (!navigator.geolocation) return status('Ky shfletues nuk jep vendndodhjen.');
    status('Po kërkoj sinjalin GPS…'); awake(); document.addEventListener('visibilitychange', again);
    watch = navigator.geolocation.watchPosition(({coords}) => {
      const p = [+coords.latitude.toFixed(6), +coords.longitude.toFixed(6)], sharp = Math.round(coords.accuracy);
      if (coords.accuracy > 30) return status('Sinjal i dobët (±' + sharp + ' m). Prit pak ose dil në vend të hapur.');
      if (!inZone(p)) return status('Je jashtë zonës së hartës së Vithkuqit.');
      if (!rows.length || S.near(rows.at(-1), p) >= Math.max(4, coords.accuracy / 2)) { rows.push(p); keep(rows); label(); pane.trace(rows); }
      status('Po regjistroj · ' + S.metres(length()) + ' · saktësia ±' + sharp + ' m. Mbaje ekranin ndezur.');
    }, error => {
      if (error.code === 1) { stop(); return status('Shfletuesi nuk e lejoi vendndodhjen. Lejoje te cilësimet e faqes dhe provo sërish.'); }
      status('Sinjali GPS humbi. Regjistrimi vazhdon sapo të kthehet.');
    }, {enableHighAccuracy:true, maximumAge:0, timeout:30000});
    label();
  }
  walk.onclick = () => { if (watch === null) start(); else { stop(); status('Në pushim · ' + S.metres(length())); } };
  done.onclick = () => { stop(); if (take(rows, '')) used = true; };
  drop.onclick = () => { if (!confirm('Të fshihet regjistrimi i paruajtur?')) return; stop(); rows = []; keep(rows); pane.trace(rows); label(); status(''); };
  label();
  if (rows.length > 1) { pane.trace(rows); status('Ka një regjistrim të paruajtur: ' + S.metres(length()) + '.'); }
  // "saved" thirret kur shtegu u ruajt ose u anulua me dashje. Kopja në pajisje fshihet vetëm nëse ai shteg erdhi prej saj.
  return {file, stop, saved() { if (used) { rows = []; keep(rows); } }};
};
