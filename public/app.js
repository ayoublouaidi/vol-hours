// Utilitaires pour manipuler les heures au format HH:MM

function parseHM(str) {
  if (!str) return 0;
  const parts = String(str).trim().split(':');
  const h = parseInt(parts[0], 10) || 0;
  const m = parseInt(parts[1] || '0', 10) || 0;
  return h * 60 + m;
}

function toHM(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// --- État ---
let entries = [];

// --- Chargement des données ---
async function loadEntries() {
  const res = await fetch('/api/entries');
  entries = await res.json();
  render();
}

// --- Calculs ---
function groupBy(list, keyFn) {
  const map = {};
  for (const item of list) {
    const key = keyFn(item);
    if (!map[key]) map[key] = [];
    map[key].push(item);
  }
  return map;
}

function totals(list) {
  let day = 0, night = 0;
  for (const e of list) {
    day += parseHM(e.dayHours);
    night += parseHM(e.nightHours);
  }
  return { day, night, total: day + night };
}

// --- Rendu ---
function render() {
  renderDatalists();
  renderPilotSelect();
  renderEntriesTable();
  renderPilotDetail();
  renderSquadronTable();
  renderAircraftTable();
}

function renderDatalists() {
  const pilots = [...new Set(entries.map(e => e.pilot))].sort();
  const aircrafts = [...new Set(entries.map(e => e.aircraft))].sort();
  document.getElementById('pilotsList').innerHTML =
    pilots.map(p => `<option value="${escapeHtml(p)}">`).join('');
  document.getElementById('aircraftList').innerHTML =
    aircrafts.map(a => `<option value="${escapeHtml(a)}">`).join('');
}

function renderPilotSelect() {
  const sel = document.getElementById('pilotSelect');
  const current = sel.value;
  const pilots = [...new Set(entries.map(e => e.pilot))].sort();
  sel.innerHTML = '<option value="">-- Choisir un pilote --</option>' +
    pilots.map(p => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
  sel.value = pilots.includes(current) ? current : '';
}

function renderEntriesTable() {
  const tbody = document.querySelector('#entriesTable tbody');
  if (!entries.length) {
    tbody.innerHTML = '<tr><td colspan="8" class="empty">Aucun vol enregistré</td></tr>';
    return;
  }
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  tbody.innerHTML = sorted.map(e => {
    const t = parseHM(e.dayHours) + parseHM(e.nightHours);
    return `<tr>
      <td>${escapeHtml(e.date)}</td>
      <td>${escapeHtml(e.pilot)}</td>
      <td>${escapeHtml(e.aircraft)}</td>
      <td>${escapeHtml(e.dayHours)}</td>
      <td>${escapeHtml(e.nightHours)}</td>
      <td>${toHM(t)}</td>
      <td>${escapeHtml(e.notes || '')}</td>
      <td><button class="delete-btn" data-id="${e.id}">Suppr</button></td>
    </tr>`;
  }).join('');

  tbody.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      await fetch(`/api/entries/${btn.dataset.id}`, { method: 'DELETE' });
      loadEntries();
    });
  });
}

function renderPilotDetail() {
  const box = document.getElementById('pilotDetail');
  const pilot = document.getElementById('pilotSelect').value;
  if (!pilot) {
    box.innerHTML = '<p class="empty">Sélectionnez un pilote pour voir sa fiche.</p>';
    return;
  }
  const list = entries.filter(e => e.pilot === pilot);
  const t = totals(list);
  const byAircraft = groupBy(list, e => e.aircraft);

  let html = `<div class="pilot-summary">
    <div class="stat-box"><div class="value">${toHM(t.day)}</div><div class="label">Heures Jour</div></div>
    <div class="stat-box"><div class="value">${toHM(t.night)}</div><div class="label">Heures Nuit</div></div>
    <div class="stat-box"><div class="value">${toHM(t.total)}</div><div class="label">Total</div></div>
    <div class="stat-box"><div class="value">${list.length}</div><div class="label">Nb vols</div></div>
  </div>`;

  html += '<div class="table-wrap"><table><thead><tr><th>Aéronef</th><th>Jour</th><th>Nuit</th><th>Total</th><th>Nb vols</th></tr></thead><tbody>';
  for (const [ac, items] of Object.entries(byAircraft).sort()) {
    const at = totals(items);
    html += `<tr><td>${escapeHtml(ac)}</td><td>${toHM(at.day)}</td><td>${toHM(at.night)}</td><td>${toHM(at.total)}</td><td>${items.length}</td></tr>`;
  }
  html += '</tbody></table></div>';
  box.innerHTML = html;
}

