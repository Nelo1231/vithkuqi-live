/* Shkruan vetëm fushat e tekstit. Emrat, datat, mediat dhe koordinatat mbeten siç janë. */
(() => {
  'use strict';
  // Firma e një versioni për krahasim lokal, pa rol në autentikim.
  function fingerprint(text = '') {
    let hash = 2166136261;
    for (const byte of new TextEncoder().encode(text)) hash = Math.imul(hash ^ byte, 16777619);
    return text.length + '-' + (hash >>> 0).toString(16);
  }

  const incoming = [];
  for (const [section, items] of [['figures',window.VK_BIO], ['quarters',window.VK_HISTORY]]) {
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (!item?.id || !item.name) continue;
      for (const k of section === 'figures' ? ['short','bio'] : ['history']) {
        if (typeof item[k] !== 'string' || !item[k].trim() || !item.base?.[k]) continue;
        const stamp = fingerprint(item[k]);
        if (stamp !== item.base[k]) incoming.push({section,item,k,stamp,key:section+'/'+item.id+'/'+k});
      }
    }
  }

  function target(data, {section,item}) {
    if (section === 'figures') return data.figures?.find(f => f.id === item.id);
    return data.atlasEdits?.find(e => e.id === item.id && typeof e.history === 'string')
      || data.quarters?.[item.name];
  }

  function merge(data) {
    const changed = [];
    for (const row of incoming) {
      const {item,key,k,stamp} = row, obj = target(data, row);
      if (!obj) continue;
      const desired = item[k], resolved = data.textChoices?.[key] === stamp;
      // Pas ruajtjes së parë, baza është versioni i fundit i bashkuar automatikisht.
      const base = data.textVersions?.[key] || item.base[k];
      if (!resolved && fingerprint(obj[k] || '') === base) obj[k] = desired;
      if (obj[k] === desired && data !== window.VK_DATA) {
        (data.textVersions ||= {})[key] = stamp;
      }
      changed.push({...row,obj,conflict:obj[k] !== desired && !resolved});
    }
    return changed;
  }

  // Pikat e atlasit lexohen para hapjes së IndexedDB. Ndryshimet lokale
  // shfaqen në një kopje të përkohshme, pa sajuar redaktime për eksport.
  function atlas(edits=[], textChoices, quarters={}, textVersions={}) {
    const copy = edits.map(e => ({...e}));
    const local = Object.fromEntries(Object.entries(quarters).map(([name,q]) => [name,{...q}]));
    merge({atlasEdits:copy, textChoices, quarters:local, textVersions:{...textVersions}});
    for (const p of window.VITHKUQ.points) {
      if (p.cat !== 'Lagje') continue;
      const name = p.alias || p.name, history = local[name]?.history;
      if (typeof history !== 'string' || history === window.VK_DATA.quarters?.[name]?.history) continue;
      const id = p.id || 'p-'+p.u+'-'+p.v;
      const row = copy.find(e => e.id === id);
      if (row) row.history ??= history;
      else copy.push({id, name:p.name, cat:p.cat, xy:p.xy, history});
    }
    return copy;
  }

  // Ruaj kopjen fillestare të data.js para bashkimit lokal, që hyrja live admini ta krahasojë saktë me GitHub-in.
  const rawData = JSON.stringify(window.VK_DATA);
  merge(window.VK_DATA);
  window.VKEditorial = {merge,atlas,fingerprint,rawData};
})();
