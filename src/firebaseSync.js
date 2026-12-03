export const FIREBASE_DB_URL = 'https://sunny-tracker-35545-default-rtdb.firebaseio.com';
const OFFLINE_QUEUE_KEY = 'sunny_fb_offline_queue_v1';

function readOfflineQueue() {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOfflineQueue(list) {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify((list || []).slice(-60)));
  } catch {
    // ignore
  }
}

export async function fbGetRoom(room) {
  if (!room) return null;
  const res = await fetch(`${FIREBASE_DB_URL}/rooms/${encodeURIComponent(room)}.json`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fbGetSub(room, subPath) {
  if (!room) return null;
  const cleanSub = subPath ? `/${subPath.replace(/^\/+/, '')}` : '';
  const res = await fetch(`${FIREBASE_DB_URL}/rooms/${encodeURIComponent(room)}${cleanSub}.json`, {
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function fbPatch(room, subPath, data) {
  if (!room || !data || typeof data !== 'object') return false;
  const cleanSub = subPath ? `/${subPath.replace(/^\/+/, '')}` : '';
  const url = `${FIREBASE_DB_URL}/rooms/${encodeURIComponent(room)}${cleanSub}.json`;
  try {
    const res = await fetch(url, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return true;
  } catch {
    const q = readOfflineQueue();
    q.push({ room, subPath: cleanSub, data, ts: Date.now() });
    writeOfflineQueue(q);
    return false;
  }
}

export async function fbFlushOfflineQueue() {
  const q = readOfflineQueue();
  if (q.length === 0) return 0;
  const remaining = [];
  let flushed = 0;
  for (const item of q) {
    try {
      const url = `${FIREBASE_DB_URL}/rooms/${encodeURIComponent(item.room)}${item.subPath || ''}.json`;
      const res = await fetch(url, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item.data),
      });
      if (res.ok) {
        flushed++;
      } else {
        remaining.push(item);
      }
    } catch {
      remaining.push(item);
    }
  }
  writeOfflineQueue(remaining);
  return flushed;
}

export function fbSubscribeRoom(room, onPatchEvent) {
  if (!room || typeof EventSource === 'undefined') return () => {};
  let es = null;
  let closed = false;
  let reconnectTimer = null;

  const connect = () => {
    if (closed) return;
    try {
      es = new EventSource(`${FIREBASE_DB_URL}/rooms/${encodeURIComponent(room)}.json`);
      const handleEv = (kind) => (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed && typeof parsed === 'object') {
            onPatchEvent(kind, parsed.path || '/', parsed.data);
          }
        } catch {
          // ignore keep-alive / malformed
        }
      };
      es.addEventListener('put', handleEv('put'));
      es.addEventListener('patch', handleEv('patch'));
      es.onerror = () => {
        try { es?.close(); } catch {}
        es = null;
        if (!closed && !reconnectTimer) {
          reconnectTimer = setTimeout(() => {
            reconnectTimer = null;
            connect();
          }, 2500);
        }
      };
    } catch {
      if (!closed && !reconnectTimer) {
        reconnectTimer = setTimeout(() => {
          reconnectTimer = null;
          connect();
        }, 3000);
      }
    }
  };

  connect();
  return () => {
    closed = true;
    if (reconnectTimer) clearTimeout(reconnectTimer);
    try { es?.close(); } catch {}
  };
}
