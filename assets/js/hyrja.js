/* Paneli i administratorit ngarkohet vetëm kur duhet: sesion i ruajtur në këtë pajisje, adresa #admin ose hyrja e fshehur.
   Vizitorët nuk e shkarkojnë. Lista e skedarëve është te #admin[data-skedare]. */
(() => {
  'use strict';
  const root = document.getElementById('admin');
  const files = (root?.dataset.skedare || '').split(/\s+/).filter(Boolean);
  if (!files.length) return;
  let task;
  const add = src => new Promise((done, fail) => {
    const style = /\.css(?:\?|$)/.test(src), el = document.createElement(style ? 'link' : 'script');
    if (style) { el.rel = 'stylesheet'; el.href = src; } else { el.async = false; el.src = src; }
    el.onload = done; el.onerror = () => { el.remove(); fail(Error(src)); };
    document.head.append(el);
  });
  const load = () => task ||= Promise.all(files.map(add)).catch(error => {
    task = null;
    window.VK?.toast('Paneli nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.');
    throw error;
  });
  const loaded = () => !!window.VKPanelReady;
  const enter = () => {
    if (loaded()) return;
    if (document.getElementById('menu')?.classList.contains('open')) document.getElementById('burger').click();
    load().then(() => { window.VKPanelReady = true; location.hash = '#admin'; }).catch(() => {});
  };
  const open = () => load().then(() => { window.VKPanelReady = true; }).catch(() => {});
  for (const id of ['secretMark', 'adminEntry']) document.getElementById(id)?.addEventListener('click', enter);
  addEventListener('keydown', e => { if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a' && !loaded()) { e.preventDefault(); enter(); } });
  const hash = () => { if (/^#admin(?:-(?:harta|muzeu|kopertina))?$/.test(location.hash)) open(); };
  addEventListener('hashchange', hash);

  // A ka një sesion të ruajtur? Vetëm shikohet: baza nuk krijohet te vizitorët.
  const saved = () => new Promise(done => {
    let req;
    try { req = indexedDB.open('vk-admin-vault-v1', 1); } catch { return done(false); }
    req.onupgradeneeded = () => req.transaction.abort();
    req.onerror = e => { e.preventDefault(); done(false); };
    req.onsuccess = () => {
      const db = req.result, close = value => { db.close(); done(value); };
      if (!db.objectStoreNames.contains('keys')) return close(false);
      const ask = db.transaction('keys', 'readonly').objectStore('keys').count('active-session');
      ask.onsuccess = () => close(ask.result > 0); ask.onerror = () => close(false);
    };
  });
  const resume = async () => { if (!task && await saved()) open(); };
  addEventListener('storage', e => { if (e.key === 'vk_admin_session_event') resume(); });
  if (typeof BroadcastChannel === 'function') new BroadcastChannel('vk-admin-session').addEventListener('message', resume);
  addEventListener('pageshow', resume);
  if (!document.querySelector('meta[name="vk-public"]')) open(); else { hash(); resume(); }
})();
