import fs from 'fs';
import path from 'path';
import mqtt from 'mqtt';

const SYNC_ROOM = process.env.SUNNY_SYNC_ROOM || 'sunny_jnt_sunny-live-8899';
const ONE_DRIVE_DIR = process.env.OneDrive || path.join(process.env.USERPROFILE || 'C:\\Users\\NITYAM', 'OneDrive');
const BACKUP_DIR = path.join(ONE_DRIVE_DIR, 'SunnyTrackerBackup');

fs.mkdirSync(BACKUP_DIR, { recursive: true });

const state = {
  entries: [],
  deletedIds: new Set(),
  categoryClearAt: {},
  batchSources: {},
  customers: [],
  customerBatches: [],
  plHistory: [],
  gameResults: {},
};

function mergePayload(payload) {
  if (!payload || !payload.type) return;
  if (Array.isArray(payload.deletedIds)) {
    payload.deletedIds.forEach((id) => state.deletedIds.add(id));
  }
  if (payload.categoryClearAt && typeof payload.categoryClearAt === 'object') {
    for (const [k, v] of Object.entries(payload.categoryClearAt)) {
      const ts = Number(v || 0);
      if (ts > Number(state.categoryClearAt[k] || 0)) state.categoryClearAt[k] = ts;
    }
  }
  if (payload.batchSources && typeof payload.batchSources === 'object') {
    Object.assign(state.batchSources, payload.batchSources);
  }
  if (Array.isArray(payload.customers)) {
    const map = new Map(state.customers.map((c) => [c.id, c]));
    for (const rc of payload.customers) {
      if (!rc?.id) continue;
      const lc = map.get(rc.id);
      if (!lc || (rc.lastActiveAt || 0) >= (lc.lastActiveAt || 0)) map.set(rc.id, rc);
    }
    state.customers = [...map.values()];
  }
  if (Array.isArray(payload.customerBatches)) {
    const map = new Map(state.customerBatches.map((b) => [b.id, b]));
    for (const rb of payload.customerBatches) {
      if (rb?.id && !map.has(rb.id)) map.set(rb.id, rb);
    }
    state.customerBatches = [...map.values()].sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  }
  if (Array.isArray(payload.plHistory)) {
    const map = new Map(state.plHistory.map((h) => [h.id, h]));
    for (const rh of payload.plHistory) {
      if (!rh?.id) continue;
      const lh = map.get(rh.id);
      if (!lh || (rh.savedAt || 0) > (lh.savedAt || 0)) map.set(rh.id, rh);
    }
    state.plHistory = [...map.values()].sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  }
  if (payload.gameResults && typeof payload.gameResults === 'object') {
    Object.assign(state.gameResults, payload.gameResults);
  }
  if (Array.isArray(payload.entries)) {
    const map = new Map(state.entries.map((e) => [e.id, e]));
    for (const e of payload.entries) {
      if (e?.id && !map.has(e.id)) map.set(e.id, e);
    }
    state.entries = [...map.values()].filter((e) => {
      if (state.deletedIds.has(e.id)) return false;
      const clr = Number(state.categoryClearAt[e.category] || 0);
      return !(clr > 0 && Number(e.createdAt || 0) <= clr);
    });
  }
}

function buildCustomerSummary() {
  const resLookup = new Map();
  state.plHistory.forEach((h) => resLookup.set(`${h.dateKey}_${h.category}`, { resultNum: h.resultNum, rateMult: Number(h.rateMult) || 95 }));
  return state.customers.map((c) => {
    const cBatches = state.customerBatches.filter((b) => b.customerId === c.id);
    let sale = 0;
    let payout = 0;
    cBatches.forEach((b) => {
      sale += Number(b.total) || 0;
      const ri = resLookup.get(`${b.dateKey}_${b.category}`);
      if (ri) {
        const mult = c.ratePer10 ? Number(c.ratePer10) / 10 : ri.rateMult;
        const hit = (b.items || []).reduce((s, it) => (it.number === ri.resultNum ? s + (Number(it.amount) || 0) : s), 0);
        payout += Math.round(hit * mult);
      }
    });
    const pays = Array.isArray(c.payments) ? c.payments : [];
    const paid = pays.filter((p) => p.type === 'paid').reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const got = pays.filter((p) => p.type === 'received').reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const net = sale - payout;
    return {
      id: c.id,
      name: c.name,
      phone: c.phone || '',
      totalSale: sale,
      totalPayout: payout,
      netProfitLoss: net,
      totalPaid: paid,
      totalGot: got,
      remainingBalance: net - got + paid,
    };
  });
}

function saveSnapshot() {
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const fileName = `sunny-khata-backup-${dateKey}.json`;
  const outPath = path.join(BACKUP_DIR, fileName);
  const latestPath = path.join(BACKUP_DIR, 'latest-backup.json');
  const payload = JSON.stringify(
    {
      version: 2,
      exportedAt: now.toISOString(),
      syncRoom: SYNC_ROOM,
      customerSummary: buildCustomerSummary(),
      customers: state.customers,
      customerBatches: state.customerBatches,
      plHistory: state.plHistory,
      gameResults: state.gameResults,
      entries: state.entries,
      batchSources: state.batchSources,
    },
    null,
    2
  );
  fs.writeFileSync(outPath, payload, 'utf8');
  fs.writeFileSync(latestPath, payload, 'utf8');
  console.log(`Saved backup: ${outPath} (customers=${state.customers.length}, entries=${state.entries.length})`);
}

const client = mqtt.connect('wss://broker.emqx.io:8084/mqtt', {
  clientId: `sunny_pc_backup_${Math.random().toString(16).slice(2, 8)}`,
  clean: true,
  connectTimeout: 10000,
});

client.on('connect', () => {
  client.subscribe([`${SYNC_ROOM}/sync`, `${SYNC_ROOM}/khata`, `${SYNC_ROOM}/delta`]);
  setTimeout(() => {
    saveSnapshot();
    client.end(true);
    process.exit(0);
  }, 6000);
});

client.on('message', (_topic, buf) => {
  try {
    mergePayload(JSON.parse(buf.toString()));
  } catch {
    // ignore
  }
});

client.on('error', (err) => {
  console.error('MQTT error:', err.message);
  process.exit(1);
});
