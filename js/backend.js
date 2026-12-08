"use strict";
/* Backends. Both expose the same async API, so the rest of the site does not care which one is running.
   SupabaseBackend: the real thing, used on the day (needs SUPABASE_URL and SUPABASE_ANON_KEY in js/config.js).
   LocalBackend: rehearsal mode in one browser (tabs of the same browser talk through localStorage). No server needed.
   API: ping, create, getState, setState, submit, del, rows, close, listen (receive "state changed" nudges), nudge (send one). */

const BK_OVERFLOW = { error: "network" };

const LocalBackend = {
  kind: "local",
  _k: (room) => "dl_local_" + room,
  _load(room) { try { return JSON.parse(localStorage.getItem(this._k(room)) || "null"); } catch (e) { return null; } },
  _save(room, o) { try { localStorage.setItem(this._k(room), JSON.stringify(o)); } catch (e) { /* storage full or blocked */ } },
  async ping() { return true; },
  async create(room, pin) {
    let o = this._load(room);
    if (!o) { o = { pin, state: {}, rev: 0, rows: [], seq: 0 }; this._save(room, o); }
    if (o.pin !== pin) return { error: "bad_pin" };
    return { ok: true, rev: o.rev, now: Date.now() };
  },
  async getState(room, rev) {
    const o = this._load(room); if (!o) return { error: "no_room" };
    if (o.rev === rev) return { same: true, rev: o.rev, now: Date.now() };
    return { rev: o.rev, state: o.state, now: Date.now() };
  },
  async setState(room, pin, state) {
    const o = this._load(room); if (!o) return { error: "no_room" }; if (o.pin !== pin) return { error: "bad_pin" };
    o.state = state; o.rev++; this._save(room, o); return { ok: true, rev: o.rev, now: Date.now() };
  },
  async submit(room, r) {
    const o = this._load(room); if (!o) return { error: "no_room" };
    const st = o.state || {};
    if (r.s !== "_join" && !(st.slide === r.s && st.open)) return { error: "closed" };
    o.seq++; o.rows.push({ id: o.seq, s: r.s, k: r.k, p: r.p, n: r.n, v: r.v, t: Date.now() }); this._save(room, o); return { ok: true, id: o.seq };
  },
  async del(room, pin, s, k) {
    const o = this._load(room); if (!o || o.pin !== pin) return { error: "bad_pin" };
    o.seq++; o.rows.push({ id: o.seq, s, k, p: "host", n: "host", v: { _del: 1 }, t: Date.now() }); this._save(room, o); return { ok: true };
  },
  async rows(room, pin, since) {
    const o = this._load(room); if (!o) return { error: "no_room" }; if (o.pin !== pin) return { error: "bad_pin" };
    return { rows: o.rows.filter((r) => r.id > (since || 0)), now: Date.now() };
  },
  async close(room, pin) { const o = this._load(room); if (o && o.pin === pin) localStorage.removeItem(this._k(room)); return { ok: true }; },
  listen(room, cb) {
    const f = (e) => { if (e.key === this._k(room)) cb({ rev: (this._load(room) || {}).rev }); };
    window.addEventListener("storage", f);
    return { connected: () => true, stop: () => window.removeEventListener("storage", f) };
  },
  nudge() { /* the storage event already notifies other tabs */ }
};

function makeSupabaseBackend(url, key) {
  const client = window.supabase.createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    realtime: { params: { eventsPerSecond: 5 } }
  });
  const call = async (fn, args) => {
    try {
      const { data, error } = await client.rpc(fn, args);
      if (error) return { error: "rpc", detail: error.message || String(error) };
      return data || { error: "empty" };
    } catch (e) { return BK_OVERFLOW; }
  };
  const channels = {};
  return {
    kind: "supabase",
    client,
    async ping() { const r = await call("lv_state", { p_code: "PING0", p_rev: -1 }); return r.error === "no_room" || !r.error; },
    create: (room, pin) => call("lv_create", { p_code: room, p_pin: pin }),
    getState: (room, rev) => call("lv_state", { p_code: room, p_rev: rev == null ? -1 : rev }),
    setState: (room, pin, state) => call("lv_set", { p_code: room, p_pin: pin, p_state: state }),
    submit: (room, r) => call("lv_sub", { p_code: room, p_slide: r.s, p_k: r.k, p_pid: r.p, p_name: r.n || "", p_v: r.v }),
    del: (room, pin, s, k) => call("lv_del", { p_code: room, p_pin: pin, p_slide: s, p_k: k }),
    rows: (room, pin, since) => call("lv_rows", { p_code: room, p_pin: pin, p_since: since || 0, p_limit: 1000 }),
    close: (room, pin) => call("lv_close", { p_code: room, p_pin: pin }),
    /* Realtime is used only as a doorbell ("something changed, fetch the state"). Every real value still comes from the database,
       so nobody can fake a slide change by sending a broadcast. If the connection limit is reached, connected() stays false
       and the caller falls back to polling. */
    listen(room, cb) {
      let ok = false, dead = false;
      let ch;
      try {
        ch = client.channel("lv:" + room, { config: { broadcast: { self: false, ack: false } } });
        ch.on("broadcast", { event: "n" }, (m) => { try { cb((m && m.payload) || {}); } catch (e) { /* ignore */ } });
        ch.subscribe((status) => { if (dead) return; ok = status === "SUBSCRIBED"; });
        channels[room] = ch;
      } catch (e) { ch = null; }
      return { connected: () => ok, stop() { dead = true; ok = false; try { if (ch) client.removeChannel(ch); } catch (e) { /* ignore */ } } };
    },
    nudge(room, payload) { const ch = channels[room]; if (ch) { try { ch.send({ type: "broadcast", event: "n", payload }); } catch (e) { /* ignore */ } } }
  };
}

const Backend = (function () {
  const c = window.DL_CONFIG || {};
  if (c.SUPABASE_URL && c.SUPABASE_ANON_KEY && window.supabase && window.supabase.createClient) return makeSupabaseBackend(c.SUPABASE_URL, c.SUPABASE_ANON_KEY);
  return LocalBackend;
})();
