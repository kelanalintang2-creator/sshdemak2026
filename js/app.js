/**
 * ============================================================================
 * app.js — Aplikasi Utama e-SSH Demak 2026 (PWA + Zero-Delay UI)
 * ============================================================================
 */
(function () {
  'use strict';

  // Sampel bawaan Perbup Demak 19/2026 (hanya tampil bila backend belum disetel / sheet kosong)
  const SAMPLE_SSH_DATA = [
    { id: 'S-1', kodeRekening: '5.1.01.03.007.00001', namaRekening: 'Belanja Honorarium Penanggungjawaban Pengelola Keuangan', kelompokBelanja: '5.1 BELANJA OPERASI', jenisBelanja: '5.1.01 Belanja Pegawai', objekBelanja: '5.1.01.03 Tambahan Penghasilan berdasarkan Pertimbangan Objektif Lainnya ASN', namaBarang: 'Honorarium PA / KPA (Pagu s.d Rp 1 Miliar)', spesifikasi: 'Nilai Pagu dana s.d Rp. 1 Milyard', satuan: 'Orang / Bulan', harga: 400000, isUP: false, lampiran: 'Lampiran I', halaman: '1', noUrut: '1' },
    { id: 'S-2', kodeRekening: '5.1.02.01.001.00052', namaRekening: 'Belanja Makanan dan Minuman Rapat', kelompokBelanja: '5.1 BELANJA OPERASI', jenisBelanja: '5.1.02 Belanja Barang dan Jasa', objekBelanja: '5.1.02.01 Belanja Barang', namaBarang: 'Satuan Biaya Konsumsi Rapat Biasa - Makan', spesifikasi: 'Rapat Biasa - Makan', satuan: 'Orang / Kali', harga: 40000, isUP: false, lampiran: 'Lampiran I', halaman: '8', noUrut: '1' },
    { id: 'S-3', kodeRekening: '5.1.02.04.001.00001', namaRekening: 'Belanja Perjalanan Dinas Biasa', kelompokBelanja: '5.1 BELANJA OPERASI', jenisBelanja: '5.1.02 Belanja Barang dan Jasa', objekBelanja: '5.1.02.04 Belanja Perjalanan Dinas', namaBarang: 'Uang Harian Perjalanan Dinas Luar Kota - DKI Jakarta', spesifikasi: 'Luar Kota tujuan DKI Jakarta', satuan: 'Orang / Hari', harga: 530000, isUP: false, lampiran: 'Lampiran I', halaman: '15', noUrut: '7' },
    { id: 'S-4', kodeRekening: '5.1.02.01.001.00001', namaRekening: 'Belanja Bahan-Bahan Bangunan dan Konstruksi', kelompokBelanja: '5.1 BELANJA OPERASI', jenisBelanja: '5.1.02 Belanja Barang dan Jasa', objekBelanja: '5.1.02.01 Belanja Barang', namaBarang: 'Beton Plant K-250', spesifikasi: 'Beton Ready Mix mutu K-250 dari batching plant', satuan: 'm3', harga: 1261700, isUP: false, lampiran: 'Lampiran II', halaman: '108', noUrut: '186' },
    { id: 'S-5', kodeRekening: '5.1.02.01.001.00024', namaRekening: 'Belanja Alat/Bahan untuk Kegiatan Kantor-Alat Tulis Kantor', kelompokBelanja: '5.1 BELANJA OPERASI', jenisBelanja: '5.1.02 Belanja Barang dan Jasa', objekBelanja: '5.1.02.01 Belanja Barang', namaBarang: 'Kertas HVS 70 gr Folio (500 lembar)', spesifikasi: 'Folio (500 lb), 70 gsm', satuan: 'Rim', harga: 70500, isUP: false, lampiran: 'Lampiran II', halaman: '199', noUrut: '204' },
    { id: 'S-6', kodeRekening: '5.2.02.05.002.00004', namaRekening: 'Belanja Modal Alat Pendingin', kelompokBelanja: '5.2 BELANJA MODAL', jenisBelanja: '5.2.02 Belanja Modal Peralatan dan Mesin', objekBelanja: '5.2.02.05 Belanja Modal Alat Kantor dan Rumah Tangga', namaBarang: 'Pendingin Ruangan AC Split 1 PK Inverter', spesifikasi: 'AC Split 1 PK teknologi Inverter hemat energi', satuan: 'Unit', harga: 8000000, isUP: false, lampiran: 'Lampiran II', halaman: '301', noUrut: '9' },
    { id: 'S-7', kodeRekening: '5.2.02.10.001.00002', namaRekening: 'Belanja Modal Personal Computer', kelompokBelanja: '5.2 BELANJA MODAL', jenisBelanja: '5.2.02 Belanja Modal Peralatan dan Mesin', objekBelanja: '5.2.02.10 Belanja Modal Komputer', namaBarang: 'Laptop Intel Core Ultra 5 125H (16GB / 256GB SSD)', spesifikasi: 'Intel Core Ultra 5 125H, 14" FHD, 16GB DDR5, 256GB SSD, Win 11 Pro', satuan: 'Unit', harga: 12500000, isUP: false, lampiran: 'Lampiran II', halaman: '323', noUrut: '13' },
    { id: 'S-8', kodeRekening: '5.2.05.08.001.00005', namaRekening: 'Belanja Modal Software', kelompokBelanja: '5.2 BELANJA MODAL', jenisBelanja: '5.2.05 Belanja Modal Aset Tetap Lainnya', objekBelanja: '5.2.05.08 Belanja Modal Aset Tidak Berwujud', namaBarang: 'Pengadaan Software / Aplikasi', spesifikasi: 'Pengadaan perangkat lunak / aplikasi pemerintahan daerah (UP / HPS)', satuan: 'Paket', harga: 0, isUP: true, lampiran: 'Lampiran II', halaman: '330', noUrut: '2' }
  ];

  const state = {
    allItems: [],
    itemMap: new Map(),
    filteredItems: [],
    query: '',
    kelompok: '',
    lampiran: '',
    hargaRange: '',
    sortBy: 'relevance',
    viewMode: 'card',
    currentPage: 1,
    pageSize: 12,
    selectedItem: null,
    rabCart: [],
    isAdmin: false,
    dataVer: ''
  };

  const $ = (id) => document.getElementById(id);
  const rupiahFmt = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 });

  function formatRupiah(amount, isUP) {
    return isUP ? 'UP (At Cost)' : rupiahFmt.format(amount || 0);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function highlightText(text, query) {
    const safe = escapeHtml(text);
    if (!query || !query.trim()) return safe;
    const terms = query.trim().split(/\s+/).filter(t => t.length >= 2);
    if (!terms.length) return safe;
    const re = new RegExp(`(${terms.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
    return safe.replace(re, '<mark class="bg-amber-200 dark:bg-amber-500/40 text-slate-900 dark:text-white px-0.5 rounded">$1</mark>');
  }

  async function copyToClipboard(text, msg) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.cssText = 'position:fixed;left:-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      showToast(msg || 'Berhasil disalin!', 'success');
    } catch (_) {
      showToast('Gagal menyalin teks.', 'error');
    }
  }

  function showToast(message, type) {
    const container = $('toastContainer');
    const colors = {
      success: 'bg-emerald-600 text-white',
      error: 'bg-rose-600 text-white',
      info: 'bg-slate-900 dark:bg-indigo-600 text-white'
    };
    const el = document.createElement('div');
    el.className = `pointer-events-auto px-4 py-2.5 rounded-xl shadow-lg text-xs sm:text-sm font-semibold transition-all duration-200 translate-y-2 opacity-0 ${colors[type] || colors.info}`;
    el.textContent = message;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.remove('translate-y-2', 'opacity-0'));
    setTimeout(() => {
      el.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  function openModal(id) {
    $(id).classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
  }

  function closeModal(id) {
    $(id).classList.add('hidden');
    const anyOpen = ['detailModal', 'rabModal', 'adminLoginModal', 'adminMenuModal', 'migrateModal', 'securityModal', 'pdfModal']
      .some(m => !$(m).classList.contains('hidden'));
    if (!anyOpen) document.body.classList.remove('overflow-hidden');
  }

  function setEnvBadge(text, isLive) {
    const badge = $('envBadge');
    badge.className = isLive
      ? 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
      : 'hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300';
    badge.innerHTML = `<span class="w-1.5 h-1.5 rounded-full ${isLive ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}"></span>${escapeHtml(text)}`;
  }

  // --------------------------------------------------------------------------
  // DATASET LOADING (SWR: IndexedDB Instan -> Revalidasi REST API GAS)
  // --------------------------------------------------------------------------
  function loadDataset(indexedItems) {
    state.allItems = indexedItems;
    state.itemMap = new Map();
    for (let i = 0; i < indexedItems.length; i++) {
      state.itemMap.set(indexedItems[i].id, indexedItems[i]);
    }
    populateKelompokFilter(indexedItems);
    applyFiltersAndRender();
  }

  function populateKelompokFilter(items) {
    const select = $('filterKelompok');
    const prev = state.kelompok;
    const set = new Set();
    for (let i = 0; i < items.length; i++) {
      if (items[i].jenisBelanja) set.add(items[i].jenisBelanja);
    }
    const sorted = [...set].sort();
    select.innerHTML = '<option value="">Semua Kelompok / Jenis Belanja</option>' +
      sorted.map(j => `<option value="${escapeHtml(j)}">${escapeHtml(j)}</option>`).join('');
    if (prev && set.has(prev)) select.value = prev;
  }

  async function bootDataSWR(forceFresh) {
    let cachedVer = '';
    if (!forceFresh) {
      const local = await SshApi.readLocalCache();
      if (local && Array.isArray(local.rows) && local.rows.length > 0) {
        cachedVer = local.ver || '';
        state.dataVer = cachedVer;
        loadDataset(SshApi.hydrateCompactRows(local.rows));
        setEnvBadge(`Cache Instan (${local.rows.length.toLocaleString('id-ID')} item)`, true);
      }
    }

    if (!SshApi.isBackendConfigured()) {
      if (state.allItems.length === 0) {
        loadDataset(SshApi.indexItemObjects(SAMPLE_SSH_DATA));
        setEnvBadge('Mode Preview Lokal', false);
      }
      return;
    }

    if (state.allItems.length === 0) {
      $('loadingState').classList.remove('hidden');
      $('resultsContainer').classList.add('hidden');
    }

    try {
      const res = await SshApi.get('getData', { ver: forceFresh ? '' : cachedVer });
      $('loadingState').classList.add('hidden');
      $('resultsContainer').classList.remove('hidden');

      if (!res.success) throw new Error(res.message || 'Gagal memuat data');

      if (res.notModified) {
        setEnvBadge(`Google Sheets (${state.allItems.length.toLocaleString('id-ID')} • ${res.ms}ms)`, true);
        return;
      }

      if (Array.isArray(res.rows) && res.rows.length > 0) {
        state.dataVer = res.ver || '';
        const hydrated = SshApi.hydrateCompactRows(res.rows);
        loadDataset(hydrated);
        SshApi.writeLocalCache({ ver: state.dataVer, rows: res.rows, savedAt: Date.now() });
        setEnvBadge(`Google Sheets (${hydrated.length.toLocaleString('id-ID')} • ${res.ms}ms)`, true);
      } else {
        loadDataset(SshApi.indexItemObjects(SAMPLE_SSH_DATA));
        setEnvBadge('Sheet Kosong (Data Sampel)', false);
        showToast('Sheet Data_SSH masih kosong. Masuk Admin untuk Ekstrak PDF / Migrasi.', 'info');
      }
    } catch (err) {
      $('loadingState').classList.add('hidden');
      $('resultsContainer').classList.remove('hidden');
      if (state.allItems.length === 0) {
        loadDataset(SshApi.indexItemObjects(SAMPLE_SSH_DATA));
        setEnvBadge('Offline / Data Sampel', false);
      }
      showToast('Koneksi server: ' + err.message, 'error');
    }
  }

  // --------------------------------------------------------------------------
  // FILTER, SEARCH & SORT (< 8ms untuk 10.000+ item)
  // --------------------------------------------------------------------------
  function applyFiltersAndRender() {
    const q = state.query.toLowerCase().trim();
    const terms = q ? q.split(/\s+/) : [];
    const kel = state.kelompok;
    const lamp = state.lampiran;
    const hr = state.hargaRange;
    let minH = 0, maxH = Infinity;
    if (hr && hr !== 'UP') {
      const sp = hr.split('-');
      minH = Number(sp[0]);
      maxH = Number(sp[1]);
    }

    const src = state.allItems;
    const results = [];

    for (let i = 0; i < src.length; i++) {
      const it = src[i];
      if (kel && it.jenisBelanja !== kel) continue;
      if (lamp && it.lampiran !== lamp) continue;
      if (hr) {
        if (hr === 'UP') { if (!it.isUP) continue; }
        else { if (it.isUP || it.harga < minH || it.harga > maxH) continue; }
      }
      if (terms.length > 0) {
        let ok = true;
        for (let t = 0; t < terms.length; t++) {
          if (it._hay.indexOf(terms[t]) === -1) { ok = false; break; }
        }
        if (!ok) continue;
      }
      results.push(it);
    }

    if (state.sortBy === 'price-asc') {
      results.sort((a, b) => (a.isUP ? Infinity : a.harga) - (b.isUP ? Infinity : b.harga));
    } else if (state.sortBy === 'price-desc') {
      results.sort((a, b) => (b.isUP ? -1 : b.harga) - (a.isUP ? -1 : a.harga));
    } else if (state.sortBy === 'code-asc') {
      results.sort((a, b) => a.kodeRekening.localeCompare(b.kodeRekening));
    } else if (state.sortBy === 'name-asc') {
      results.sort((a, b) => a.namaBarang.localeCompare(b.namaBarang));
    } else if (q) {
      results.sort((a, b) => {
        const aScore = (a._namaL.indexOf(q) !== -1 ? 2 : 0) + (a._kodeL.startsWith(q) ? 3 : 0);
        const bScore = (b._namaL.indexOf(q) !== -1 ? 2 : 0) + (b._kodeL.startsWith(q) ? 3 : 0);
        return bScore - aScore;
      });
    }

    state.filteredItems = results;
    state.currentPage = 1;
    renderResults();
  }

  function renderResults() {
    const container = $('resultsContainer');
    const total = state.filteredItems.length;
    $('resultCount').textContent = total.toLocaleString('id-ID');
    $('totalCount').textContent = state.allItems.length.toLocaleString('id-ID');

    const hasFilter = Boolean(state.query || state.kelompok || state.lampiran || state.hargaRange);
    $('btnResetFilters').classList.toggle('hidden', !hasFilter);

    if (total === 0) {
      container.innerHTML = '';
      $('emptyState').classList.remove('hidden');
      $('paginationBar').classList.add('hidden');
      return;
    }

    $('emptyState').classList.add('hidden');
    $('paginationBar').classList.remove('hidden');

    const startIdx = (state.currentPage - 1) * state.pageSize;
    const pageItems = state.filteredItems.slice(startIdx, startIdx + state.pageSize);

    if (state.viewMode === 'card') {
      container.innerHTML = `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">${pageItems.map(renderCard).join('')}</div>`;
    } else {
      container.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  <th class="py-3 px-4">Kode Rekening</th>
                  <th class="py-3 px-4">Nama Barang &amp; Spesifikasi</th>
                  <th class="py-3 px-4">Satuan</th>
                  <th class="py-3 px-4 text-right">Harga Satuan</th>
                  <th class="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-sm">${pageItems.map(renderTableRow).join('')}</tbody>
            </table>
          </div>
        </div>`;
    }

    renderPagination(total, startIdx, pageItems.length);
  }

  function renderCard(item) {
    const isModal = item.kelompokBelanja.includes('5.2');
    const badgeClass = isModal
      ? 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800'
      : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
    return `
      <article data-item-id="${escapeHtml(item.id)}" class="ssh-card group cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 p-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
        <div>
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <span class="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-lg border ${badgeClass}">${highlightText(item.kodeRekening, state.query)}</span>
            <span class="text-[11px] font-medium text-slate-400 shrink-0">${escapeHtml(item.lampiran)} • Hal. ${escapeHtml(item.halaman)}</span>
          </div>
          <h3 class="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition line-clamp-2">${highlightText(item.namaBarang, state.query)}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">${highlightText(item.namaRekening, state.query)}</p>
          <p class="text-xs text-slate-600 dark:text-slate-300 mt-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl px-2.5 py-2 line-clamp-2 border border-slate-100 dark:border-slate-800">${highlightText(item.spesifikasi, state.query)}</p>
        </div>
        <div class="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between gap-2">
          <div>
            <span class="text-[10px] uppercase tracking-wider font-semibold text-slate-400 block">Harga / ${escapeHtml(item.satuan)}</span>
            <span class="text-base sm:text-lg font-extrabold font-mono ${item.isUP ? 'text-amber-600 dark:text-amber-400' : 'text-indigo-600 dark:text-indigo-400'}">${formatRupiah(item.harga, item.isUP)}</span>
          </div>
          <span class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 group-hover:bg-indigo-600 group-hover:text-white transition">Detail →</span>
        </div>
      </article>`;
  }

  function renderTableRow(item) {
    return `
      <tr data-item-id="${escapeHtml(item.id)}" class="ssh-row cursor-pointer hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition">
        <td class="py-3 px-4 align-top whitespace-nowrap">
          <span class="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 block">${highlightText(item.kodeRekening, state.query)}</span>
          <span class="text-[11px] text-slate-400">${escapeHtml(item.lampiran)} • Hal. ${escapeHtml(item.halaman)}</span>
        </td>
        <td class="py-3 px-4 align-top">
          <div class="font-bold text-slate-900 dark:text-white">${highlightText(item.namaBarang, state.query)}</div>
          <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">${highlightText(item.spesifikasi, state.query)}</div>
        </td>
        <td class="py-3 px-4 align-top whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300">${escapeHtml(item.satuan)}</td>
        <td class="py-3 px-4 align-top whitespace-nowrap text-right font-mono font-bold ${item.isUP ? 'text-amber-600 dark:text-amber-400' : 'text-slate-900 dark:text-white'}">${formatRupiah(item.harga, item.isUP)}</td>
        <td class="py-3 px-4 align-top whitespace-nowrap text-center">
          <span class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">Lihat</span>
        </td>
      </tr>`;
  }

  function renderPagination(total, startIdx, countOnPage) {
    const totalPages = Math.ceil(total / state.pageSize);
    $('pageInfo').textContent = `Menampilkan ${(startIdx + 1).toLocaleString('id-ID')}–${(startIdx + countOnPage).toLocaleString('id-ID')} dari ${total.toLocaleString('id-ID')} data (Hal. ${state.currentPage}/${totalPages})`;
    if (totalPages <= 1) { $('pageButtons').innerHTML = ''; return; }

    let html = `<button type="button" ${state.currentPage === 1 ? 'disabled' : ''} data-page="${state.currentPage - 1}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Prev</button>`;
    const startPage = Math.max(1, state.currentPage - 2);
    const endPage = Math.min(totalPages, startPage + 4);
    for (let p = startPage; p <= endPage; p++) {
      const active = p === state.currentPage;
      html += `<button type="button" data-page="${p}" class="w-8 h-8 rounded-xl text-xs font-bold transition ${active ? 'bg-indigo-600 text-white shadow-sm' : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'}">${p}</button>`;
    }
    html += `<button type="button" ${state.currentPage === totalPages ? 'disabled' : ''} data-page="${state.currentPage + 1}" class="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Next</button>`;
    $('pageButtons').innerHTML = html;
  }

  // --------------------------------------------------------------------------
  // MODAL DETAIL & DRAFT RAB
  // --------------------------------------------------------------------------
  function openDetail(itemId) {
    const item = state.itemMap.get(itemId);
    if (!item) return;
    state.selectedItem = item;
    $('mdLampiran').textContent = item.lampiran;
    $('mdHalaman').textContent = 'Hal. ' + item.halaman;
    $('mdNoUrut').textContent = 'No. ' + item.noUrut;
    $('mdNamaBarang').textContent = item.namaBarang;
    $('mdHarga').textContent = formatRupiah(item.harga, item.isUP);
    $('mdHargaNote').textContent = item.isUP ? 'Harga pasar / pertanggungjawaban riil (At Cost)' : 'Batas tertinggi standar harga satuan';
    $('mdSatuan').textContent = item.satuan;
    $('mdSpesifikasi').textContent = item.spesifikasi || '-';
    $('mdKodeRekening').textContent = item.kodeRekening;
    $('mdNamaRekening').textContent = item.namaRekening;
    $('mdKelompok').textContent = item.kelompokBelanja;
    $('mdJenis').textContent = item.jenisBelanja;
    $('mdObjekBelanja').textContent = item.objekBelanja || '-';
    $('calcQty').value = 1;
    $('calcSatuan').textContent = item.satuan;
    updateCalcTotal();
    openModal('detailModal');
  }

  function updateCalcTotal() {
    const it = state.selectedItem;
    if (!it) return;
    const qty = Math.max(1, Number($('calcQty').value) || 1);
    $('calcTotal').textContent = it.isUP ? 'UP (At Cost)' : formatRupiah(it.harga * qty);
  }

  function saveRabCart() {
    try { localStorage.setItem('ssh_rab_cart', JSON.stringify(state.rabCart)); } catch (_) {}
  }

  function updateRabBadge() {
    $('rabCountBadge').textContent = state.rabCart.length;
    $('adminRabDot').classList.toggle('hidden', !state.isAdmin || state.rabCart.length === 0);
  }

  function renderRabModal() {
    const body = $('rabListBody');
    if (state.rabCart.length === 0) {
      body.innerHTML = '<div class="text-center py-10 text-slate-500 text-sm">Belum ada barang di Draft RAB. Buka detail barang lalu klik <strong>+ Tambah ke Draft RAB</strong>.</div>';
      $('rabGrandTotal').textContent = 'Rp 0';
      return;
    }
    let grand = 0;
    body.innerHTML = state.rabCart.map((entry, idx) => {
      const sub = entry.item.isUP ? 0 : entry.item.harga * entry.qty;
      grand += sub;
      return `
        <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="min-w-0">
            <span class="font-mono text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">${escapeHtml(entry.item.kodeRekening)}</span>
            <h4 class="font-bold text-sm truncate">${escapeHtml(entry.item.namaBarang)}</h4>
            <p class="text-xs text-slate-500">${formatRupiah(entry.item.harga, entry.item.isUP)} / ${escapeHtml(entry.item.satuan)}</p>
          </div>
          <div class="flex items-center justify-between sm:justify-end gap-3 shrink-0">
            <input type="number" min="1" value="${entry.qty}" data-rab-qty="${idx}" class="w-20 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-600 text-xs font-mono font-bold text-center" />
            <span class="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400 min-w-[110px] text-right">${entry.item.isUP ? 'UP' : formatRupiah(sub)}</span>
            <button type="button" data-rab-del="${idx}" class="px-2 py-1 rounded-lg text-xs font-bold text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-950/50 transition">Hapus</button>
          </div>
        </div>`;
    }).join('');
    $('rabGrandTotal').textContent = formatRupiah(grand);
  }

  // --------------------------------------------------------------------------
  // ADMIN AUTH (HMAC Session via REST API GAS — Nol Password di Frontend)
  // --------------------------------------------------------------------------
  function updateAdminUI() {
    const btn = $('btnAdminMenu');
    const addRab = $('btnAddToRabModal');
    if (state.isAdmin) {
      btn.className = 'relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm transition';
      $('adminBtnText').textContent = 'Menu Admin';
      addRab.classList.remove('hidden');
    } else {
      btn.className = 'relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition';
      $('adminBtnText').textContent = 'Admin';
      addRab.classList.add('hidden');
    }
    updateRabBadge();
  }

  async function restoreAdminSession() {
    const tok = SshApi.getToken();
    if (!tok || !SshApi.isBackendConfigured()) return;
    try {
      const res = await SshApi.post('verifySession', {});
      if (res.success && res.valid) {
        state.isAdmin = true;
        updateAdminUI();
      } else {
        SshApi.setToken('');
      }
    } catch (_) {}
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    const pass = $('adminPasswordInput').value.trim();
    const errEl = $('adminLoginError');
    const submitBtn = $('btnSubmitAdminLogin');
    errEl.classList.add('hidden');

    if (!SshApi.isBackendConfigured()) {
      errEl.textContent = 'URL backend GAS belum diisi di js/config.js. Login admin membutuhkan server GAS aktif.';
      errEl.classList.remove('hidden');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Memeriksa...';
    try {
      const res = await SshApi.post('login', { password: pass }, { auth: false });
      if (res.success && res.token) {
        SshApi.setToken(res.token);
        state.isAdmin = true;
        updateAdminUI();
        closeModal('adminLoginModal');
        openModal('adminMenuModal');
        showToast('Berhasil masuk Menu Admin!', 'success');
      } else {
        errEl.textContent = res.message || 'Password admin salah.';
        errEl.classList.remove('hidden');
        $('adminPasswordInput').select();
      }
    } catch (err) {
      errEl.textContent = 'Gagal menghubungi server: ' + err.message;
      errEl.classList.remove('hidden');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Masuk Admin';
    }
  }

  // --------------------------------------------------------------------------
  // IMPOR CSV LOKAL
  // --------------------------------------------------------------------------
  function parseCsvLine(line) {
    const out = [];
    let cur = '', inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === ',' && !inQ) {
        out.push(cur.trim()); cur = '';
      } else cur += ch;
    }
    out.push(cur.trim());
    return out;
  }

  function handleCsvFile(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const lines = String(e.target.result || '').split(/\r?\n/).filter(l => l.trim());
        if (lines.length < 2) throw new Error('File CSV kosong.');
        const parsed = [];
        for (let i = 1; i < lines.length; i++) {
          const cols = parseCsvLine(lines[i]);
          if (cols.length < 6) continue;
          const rawH = String(cols[8] || '').trim().toUpperCase();
          const isUP = rawH === 'UP' || rawH === '';
          const numH = isUP ? 0 : Number(rawH.replace(/[^0-9.-]+/g, '')) || 0;
          parsed.push({
            id: 'CSV-' + i,
            kodeRekening: cols[0] || '-', namaRekening: cols[1] || '-',
            kelompokBelanja: cols[2] || '5.1 BELANJA OPERASI', jenisBelanja: cols[3] || '-',
            objekBelanja: cols[4] || '-', namaBarang: cols[5] || '',
            spesifikasi: cols[6] || '-', satuan: cols[7] || '-',
            harga: numH, isUP, lampiran: cols[9] || 'Lampiran II',
            halaman: cols[10] || '-', noUrut: cols[11] || String(i)
          });
        }
        if (!parsed.length) throw new Error('Format kolom CSV tidak sesuai.');
        loadDataset(SshApi.indexItemObjects(parsed));
        setEnvBadge(`CSV (${parsed.length.toLocaleString('id-ID')} item)`, true);
        showToast(`Berhasil memuat ${parsed.length.toLocaleString('id-ID')} item dari CSV!`, 'success');
      } catch (err) {
        showToast('Gagal impor CSV: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
  }

  // --------------------------------------------------------------------------
  // PWA: SERVICE WORKER & INSTALL PROMPT
  // --------------------------------------------------------------------------
  function initPwa() {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(() => {});
      });
    }

    let deferredPrompt = null;
    const btnInstall = $('btnInstallPwa');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
      btnInstall.classList.remove('hidden');
    });

    btnInstall.addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') btnInstall.classList.add('hidden');
      deferredPrompt = null;
    });
  }

  // --------------------------------------------------------------------------
  // EVENT BINDINGS (Event Delegation untuk Respons 0ms)
  // --------------------------------------------------------------------------
  function bindEvents() {
    // Tutup modal via data-close
    document.addEventListener('click', (e) => {
      const closeTarget = e.target.closest('[data-close]');
      if (closeTarget) { closeModal(closeTarget.getAttribute('data-close')); return; }

      const itemCard = e.target.closest('[data-item-id]');
      if (itemCard) { openDetail(itemCard.getAttribute('data-item-id')); return; }

      const pageBtn = e.target.closest('[data-page]');
      if (pageBtn && !pageBtn.disabled) {
        state.currentPage = Number(pageBtn.getAttribute('data-page'));
        renderResults();
        window.scrollTo({ top: 180, behavior: 'smooth' });
        return;
      }

      const rabDel = e.target.closest('[data-rab-del]');
      if (rabDel) {
        state.rabCart.splice(Number(rabDel.getAttribute('data-rab-del')), 1);
        saveRabCart(); updateRabBadge(); renderRabModal();
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.matches('[data-rab-qty]')) {
        const idx = Number(e.target.getAttribute('data-rab-qty'));
        state.rabCart[idx].qty = Math.max(1, Number(e.target.value) || 1);
        saveRabCart(); renderRabModal();
      }
    });

    // Pencarian instan (debounce mikro 60ms)
    const searchInput = $('searchInput');
    const btnClear = $('btnClearSearch');
    let timer = null;
    searchInput.addEventListener('input', (e) => {
      state.query = e.target.value;
      btnClear.classList.toggle('hidden', !state.query);
      clearTimeout(timer);
      timer = setTimeout(applyFiltersAndRender, 60);
    });
    btnClear.addEventListener('click', () => {
      searchInput.value = ''; state.query = '';
      btnClear.classList.add('hidden');
      applyFiltersAndRender(); searchInput.focus();
    });

    document.querySelectorAll('.quick-tag').forEach(btn => {
      btn.addEventListener('click', () => {
        const val = btn.getAttribute('data-quick');
        searchInput.value = val; state.query = val;
        btnClear.classList.remove('hidden');
        applyFiltersAndRender();
      });
    });

    $('filterKelompok').addEventListener('change', e => { state.kelompok = e.target.value; applyFiltersAndRender(); });
    $('filterLampiran').addEventListener('change', e => { state.lampiran = e.target.value; applyFiltersAndRender(); });
    $('filterHarga').addEventListener('change', e => { state.hargaRange = e.target.value; applyFiltersAndRender(); });
    $('sortBy').addEventListener('change', e => { state.sortBy = e.target.value; applyFiltersAndRender(); });

    const resetAll = () => {
      searchInput.value = ''; state.query = ''; state.kelompok = ''; state.lampiran = ''; state.hargaRange = ''; state.sortBy = 'relevance';
      $('filterKelompok').value = ''; $('filterLampiran').value = ''; $('filterHarga').value = ''; $('sortBy').value = 'relevance';
      btnClear.classList.add('hidden');
      applyFiltersAndRender();
    };
    $('btnResetFilters').addEventListener('click', resetAll);
    $('btnEmptyReset').addEventListener('click', resetAll);

    // View Card / Table
    const activeCls = ['bg-white', 'dark:bg-slate-700', 'text-indigo-600', 'dark:text-white', 'shadow-sm'];
    const inactiveCls = ['text-slate-600', 'dark:text-slate-300', 'hover:text-slate-900'];
    const setView = (mode) => {
      state.viewMode = mode;
      const isCard = mode === 'card';
      $('btnViewCard').classList.toggle('bg-white', isCard);
      $('btnViewCard').classList[isCard ? 'add' : 'remove'](...activeCls);
      $('btnViewCard').classList[isCard ? 'remove' : 'add'](...inactiveCls);
      $('btnViewTable').classList[!isCard ? 'add' : 'remove'](...activeCls);
      $('btnViewTable').classList[!isCard ? 'remove' : 'add'](...inactiveCls);
      renderResults();
    };
    $('btnViewCard').addEventListener('click', () => setView('card'));
    $('btnViewTable').addEventListener('click', () => setView('table'));

    // Dark Mode
    $('btnThemeToggle').addEventListener('click', () => {
      const dark = document.documentElement.classList.toggle('dark');
      localStorage.setItem('ssh_theme', dark ? 'dark' : 'light');
    });

    // Detail Actions
    $('calcQty').addEventListener('input', updateCalcTotal);
    $('btnCopyRekening').addEventListener('click', () => {
      if (state.selectedItem) copyToClipboard(state.selectedItem.kodeRekening, 'Kode Rekening disalin!');
    });
    $('btnCopySummary').addEventListener('click', () => {
      const it = state.selectedItem;
      if (!it) return;
      copyToClipboard([
        `Nama Barang    : ${it.namaBarang}`,
        `Spesifikasi    : ${it.spesifikasi}`,
        `Harga Satuan   : ${formatRupiah(it.harga, it.isUP)} / ${it.satuan}`,
        `Kode Rekening  : ${it.kodeRekening} (${it.namaRekening})`,
        `Kelompok/Jenis : ${it.kelompokBelanja} / ${it.jenisBelanja}`,
        `Objek Belanja  : ${it.objekBelanja}`,
        `Sumber         : Perbup Demak No. 19/2026 (${it.lampiran}, Hal. ${it.halaman})`
      ].join('\n'), 'Info lengkap disalin!');
    });
    $('btnAddToRabModal').addEventListener('click', () => {
      if (!state.selectedItem) return;
      const qty = Math.max(1, Number($('calcQty').value) || 1);
      const existing = state.rabCart.find(c => c.item.id === state.selectedItem.id);
      if (existing) existing.qty += qty;
      else state.rabCart.push({ item: state.selectedItem, qty });
      saveRabCart(); updateRabBadge();
      showToast(`"${state.selectedItem.namaBarang}" masuk Draft RAB.`, 'success');
    });

    // Admin Entry & Login
    $('btnAdminMenu').addEventListener('click', () => {
      if (state.isAdmin) openModal('adminMenuModal');
      else {
        $('adminPasswordInput').value = '';
        $('adminLoginError').classList.add('hidden');
        openModal('adminLoginModal');
        setTimeout(() => $('adminPasswordInput').focus(), 50);
      }
    });
    $('adminLoginForm').addEventListener('submit', handleAdminLogin);
    $('btnToggleAdminPass').addEventListener('click', () => {
      const inp = $('adminPasswordInput');
      const isPass = inp.type === 'password';
      inp.type = isPass ? 'text' : 'password';
      $('btnToggleAdminPass').textContent = isPass ? 'Tutup' : 'Lihat';
    });
    $('btnLogoutAdmin').addEventListener('click', () => {
      if (SshApi.isBackendConfigured() && SshApi.getToken()) SshApi.post('logout', {}).catch(() => {});
      SshApi.setToken('');
      state.isAdmin = false;
      updateAdminUI();
      closeModal('adminMenuModal');
      showToast('Mode Admin dikunci.', 'info');
    });

    // RAB Modal
    $('btnOpenRab').addEventListener('click', () => { closeModal('adminMenuModal'); renderRabModal(); openModal('rabModal'); });
    $('btnClearRab').addEventListener('click', () => { state.rabCart = []; saveRabCart(); updateRabBadge(); renderRabModal(); });
    $('btnExportRabCsv').addEventListener('click', () => {
      if (!state.rabCart.length) return showToast('Draft RAB kosong.', 'error');
      const hdr = ['No', 'Kode Rekening', 'Uraian Rekening', 'Objek Belanja', 'Nama Barang', 'Spesifikasi', 'Volume', 'Satuan', 'Harga Satuan', 'Subtotal'];
      const rows = state.rabCart.map((e, i) => [i + 1, e.item.kodeRekening, e.item.namaRekening, e.item.objekBelanja, e.item.namaBarang, e.item.spesifikasi, e.qty, e.item.satuan, e.item.isUP ? 'UP' : e.item.harga, e.item.isUP ? 'UP' : e.item.harga * e.qty]);
      const csv = [hdr, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'Draft_RAB_SSH_Demak_2026.csv'; a.click();
      URL.revokeObjectURL(url);
      showToast('CSV Draft RAB diunduh!', 'success');
    });

    // PDF & CSV
    const pdfCallbacks = {
      toast: showToast,
      onDatasetReady: (items, label) => {
        loadDataset(SshApi.indexItemObjects(items));
        setEnvBadge(label, true);
      },
      onSynced: (items, ver) => {
        state.dataVer = ver;
        const compact = items.map(it => [it.kodeRekening, it.namaRekening, it.kelompokBelanja, it.jenisBelanja, it.objekBelanja, it.namaBarang, it.spesifikasi, it.satuan, it.isUP ? 0 : it.harga, it.isUP ? 1 : 0, it.lampiran, it.halaman, it.noUrut]);
        SshApi.writeLocalCache({ ver, rows: compact, savedAt: Date.now() });
        setEnvBadge(`Google Sheets (${items.length.toLocaleString('id-ID')} item)`, true);
      }
    };
    $('pdfFileInput').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) { closeModal('adminMenuModal'); PdfExtractor.extractPdf(f, pdfCallbacks); }
      e.target.value = '';
    });
    $('btnRunOcr').addEventListener('click', () => PdfExtractor.runOcr(pdfCallbacks));
    $('btnSyncToSheets').addEventListener('click', () => PdfExtractor.syncLastToSheets(pdfCallbacks));
    $('btnDownloadExtractedCsv').addEventListener('click', () => {
      PdfExtractor.downloadCsv(null, 'Data_SSH_Demak_2026.csv');
      showToast('CSV hasil ekstrak diunduh!', 'success');
    });
    $('csvFileInput').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) { closeModal('adminMenuModal'); handleCsvFile(f); }
      e.target.value = '';
    });

    // Migrasi Database
    $('btnOpenMigrate').addEventListener('click', () => {
      closeModal('adminMenuModal');
      $('migResultBox').classList.add('hidden');
      $('btnMigRun').disabled = true;
      openModal('migrateModal');
    });

    async function runMigration(dryRun) {
      const src = $('migSourceInput').value.trim();
      const sheetName = $('migSheetInput').value.trim() || 'Data_SSH';
      const box = $('migResultBox');
      const btnScan = $('btnMigScan');
      const btnRun = $('btnMigRun');
      if (!src) return showToast('Masukkan ID atau URL Spreadsheet lama.', 'error');

      btnScan.disabled = true; btnRun.disabled = true;
      box.classList.remove('hidden');
      box.innerHTML = dryRun ? 'Memindai spreadsheet lama (mode baca-saja)...' : 'Menjalankan delta-sync ke Data_SSH...';

      try {
        const res = await SshApi.post(dryRun ? 'migrateScan' : 'migrateRun', { sourceIdOrUrl: src, sheetName });
        if (!res.success) throw new Error(res.message);
        const s = res.stats;
        box.innerHTML = `
          <div class="font-bold text-slate-900 dark:text-white">${escapeHtml(res.sourceTitle)} (${res.ms}ms)</div>
          <div>Sumber terbaca: <b>${s.totalSource.toLocaleString('id-ID')}</b> baris • Target saat ini: <b>${s.totalTargetBefore.toLocaleString('id-ID')}</b></div>
          <div class="text-emerald-600 dark:text-emerald-400 font-semibold">+${s.inserted} baru • ${s.updated} diperbarui • ${s.skipped} dilewati (sudah identik)</div>`;
        if (dryRun) {
          btnRun.disabled = (s.inserted === 0 && s.updated === 0);
          showToast(res.message, 'info');
        } else {
          showToast(res.message, 'success');
          bootDataSWR(true);
        }
      } catch (err) {
        box.innerHTML = `<span class="text-rose-600 dark:text-rose-400 font-semibold">${escapeHtml(err.message)}</span>`;
        showToast(err.message, 'error');
      } finally {
        btnScan.disabled = false;
      }
    }
    $('btnMigScan').addEventListener('click', () => runMigration(true));
    $('btnMigRun').addEventListener('click', () => runMigration(false));

    // Keamanan & Cache
    $('btnOpenSecurity').addEventListener('click', () => {
      closeModal('adminMenuModal');
      $('cacheMetaText').textContent = `Versi data lokal: ${state.dataVer || '-'} (${state.allItems.length.toLocaleString('id-ID')} item)`;
      openModal('securityModal');
    });
    $('btnRefreshCache').addEventListener('click', async () => {
      const btn = $('btnRefreshCache');
      btn.disabled = true; btn.textContent = 'Menyegarkan...';
      try {
        const res = await SshApi.post('clearCache', {});
        if (!res.success) throw new Error(res.message);
        showToast(res.message, 'success');
        await bootDataSWR(true);
      } catch (err) {
        showToast('Gagal refresh cache: ' + err.message, 'error');
      } finally {
        btn.disabled = false; btn.textContent = 'Segarkan Cache';
      }
    });
    $('changePassForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('btnSavePass');
      btn.disabled = true; btn.textContent = 'Menyimpan...';
      try {
        const res = await SshApi.post('changePassword', {
          oldPassword: $('oldPassInput').value,
          newPassword: $('newPassInput').value
        });
        if (!res.success) throw new Error(res.message);
        if (res.token) SshApi.setToken(res.token);
        e.target.reset();
        showToast(res.message, 'success');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        btn.disabled = false; btn.textContent = 'Simpan Password Baru';
      }
    });

    // Pintasan Keyboard
    document.addEventListener('keydown', (e) => {
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) {
        e.preventDefault(); searchInput.focus();
      } else if (e.key === 'Escape') {
        ['detailModal', 'rabModal', 'adminLoginModal', 'adminMenuModal', 'migrateModal', 'securityModal'].forEach(closeModal);
      }
    });
  }

  // --------------------------------------------------------------------------
  // BOOTSTRAP
  // --------------------------------------------------------------------------
  function init() {
    const savedTheme = localStorage.getItem('ssh_theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.classList.add('dark');
    }
    try {
      const savedRab = JSON.parse(localStorage.getItem('ssh_rab_cart') || '[]');
      if (Array.isArray(savedRab)) state.rabCart = savedRab;
    } catch (_) {}
    updateAdminUI();
    bindEvents();
    initPwa();
    bootDataSWR(false);
    restoreAdminSession();
  }

  window.addEventListener('DOMContentLoaded', init);
})();
