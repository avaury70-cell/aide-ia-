/* KARSÉO Studio — application de l'atelier (navigateur) */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const csrf = $('meta[name="csrf"]').content;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const state = { decorOrient: 'landscape', ai: null, views: [], projects: [], project: null, sel: null, mode: 'compare', format: '3:2', poll: null, busy: false };
  const STATUS = { queued: 'En attente', processing: 'Traitement…', ready: 'Prête', error: 'Échec', unavailable: 'IA indisponible' };

  async function api(method, url, body, { raw } = {}) {
    const opts = { method, headers: { 'X-CSRF-Token': csrf }, credentials: 'same-origin' };
    if (body instanceof FormData || body instanceof Blob) { opts.body = body; if (body instanceof Blob) opts.headers['Content-Type'] = body.type; }
    else if (body !== undefined) { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
    const res = await fetch(url, opts);
    if (res.status === 401) { location.href = '/connexion'; throw new Error('Session expirée'); }
    if (raw) return res;
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Erreur ${res.status}`);
    return data;
  }

  let toastTimer;
  function toast(msg) {
    let t = $('.toast');
    if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 4200);
  }

  // ------------------------------------------------------------------ navigation
  function route() {
    const h = location.hash.replace(/^#/, '') || 'atelier';
    const [tab, , id] = h.split('/');
    const photos = tab === 'photos';
    $('#vue-atelier').hidden = photos; $('#vue-photos').hidden = !photos;
    $$('.tabs a[data-tab]').forEach((a) => {
      if (a.dataset.tab === (photos ? 'photos' : 'atelier')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (photos) renderLibrary();
    else if (id && (!state.project || state.project.id !== Number(id))) openProject(Number(id));
  }
  window.addEventListener('hashchange', route);

  // ------------------------------------------------------------------ état IA, vues
  async function loadStatus() {
    const st = await api('GET', '/api/studio/etat');
    state.ai = st.ai; state.views = st.views;
    const warn = [];
    if (!st.ai.segment.configured) warn.push(`<div class="note err" style="margin-bottom:16px"><strong>Détourage automatique indisponible.</strong> ${esc(st.ai.segment.message)}</div>`);
    if (!st.ai.plates.configured) warn.push(`<div class="note warn" style="margin-bottom:16px"><strong>Détection automatique des plaques non configurée.</strong> Le cache-plaque se place en un clic dans l’onglet « Cache-plaques » de chaque photo.</div>`);
    $('#aiWarn').innerHTML = warn.join('');
    const def = st.views.find((v) => v.is_default) || st.views[0];
    if (def) $('#showroomPreview').src = `/api/studio/showroom/${def.id}`;
    $('#viewSel').innerHTML = st.views.map((v) => `<option value="${v.id}">${esc(v.name)}${v.is_reference ? '' : ' (aperçu)'}</option>`).join('');
    $('#viewRow').hidden = st.views.length < 2;
  }

  // ------------------------------------------------------------------ projets
  async function loadProjects() {
    state.projects = await api('GET', '/api/studio/projets');
    const n = state.projects.reduce((s, p) => s + p.ready, 0);
    $('#libCount').textContent = n; $('#libCount').hidden = !n;
  }

  async function openProject(id, { keepSel } = {}) {
    try {
      const p = await api('GET', `/api/studio/projets/${id}`);
      state.project = p;
      if (!keepSel || !p.photos.some((x) => x.id === state.sel)) state.sel = p.photos[0]?.id ?? null;
      if (location.hash !== `#atelier/projet/${id}`) history.replaceState(null, '', `#atelier/projet/${id}`);
      $('#emptyState').hidden = true; $('#workState').hidden = false;
      $('#projTitle').value = p.title;
      renderAll();
      schedulePoll();
    } catch (e) { toast(e.message); }
  }

  function closeProject() {
    state.project = null; state.sel = null;
    $('#emptyState').hidden = false; $('#workState').hidden = true;
    history.replaceState(null, '', '#atelier');
    $('#newTitle').value = ''; $('#newTitle').focus();
  }

  function schedulePoll() {
    clearTimeout(state.poll);
    const pending = state.project?.photos.some((p) => p.status === 'queued' || p.status === 'processing');
    if (pending) state.poll = setTimeout(refreshProject, 1500);
  }
  async function refreshProject() {
    if (!state.project) return;
    try {
      const p = await api('GET', `/api/studio/projets/${state.project.id}`);
      const before = selPhoto();
      state.project = p;
      const after = selPhoto();
      renderThumbs(); renderProgress();
      if (!before || !after || before.status !== after.status || before.urls.preview !== after.urls.preview) renderStage();
      if (after && before?.status !== after.status) renderSettings();
      if (!p.photos.some((x) => x.status === 'queued' || x.status === 'processing')) loadProjects();
    } catch { /* nouvelle tentative au prochain cycle */ }
    schedulePoll();
  }

  const selPhoto = () => state.project?.photos.find((p) => p.id === state.sel) || null;

  // ------------------------------------------------------------------ import
  async function upload(files) {
    files = [...files].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    if (!files.length) return toast('Aucune image lisible sélectionnée.');
    if (files.length > 40) { toast('40 photos maximum par import : les premières sont importées.'); files = files.slice(0, 40); }
    try {
      if (!state.project) {
        const created = await api('POST', '/api/studio/projets', { title: $('#newTitle').value });
        await openProject(created.id);
      }
      showProgress(`Envoi de ${files.length} photo${files.length > 1 ? 's' : ''}…`);
      // envoi par paquets de 4 pour rester fluide sur mobile
      for (let i = 0; i < files.length; i += 4) {
        const fd = new FormData();
        files.slice(i, i + 4).forEach((f) => fd.append('photos', f, f.name));
        showProgress(`Envoi ${Math.min(i + 4, files.length)} / ${files.length}…`);
        const r = await api('POST', `/api/studio/projets/${state.project.id}/photos`, fd);
        if (i === 0 && r.ids?.[0]) state.sel = r.ids[0];
      }
      await openProject(state.project.id, { keepSel: true });
      loadProjects();
    } catch (e) {
      renderProgress();
      toast(`Import interrompu : ${e.message}`);
    }
  }

  function bindDrops() {
    $$('[data-files]').forEach((inp) => inp.addEventListener('change', () => { upload(inp.files); inp.value = ''; }));
    $$('[data-drop]').forEach((zone) => {
      zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
      zone.addEventListener('dragleave', () => zone.classList.remove('over'));
      zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); upload(e.dataTransfer.files); });
    });
    // collage depuis le presse-papiers
    document.addEventListener('paste', (e) => {
      const files = [...(e.clipboardData?.files || [])];
      if (files.length && !$('#vue-atelier').hidden) upload(files);
    });
  }

  // ------------------------------------------------------------------ rendu
  function renderAll() { renderThumbs(); renderProgress(); renderStage(); renderSettings(); }

  function renderThumbs() {
    const p = state.project; if (!p) return;
    const ready = p.photos.filter((x) => x.status === 'ready').length;
    $('#photoCount').textContent = `${p.photos.length} photo${p.photos.length > 1 ? 's' : ''} · ${ready} prête${ready > 1 ? 's' : ''}`;
    $('#thumbs').innerHTML = p.photos.map((ph) => `
      <div class="thumb ${ph.id === state.sel ? 'sel' : ''}" data-id="${ph.id}" role="button" tabindex="0" aria-pressed="${ph.id === state.sel}">
        <img src="${ph.urls.preview || `/api/studio/photos/${ph.id}/source?w=200`}" alt="" loading="lazy">
        <div><div class="nm" title="${esc(ph.name)}">${esc(ph.name || 'Photo')}</div><div class="st ${ph.status}">${STATUS[ph.status] || ph.status}</div></div>
        <button class="x" type="button" title="Retirer la photo" aria-label="Retirer ${esc(ph.name)}" data-del="${ph.id}">×</button>
      </div>`).join('') || '<p class="muted small">Aucune photo.</p>';
  }

  function showProgress(msg) { $('#progress').innerHTML = `<div class="progress"><div class="spinner"></div>${esc(msg)}</div>`; }
  function renderProgress() {
    const p = state.project; if (!p) return;
    const pend = p.photos.filter((x) => x.status === 'queued' || x.status === 'processing');
    if (!pend.length) { $('#progress').innerHTML = ''; return; }
    const cur = pend.find((x) => x.status === 'processing');
    showProgress(`${pend.length} photo${pend.length > 1 ? 's' : ''} en cours de traitement${cur?.step ? ' — ' + cur.step : '…'}`);
  }

  function renderStage() {
    const ph = selPhoto();
    const stage = $('#stage');
    $('#photoName').textContent = ph ? ph.name : '';
    $('#tools').innerHTML = ''; $('#stageNotes').innerHTML = '';
    stage.style.aspectRatio = '3 / 2';
    if (!ph) { stage.innerHTML = '<div class="busy">Sélectionnez une photo.</div>'; return; }
    if (ph.status !== 'ready') {
      const failed = ph.status === 'error' || ph.status === 'unavailable';
      stage.innerHTML = `<img class="layer" src="/api/studio/photos/${ph.id}/source?w=1600" alt="Photo originale">
        <div class="busy"><div>${failed ? '' : '<div class="spinner"></div>'}${failed ? 'Traitement non abouti' : esc(ph.step || 'Analyse automatique en cours…')}
        ${failed ? `<p class="small" style="font-weight:500;max-width:46ch;margin:8px auto">${esc(ph.error || '')}</p><button class="btn sm primary" type="button" data-retry="${ph.id}">Relancer automatiquement</button>` : ''}</div></div>`;
      return;
    }
    if (state.mode === 'mask') return maskEditor(ph);
    if (state.mode === 'plates') return plateEditor(ph);
    stage.innerHTML = `
      <img class="layer" src="/api/studio/photos/${ph.id}/source?w=1600" alt="Photo originale">
      <img class="layer after" src="${ph.urls.preview}" alt="Résultat dans le showroom">
      <span class="tag l">Avant</span><span class="tag r">Après</span><div class="bar"></div>
      <input class="compare" type="range" min="0" max="100" value="12" aria-label="Comparaison avant après">`;
    const r = $('.compare', stage);
    const set = () => stage.style.setProperty('--cut', r.value + '%');
    r.addEventListener('input', set); set();
    const notes = [];
    if (ph.settings.plateEnabled) {
      if (ph.plates.length) notes.push(`<div class="note ok">Cache-plaque KARSÉO appliqué (${ph.plates.length}).</div>`);
      else notes.push(`<div class="note warn">${esc(ph.plateNote || 'Aucune plaque masquée.')} Si une immatriculation est visible, ouvrez « Cache-plaques » et cliquez sur « Ajouter un cache-plaque ».</div>`);
    }
    if (ph.maskSource === 'manuel') notes.push('<div class="note">Détourage retouché à la main.</div>');
    if (ph.settings.decor !== 'fixe' && !ph.decor?.landscape) notes.push('<div class="note warn"><strong>Showroom sur mesure à créer.</strong> Aperçu provisoire avec le showroom fixe : suivez les 3 étapes à droite (ChatGPT), puis importez l’image.</div>');
    else if (ph.settings.decor !== 'fixe') notes.push('<div class="note ok">Showroom sur mesure : votre vraie voiture a été recollée exactement à sa place sur le décor créé par l’IA.</div>');
    $('#stageNotes').innerHTML = notes.join('');
  }

  function renderSettings() {
    const ph = selPhoto();
    const ready = ph && ph.status === 'ready';
    $$('#settingsCard input, #settingsCard select, #settingsCard button').forEach((el) => {
      if (!el.closest('.formats') && el.id !== 'dlAll') el.disabled = !ready;
    });
    $('#dlAll').disabled = !state.project?.photos.some((x) => x.status === 'ready');
    if (!ph) return;
    const s = ph.settings;
    $$('[data-set]').forEach((el) => {
      const k = el.dataset.set;
      if (el.type === 'checkbox') el.checked = !!s[k]; else el.value = s[k] ?? (k === 'camera' ? 1.02 : k === 'relight' ? 0.6 : 0);
      showValue(k, s[k]);
    });
    if (ph.viewId) $('#viewSel').value = ph.viewId;
    const ia = s.decor !== 'fixe';
    $$('[data-decor]').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.decor === 'ia') === ia)));
    $$('[data-orient]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.orient === state.decorOrient)));
    $('#decorIa').hidden = !ia; $('#fixeOnly').hidden = ia;
    $('#decorAuto').hidden = !state.ai?.decor?.configured;
    const d = ph.decor || {};
    const lbl = (ok) => (ok ? '<span style="color:#1d7a3a;font-weight:700">✓ importé</span>' : '<span class="muted">à faire</span>');
    $('#decorState').innerHTML = `Décor paysage : ${lbl(d.landscape)} · portrait : ${lbl(d.portrait)}`
      + (d.error ? `<div class="note warn" style="margin-top:6px">${esc(d.error)}</div>` : '');
  }
  function showValue(k, v) {
    const o = $(`output[data-for="${k}"]`); if (!o) return;
    const pct = (x) => `${x > 0 ? '+' : ''}${Math.round(x * 100)} %`;
    o.textContent = { scale: `${Math.round(v * 100)} %`, offsetX: pct(v), offsetY: pct(v), camera: v == null ? 'auto' : `${Math.round(v * 100)} % du véhicule`, relight: `${Math.round(v * 100)} %`, shadow: `${Math.round(v * 100)} %`, reflection: `${Math.round(v * 100)} %`, brightness: pct(v) }[k] ?? v;
  }

  // ------------------------------------------------------------------ réglages
  let patchTimer, patchSeq = 0;
  function queuePatch(body) {
    const ph = selPhoto(); if (!ph) return;
    clearTimeout(patchTimer);
    patchTimer = setTimeout(async () => {
      const seq = ++patchSeq;
      const stage = $('#stage');
      const ov = document.createElement('div'); ov.className = 'busy'; ov.style.background = '#F5F2ED80'; ov.innerHTML = '<div class="spinner"></div>';
      stage.append(ov);
      try {
        const updated = await api('PATCH', `/api/studio/photos/${ph.id}`, body);
        if (seq !== patchSeq) return;
        Object.assign(ph, updated);
        renderThumbs(); renderStage();
      } catch (e) { toast(e.message); ov.remove(); }
    }, 380);
  }
  function bindSettings() {
    $$('[data-set]').forEach((el) => {
      el.addEventListener('input', () => {
        const ph = selPhoto(); if (!ph) return;
        const k = el.dataset.set, v = el.type === 'checkbox' ? el.checked : Number(el.value);
        ph.settings[k] = v; showValue(k, v);
        queuePatch({ settings: { [k]: v } });
      });
    });
    $('#viewSel').addEventListener('change', (e) => queuePatch({ viewId: Number(e.target.value) }));
    $('#resetSettings').addEventListener('click', () => {
      const ph = selPhoto(); if (!ph) return;
      const auto = { scale: 1, offsetX: 0, offsetY: 0, camera: null, shadow: 0.85, reflection: 0.35, brightness: 0, relight: 0.6 };
      Object.assign(ph.settings, auto); renderSettings(); queuePatch({ settings: auto });
    });
    // ---- décor IA
    $$('[data-decor]').forEach((b) => b.addEventListener('click', () => {
      const ph = selPhoto(); if (!ph) return;
      ph.settings.decor = b.dataset.decor; renderSettings(); queuePatch({ settings: { decor: b.dataset.decor } });
    }));
    $$('[data-orient]').forEach((b) => b.addEventListener('click', () => { state.decorOrient = b.dataset.orient; renderSettings(); }));
    $('#dkPhoto').addEventListener('click', () => { const ph = selPhoto(); if (ph) download(`/api/studio/photos/${ph.id}/pour-chatgpt`); });
    $('#dkRef').addEventListener('click', () => download('/api/studio/decor/reference'));
    $('#dkCopy').addEventListener('click', async () => {
      const { text } = await api('GET', `/api/studio/decor/texte?orientation=${state.decorOrient}`);
      try { await navigator.clipboard.writeText(text); toast('Texte copié : collez-le dans ChatGPT avec les 2 images.'); }
      catch { window.prompt('Copiez ce texte :', text); }
    });
    $('#dkImport').addEventListener('click', () => $('#dkFile').click());
    const withBusy = async (label, fn) => {
      const ov = document.createElement('div'); ov.className = 'busy'; ov.innerHTML = `<div><div class="spinner"></div>${esc(label)}</div>`;
      $('#stage').append(ov);
      try { await fn(); } catch (e) { toast(e.message); } finally { ov.parentNode && ov.parentNode.removeChild(ov); }
    };
    $('#dkFile').addEventListener('change', async (e) => {
      const f = e.target.files[0]; e.target.value = '';
      const ph = selPhoto(); if (!f || !ph) return;
      await withBusy('Recalage de votre voiture sur le décor…', async () => {
        const body = f.type ? f : new Blob([f], { type: 'image/png' });
        const updated = await api('POST', `/api/studio/photos/${ph.id}/decor?orientation=${state.decorOrient}`, body);
        Object.assign(ph, updated); renderThumbs(); renderStage(); renderSettings();
        toast('Showroom importé.');
      });
    });
    $('#dkGenerate').addEventListener('click', async () => {
      const ph = selPhoto(); if (!ph) return;
      await withBusy('Création du showroom par l’IA (jusqu’à 1 minute)…', async () => {
        const updated = await api('POST', `/api/studio/photos/${ph.id}/decor/generer?orientation=${state.decorOrient}`);
        Object.assign(ph, updated); renderThumbs(); renderStage(); renderSettings();
      });
    });
    $$('.formats button').forEach((b) => b.addEventListener('click', () => {
      state.format = b.dataset.format;
      $$('.formats button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }));
    $('#dlOne').addEventListener('click', () => {
      const ph = selPhoto(); if (!ph) return;
      download(`/api/studio/photos/${ph.id}/export?format=${encodeURIComponent(state.format)}`);
    });
    $('#dlAll').addEventListener('click', () => {
      if (!state.project) return;
      toast('Préparation du fichier .zip… le téléchargement va démarrer.');
      download(`/api/studio/projets/${state.project.id}/export?formats=${encodeURIComponent(state.format)}`);
    });
  }
  function download(url) {
    const a = document.createElement('a'); a.href = url; a.download = ''; document.body.append(a); a.click(); a.remove();
  }

  // ------------------------------------------------------------------ éditeurs (canvas)
  function loadImage(src) {
    return new Promise((resolve, reject) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => reject(new Error('Image illisible')); i.src = src; });
  }
  function pointer(canvas, e) {
    const r = canvas.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * canvas.width, ((e.clientY - r.top) / r.height) * canvas.height, canvas.width / r.width];
  }

  async function maskEditor(ph) {
    const stage = $('#stage');
    stage.innerHTML = '<div class="busy"><div class="spinner"></div></div>';
    const [img, maskImg] = await Promise.all([loadImage(`/api/studio/photos/${ph.id}/source?w=1600`), loadImage(ph.urls.mask)]).catch((e) => { toast(e.message); return []; });
    if (!img || state.mode !== 'mask' || selPhoto() !== ph) return;
    const W = img.naturalWidth, H = img.naturalHeight;
    stage.style.aspectRatio = `${W} / ${H}`;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    stage.innerHTML = ''; stage.append(canvas);
    // masque → canal alpha (blanc)
    const mask = document.createElement('canvas'); mask.width = W; mask.height = H;
    const mctx = mask.getContext('2d', { willReadFrequently: true });
    mctx.drawImage(maskImg, 0, 0, W, H);
    const id = mctx.getImageData(0, 0, W, H);
    for (let i = 0; i < id.data.length; i += 4) { id.data[i + 3] = id.data[i]; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; }
    mctx.putImageData(id, 0, 0);
    const ctx = canvas.getContext('2d');
    const tint = document.createElement('canvas'); tint.width = W; tint.height = H;
    const tctx = tint.getContext('2d');
    const draw = () => {
      ctx.clearRect(0, 0, W, H); ctx.drawImage(img, 0, 0);
      tctx.globalCompositeOperation = 'source-over'; tctx.clearRect(0, 0, W, H);
      tctx.fillStyle = 'rgba(242,104,24,.55)'; tctx.fillRect(0, 0, W, H);
      tctx.globalCompositeOperation = 'destination-out'; tctx.drawImage(mask, 0, 0);
      ctx.drawImage(tint, 0, 0);
    };
    draw();
    let tool = 'add', size = Math.round(W * 0.025), drawing = false, last = null, changed = false;
    const undo = [];
    const dab = (x, y) => {
      mctx.globalCompositeOperation = tool === 'add' ? 'source-over' : 'destination-out';
      mctx.fillStyle = '#fff'; mctx.strokeStyle = '#fff'; mctx.lineCap = 'round'; mctx.lineWidth = size;
      mctx.beginPath();
      if (last) { mctx.moveTo(last[0], last[1]); mctx.lineTo(x, y); mctx.stroke(); }
      else { mctx.arc(x, y, size / 2, 0, Math.PI * 2); mctx.fill(); }
      last = [x, y]; changed = true; draw();
    };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId); drawing = true; last = null;
      undo.push(mctx.getImageData(0, 0, W, H)); if (undo.length > 12) undo.shift();
      const [x, y] = pointer(canvas, e); dab(x, y);
    });
    canvas.addEventListener('pointermove', (e) => { if (drawing) { const [x, y] = pointer(canvas, e); dab(x, y); } });
    const stop = () => { drawing = false; last = null; };
    canvas.addEventListener('pointerup', stop); canvas.addEventListener('pointercancel', stop);

    $('#tools').innerHTML = `
      <button class="btn sm" type="button" data-tool="add" aria-pressed="true">＋ Ajouter au véhicule</button>
      <button class="btn sm" type="button" data-tool="erase" aria-pressed="false">− Retirer (fond)</button>
      <label style="margin:0;display:flex;gap:8px;align-items:center">Pinceau <input type="range" min="4" max="${Math.round(W * 0.12)}" value="${size}" id="brush"></label>
      <button class="btn sm" type="button" id="mUndo">Annuler</button>
      <button class="btn sm" type="button" id="mReset">Revenir au détourage IA</button>
      <button class="btn sm primary" type="button" id="mSave">Enregistrer le détourage</button>`;
    $('#stageNotes').innerHTML = '<div class="note">Zone orange = fond supprimé. Peignez « Ajouter » sur une partie du véhicule oubliée (roue, rétroviseur, antenne), « Retirer » sur un reste de décor.</div>';
    $$('[data-tool]').forEach((b) => b.addEventListener('click', () => { tool = b.dataset.tool; $$('[data-tool]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }));
    $('#brush').addEventListener('input', (e) => { size = Number(e.target.value); });
    $('#mUndo').addEventListener('click', () => { const d = undo.pop(); if (d) { mctx.putImageData(d, 0, 0); draw(); } });
    $('#mReset').addEventListener('click', async () => {
      try { Object.assign(ph, await api('POST', `/api/studio/photos/${ph.id}/masque/reinitialiser`)); toast('Détourage IA rétabli.'); renderStage(); } catch (e) { toast(e.message); }
    });
    $('#mSave').addEventListener('click', async () => {
      if (!changed) return toast('Aucune retouche à enregistrer.');
      const btn = $('#mSave'); btn.disabled = true; btn.textContent = 'Enregistrement…';
      try {
        const blob = await new Promise((r) => mask.toBlob(r, 'image/png'));
        Object.assign(ph, await api('POST', `/api/studio/photos/${ph.id}/masque`, blob));
        toast('Détourage enregistré, rendu recalculé.');
        setMode('compare');
      } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Enregistrer le détourage'; }
    });
  }

  async function plateEditor(ph) {
    const stage = $('#stage');
    stage.innerHTML = '<div class="busy"><div class="spinner"></div></div>';
    const img = await loadImage(`/api/studio/photos/${ph.id}/source?w=1600`).catch((e) => { toast(e.message); });
    if (!img || state.mode !== 'plates' || selPhoto() !== ph) return;
    const W = img.naturalWidth, H = img.naturalHeight, k = W / ph.width;
    stage.style.aspectRatio = `${W} / ${H}`;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    stage.innerHTML = ''; stage.append(canvas);
    const ctx = canvas.getContext('2d');
    let quads = ph.plates.map((q) => q.map(([x, y]) => [x * k, y * k]));
    let active = quads.length ? 0 : -1, drag = null;
    const draw = () => {
      ctx.drawImage(img, 0, 0);
      quads.forEach((q, i) => {
        ctx.beginPath(); q.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
        ctx.fillStyle = i === active ? 'rgba(23,23,23,.55)' : 'rgba(23,23,23,.35)'; ctx.fill();
        ctx.lineWidth = Math.max(2, W / 500); ctx.strokeStyle = '#F26818'; ctx.stroke();
        if (i === active) q.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, Math.max(7, W / 160), 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); });
      });
    };
    draw();
    const inside = (q, x, y) => { let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [xi, yi] = q[i], [xj, yj] = q[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
    canvas.addEventListener('pointerdown', (e) => {
      const [x, y, s] = pointer(canvas, e); const hit = 18 * s;
      drag = null;
      if (active >= 0) quads[active].forEach(([px, py], j) => { if (!drag && Math.hypot(px - x, py - y) < hit) drag = { q: active, c: j }; });
      if (!drag) { const i = quads.findIndex((q) => inside(q, x, y)); if (i >= 0) { active = i; drag = { q: i, move: [x, y] }; } }
      if (drag) canvas.setPointerCapture(e.pointerId);
      draw();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!drag) return; const [x, y] = pointer(canvas, e);
      if (drag.move) { const dx = x - drag.move[0], dy = y - drag.move[1]; quads[drag.q] = quads[drag.q].map(([px, py]) => [px + dx, py + dy]); drag.move = [x, y]; }
      else quads[drag.q][drag.c] = [Math.max(0, Math.min(W, x)), Math.max(0, Math.min(H, y))];
      draw();
    });
    canvas.addEventListener('pointerup', () => { drag = null; });

    $('#tools').innerHTML = `
      <button class="btn sm" type="button" id="pAdd">＋ Ajouter un cache-plaque</button>
      <button class="btn sm" type="button" id="pDel">Supprimer le cache sélectionné</button>
      <button class="btn sm primary" type="button" id="pSave">Appliquer</button>`;
    $('#stageNotes').innerHTML = `<div class="note">Faites glisser le cache sur la plaque, puis ses 4 coins blancs exactement sur les coins de la plaque : la perspective et la lumière sont adaptées automatiquement.${ph.plateSource === 'ia' ? ' Plaques détectées par l’IA.' : ''}</div>`;
    $('#pAdd').addEventListener('click', () => {
      const w = W * 0.16, h = w / 4.7, cx = W / 2, cy = H * 0.66;
      quads.push([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]]);
      active = quads.length - 1; draw();
    });
    $('#pDel').addEventListener('click', () => { if (active >= 0) { quads.splice(active, 1); active = quads.length - 1; draw(); } });
    $('#pSave').addEventListener('click', async () => {
      const btn = $('#pSave'); btn.disabled = true; btn.textContent = 'Application…';
      try {
        const body = { plates: quads.map((q) => q.map(([x, y]) => [x / k, y / k])) };
        if (quads.length) body.settings = { plateEnabled: true };
        Object.assign(ph, await api('PATCH', `/api/studio/photos/${ph.id}`, body));
        toast(quads.length ? 'Cache-plaque appliqué.' : 'Cache-plaques retirés.');
        setMode('compare'); renderSettings();
      } catch (e) { toast(e.message); btn.disabled = false; btn.textContent = 'Appliquer'; }
    });
  }

  function setMode(m) {
    state.mode = m;
    $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
    renderStage();
  }

  // ------------------------------------------------------------------ photothèque
  async function renderLibrary() {
    await loadProjects().catch(() => {});
    const q = $('#libSearch').value.trim().toLowerCase();
    const list = state.projects.filter((p) => !q || p.title.toLowerCase().includes(q));
    $('#libGrid').innerHTML = list.map((p) => `
      <article class="pcard">
        <button class="media" type="button" data-open="${p.id}" aria-label="Ouvrir ${esc(p.title)}">${p.cover ? `<img src="${p.cover}" alt="" loading="lazy">` : ''}</button>
        <div class="body">
          <span class="badge">${p.ready} rendu${p.ready > 1 ? 's' : ''} HD · ${p.photos} photo${p.photos > 1 ? 's' : ''}</span>
          <span class="t">${esc(p.title)}</span>
          <span class="muted small">${new Date(p.updatedAt.replace(' ', 'T') + 'Z').toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' })}</span>
          <div class="actions">
            <button class="btn sm" type="button" data-open="${p.id}">Ouvrir</button>
            ${p.ready ? `<a class="btn sm" href="/api/studio/projets/${p.id}/export?formats=3:2" download>Télécharger (.zip)</a>` : ''}
            <button class="btn sm" type="button" data-delproj="${p.id}" title="Supprimer ce véhicule et ses photos">Supprimer</button>
          </div>
        </div>
      </article>`).join('') || `<div class="card"><strong>Aucune photo à afficher</strong><p class="muted" style="margin:6px 0 0">Les véhicules traités dans l’atelier apparaîtront ici.</p></div>`;
  }

  // ------------------------------------------------------------------ événements globaux
  function bindGlobal() {
    document.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-del],[data-retry],[data-open],[data-delproj],[data-mode],.thumb');
      if (!t) return;
      if (t.dataset.del) {
        e.stopPropagation();
        if (!confirm('Retirer cette photo (original et rendu) ?')) return;
        try {
          await api('DELETE', `/api/studio/photos/${t.dataset.del}`);
          state.project.photos = state.project.photos.filter((p) => p.id !== Number(t.dataset.del));
          if (state.sel === Number(t.dataset.del)) state.sel = state.project.photos[0]?.id ?? null;
          renderAll(); loadProjects();
        } catch (err) { toast(err.message); }
      } else if (t.dataset.retry) {
        try { await api('POST', `/api/studio/photos/${t.dataset.retry}/relancer`); refreshProject(); } catch (err) { toast(err.message); }
      } else if (t.dataset.open) {
        location.hash = `#atelier/projet/${t.dataset.open}`;
      } else if (t.dataset.delproj) {
        if (!confirm('Supprimer définitivement ce véhicule, ses originaux et ses rendus ?')) return;
        try {
          await api('DELETE', `/api/studio/projets/${t.dataset.delproj}`);
          if (state.project?.id === Number(t.dataset.delproj)) closeProject();
          renderLibrary();
        } catch (err) { toast(err.message); }
      } else if (t.dataset.mode) {
        setMode(t.dataset.mode);
      } else if (t.classList.contains('thumb')) {
        state.sel = Number(t.dataset.id);
        if (state.mode !== 'compare') state.mode = 'compare';
        $$('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === 'compare'));
        renderThumbs(); renderStage(); renderSettings();
      }
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.classList?.contains('thumb')) e.target.click(); });
    $('#newProject').addEventListener('click', closeProject);
    $('#libNew').addEventListener('click', (e) => { e.preventDefault(); closeProject(); location.hash = '#atelier'; });
    $('#libSearch').addEventListener('input', renderLibrary);
    let titleTimer;
    $('#projTitle').addEventListener('input', (e) => {
      clearTimeout(titleTimer);
      titleTimer = setTimeout(() => state.project && api('PATCH', `/api/studio/projets/${state.project.id}`, { title: e.target.value }).then(loadProjects).catch(() => {}), 500);
    });
  }

  // ------------------------------------------------------------------ démarrage
  bindDrops(); bindSettings(); bindGlobal();
  Promise.all([loadStatus(), loadProjects()]).then(route).catch((e) => toast(e.message));
})();
