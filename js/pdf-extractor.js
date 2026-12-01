/**
 * ============================================================================
 * pdf-extractor.js — Ekstraktor PDF 330 Halaman Perbup Demak No. 19/2026
 * Mendukung ekstraksi teks digital (PDF.js), fallback OCR (Tesseract.js),
 * dan sinkronisasi batch ke Google Sheets via REST API (SshApi).
 * ============================================================================
 */
(function (global) {
  'use strict';

  function inferJenisBelanja(kodeRekening) {
    const k = String(kodeRekening || '');
    if (k.startsWith('5.1.01')) return '5.1.01 Belanja Pegawai';
    if (k.startsWith('5.1.02')) return '5.1.02 Belanja Barang dan Jasa';
    if (k.startsWith('5.1.04')) return '5.1.04 Belanja Subsidi';
    if (k.startsWith('5.1.05')) return '5.1.05 Belanja Hibah';
    if (k.startsWith('5.1.06')) return '5.1.06 Belanja Bantuan Sosial';
    if (k.startsWith('5.2.02')) return '5.2.02 Belanja Modal Peralatan dan Mesin';
    if (k.startsWith('5.2.03')) return '5.2.03 Belanja Modal Gedung dan Bangunan';
    if (k.startsWith('5.2.05')) return '5.2.05 Belanja Modal Aset Tetap Lainnya';
    return '';
  }

  function inferObjekBelanja(kodeRekening) {
    const parts = String(kodeRekening || '').split('.');
    if (parts.length < 4) return '-';
    const p4 = parts.slice(0, 4).join('.');
    const map4 = {
      '5.1.01.03': '5.1.01.03 Tambahan Penghasilan berdasarkan Pertimbangan Objektif Lainnya ASN',
      '5.1.01.04': '5.1.01.04 Belanja Gaji dan Tunjangan DPRD',
      '5.1.02.01': '5.1.02.01 Belanja Barang',
      '5.1.02.02': '5.1.02.02 Belanja Jasa',
      '5.1.02.03': '5.1.02.03 Belanja Pemeliharaan',
      '5.1.02.04': '5.1.02.04 Belanja Perjalanan Dinas',
      '5.1.02.05': '5.1.02.05 Belanja Uang dan/atau Jasa untuk Diberikan kepada Pihak Ketiga/Masyarakat',
      '5.1.04.04': '5.1.04.04 Belanja Subsidi',
      '5.1.05.05': '5.1.05.05 Belanja Hibah Barang kepada Badan/Lembaga',
      '5.1.06.01': '5.1.06.01 Belanja Bantuan Sosial kepada Individu',
      '5.1.06.02': '5.1.06.02 Belanja Bantuan Sosial kepada Keluarga',
      '5.2.02.01': '5.2.02.01 Belanja Modal Alat Besar',
      '5.2.02.02': '5.2.02.02 Belanja Modal Alat Angkutan',
      '5.2.02.03': '5.2.02.03 Belanja Modal Alat Bengkel dan Alat Ukur',
      '5.2.02.04': '5.2.02.04 Belanja Modal Alat Pertanian',
      '5.2.02.05': '5.2.02.05 Belanja Modal Alat Kantor dan Rumah Tangga',
      '5.2.02.06': '5.2.02.06 Belanja Modal Alat Studio, Komunikasi, dan Pemancar',
      '5.2.02.07': '5.2.02.07 Belanja Modal Alat Kedokteran dan Kesehatan',
      '5.2.02.08': '5.2.02.08 Belanja Modal Alat Laboratorium',
      '5.2.02.10': '5.2.02.10 Belanja Modal Komputer',
      '5.2.02.15': '5.2.02.15 Belanja Modal Alat Keselamatan Kerja',
      '5.2.02.18': '5.2.02.18 Belanja Modal Rambu-Rambu',
      '5.2.02.19': '5.2.02.19 Belanja Modal Peralatan Olahraga',
      '5.2.03.01': '5.2.03.01 Belanja Modal Bangunan Gedung',
      '5.2.05.01': '5.2.05.01 Belanja Modal Bahan Perpustakaan',
      '5.2.05.02': '5.2.05.02 Belanja Modal Barang Bercorak Kesenian/Kebudayaan/Olahraga',
      '5.2.05.08': '5.2.05.08 Belanja Modal Aset Tidak Berwujud'
    };
    return map4[p4] || p4;
  }

  function normalizePdfPrice(rawPrice) {
    const text = String(rawPrice || '').trim();
    if (!text || text.toUpperCase() === 'UP') return { harga: 0, isUP: true };
    const cleaned = text.replace(/^Rp\.?\s*/i, '').trim();

    if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(cleaned)) {
      const val = parseFloat(cleaned.replace(/\./g, '').replace(',', '.'));
      return { harga: isNaN(val) ? 0 : Math.round(val), isUP: false };
    }
    if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(cleaned)) {
      const val = parseFloat(cleaned.replace(/,/g, ''));
      return { harga: isNaN(val) ? 0 : Math.round(val), isUP: false };
    }
    if (/^\d{1,3}(,\d{3})+\.\d{3}$/.test(cleaned)) {
      const val = parseInt(cleaned.split('.')[0].replace(/,/g, ''), 10);
      return { harga: isNaN(val) ? 0 : val, isUP: false };
    }
    if (/^\d{1,3}(\.\d{3})+$/.test(cleaned)) {
      const val = parseInt(cleaned.replace(/\./g, ''), 10);
      return { harga: isNaN(val) ? 0 : val, isUP: false };
    }
    if (/^\d+(\.\d{1,2})?$/.test(cleaned)) {
      const val = parseFloat(cleaned);
      return { harga: isNaN(val) ? 0 : Math.round(val), isUP: false };
    }
    const digits = cleaned.replace(/[^\d]/g, '');
    return { harga: digits ? parseInt(digits, 10) : 0, isUP: false };
  }

  const RE_KODE_DETAIL  = /\b(5\.\d\.\d{2}\.\d{2}\.\d{2,3}\.\d{4,5}|5\.\d\.\d{2}\.\d{2}\.\d{4,5})\b/;
  const RE_KODE_RINCIAN = /^(5\.\d\.\d{2}\.\d{2}\.\d{2})\b\s*(.*)$/;
  const RE_KODE_OBJEK   = /^(5\.\d\.\d{2}\.\d{2})\b\s*(.*)$/;
  const RE_KODE_JENIS   = /^(5\.\d\.\d{2})\b\s*(.*)$/;
  const RE_KODE_KEL     = /^(5\.\d)\b\s*(.*)$/;
  const RE_ITEM_START   = /^(\d{1,4})[.)]?\s+(.+)$/;

  const RE_SATUAN_HARGA = /(Orang\s*\/\s*Jam\s*\/\s*Pelajaran|Orang\s*\/\s*Paket\s*\/\s*Pekerjaan|Kapsul\s*\/\s*Tablet\s*\/\s*Kaplet|Orang\s*\/\s*Kegiatan|Orang\s*\/\s*Terbitan|Orang\s*\/\s*Bulan|Orang\s*\/\s*Tahun|Orang\s*\/\s*Paket|Orang\s*\/\s*Hari|Orang\s*\/\s*Kali|Orang\s*\/\s*Jam|Orang\s*\/\s*PP|Unit\s*\/\s*Kegiatan|Unit\s*\/\s*Tahun|Unit\s*\/\s*Bulan|Unit\s*\/\s*Hari|Pot\s*\/\s*Bulan|Naskah\s*\/\s*Pelajaran|Siswa\s*\/\s*Mata\s+Ujian|1\s*Akun\s*\/\s*lisensi|Produk\s+Hukum|Titik\s+sampling|Volt\s+Ampere|Per\s+Butir\s+Soal|Per\s+Permohonan|Per\s+Halaman|Per\s+Bungkus|Per\s+Sampel|Per\s+Sample|Per\s+Modul|Per\s+Titik|Per\s+Orang|Per\s+Hari|50\s*m'\s*\/\s*roll|zak\s*\/\s*40kg|meter\s*\/\s*pak|Dus\s*\/\s*box|Kit\s*\/\s*Box|Tiket\s+Pesawat\s+PP|1\s+Tahun|Persampel|Eksemplar|Sepasang|Kegiatan|Kilogram|Keranjang|Lembaga|Jerigen|Kardus|Gulung|Batang|Lembar|Tabung|Kaleng|Pasang|Sachet|Kapsul|Tablet|Flacon|Keping|Sampel|Sample|Rupiah|Meter|Liter|Botol|Galon|Ampul|Strip|Bolus|Porsi|Dosis|Paket|Tahun|Bulan|Orang|Kasus|Group|Butir|Lusin|Titik|Buah|Unit|Stel|Pack|Roll|Buku|Ekor|Tube|Vial|Biji|Ikat|Hari|Kali|Desa|Alat|Gram|Slop|Item|Test|Kotak|Set|Rim|Box|Dos|Dus|Pax|Pak|Rol|Kit|Pcs|Zak|Jam|Pot|Tes|Bus|Kg|Ml|M3|M2|M'|M’|M|OH|OB|OP|OK|KK|Ha|---)\s+((?:Rp\.?\s*)?(?:\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,3})?|\d+(?:[.,]\d{1,2})?|UP))\s*$/i;
  const RE_PRICE_END    = /\s+([A-Za-z0-9/'.-]{1,18})\s+((?:Rp\.?\s*)?(?:\d{1,3}(?:[.,]\d{3})+(?:[.,]\d{1,3})?|UP))\s*$/i;

  let lastExtractedItems = [];
  let lastPdfFile = null;
  let lastScanPageNumbers = [];

  function createSshLineParser(records) {
    const ctx = {
      lampiran: 'Lampiran I',
      kelompokBelanja: '5.1 BELANJA OPERASI',
      jenisBelanja: '5.1.01 Belanja Pegawai',
      objekBelanja: '5.1.01.03 Tambahan Penghasilan berdasarkan Pertimbangan Objektif Lainnya ASN',
      kodeRekening: '',
      namaRekening: '',
      subJudul: ''
    };
    let pending = null;

    const flushPending = () => {
      if (pending && (pending.harga > 0 || pending.isUP)) {
        const desc = String(pending.rawDesc || '').replace(/\s+/g, ' ').replace(/^[-|\s]+|[-|\s]+$/g, '');
        let nama = desc;
        let spek = '-';
        if (desc.includes(' - ')) {
          const idx = desc.indexOf(' - ');
          const partA = desc.slice(0, idx).trim();
          const partB = desc.slice(idx + 3).trim();
          if (partA.length >= 3 && partB.length >= 3) {
            nama = partA;
            spek = partB;
          }
        } else if (desc.length > 90) {
          const cut = desc.slice(0, 85);
          const lastSpace = cut.lastIndexOf(' ');
          nama = (lastSpace > 20 ? cut.slice(0, lastSpace) : cut).trim();
          spek = desc;
        }
        if (pending.subJudul && !nama.toLowerCase().includes(pending.subJudul.toLowerCase())) {
          nama = `${pending.subJudul} - ${nama}`;
          if (spek === '-') spek = `${pending.subJudul} (${desc})`;
        }
        const kodeFinal = pending.kodeRekening || '-';
        records.push({
          id: 'PDF-' + (records.length + 1),
          kodeRekening: kodeFinal,
          namaRekening: pending.namaRekening || '-',
          kelompokBelanja: pending.kelompokBelanja,
          jenisBelanja: pending.jenisBelanja,
          objekBelanja: pending.objekBelanja || inferObjekBelanja(kodeFinal),
          namaBarang: nama,
          spesifikasi: spek,
          satuan: pending.satuan || '-',
          harga: pending.harga,
          isUP: pending.isUP,
          lampiran: pending.lampiran,
          halaman: pending.halaman,
          noUrut: pending.noUrut
        });
      }
      pending = null;
    };

    const processLines = (lines, pageNum) => {
      for (const rawLine of lines) {
        const line = rawLine.replace(/\|/g, ' ').replace(/\s{2,}/g, ' ').trim();
        if (!line) continue;

        if (/\bLAMPIRAN\s+II\b/i.test(line)) {
          flushPending();
          ctx.lampiran = 'Lampiran II';
          ctx.subJudul = '';
          continue;
        }
        if (/^(PERATURAN BUPATI DEMAK|NOMOR 19 TAHUN 2026|TENTANG|BUPATI DEMAK|TTD|EISTI'ANAH|BELANJA DAERAH|5|15)$/i.test(line)) {
          continue;
        }

        const mDet = line.match(RE_KODE_DETAIL);
        if (mDet) {
          flushPending();
          ctx.kodeRekening = mDet[1].trim();
          const restName = line.replace(mDet[1], '').trim();
          ctx.namaRekening = restName.length > 2 ? restName : '';
          ctx.subJudul = '';
          if (ctx.kodeRekening.startsWith('5.2')) ctx.kelompokBelanja = '5.2 BELANJA MODAL';
          else if (ctx.kodeRekening.startsWith('5.1')) ctx.kelompokBelanja = '5.1 BELANJA OPERASI';
          const inferredJenis = inferJenisBelanja(ctx.kodeRekening);
          if (inferredJenis) ctx.jenisBelanja = inferredJenis;
          const p4 = ctx.kodeRekening.split('.').slice(0, 4).join('.');
          if (!ctx.objekBelanja || !ctx.objekBelanja.startsWith(p4)) {
            ctx.objekBelanja = inferObjekBelanja(ctx.kodeRekening);
          }
          continue;
        }

        if (RE_KODE_RINCIAN.test(line)) { flushPending(); continue; }

        const mObj = line.match(RE_KODE_OBJEK);
        if (mObj) { flushPending(); ctx.objekBelanja = `${mObj[1]} ${mObj[2] || ''}`.trim(); continue; }

        const mJen = line.match(RE_KODE_JENIS);
        if (mJen) { flushPending(); ctx.jenisBelanja = `${mJen[1]} ${mJen[2] || ''}`.trim(); continue; }

        const mKel = line.match(RE_KODE_KEL);
        if (mKel) {
          flushPending();
          const k = mKel[1];
          ctx.kelompokBelanja = `${k} ${(mKel[2] || (k === '5.1' ? 'BELANJA OPERASI' : 'BELANJA MODAL')).toUpperCase()}`.trim();
          continue;
        }

        const mStart = line.match(RE_ITEM_START);
        const mSh = line.match(RE_SATUAN_HARGA) || line.match(RE_PRICE_END);

        if (mStart && mSh) {
          flushPending();
          const body = line.slice(mStart[0].indexOf(mStart[2]), mSh.index).trim();
          const priceObj = normalizePdfPrice(mSh[2]);
          pending = {
            kodeRekening: ctx.kodeRekening,
            namaRekening: ctx.namaRekening,
            kelompokBelanja: ctx.kelompokBelanja,
            jenisBelanja: ctx.jenisBelanja,
            objekBelanja: ctx.objekBelanja,
            subJudul: ctx.subJudul,
            rawDesc: body,
            satuan: mSh[1].replace(/\s+/g, ' ').trim(),
            harga: priceObj.harga,
            isUP: priceObj.isUP,
            lampiran: ctx.lampiran,
            halaman: String(pageNum),
            noUrut: mStart[1]
          };
        } else if (mStart && !mSh) {
          flushPending();
          pending = {
            kodeRekening: ctx.kodeRekening,
            namaRekening: ctx.namaRekening,
            kelompokBelanja: ctx.kelompokBelanja,
            jenisBelanja: ctx.jenisBelanja,
            objekBelanja: ctx.objekBelanja,
            subJudul: ctx.subJudul,
            rawDesc: mStart[2].trim(),
            satuan: '',
            harga: 0,
            isUP: false,
            lampiran: ctx.lampiran,
            halaman: String(pageNum),
            noUrut: mStart[1]
          };
        } else if (mSh && pending && !pending.harga && !pending.isUP) {
          const extraDesc = line.slice(0, mSh.index).trim();
          if (extraDesc) pending.rawDesc = (pending.rawDesc + ' ' + extraDesc).trim();
          pending.satuan = mSh[1].replace(/\s+/g, ' ').trim();
          const priceObj = normalizePdfPrice(mSh[2]);
          pending.harga = priceObj.harga;
          pending.isUP = priceObj.isUP;
        } else {
          const isSub = ctx.lampiran === 'Lampiran I' && !/^\d/.test(line) &&
            /(honorarium|pengguna anggaran|pejabat|bendahara|uang harian|uang representatif|satuan biaya|biaya taksi|tim penyusunan|tim pengelola|honor tim|honor sekretariat)/i.test(line);
          if (isSub) {
            flushPending();
            ctx.subJudul = line.trim();
          } else if (pending) {
            pending.rawDesc = (pending.rawDesc + ' ' + line.trim()).trim();
          } else if (!ctx.namaRekening && /^(belanja|honorarium)\b/i.test(line)) {
            ctx.namaRekening = line.trim();
          }
        }
      }
    };

    return { processLines, flushPending };
  }

  async function extractPdf(file, callbacks) {
    if (typeof pdfjsLib === 'undefined') {
      callbacks.toast('Library PDF.js belum termuat. Periksa koneksi internet.', 'error');
      return;
    }

    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    lastPdfFile = file;
    lastScanPageNumbers = [];

    const modal = document.getElementById('pdfModal');
    const statusText = document.getElementById('pdfStatusText');
    const percentText = document.getElementById('pdfPercentText');
    const progressBar = document.getElementById('pdfProgressBar');
    const statPages = document.getElementById('pdfStatPages');
    const statItems = document.getElementById('pdfStatItems');
    const statState = document.getElementById('pdfStatState');
    const doneActions = document.getElementById('pdfDoneActions');
    const closeBtn = document.getElementById('btnClosePdfModal');
    const diagBox = document.getElementById('pdfDiagBox');
    const diagMsg = document.getElementById('pdfDiagMsg');
    const btnOcr = document.getElementById('btnRunOcr');

    modal.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');
    doneActions.classList.add('hidden');
    closeBtn.classList.add('hidden');
    diagBox.classList.add('hidden');
    btnOcr.classList.add('hidden');
    progressBar.style.width = '0%';
    percentText.textContent = '0%';
    statItems.textContent = '0';
    statState.textContent = 'Membaca PDF';
    statusText.textContent = `Membuka ${file.name}...`;

    try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const totalPages = pdf.numPages;

      const records = [];
      const parser = createSshLineParser(records);
      let textPagesCount = 0;
      const sampleLines = [];

      for (let p = 1; p <= totalPages; p++) {
        const page = await pdf.getPage(p);
        const viewport = page.getViewport({ scale: 1.0 });
        const content = await page.getTextContent();

        const rawItems = content.items
          .filter(it => it.str && it.str.trim() !== '')
          .map(it => {
            const tx = pdfjsLib.Util.transform(viewport.transform, it.transform);
            return { str: it.str.trim(), x: tx[4], y: tx[5] };
          });

        if (rawItems.length < 3) {
          lastScanPageNumbers.push(p);
        } else {
          textPagesCount++;
          rawItems.sort((a, b) => (Math.abs(a.y - b.y) > 5 ? a.y - b.y : a.x - b.x));
          const lineGroups = [];
          for (const w of rawItems) {
            const last = lineGroups[lineGroups.length - 1];
            if (!last || Math.abs(last.y - w.y) > 5) lineGroups.push({ y: w.y, words: [w] });
            else last.words.push(w);
          }
          const lines = lineGroups.map(g => {
            g.words.sort((a, b) => a.x - b.x);
            return g.words.map(w => w.str).join(' ').replace(/\s{2,}/g, ' ').trim();
          });
          if (sampleLines.length < 3 && lines.length > 0) sampleLines.push(...lines.slice(0, 2));
          parser.processLines(lines, p);
        }

        if (p === 1 || p % 5 === 0 || p === totalPages) {
          const pct = Math.round((p / totalPages) * 100);
          progressBar.style.width = pct + '%';
          percentText.textContent = pct + '%';
          statPages.textContent = `${p} / ${totalPages}`;
          statItems.textContent = records.length.toLocaleString('id-ID');
          statusText.textContent = `Mengekstrak halaman ${p} dari ${totalPages}...`;
          await new Promise(r => setTimeout(r, 0));
        }
      }

      parser.flushPending();
      lastExtractedItems = records;
      statItems.textContent = records.length.toLocaleString('id-ID');

      if (lastScanPageNumbers.length > 0 || records.length === 0) {
        diagBox.classList.remove('hidden');
        if (textPagesCount === 0) {
          diagMsg.innerHTML = `<strong>Terdeteksi PDF Scan (Gambar):</strong> Seluruh ${totalPages} halaman tidak memiliki lapisan teks digital. Jalankan <strong>OCR Otomatis</strong> di bawah ini.`;
          btnOcr.classList.remove('hidden');
        } else if (lastScanPageNumbers.length > 0) {
          diagMsg.innerHTML = `<strong>Info:</strong> ${textPagesCount} halaman teks berhasil diekstrak (${records.length.toLocaleString('id-ID')} item). Terdapat <strong>${lastScanPageNumbers.length} halaman gambar/scan</strong>.`;
          btnOcr.classList.remove('hidden');
        } else {
          diagMsg.innerHTML = `<strong>Diagnostik:</strong> Teks ditemukan di ${textPagesCount} halaman namun format kolom tidak cocok.`;
        }
      }

      if (records.length > 0) {
        callbacks.onDatasetReady(records, `PDF Ekstrak (${records.length.toLocaleString('id-ID')} item)`);
        callbacks.toast(`Berhasil mengekstrak ${records.length.toLocaleString('id-ID')} item SSH!`, 'success');
      } else {
        callbacks.toast('0 item teks digital ditemukan. Cek diagnostik pada modal.', 'info');
      }

      statusText.textContent = `Selesai! ${records.length.toLocaleString('id-ID')} item SSH dari ${totalPages} halaman siap digunakan.`;
      statState.textContent = records.length > 0 ? 'Selesai' : 'Perlu OCR';
      doneActions.classList.remove('hidden');
      closeBtn.classList.remove('hidden');
    } catch (err) {
      statusText.textContent = 'Gagal membaca PDF: ' + err.message;
      statState.textContent = 'Error';
      closeBtn.classList.remove('hidden');
      callbacks.toast('Gagal mengekstrak PDF: ' + err.message, 'error');
    }
  }

  async function runOcr(callbacks) {
    if (!lastPdfFile || !lastScanPageNumbers.length) return;
    const btnOcr = document.getElementById('btnRunOcr');
    const statusText = document.getElementById('pdfStatusText');
    const progressBar = document.getElementById('pdfProgressBar');
    const percentText = document.getElementById('pdfPercentText');
    const statItems = document.getElementById('pdfStatItems');
    const statState = document.getElementById('pdfStatState');

    btnOcr.disabled = true;
    statState.textContent = 'Memuat OCR';
    statusText.textContent = 'Memuat mesin OCR (Tesseract.js)...';

    try {
      if (typeof Tesseract === 'undefined') {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
          s.onload = resolve;
          s.onerror = () => reject(new Error('Gagal memuat Tesseract.js dari CDN.'));
          document.head.appendChild(s);
        });
      }

      const worker = await Tesseract.createWorker('ind+eng');
      const arrayBuffer = await lastPdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const canvas = document.createElement('canvas');
      const ctx2d = canvas.getContext('2d');

      const ocrRecords = [];
      const parser = createSshLineParser(ocrRecords);
      const totalScan = lastScanPageNumbers.length;

      for (let i = 0; i < totalScan; i++) {
        const pageNum = lastScanPageNumbers[i];
        const pct = Math.round(((i + 1) / totalScan) * 100);
        statusText.textContent = `OCR halaman ${pageNum} (${i + 1}/${totalScan})...`;
        progressBar.style.width = pct + '%';
        percentText.textContent = pct + '%';
        statState.textContent = `OCR ${pct}%`;

        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 1.8 });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvasContext: ctx2d, viewport }).promise;

        const { data: { text } } = await worker.recognize(canvas);
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        parser.processLines(lines, pageNum);
        statItems.textContent = (lastExtractedItems.length + ocrRecords.length).toLocaleString('id-ID');
      }

      parser.flushPending();
      await worker.terminate();

      lastExtractedItems = [...ocrRecords, ...lastExtractedItems].map((it, idx) => ({ ...it, id: 'PDF-' + (idx + 1) }));
      if (lastExtractedItems.length > 0) {
        callbacks.onDatasetReady(lastExtractedItems, `PDF+OCR (${lastExtractedItems.length.toLocaleString('id-ID')} item)`);
      }

      statState.textContent = 'Selesai';
      statusText.textContent = `OCR Selesai! Total ${lastExtractedItems.length.toLocaleString('id-ID')} item SSH siap disimpan.`;
      document.getElementById('pdfDiagBox').classList.add('hidden');
      callbacks.toast(`OCR selesai! ${lastExtractedItems.length.toLocaleString('id-ID')} item siap.`, 'success');
    } catch (err) {
      statState.textContent = 'OCR Gagal';
      statusText.textContent = 'Gagal OCR: ' + err.message;
      callbacks.toast('Gagal OCR: ' + err.message, 'error');
    } finally {
      btnOcr.disabled = false;
    }
  }

  async function syncItemsToSheets(items, callbacks) {
    if (!items || !items.length) {
      callbacks.toast('Belum ada data untuk disimpan ke Google Sheets.', 'error');
      return;
    }
    if (!global.SshApi.isBackendConfigured()) {
      callbacks.toast('GAS_URL belum diatur di js/config.js. Silakan unduh CSV atau lengkapi konfigurasi backend.', 'info');
      return;
    }
    if (!global.SshApi.getToken()) {
      callbacks.toast('Silakan login Admin terlebih dahulu untuk menyimpan ke Google Sheets.', 'error');
      return;
    }

    const btn = document.getElementById('btnSyncToSheets');
    const statusText = document.getElementById('pdfStatusText');
    const progressBar = document.getElementById('pdfProgressBar');
    const percentText = document.getElementById('pdfPercentText');
    const statState = document.getElementById('pdfStatState');

    if (btn) btn.disabled = true;
    if (statState) statState.textContent = 'Menyimpan...';

    const batchSize = 600;
    const total = items.length;
    const totalBatches = Math.ceil(total / batchSize);

    try {
      let lastVer = '';
      for (let b = 0; b < totalBatches; b++) {
        const slice = items.slice(b * batchSize, (b + 1) * batchSize);
        const rows2D = slice.map(it => [
          it.kodeRekening, it.namaRekening, it.kelompokBelanja, it.jenisBelanja,
          it.objekBelanja, it.namaBarang, it.spesifikasi, it.satuan,
          it.isUP ? 'UP' : it.harga, it.lampiran, it.halaman, it.noUrut
        ]);

        const pct = Math.round(((b + 1) / totalBatches) * 100);
        if (statusText) statusText.textContent = `Menyimpan batch ${b + 1}/${totalBatches} ke Google Sheets...`;
        if (progressBar) progressBar.style.width = pct + '%';
        if (percentText) percentText.textContent = pct + '%';

        const res = await global.SshApi.post('importBatch', {
          rows: rows2D,
          isFirstBatch: b === 0,
          isLastBatch: b === totalBatches - 1
        });
        if (!res.success) throw new Error(res.message || 'Gagal menyimpan batch ' + (b + 1));
        lastVer = res.ver || lastVer;
      }

      if (statState) statState.textContent = 'Tersimpan';
      if (statusText) statusText.textContent = `Sukses! ${total.toLocaleString('id-ID')} baris tersimpan di Google Sheets (Data_SSH).`;
      if (callbacks.onSynced) callbacks.onSynced(items, lastVer);
      callbacks.toast(`Seluruh ${total.toLocaleString('id-ID')} item tersimpan di Google Sheets!`, 'success');
    } catch (err) {
      if (statState) statState.textContent = 'Gagal Sync';
      if (statusText) statusText.textContent = 'Gagal sync: ' + err.message;
      callbacks.toast('Gagal menyimpan ke Google Sheets: ' + err.message, 'error');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function downloadCsv(items, filename) {
    const list = items || lastExtractedItems;
    if (!list.length) return;
    const headers = [
      'kodeRekening', 'namaRekening', 'kelompokBelanja', 'jenisBelanja',
      'objekBelanja', 'namaBarang', 'spesifikasi', 'satuan',
      'harga', 'lampiran', 'halaman', 'noUrut'
    ];
    const rows = list.map(it => [
      it.kodeRekening, it.namaRekening, it.kelompokBelanja, it.jenisBelanja,
      it.objekBelanja, it.namaBarang, it.spesifikasi, it.satuan,
      it.isUP ? 'UP' : it.harga, it.lampiran, it.halaman, it.noUrut
    ]);
    const csv = [headers, ...rows]
      .map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'Data_SSH_Demak_2026.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  global.PdfExtractor = {
    extractPdf,
    runOcr,
    syncLastToSheets: (cb) => syncItemsToSheets(lastExtractedItems, cb),
    syncItemsToSheets,
    downloadCsv,
    getLastExtracted: () => lastExtractedItems
  };
})(window);
