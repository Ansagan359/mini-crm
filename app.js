/**
 * MiniCRM — a tiny client tracker for freelancers and small teams.
 *
 * Clients move through a four-stage pipeline (Lead → In touch → Won / Lost)
 * by drag & drop. A small stats bar totals the pipeline value. State lives in
 * localStorage; export dumps the whole thing to JSON. No backend, no account.
 */
(() => {
  'use strict';

  const STORAGE_KEY = 'minicrm.v1';

  const STAGES = [
    { id: 'lead', title: 'Lead', color: '#6b6b70' },
    { id: 'talking', title: 'In touch', color: '#6e56f7' },
    { id: 'won', title: 'Won', color: '#4ade80' },
    { id: 'lost', title: 'Lost', color: '#f76e56' },
  ];

  let state = load();
  let query = '';
  let editingId = null;

  const pipeline = document.getElementById('pipeline');
  const statsBar = document.getElementById('stats');
  const editor = document.getElementById('editor');
  const editorForm = document.getElementById('editorForm');
  const editorTitle = document.getElementById('editorTitle');
  const f = {
    name: document.getElementById('cName'),
    company: document.getElementById('cCompany'),
    contact: document.getElementById('cContact'),
    value: document.getElementById('cValue'),
    stage: document.getElementById('cStage'),
    note: document.getElementById('cNote'),
  };

  // ── Persistence ───────────────────────────────
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) { /* fall through to seed */ }
    return seed();
  }
  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) { /* ignore */ }
  }
  function seed() {
    return {
      clients: [
        { id: uid(), name: 'Aida N.', company: 'Bloom Studio', contact: '@aida', value: 600, stage: 'talking', note: 'Wants a Telegram order bot.', order: 0 },
        { id: uid(), name: 'Marat K.', company: 'AlmaBuild', contact: 'marat@almabuild.kz', value: 850, stage: 'lead', note: 'Corporate site, sent an estimate.', order: 0 },
        { id: uid(), name: 'Dana T.', company: 'Sana Home', contact: '@sanahome', value: 1200, stage: 'won', note: 'Online store — delivered.', order: 0 },
      ],
    };
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }

  // ── Rendering ─────────────────────────────────
  function money(n) { return '$' + Number(n || 0).toLocaleString('en-US'); }

  function renderStats() {
    const total = state.clients.length;
    const active = state.clients.filter((c) => c.stage === 'lead' || c.stage === 'talking').length;
    const won = state.clients.filter((c) => c.stage === 'won');
    const openValue = state.clients
      .filter((c) => c.stage !== 'lost')
      .reduce((s, c) => s + Number(c.value || 0), 0);

    const cards = [
      { value: String(total), label: 'Clients' },
      { value: String(active), label: 'Active' },
      { value: money(openValue), label: 'Pipeline', accent: true },
      { value: money(won.reduce((s, c) => s + Number(c.value || 0), 0)), label: 'Won' },
    ];
    statsBar.innerHTML = '';
    for (const c of cards) {
      const box = el('div', 'stat');
      box.append(el('div', c.accent ? 'stat__value stat__value--accent' : 'stat__value', c.value));
      box.append(el('div', 'stat__label', c.label));
      statsBar.append(box);
    }
  }

  function renderPipeline() {
    pipeline.innerHTML = '';
    const q = query.trim().toLowerCase();

    for (const stage of STAGES) {
      let items = state.clients.filter((c) => c.stage === stage.id);
      if (q) {
        items = items.filter((c) =>
          (c.name + ' ' + c.company + ' ' + c.contact).toLowerCase().includes(q),
        );
      }
      items.sort((a, b) => a.order - b.order);

      const col = el('section', 'stage');
      col.dataset.stage = stage.id;

      const head = el('div', 'stage__head');
      const title = el('div', 'stage__title');
      const dot = el('span', 'stage__dot');
      dot.style.background = stage.color;
      title.append(dot, document.createTextNode(stage.title));
      const sum = el('span', 'stage__sum', money(items.reduce((s, c) => s + Number(c.value || 0), 0)));
      head.append(title, sum);

      const list = el('div', 'stage__list');
      list.dataset.stage = stage.id;
      if (items.length === 0) list.append(el('p', 'empty', q ? 'No matches' : 'Drop a client here'));
      else for (const client of items) list.append(renderClient(client));

      wireDrop(list, col, stage.id);
      col.append(head, list);
      pipeline.append(col);
    }
  }

  function initials(name) {
    return name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?';
  }

  function renderClient(client) {
    const card = el('article', 'client');
    card.dataset.id = client.id;
    card.draggable = true;

    const top = el('div', 'client__top');
    top.append(el('span', 'avatar', initials(client.name)));
    const idBox = el('div', 'client__id');
    idBox.append(el('div', 'client__name', client.name));
    if (client.company) idBox.append(el('div', 'client__company', client.company));
    top.append(idBox);
    card.append(top);

    const meta = el('div', 'client__meta');
    meta.append(el('span', 'client__value', money(client.value)));
    const actions = el('div', 'client__actions');
    actions.append(iconButton('✎', 'Edit', () => openEditor(client.id)));
    actions.append(iconButton('✕', 'Delete', () => removeClient(client.id), true));
    meta.append(actions);
    card.append(meta);

    if (client.note) card.append(el('div', 'client__note', client.note));

    card.addEventListener('dragstart', (e) => {
      card.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', client.id);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
    return card;
  }

  // ── Drag & drop ───────────────────────────────
  function wireDrop(list, col, stageId) {
    const show = (on) => col.classList.toggle('drop-target', on);
    list.addEventListener('dragover', (e) => {
      e.preventDefault();
      show(true);
      const after = cardAfterPoint(list, e.clientY);
      const dragging = document.querySelector('.client.dragging');
      if (!dragging) return;
      if (after == null) list.append(dragging);
      else list.insertBefore(dragging, after);
    });
    list.addEventListener('dragleave', (e) => { if (!list.contains(e.relatedTarget)) show(false); });
    list.addEventListener('drop', (e) => {
      e.preventDefault();
      show(false);
      if (e.dataTransfer.getData('text/plain')) commitOrder(stageId);
    });
  }

  function cardAfterPoint(list, y) {
    const cards = [...list.querySelectorAll('.client:not(.dragging)')];
    let closest = null, closestOffset = Number.NEGATIVE_INFINITY;
    for (const card of cards) {
      const box = card.getBoundingClientRect();
      const offset = y - box.top - box.height / 2;
      if (offset < 0 && offset > closestOffset) { closestOffset = offset; closest = card; }
    }
    return closest;
  }

  function commitOrder(stageId) {
    const list = pipeline.querySelector(`.stage__list[data-stage="${stageId}"]`);
    [...list.querySelectorAll('.client')].forEach((c, index) => {
      const client = state.clients.find((x) => x.id === c.dataset.id);
      if (client) { client.stage = stageId; client.order = index; }
    });
    save();
    render();
  }

  // ── Editor ────────────────────────────────────
  function openEditor(id) {
    editingId = id || null;
    if (id) {
      const c = state.clients.find((x) => x.id === id);
      if (!c) return;
      editorTitle.textContent = 'Edit client';
      f.name.value = c.name;
      f.company.value = c.company;
      f.contact.value = c.contact;
      f.value.value = c.value || '';
      f.stage.value = c.stage;
      f.note.value = c.note;
    } else {
      editorTitle.textContent = 'New client';
      editorForm.reset();
      f.stage.value = 'lead';
    }
    editor.showModal();
    f.name.focus();
  }

  editorForm.addEventListener('submit', (e) => {
    if (!(e.submitter && e.submitter.value === 'save')) return;
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) return;
    const data = {
      name,
      company: f.company.value.trim(),
      contact: f.contact.value.trim(),
      value: Number(f.value.value) || 0,
      stage: f.stage.value,
      note: f.note.value.trim(),
    };
    if (editingId) {
      const c = state.clients.find((x) => x.id === editingId);
      if (c) Object.assign(c, data);
    } else {
      const order = state.clients.filter((x) => x.stage === data.stage).length;
      state.clients.push({ id: uid(), order, ...data });
    }
    save();
    render();
    editor.close();
  });

  function removeClient(id) {
    state.clients = state.clients.filter((c) => c.id !== id);
    save();
    render();
  }

  // ── Topbar ────────────────────────────────────
  document.getElementById('addClient').addEventListener('click', () => openEditor(null));
  document.getElementById('search').addEventListener('input', (e) => {
    query = e.target.value;
    renderPipeline();
  });
  document.getElementById('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'minicrm-export.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  // ── Helpers ───────────────────────────────────
  function render() { renderStats(); renderPipeline(); }
  function el(tag, className, text) {
    const n = document.createElement(tag);
    if (className) n.className = className;
    if (text != null) n.textContent = text;
    return n;
  }
  function iconButton(glyph, label, onClick, danger) {
    const b = el('button', danger ? 'icon-btn icon-btn--danger' : 'icon-btn', glyph);
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    b.addEventListener('click', onClick);
    return b;
  }

  render();
})();