function renderSquadronTable() {
  const tbody = document.querySelector('#squadronTable tbody');
  const tfoot = document.querySelector('#squadronTable tfoot');
  const byPilot = groupBy(entries, e => e.pilot);

  if (!Object.keys(byPilot).length) {
    tbody.innerHTML = '<tr><td colspan="5" class="empty">Aucune donnée</td></tr>';
    tfoot.innerHTML = '';
    return;
  }

  let grand = { day: 0, night: 0, total: 0, count: 0 };
  tbody.innerHTML = Object.entries(byPilot).sort().map(([pilot, list]) => {
    const t = totals(list);
    grand.day += t.day; grand.night += t.night; grand.total += t.total; grand.count += list.length;
    return `<tr>
      <td>${escapeHtml(pilot)}</td>
      <td>${toHM(t.day)}</td>
      <td>${toHM(t.night)}</td>
      <td>${toHM(t.total)}</td>
      <td>${list.length}</td>
    </tr>`;
  }).join('');

  tfoot.innerHTML = `<tr>
    <td>TOTAL ESCADRON</td>
    <td>${toHM(grand.day)}</td>
    <td>${toHM(grand.night)}</td>
    <td>${toHM(grand.total)}</td>
    <td>${grand.count}</td>
  </tr>`;
}

function renderAircraftTable() {
  const tbody = document.querySelector('#aircraftTable tbody');
  const tfoot = document.querySelector('#aircraftTable tfoot');
  const byAircraft = groupBy(entries, e => e.aircraft);

  if (!Object.keys(byAircraft).length) {
    tbody.innerHTML = '<tr><td colspan="4" class="empty">Aucune donnée</td></tr>';
    tfoot.innerHTML = '';
    return;
  }

  let grand = { day: 0, night: 0, total: 0 };
  tbody.innerHTML = Object.entries(byAircraft).sort().map(([ac, list]) => {
    const t = totals(list);
    grand.day += t.day; grand.night += t.night; grand.total += t.total;
    return `<tr>
      <td>${escapeHtml(ac)}</td>
      <td>${toHM(t.day)}</td>
      <td>${toHM(t.night)}</td>
      <td>${toHM(t.total)}</td>
    </tr>`;
  }).join('');

  tfoot.innerHTML = `<tr>
    <td>TOTAL</td>
    <td>${toHM(grand.day)}</td>
    <td>${toHM(grand.night)}</td>
    <td>${toHM(grand.total)}</td>
  </tr>`;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// --- Événements ---
document.getElementById('entryForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const entry = {
    date: fd.get('date'),
    pilot: fd.get('pilot'),
    aircraft: fd.get('aircraft'),
    dayHours: fd.get('dayHours') || '00:00',
    nightHours: fd.get('nightHours') || '00:00',
    notes: fd.get('notes')
  };
  const res = await fetch('/api/entries', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(entry)
  });
  if (res.ok) {
    e.target.reset();
    loadEntries();
  } else {
    alert('Erreur lors de l\'ajout du vol.');
  }
});

// --- Calculateur HH:MM ---
document.getElementById('calcForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const a = parseHM(fd.get('a'));
  const b = parseHM(fd.get('b'));
  const result = fd.get('op') === 'sub' ? a - b : a + b;
  const el = document.getElementById('calcResult');
  if (result < 0) {
    el.textContent = 'Résultat négatif — vérifiez les valeurs saisies.';
    el.style.color = '#f87171';
  } else {
    el.textContent = `Résultat : ${toHM(result)}`;
    el.style.color = '#fbbf24';
  }
});

document.getElementById('pilotSelect').addEventListener('change', renderPilotDetail);

// --- Init ---
loadEntries();
