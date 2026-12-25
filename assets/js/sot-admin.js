/* Kutia "Posto sot" në krye të ballinës, vetëm për administratorin: tekst, foto, video ose PDF në një vend të vetëm.
   Rreshti i parë bëhet titull. Postimi del te "Postimet e ditës" dhe pas 24 orësh kalon vetë në arkiv (sot.js).
   Ruajtja, kontrollet dhe publikimi janë ata të formularit: V.posting te admin.js. */
(() => {
  'use strict';
  const V = window.VK, P = V?.posting, section = document.getElementById('sot');
  if (!P || !section) return;
  const PHOTOS = 10, VIDEO_MB = 25, PDF_MB = 8, KEPT = 'vk_posto';
  const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
  const form = document.createElement('form');
  form.className = 'posto notranslate'; form.translate = false; form.noValidate = true; form.setAttribute('aria-label', 'Posto sot');
  form.innerHTML = `<textarea name="tekst" rows="1" maxlength="8000" aria-label="Çfarë ka sot në Vithkuq?" aria-describedby="postoNdihme" placeholder="Çfarë ka sot në Vithkuq?"></textarea>
    <ul class="posto-media" hidden></ul>
    <div class="posto-rresht">
      <label class="posto-mjet">${icon('M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01')}<span>Foto, video</span><input type="file" name="media" multiple accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/quicktime,video/webm"></label>
      <label class="posto-mjet posto-pdf-mjet" title="Dokument PDF">${icon('M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6')}<span>PDF</span><input type="file" name="pdf" accept="application/pdf,.pdf"></label>
      <select name="lloji" aria-label="Lloji i postimit"><option>Lajm</option><option>Thirrje</option><option>Njoftim</option></select>
      <button class="posto-dergo">Posto</button>
    </div>
    <p class="posto-ndihme" id="postoNdihme">Rreshti i parë bëhet titull. Postimi qëndron këtu 24 orë, pastaj kalon në arkiv.</p>
    <p class="posto-gjendja" role="status"></p>`;
  const el = {text:form.elements.tekst, media:form.elements.media, pdf:form.elements.pdf, kind:form.elements.lloji,
    list:form.querySelector('.posto-media'), send:form.querySelector('.posto-dergo'), state:form.querySelector('.posto-gjendja')};
  let items = [], busy = false, seq = 0;

  const say = (text, bad = false) => { el.state.textContent = text; el.state.classList.toggle('keq', bad); };
  const known = error => error?.posto || /^Error$/.test(error?.name) && error.message || '';
  const stop = text => Object.assign(Error(text), {posto:text});
  const fit = () => { el.text.style.height = 'auto'; if (el.text.scrollHeight) el.text.style.height = el.text.scrollHeight + 'px'; };
  const keep = () => { try { el.text.value.trim() ? sessionStorage.setItem(KEPT, el.text.value) : sessionStorage.removeItem(KEPT); } catch {} };
  function paint() {
    const waiting = items.some(x => !x.ready);
    el.list.hidden = !items.length;
    el.list.replaceChildren(...items.map((x, i) => {
      const li = document.createElement('li'), name = {foto:'foton', video:'videon', pdf:'dokumentin'}[x.kind];
      li.className = 'posto-' + x.kind; li.toggleAttribute('data-punon', !x.ready);
      if (x.cover || x.kind === 'foto' && x.data) { const img = document.createElement('img'); img.src = x.cover || x.data; img.alt = ''; li.append(img); }
      if (x.kind === 'pdf') { const b = document.createElement('b'); b.textContent = x.name; li.append(b); }
      const note = document.createElement('small'); note.textContent = x.ready ? {foto:'', video:'▶ ' + (x.length || 'Video'), pdf:'PDF'}[x.kind] : x.note || '…'; if (note.textContent) li.append(note);
      const drop = document.createElement('button'); drop.type = 'button'; drop.textContent = '✕'; drop.disabled = busy;
      drop.setAttribute('aria-label', `Hiq ${name} ${i + 1}`); drop.onclick = () => { x.cancel?.(); items = items.filter(y => y !== x); paint(); say(''); el.text.focus({preventScroll:true}); };
      li.append(drop);
      return li;
    }));
    el.send.disabled = busy || waiting; el.send.textContent = busy ? 'Po postohet…' : 'Posto';
    el.text.disabled = el.media.disabled = el.pdf.disabled = el.kind.disabled = busy;
  }
  const add = (kind, name) => { const x = {id:++seq, kind, name, ready:false}; items.push(x); paint(); return x; };
  const drop = x => { items = items.filter(y => y !== x); paint(); };

  /* ---------- Videoja: MP4 me H.264, deri në 25 MB, që hapet në çdo telefon ---------- */
  let library;
  const load = () => library ||= new Promise((done, fail) => {
    const script = document.createElement('script'); script.src = section.dataset.skedare;
    script.onload = () => done(window.VKVideo);
    script.onerror = () => { script.remove(); library = null; fail(stop('Mjeti i videos nuk u ngarkua. Kontrollo lidhjen dhe provo sërish.')); };
    document.head.append(script);
  });
  const clock = seconds => Math.floor(seconds / 60) + ':' + String(Math.round(seconds % 60)).padStart(2, '0');
  function jpeg(source, w, h) {
    const k = Math.min(1, 1280 / Math.max(w, h)), c = document.createElement('canvas');
    c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', .84);
  }
  async function prepare(file, x) {
    const L = await load(), input = new L.Input({formats:[L.MP4, L.QTFF, L.WEBM, L.MATROSKA], source:new L.BlobSource(file)});
    let awake;
    try {
      const track = await input.canRead() && await input.getPrimaryVideoTrack();
      if (!track) throw stop('Skedari nuk duket si video. Zgjidh një video MP4 ose MOV.');
      const sound = await input.getPrimaryAudioTrack(), first = Math.max(0, await input.getFirstTimestamp([track])), seconds = await input.computeDuration([track]) - first;
      const w = await track.getDisplayWidth(), h = await track.getDisplayHeight(), codec = await track.getCodec(), opens = await track.canDecode();
      x.length = clock(seconds);
      // Kopertina: një kuadër pas sekondës së parë.
      if (opens) try { const shot = await new L.CanvasSink(track, {}).getCanvas(first + Math.min(1, seconds / 3)); if (shot) { x.cover = jpeg(shot.canvas, shot.canvas.width, shot.canvas.height); paint(); } } catch {}
      const light = codec === 'avc' && Math.max(w, h) <= 1920 && file.size <= (VIDEO_MB - 1) * 1e6;
      if (!light && !opens) throw stop('Ky shfletues nuk e hap dot këtë lloj videoje. Provo nga telefoni ku është filmuar, ose zgjidh një MP4 deri në 25 MB.');
      const room = 23.2e6 * 8 / seconds - 140e3;
      if (!light && room < 380e3) throw stop(`Videoja zgjat ${clock(seconds)} minuta. Zgjidh një deri në 6 minuta.`);
      awake = await navigator.wakeLock?.request('screen').catch(() => null);
      const rate = light ? 0 : (await track.computePacketStats(120).catch(() => null))?.averagePacketRate || 30;
      for (const share of light ? [0] : [1, .7]) {
        const bitrate = Math.round(Math.min(3.2e6, room) * share), side = Math.min(Math.max(w, h), bitrate > 1.5e6 ? 1280 : bitrate > 7e5 ? 960 : 854), even = n => Math.max(2, Math.round(n / 2) * 2);
        const video = light ? {} : {codec:'avc', [w >= h ? 'width' : 'height']:even(side), quality:new L.Quality({bitrate}), forceTranscode:true, ...(rate > 31 ? {frameRate:30} : {})};
        // Të dhënat e fshehura të telefonit (vendndodhja, pajisja) nuk kalojnë te skedari i ri: tags:{}.
        const start = audio => L.Conversion.init({input, output:new L.Output({format:new L.Mp4OutputFormat({fastStart:'in-memory'}), target:new L.BufferTarget()}), tracks:'primary', video, audio, tags:{}, showWarnings:false});
        const uses = (task, one) => task.utilizedTracks.some(t => t.id === one.id);
        let task = await start({codec:'aac'});
        if (sound && !uses(task, sound)) task = await start({});
        if (!task.isValid || !uses(task, track)) throw stop('Ky shfletues nuk e përgatit dot videon. Provo me një Chrome ose Safari të përditësuar.');
        x.mute = !!sound && !uses(task, sound);
        x.cancel = () => { x.gone = true; task.cancel().catch(() => {}); };
        if (x.gone) return;
        let shown = -1;
        task.onProgress = p => { const n = Math.floor(p * 100); if (n === shown) return; shown = n; x.note = n + '%'; const small = el.list.children[items.indexOf(x)]?.querySelector('small'); if (small) small.textContent = x.note; };
        await task.execute();
        const blob = new Blob([task.output.target.buffer], {type:'video/mp4'});
        if (blob.size <= VIDEO_MB * 1e6) return void (x.data = await P.readURL(blob));
      }
      throw stop('Videoja doli më e madhe se 25 MB. Shkurtoje pak dhe provo sërish.');
    } finally { awake?.release?.().catch(() => {}); input.dispose(); }
  }

  async function take(files) {
    if (busy) return;
    say('');
    for (const file of files) {
      const video = /^video\//.test(file.type) || /\.(?:mp4|mov|m4v|webm)$/i.test(file.name), pdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (pdf) { await paper(file); continue; }
      if (video) {
        if (items.some(x => x.kind === 'video')) { say('Një postim mban një video. Hiqe të parën ose posto dy herë.', true); continue; }
        const x = add('video', file.name); x.note = 'Po hapet…'; paint();
        try { await prepare(file, x); if (!x.data) continue; x.ready = true; paint(); if (x.mute) say('Videoja del pa zë: ky shfletues nuk e kthen dot zërin e saj.', true); }
        catch (error) { if (x.gone) continue; drop(x); say(error?.posto || 'Videoja nuk u lexua. Provo një tjetër.', true); }
        continue;
      }
      const problem = P.photoProblem(file);
      if (problem) { say(problem, true); continue; }
      if (items.filter(x => x.kind === 'foto').length >= PHOTOS) { say(`Një postim mban deri në ${PHOTOS} foto.`, true); break; }
      const x = add('foto', file.name);
      try { x.data = await P.resize(file, 1600); if (!/^data:image\/(?:jpeg|png|webp|gif);base64,/.test(x.data)) throw Error(); x.ready = true; paint(); }
      catch { drop(x); say('Fotoja nuk u lexua. Provo një tjetër.', true); }
    }
  }
  async function paper(file) {
    if (items.some(x => x.kind === 'pdf')) return say('Një postim mban një dokument PDF.', true);
    if (file.size > PDF_MB * 1e6) return say(`Dokumenti është ${(file.size / 1e6).toFixed(0)} MB. Lejohen deri në ${PDF_MB} MB.`, true);
    const x = add('pdf', file.name);
    try { x.data = await P.readURL(file.slice(0, file.size, 'application/pdf')); if (!P.isPDF(x.data)) throw Error(); x.ready = true; paint(); }
    catch { drop(x); say('Skedari nuk është një PDF i vlefshëm.', true); }
  }

  /* ---------- Teksti: rreshti i parë është titulli ---------- */
  function headline(text) {
    const all = text.replace(/\r/g, '').trim(), at = all.indexOf('\n'), first = (at < 0 ? all : all.slice(0, at)).trim();
    if ([...first].length <= 90) return [first, at < 0 ? '' : all.slice(at + 1).trim()];
    const sentence = /^.{12,90}?[.!?…](?=\s)/u.exec(first)?.[0];
    if (sentence) return [sentence.replace(/\.$/, ''), all.slice(sentence.length).trim()];
    return [[...first].slice(0, 80).join('').replace(/\s+\S*$/u, '') + '…', all];
  }
  const day = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Tirane'});
  async function send() {
    if (busy || items.some(x => !x.ready)) return;
    const [title, body] = headline(el.text.value), photos = items.filter(x => x.kind === 'foto').map(x => x.data), video = items.find(x => x.kind === 'video'), pdf = items.find(x => x.kind === 'pdf'), now = new Date();
    if (!title && !items.length) { say('Shkruaj diçka ose zgjidh një foto.', true); el.text.focus(); return; }
    const image = video?.cover || photos.shift() || '';
    const row = {id:V.uid(), title:title || (video ? 'Video e ditës' : image ? photos.length ? 'Fotot e ditës' : 'Foto e ditës' : 'Dokument i ditës') + ' · ' + window.VKDaily.written(day.format(now), false),
      kind:el.kind.value, date:day.format(now), body, format:'Auto', image, ...(photos.length ? {photos:photos.map(src => ({caption:'', image:src}))} : {}), video:video?.data || '', attachment:pdf?.data || '',
      instagramUrl:'', pinned:false, visibility:'Publikuar', publishAt:'', publishedAt:now.toISOString()};
    busy = true; paint(); say('');
    try {
      await P.save(row);
      items = []; el.text.value = ''; el.kind.selectedIndex = 0; keep(); fit(); paint();
      if (!P.live) return say('U ruajt në këtë pajisje.');
      say('Po del te faqja…');
      const out = await P.publish();
      say(out ? 'U postua. Pas rreth 1 minute e shohin të gjithë.' : 'Postimi u ruajt në këtë pajisje, por ende nuk ka dalë te faqja. Shtyp “Ruaj & Publiko” për ta provuar sërish.', !out);
    } catch (error) { say(known(error) || 'Postimi nuk u ruajt. Provo sërish.', true); }
    finally { busy = false; paint(); }
  }

  form.addEventListener('submit', e => { e.preventDefault(); send(); });
  form.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && e.target === el.text) { e.preventDefault(); send(); } });
  el.text.addEventListener('input', () => { fit(); keep(); if (el.state.classList.contains('keq')) say(''); });
  for (const input of [el.media, el.pdf]) input.addEventListener('change', () => { const files = [...input.files]; input.value = ''; take(files); });
  form.addEventListener('paste', e => { const files = [...(e.clipboardData?.files || [])]; if (files.length) { e.preventDefault(); take(files); } });
  form.addEventListener('dragover', e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); form.classList.add('mbi'); } });
  form.addEventListener('dragleave', e => { if (!form.contains(e.relatedTarget)) form.classList.remove('mbi'); });
  form.addEventListener('drop', e => { form.classList.remove('mbi'); const files = [...(e.dataTransfer?.files || [])]; if (files.length) { e.preventDefault(); take(files); } });
  try { el.text.value = sessionStorage.getItem(KEPT) || ''; } catch {}
  // sot.js e kërkon kutinë sa herë vizatohet seksioni; ajo mbetet e njëjta, që teksti i nisur të mos humbë.
  window.VKPosto = box => { if (form.parentNode !== box) { box.append(form); fit(); } };
  paint(); window.VKDaily?.render();
})();
