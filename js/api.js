/**
 * ============================================================================
 * api.js — Klien REST API GAS (CORS-Safe) + Deduplikasi + IndexedDB SWR Cache
 * Mengikuti gas-pro-api & gas-scale-turbo:
 * - POST wajib Content-Type: text/plain;charset=utf-8 (tanpa CORS preflight)
 * - Deduplikasi request GET/read in-flight & epoch tulis
 * - Cache lokal IndexedDB agar buka ulang & perpindahan data 0ms tanpa delay
 * ============================================================================
 */
(function (global) {
  'use strict';

  const IDB_NAME = 'essh_demak_2026_cache';
  const IDB_STORE = 'kv';
  const IDB_KEY = 'ssh_dataset_v2';
  const TOKEN_KEY = 'essh_admin_token';

  const _inflight = Object.create(null);
  let _writeEpoch = 0;

  function getGasUrl() {
    const url = (global.APP_CONFIG && global.APP_CONFIG.GAS_URL) || '';
    if (!url || url.indexOf('GANTI_DENGAN_') !== -1 || !/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec/.test(url)) {
      return '';
    }
    return url.trim();
  }

  function isBackendConfigured() {
    return Boolean(getGasUrl());
  }

  function getToken() {
    try { return sessionStorage.getItem(TOKEN_KEY) || ''; } catch (_) { return ''; }
  }

  function setToken(t) {
    try {
      if (t) sessionStorage.setItem(TOKEN_KEY, t);
      else sessionStorage.removeItem(TOKEN_KEY);
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // IndexedDB Helper (Mampu menyimpan 15.000+ baris SSH tanpa batas 5MB LS)
  // --------------------------------------------------------------------------
  function openIdb() {
    return new Promise((resolve, reject) => {
      if (!('indexedDB' in global)) return reject(new Error('IndexedDB tidak didukung'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function readLocalCache() {
    try {
      const db = await openIdb();
      return await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch (_) {
      return null;
    }
  }

  async function writeLocalCache(payload) {
    try {
      const db = await openIdb();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Ekspansi Format Kompak 2D dari Scale.gs -> Objek + Pre-Indexed Haystack
  // --------------------------------------------------------------------------
  function hydrateCompactRows(rows) {
    if (!Array.isArray(rows)) return [];
    const out = new Array(rows.length);
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const kode = r[0] || '-';
      const namaRek = r[1] || '-';
      const kel = r[2] || '5.1 BELANJA OPERASI';
      const jen = r[3] || '-';
      const obj = r[4] || '-';
      const nama = r[5] || '';
      const spek = r[6] || '-';
      const sat = r[7] || '-';
      const harga = Number(r[8]) || 0;
      const isUP = Boolean(r[9]);
      out[i] = {
        id: 'SSH-' + (i + 1),
        kodeRekening: kode,
        namaRekening: namaRek,
        kelompokBelanja: kel,
        jenisBelanja: jen,
        objekBelanja: obj,
        namaBarang: nama,
        spesifikasi: spek,
        satuan: sat,
        harga: harga,
        isUP: isUP,
        lampiran: r[10] || 'Lampiran II',
        halaman: r[11] || '-',
        noUrut: r[12] || '-',
        _namaL: nama.toLowerCase(),
        _kodeL: kode.toLowerCase(),
        _hay: (nama + ' ' + spek + ' ' + kode + ' ' + namaRek + ' ' + kel + ' ' + jen + ' ' + obj + ' ' + sat).toLowerCase()
      };
    }
    return out;
  }

  function indexItemObjects(items) {
    return items.map((it, idx) => {
      const nama = String(it.namaBarang || '');
      const kode = String(it.kodeRekening || '-');
      return {
        ...it,
        id: it.id || ('LOC-' + (idx + 1)),
        _namaL: nama.toLowerCase(),
        _kodeL: kode.toLowerCase(),
        _hay: [
          nama, it.spesifikasi, kode, it.namaRekening,
          it.kelompokBelanja, it.jenisBelanja, it.objekBelanja, it.satuan
        ].join(' ').toLowerCase()
      };
    });
  }

  // --------------------------------------------------------------------------
  // Fetch Core (GET & POST CORS-Safe + In-Flight Deduplication)
  // --------------------------------------------------------------------------
  async function apiGet(action, params) {
    const base = getGasUrl();
    if (!base) throw new Error('GAS_URL belum dikonfigurasi di js/config.js');

    const qs = new URLSearchParams({ action, ...(params || {}) }).toString();
    const key = _writeEpoch + '|GET|' + qs;
    if (_inflight[key]) return _inflight[key];

    const p = fetch(`${base}?${qs}`, { method: 'GET', redirect: 'follow' })
      .then(async (res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .finally(() => { delete _inflight[key]; });

    _inflight[key] = p;
    return p;
  }

  async function apiPost(action, data, opts) {
    const base = getGasUrl();
    if (!base) throw new Error('GAS_URL belum dikonfigurasi di js/config.js');

    const isRead = /^(get|ping|verify|migrateScan)/i.test(action);
    if (!isRead) _writeEpoch++;

    const payload = { action, data: data || {} };
    if (!opts || opts.auth !== false) {
      const tok = getToken();
      if (tok) payload.token = tok;
    }

    const dedupKey = isRead ? (_writeEpoch + '|POST|' + action + '|' + JSON.stringify(data || {})) : '';
    if (dedupKey && _inflight[dedupKey]) return _inflight[dedupKey];

    const p = fetch(base, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // WAJIB anti-CORS preflight GAS
      body: JSON.stringify(payload)
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .finally(() => { if (dedupKey) delete _inflight[dedupKey]; });

    if (dedupKey) _inflight[dedupKey] = p;
    return p;
  }

  global.SshApi = {
    getGasUrl,
    isBackendConfigured,
    getToken,
    setToken,
    readLocalCache,
    writeLocalCache,
    hydrateCompactRows,
    indexItemObjects,
    get: apiGet,
    post: apiPost
  };
})(window);
