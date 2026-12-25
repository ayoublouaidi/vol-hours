const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');
const DATA_KEY = 'volhours:data';

// --- Stockage : Upstash Redis (REST) si configuré, sinon fichier local ---
const UPSTASH_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = !!(UPSTASH_URL && UPSTASH_TOKEN);

if (useRedis) {
  console.log('Stockage : Upstash Redis (données persistées en ligne)');
} else {
  console.log('Stockage : fichier local data.json');
}

async function upstashCommand(command) {
  const res = await fetch(`${UPSTASH_URL}/${command.join('/')}`, {
    headers: { Authorization: `Bearer ${UPSTASH_TOKEN}` }
  });
  if (!res.ok) throw new Error(`Upstash error ${res.status}`);
  const json = await res.json();
  return json.result;
}

async function loadData() {
  if (useRedis) {
    try {
      const raw = await upstashCommand(['GET', DATA_KEY]);
      return raw ? JSON.parse(decodeURIComponent(raw)) : { entries: [] };
    } catch (err) {
      console.error('Redis load failed:', err.message);
      return { entries: [] };
    }
  }
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { entries: [] };
  }
}

async function saveData(data) {
  if (useRedis) {
    try {
      const value = encodeURIComponent(JSON.stringify(data));
      await upstashCommand(['SET', DATA_KEY, value]);
      return;
    } catch (err) {
      console.error('Redis save failed:', err.message);
      throw err;
    }
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// --- Middleware ---
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Routes ---
app.get('/api/entries', async (req, res) => {
  res.json((await loadData()).entries);
});

app.post('/api/entries', async (req, res) => {
  const { date, pilot, aircraft, dayHours, nightHours, notes } = req.body || {};
  if (!pilot || !aircraft || (!dayHours && !nightHours)) {
    return res.status(400).json({ error: 'pilot, aircraft and at least one of dayHours/nightHours are required' });
  }
  const data = await loadData();
  const entry = {
    id: Date.now(),
    date: date || new Date().toISOString().slice(0, 10),
    pilot: String(pilot).trim(),
    aircraft: String(aircraft).trim(),
    dayHours: String(dayHours || '00:00'),
    nightHours: String(nightHours || '00:00'),
    notes: String(notes || '')
  };
  data.entries.push(entry);
  await saveData(data);
  res.status(201).json(entry);
});

app.delete('/api/entries/:id', async (req, res) => {
  const data = await loadData();
  const idx = data.entries.findIndex(e => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: 'not found' });
  data.entries.splice(idx, 1);
  await saveData(data);
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`VOL Hours app running at http://localhost:${PORT}`);
});
