/* Brokerage Triage dashboard — vanilla JS SPA. */
(() => {
  const $ = (sel) => document.querySelector(sel);
  let idToken = null; // Google ID token (prod); null in dev
  let cfg = null;

  // ── auth-aware fetch ────────────────────────────────────────────────────────
  async function api(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    if (idToken) headers['Authorization'] = 'Bearer ' + idToken;
    const res = await fetch('/api' + path, Object.assign({}, opts, { headers }));
    if (res.status === 401 || res.status === 403) {
      showLogin();
      throw new Error('auth required');
    }
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
    return res.json();
  }

  // ── bootstrap: decide dev vs google sign-in ─────────────────────────────────
  async function boot() {
    const b = await fetch('/bootstrap').then((r) => r.json());
    if (b.devMode) {
      banner('DEV MODE — auth bypassed, replies are NOT sent');
      return start();
    }
    if (b.googleClientId && window.google) {
      window.google.accounts.id.initialize({
        client_id: b.googleClientId,
        callback: (resp) => {
          idToken = resp.credential;
          $('#login').classList.add('hidden');
          start();
        },
      });
      window.google.accounts.id.renderButton($('#gbtn'), { theme: 'filled_blue', size: 'large' });
      showLogin();
    } else {
      showLogin();
      $('#gbtn').textContent = 'Google sign-in is not configured.';
    }
  }

  function banner(text) {
    const d = document.createElement('div');
    d.className = 'dev-banner';
    d.textContent = text;
    document.body.prepend(d);
  }
  function showLogin() {
    $('#login').classList.remove('hidden');
    $('#app').classList.add('hidden');
  }

  async function start() {
    $('#login').classList.add('hidden');
    $('#app').classList.remove('hidden');
    const me = await api('/me');
    $('#who').textContent = me.actor;
    cfg = await api('/config');
    await Promise.all([loadSummary(), loadTasks()]);
  }

  // ── counters ────────────────────────────────────────────────────────────────
  async function loadSummary() {
    const c = await api('/summary');
    $('#counters').innerHTML = [
      counter('Policy changes', c.policyChanges, c.policyChanges ? 'alarm' : ''),
      counter('Open claims', c.claims, c.claims ? 'alarm' : ''),
      counter('Overdue', c.overdue, c.overdue ? 'alarm' : ''),
      counter('Needs classification', c.needsClassification, c.needsClassification ? 'warn' : ''),
    ].join('');
  }
  const counter = (label, n, cls) =>
    `<div class="counter ${cls}"><div class="n">${n}</div><div class="l">${label}</div></div>`;

  // ── board ───────────────────────────────────────────────────────────────────
  function multi(sel) {
    return [...$(sel).selectedOptions].map((o) => o.value);
  }
  async function loadTasks() {
    const params = new URLSearchParams();
    const cats = multi('#f-category');
    const urg = multi('#f-urgency');
    if (cats.length) params.set('category', cats.join(','));
    if (urg.length) params.set('urgency', urg.join(','));
    if ($('#f-assignee').value.trim()) params.set('assignee', $('#f-assignee').value.trim());
    params.set('open', $('#f-open').checked ? 'true' : 'false');
    const { tasks } = await api('/tasks?' + params.toString());
    renderList(tasks);
  }

  function esc(s) {
    return (s ?? '').toString().replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  function renderList(tasks) {
    if (!tasks.length) {
      $('#list').innerHTML = '<p style="color:var(--muted)">No tasks match.</p>';
      return;
    }
    $('#list').innerHTML = tasks
      .map((t) => {
        const who = esc(t.client_name || t.message.raw_from);
        const cls = ['card', t.overdue ? 'overdue' : t.protected ? 'pin' : ''].join(' ');
        const badges = [
          `<span class="badge cat">${t.category}</span>`,
          t.urgency === 'high' ? '<span class="badge high">high</span>' : '',
          t.overdue ? '<span class="badge overdue">overdue</span>' : '',
          t.needs_human_classification ? '<span class="badge needs">needs review</span>' : '',
          `<span class="badge status">${t.status}</span>`,
          t.assigned_to ? `<span class="badge">${esc(t.assigned_to)}</span>` : '',
        ].join('');
        return `<div class="${cls}" data-id="${t.id}">
          <div class="meta">
            <div class="top"><span class="who">${who}</span>${badges}</div>
            <div class="act">${esc(t.requested_action)}</div>
          </div></div>`;
      })
      .join('');
    [...document.querySelectorAll('.card')].forEach((el) =>
      el.addEventListener('click', () => openDetail(el.dataset.id))
    );
  }

  // ── detail drawer ───────────────────────────────────────────────────────────
  async function openDetail(id) {
    const { task, audit } = await api('/tasks/' + id);
    await api('/tasks/' + id + '/review', { method: 'POST' }).catch(() => {});
    const staff = (cfg && cfg.staffEmails) || [];
    const det = $('#detail');
    det.innerHTML = `
      <button class="close" onclick="window.__closeDetail()">✕</button>
      <h2>${esc(task.client_name || task.message.raw_from)}</h2>
      <div><span class="badge cat">${task.category}</span>
        <span class="badge ${task.urgency === 'high' ? 'high' : ''}">${task.urgency}</span>
        ${task.overdue ? '<span class="badge overdue">overdue</span>' : ''}
        <span class="badge status">${task.status}</span>
        <span class="badge">conf ${Math.round(task.confidence * 100)}%</span></div>

      <div class="section"><h3>Requested action</h3><div>${esc(task.requested_action)}</div></div>

      <div class="section"><h3>Original message</h3>
        <div class="orig">From: ${esc(task.message.raw_from)}
Subject: ${esc(task.message.raw_subject)}${task.message.is_forwarded_whatsapp ? '\n[forwarded WhatsApp]' : ''}

${esc(task.message.body_text)}</div></div>

      <div class="section"><h3>Extracted details</h3>
        <dl class="kv">
          <dt>Policy ref</dt><dd>${esc(task.policy_reference || '—')}</dd>
          <dt>Priority</dt><dd>${task.priority}</dd>
        </dl>
        <pre>${esc(JSON.stringify(task.extracted_details, null, 2))}</pre></div>

      ${task.missing_info && task.missing_info.length ? `<div class="section"><h3>Missing info</h3>
        <ul class="miss">${task.missing_info.map((m) => `<li>${esc(m)}</li>`).join('')}</ul></div>` : ''}

      <div class="section"><h3>Draft reply (editable)</h3>
        <textarea id="reply">${esc(task.suggested_reply)}</textarea>
        <div class="actions">
          <button class="primary" id="btn-send">Approve &amp; send reply</button>
          <button id="btn-send-done">Send &amp; mark done</button>
        </div></div>

      <div class="section"><h3>Workflow</h3>
        <div class="actions">
          ${task.category === 'policy_change' ? '<button class="ok" id="btn-actioned">Mark policy change actioned</button>' : ''}
          <select id="assignee">${['', ...staff].map((s) => `<option value="${esc(s)}" ${s === task.assigned_to ? 'selected' : ''}>${s || '— assign to —'}</option>`).join('')}</select>
          <button id="btn-assign">Assign</button>
          <button id="btn-snooze">Snooze 1 day</button>
          <button class="danger" id="btn-dismiss">Dismiss</button>
        </div></div>

      <div class="section"><h3>Audit trail</h3>
        <ul class="audit">${audit.map((a) => `<li>${new Date(a.created_at).toLocaleString()} — <b>${esc(a.actor)}</b> ${esc(a.action)}</li>`).join('')}</ul></div>
    `;
    det.classList.remove('hidden');
    $('#overlay').classList.remove('hidden');

    const reply = () => $('#reply').value;
    const act = async (fn) => { try { await fn(); window.__closeDetail(); await refresh(); } catch (e) { alert(e.message); } };

    $('#btn-send').onclick = () => act(() => api('/tasks/' + id + '/approve-reply', { method: 'POST', body: JSON.stringify({ body: reply(), final_status: 'awaiting_client' }) }));
    $('#btn-send-done').onclick = () => act(() => api('/tasks/' + id + '/approve-reply', { method: 'POST', body: JSON.stringify({ body: reply(), final_status: 'done' }) }));
    const actioned = $('#btn-actioned');
    if (actioned) actioned.onclick = () => act(() => api('/tasks/' + id + '/mark-actioned', { method: 'POST' }));
    $('#btn-assign').onclick = () => act(() => api('/tasks/' + id + '/assign', { method: 'POST', body: JSON.stringify({ assignee: $('#assignee').value }) }));
    $('#btn-snooze').onclick = () => act(() => api('/tasks/' + id + '/snooze', { method: 'POST', body: JSON.stringify({ until: new Date(Date.now() + 864e5).toISOString() }) }));
    $('#btn-dismiss').onclick = () => {
      const reason = prompt('Reason for dismissal (logged):');
      if (reason) act(() => api('/tasks/' + id + '/dismiss', { method: 'POST', body: JSON.stringify({ reason }) }));
    };
  }

  window.__closeDetail = () => {
    $('#detail').classList.add('hidden');
    $('#overlay').classList.add('hidden');
  };

  async function refresh() {
    await Promise.all([loadSummary(), loadTasks()]);
  }

  // ── wire filters ────────────────────────────────────────────────────────────
  $('#refresh').addEventListener('click', loadTasks);
  ['#f-category', '#f-urgency', '#f-open'].forEach((s) => $(s).addEventListener('change', loadTasks));
  $('#f-assignee').addEventListener('keydown', (e) => { if (e.key === 'Enter') loadTasks(); });
  $('#overlay').addEventListener('click', window.__closeDetail);

  boot().catch((e) => console.error(e));
})();
