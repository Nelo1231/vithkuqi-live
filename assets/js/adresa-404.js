/* GitHub Pages nuk ka Worker: një adresë e pastër hapet këtu dhe kalon te forma me parametra. */
(() => {
  'use strict';
  const root = '/vithkuqi-live/';
  if (!location.pathname.startsWith(root)) return;
  const route = VKAdresa.parse('/' + location.pathname.slice(root.length));
  if (!route) return;
  const query = new URLSearchParams(location.search);
  if (route.redirect) return location.replace(root + route.redirect.slice(1) + location.search);
  if (route.cat) query.set(route.slug ? 'vendi' : 'kategoria', route.slug || route.cat);
  const page = route.page || (route.kind && VKAdresa.PARENT[route.kind]);
  if (page) query.set('faqja', page);
  if (route.kind) { query.set('lloji', route.kind); query.set('id', route.slug); }
  const tail = query.toString();
  location.replace(root + (route.file === 'index' ? 'index.html' : route.file + '.html') + (tail ? '?' + tail : ''));
})();
