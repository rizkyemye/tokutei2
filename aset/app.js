// 特定技能2号 — logika halaman (Supabase auth + baca data + kuis)
// JS dipakai karena login & database harus jalan di browser.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const AKAR = new URL("../", import.meta.url).href;
const k = window.KONFIG || {};
if (!k.supabaseUrl || k.supabaseUrl.includes("xxxx")) {
  alert("aset/konfig.js belum diisi (URL + publishable key Supabase).");
}
const db = createClient(k.supabaseUrl || "https://x.supabase.co", k.supabaseKey || "x");

const el = (id) => document.getElementById(id);
const kabar = (teks, jenis = "salah") => {
  const n = el("kabar");
  if (!n) return;
  n.textContent = teks;
  n.className = "kabar tampil " + jenis;
};

const emailDari = (nama) => `${nama.trim().toLowerCase()}@tokutei2.local`;

/* ---------------- login / daftar ---------------- */
async function halamanMasuk() {
  let mode = "masuk";
  const ganti = () => {
    el("judul").textContent = mode === "masuk" ? "Masuk" : "Daftar";
    el("tombol-utama").textContent = mode === "masuk" ? "Masuk" : "Buat akun";
    el("tanya").textContent = mode === "masuk" ? "Belum punya akun?" : "Sudah punya akun?";
    el("ganti").textContent = mode === "masuk" ? "Daftar" : "Masuk";
  };
  el("ganti").onclick = (e) => {
    e.preventDefault();
    mode = mode === "masuk" ? "daftar" : "masuk";
    ganti();
  };
  ganti();

  const { data } = await db.auth.getSession();
  if (data.session) location.replace(AKAR + "app.html");

  el("form").onsubmit = async (e) => {
    e.preventDefault();
    const nama = el("nama").value.trim();
    const sandi = el("sandi").value;
    if (nama.length < 3) return kabar("Nama minimal 3 huruf.");
    if (sandi.length < 8) return kabar("Sandi minimal 8 karakter.");

    el("tombol-utama").disabled = true;
    try {
      if (mode === "daftar") {
        const { error } = await db.auth.signUp({ email: emailDari(nama), password: sandi });
        if (error) throw error;
        kabar("Akun dibuat. Kalau diminta konfirmasi email, cek kotak masuk.", "ok");
      }
      const { error } = await db.auth.signInWithPassword({ email: emailDari(nama), password: sandi });
      if (error) throw error;
      location.replace(AKAR + "app.html");
    } catch (err) {
      kabar(err.message || "Gagal. Coba lagi.");
    } finally {
      el("tombol-utama").disabled = false;
    }
  };
}

/* ---------------- butuh login ---------------- */
async function pastikanMasuk() {
  const { data } = await db.auth.getSession();
  if (!data.session) {
    location.replace(AKAR + "index.html");
    return null;
  }
  const nama = data.session.user.email.split("@")[0];
  document.querySelectorAll("[data-nama]").forEach((n) => (n.textContent = nama));
  const keluar = el("keluar");
  if (keluar)
    keluar.onclick = async () => {
      await db.auth.signOut();
      location.replace(AKAR + "index.html");
    };
  catatWaktu(data.session.user.id);
  return data.session;
}

/* ---------------- waktu belajar + kalender ---------------- */
// Sumber utama: tabel Supabase waktu_belajar (db/waktu-belajar.sql).
// localStorage: salinan untuk tampil cepat + antrean detik yang belum terkirim (offline aman).
const TIK = 15; // detik
const KIRIM_TIAP = 4; // tik, jadi kirim ke Supabase tiap 60 detik
const kunciWaktu = (uid) => `waktu-belajar:${uid}`;
const kunciAntre = (uid) => `waktu-antre:${uid}`;
const tglLokal = (d) => d.toLocaleDateString("sv"); // YYYY-MM-DD, zona waktu perangkat
const bacaJson = (kunci) => {
  try { return JSON.parse(localStorage.getItem(kunci)) || {}; } catch { return {}; }
};
const bacaWaktu = (uid) => bacaJson(kunciWaktu(uid));
const tambahKe = (kunci, tambahan) => {
  const w = bacaJson(kunci);
  for (const [t, d] of Object.entries(tambahan)) w[t] = (w[t] || 0) + d;
  localStorage.setItem(kunci, JSON.stringify(w));
};

function catatWaktu(uid) {
  // data yang tercatat sebelum ada sinkron ikut dikirim sekali
  if (localStorage.getItem(kunciAntre(uid)) === null)
    localStorage.setItem(kunciAntre(uid), localStorage.getItem(kunciWaktu(uid)) || "{}");
  kirimWaktu(uid);
  let terakhirKirim = Date.now(), terakhirKal = 0;
  const gelembung = buatGelembung();
  const segarkan = () => gelembung.tampil();
  const catat = (n) => {
    const tambahan = { [tglLokal(new Date())]: n };
    tambahKe(kunciWaktu(uid), tambahan);
    tambahKe(kunciAntre(uid), tambahan);
    const now = Date.now();
    if (now - terakhirKirim >= TIK * KIRIM_TIAP * 1000) { terakhirKirim = now; kirimWaktu(uid); }
    if (el("kalender") && now - terakhirKal >= TIK * 1000) { terakhirKal = now; tampilKalender(uid); }
  };
  segarkan();
  setInterval(() => {
    // hanya stopwatch yang dihitung sebagai waktu belajar (app kebuka tanpa stopwatch jalan = tidak dihitung).
    // Walau tab di belakang interval bisa diperlambat, jadi dikejar dari selisih.
    const dariSw = gelembung.swAmbil();
    if (dariSw) catat(dariSw);
    segarkan();
  }, 1000);
}

// gelembung timer: bisa diseret, nempel ke pinggir kiri/kanan, tap = lebarkan
function buatGelembung() {
  const KUNCI = "gelembung-posisi";
  const b = document.createElement("button");
  b.type = "button";
  b.className = "gelembung";
  b.setAttribute("aria-label", "Stopwatch belajar, ketuk untuk buka");
  b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></svg><span class="g-waktu">0:00</span>`;
  document.body.appendChild(b);
  const sw = buatStopwatch(b);

  let pos = { kiri: true, y: 0.6 };
  try { pos = { ...pos, ...JSON.parse(localStorage.getItem(KUNCI)) }; } catch {}
  const pasang = () => {
    const maxY = innerHeight - b.offsetHeight - 12;
    b.style.top = `${Math.min(Math.max(72, pos.y * innerHeight), maxY)}px`;
    b.style.left = pos.kiri ? "8px" : `${innerWidth - b.offsetWidth - 8}px`;
  };
  pasang();
  addEventListener("resize", pasang);

  let seret = null, geser = false;
  b.addEventListener("pointerdown", (e) => {
    seret = { dx: e.clientX - b.offsetLeft, dy: e.clientY - b.offsetTop, x0: e.clientX, y0: e.clientY };
    geser = false;
    b.setPointerCapture(e.pointerId);
  });
  b.addEventListener("pointermove", (e) => {
    if (!seret) return;
    if (!geser && Math.hypot(e.clientX - seret.x0, e.clientY - seret.y0) < 6) return;
    geser = true;
    b.classList.add("diseret");
    b.style.left = `${e.clientX - seret.dx}px`;
    b.style.top = `${e.clientY - seret.dy}px`;
  });
  const lepas = () => {
    if (!seret) return;
    seret = null;
    b.classList.remove("diseret");
    if (!geser) return;
    pos = { kiri: b.offsetLeft + b.offsetWidth / 2 < innerWidth / 2, y: b.offsetTop / innerHeight };
    localStorage.setItem(KUNCI, JSON.stringify(pos));
    pasang();
  };
  b.addEventListener("pointerup", lepas);
  b.addEventListener("pointercancel", lepas);
  b.addEventListener("click", () => {
    if (geser) { geser = false; return; } // akhir seretan, bukan ketukan
    sw.buka();
  });

  return {
    swAmbil: () => sw.ambilBaru(),
    swAktif: () => sw.aktif(),
    tampil() {
      // gelembung = waktu stopwatch (total harian ada di kalender)
      const aktif = sw.aktif();
      b.classList.toggle("sw-jalan", aktif === "jalan");
      b.classList.toggle("sw-jeda", aktif === "jeda");
      b.querySelector(".g-waktu").textContent = formatJam(Math.floor(sw.lewat() / 1000));
      pasang(); // lebar teks bisa berubah, posisi kanan perlu dihitung ulang
    },
  };
}

const formatJam = (total) => {
  const j = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), d = total % 60;
  const dd = String(d).padStart(2, "0");
  return j ? `${j}:${String(m).padStart(2, "0")}:${dd}` : `${m}:${dd}`;
};

// 00:01.50 / 1:02:03.45
const formatStopwatch = (ms) => {
  const cs = Math.floor(ms / 10) % 100, d = Math.floor(ms / 1000);
  const j = Math.floor(d / 3600), m = Math.floor((d % 3600) / 60), s = d % 60;
  const p = (n) => String(n).padStart(2, "0");
  return `${j ? j + ":" : ""}${p(m)}:${p(s)}.${p(cs)}`;
};

/* ---------------- stopwatch (dibuka dari gelembung) ---------------- */
// State di localStorage supaya tetap jalan saat pindah halaman (situs multi-halaman).
// Putaran otomatis tiap 30 menit dihitung dari waktu berjalan, jadi tidak perlu disimpan.
const PUTARAN_MS = 30 * 60 * 1000;
const KUNCI_SW = "stopwatch";
// Mulai dan Stop sepenuhnya manual: tidak ada jeda/lanjut otomatis. Waktu dihitung dari klik Mulai/Lanjut sampai klik Stop,
// walau pindah tab/aplikasi. Lupa Stop (layar mati, laptop tidur) = tetap dihitung.
const IKON = {
  mulai: '<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
  jeda: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" stroke="none"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" stroke="none"/>',
};
const tombolSw = (aksi, label, kelas = "") =>
  `<button type="button" class="tombol${kelas}" data-sw="${aksi}"><svg viewBox="0 0 24 24" aria-hidden="true">${IKON[aksi === "lanjut" || aksi === "baru" ? "mulai" : aksi]}</svg>${label}</button>`;

function buatStopwatch(gelembung) {
  const baca = () => {
    try { return { jalan: false, mulaiMs: 0, akumulasi: 0, ...JSON.parse(localStorage.getItem(KUNCI_SW)) }; }
    catch { return { jalan: false, mulaiMs: 0, akumulasi: 0 }; }
  };
  const simpan = (s) => localStorage.setItem(KUNCI_SW, JSON.stringify(s));
  const lewat = (s = baca()) => s.akumulasi + (s.jalan ? Math.max(0, Date.now() - s.mulaiMs) : 0);
  // jalan = sedang berjalan; jeda = sudah di-Stop (ada waktu tersimpan, bisa Lanjut / Mulai baru); "" = belum dimulai
  const aktif = (s = baca()) => (s.jalan ? "jalan" : s.akumulasi > 0 ? "jeda" : "");

  const d = document.createElement("dialog");
  d.className = "stopwatch";
  d.setAttribute("aria-label", "Stopwatch belajar");
  d.innerHTML = `
    <div class="sw-kepala"><b>Stopwatch</b><button type="button" class="sw-tutup" aria-label="Tutup">×</button></div>
    <p class="sw-waktu" role="timer">00:00.00</p>
    <p class="sw-ket">Mulai &amp; Stop manual · tetap jalan saat pindah tab/aplikasi · putaran tiap 30 menit</p>
    <div class="sw-tabel-bungkus"><table class="sw-tabel">
      <thead><tr><th>Putaran</th><th>Waktu lap</th><th>Waktu keseluruhan</th></tr></thead>
      <tbody></tbody>
    </table></div>
    <div class="sw-aksi"></div>`;
  document.body.appendChild(d);

  let gambarId = null, statusTerakhir = null;
  const gambar = () => {
    const s = baca(), e = lewat(s), st = aktif(s) || "diam";
    d.querySelector(".sw-waktu").textContent = formatStopwatch(e);
    // baris: putaran selesai (tiap 30 menit) + putaran yang sedang berjalan / sisa saat stop
    const penuh = Math.floor(e / PUTARAN_MS), sisa = e - penuh * PUTARAN_MS;
    const baris = [];
    for (let i = 1; i <= penuh; i++) baris.push([i, PUTARAN_MS, i * PUTARAN_MS, ""]);
    if (sisa > 0 && st !== "diam") baris.push([penuh + 1, sisa, e, st === "jalan" ? " sekarang" : ""]);
    d.querySelector("tbody").innerHTML = baris.reverse().map(([n, lap, tot, k]) =>
      `<tr class="${k.trim()}"><td>${String(n).padStart(2, "0")}</td><td>${formatStopwatch(lap)}</td><td>${formatStopwatch(tot)}</td></tr>`).join("")
      || `<tr><td colspan="3" class="sw-kosong">Belum ada putaran</td></tr>`;
    if (st !== statusTerakhir) { // tombol hanya diganti saat status berubah, supaya fokus tidak hilang
      statusTerakhir = st;
      d.querySelector(".sw-aksi").innerHTML = {
        diam: tombolSw("mulai", "Mulai", " penuh"),
        jalan: tombolSw("stop", "Stop", " penuh bahaya"),
        jeda: tombolSw("lanjut", "Lanjut") + tombolSw("baru", "Mulai baru", " garis"),
      }[st];
    }
  };

  d.querySelector(".sw-aksi").addEventListener("click", (ev) => {
    const aksi = ev.target.closest("[data-sw]")?.dataset.sw;
    if (!aksi) return;
    const s = baca(), now = Date.now();
    if (aksi === "mulai" || aksi === "baru") simpan({ jalan: true, mulaiMs: now, akumulasi: 0 });
    if (aksi === "lanjut") simpan({ ...s, jalan: true, mulaiMs: now });
    if (aksi === "stop") simpan({ ...s, jalan: false, akumulasi: lewat(s) });
    gambar();
    d.querySelector(".sw-aksi button")?.focus();
  });
  d.querySelector(".sw-tutup").onclick = () => d.close();
  d.addEventListener("click", (ev) => { if (ev.target === d) d.close(); }); // ketuk latar = tutup
  d.addEventListener("close", () => { clearInterval(gambarId); gelembung.focus(); });

  // getar sekali saat putaran 30 menit lewat (kalau perangkat mendukung)
  let putaranTerakhir = Math.floor(lewat() / PUTARAN_MS);
  setInterval(() => {
    const p = Math.floor(lewat() / PUTARAN_MS);
    if (p > putaranTerakhir && aktif() === "jalan") navigator.vibrate?.([200, 100, 200]);
    putaranTerakhir = p;
  }, 1000);

  return {
    aktif: () => aktif(),
    lewat: () => lewat(),
    // detik stopwatch yang belum masuk kalender; ditandai tercatat supaya tidak dihitung dua kali
    ambilBaru() {
      const s = baca();
      const tercatat = s.tercatat || 0, dt = Math.floor((lewat(s) - tercatat) / 1000);
      if (dt > 0) simpan({ ...s, tercatat: tercatat + dt * 1000 });
      return Math.max(0, dt);
    },
    buka() {
      statusTerakhir = null;
      gambar();
      d.showModal();
      clearInterval(gambarId);
      gambarId = setInterval(gambar, 50);
    },
  };
}

let kiriman = null;
function kirimWaktu(uid) {
  return (kiriman ||= (async () => {
    const antre = bacaJson(kunciAntre(uid));
    localStorage.setItem(kunciAntre(uid), "{}"); // ambil dulu, supaya tik baru tidak ikut terhapus
    const gagal = {};
    for (const [tgl, detik] of Object.entries(antre)) {
      let error;
      try { ({ error } = await db.rpc("tambah_waktu", { p_tgl: tgl, p_detik: detik })); } catch (e) { error = e; }
      if (error) gagal[tgl] = detik; // dicoba lagi di kiriman berikutnya
    }
    tambahKe(kunciAntre(uid), gagal);
  })().finally(() => (kiriman = null)));
}

// server = kebenaran; detik yang masih di antrean ditambahkan di atasnya
async function muatWaktu(uid) {
  const { data, error } = await db.from("waktu_belajar").select("tgl,detik").eq("user_id", uid);
  if (error) return;
  const w = bacaWaktu(uid), antre = bacaJson(kunciAntre(uid));
  for (const r of data) w[r.tgl] = r.detik + (antre[r.tgl] || 0);
  localStorage.setItem(kunciWaktu(uid), JSON.stringify(w));
  tampilKalender(uid);
}

const TARGET_BULAN_JAM = 16; // target belajar per bulan
const formatJamMenit = (detik) => {
  const m = Math.floor(detik / 60), j = Math.floor(m / 60);
  return j ? `${j} jam${m % 60 ? ` ${m % 60} menit` : ""}` : `${m} menit`;
};
const formatMenit = (detik) => {
  const m = Math.floor(detik / 60);
  return `${m}min (${+(m / 60).toFixed(1)}H)`;
};

let bulanKal = null;
function tampilKalender(uid) {
  const kotak = el("kalender");
  if (!kotak) return;
  const hariIni = new Date();
  if (!bulanKal) bulanKal = new Date(hariIni.getFullYear(), hariIni.getMonth(), 1);
  const th = bulanKal.getFullYear(), bl = bulanKal.getMonth();
  const w = bacaWaktu(uid);
  const kosong = (new Date(th, bl, 1).getDay() + 6) % 7; // mulai Senin
  const jumlah = new Date(th, bl + 1, 0).getDate();
  const tHariIni = tglLokal(hariIni);
  let total = 0, sel = "";
  for (let i = 0; i < kosong; i++) sel += `<span class="kal-sel kosong"></span>`;
  for (let d = 1; d <= jumlah; d++) {
    const t = tglLokal(new Date(th, bl, d));
    const detik = w[t] || 0;
    total += detik;
    const kelas = (t === tHariIni ? " hari-ini" : "") + (detik >= 60 ? " ada" : "");
    const isi = detik >= 60 || t === tHariIni ? formatMenit(detik) : "";
    const atribut = (t === tHariIni ? ' aria-current="date"' : "");
    // hari yang sudah lewat / hari ini bisa diketuk untuk koreksi; hari depan tidak
    sel += t <= tHariIni
      ? `<button type="button" class="kal-sel${kelas}"${atribut} data-tgl="${t}" aria-label="Koreksi waktu belajar tanggal ${d}"><b>${d}</b><small>${isi}</small></button>`
      : `<span class="kal-sel${kelas}"${atribut}><b>${d}</b><small>${isi}</small></span>`;
  }
  const namaBulan = bulanKal.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
  kotak.innerHTML = `
    <div class="kal-kepala">
      <button class="kal-nav" data-geser="-1" aria-label="Bulan sebelumnya">‹</button>
      <span class="kal-bulan">${namaBulan}<small>total ${formatMenit(total)}</small></span>
      <button class="kal-nav" data-geser="1" aria-label="Bulan berikutnya">›</button>
    </div>
    ${(() => {
      const target = TARGET_BULAN_JAM * 3600, kurang = target - Math.floor(total / 60) * 60;
      const persen = Math.min(100, Math.floor((total / target) * 100));
      return `<div class="kal-target${kurang <= 0 ? " tercapai" : ""}">
        <div class="kal-target-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}"><span style="width:${persen}%"></span></div>
        <p>Target ${TARGET_BULAN_JAM} jam/bulan · belajar <b>${formatJamMenit(total)}</b> · ${kurang <= 0
          ? `<b class="ok">target tercapai ✓</b>` : `kurang <b>${formatJamMenit(kurang)}</b> lagi`}</p>
      </div>`;
    })()}
    <div class="kal-grid">${["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((h) => `<span class="kal-hari">${h}</span>`).join("")}${sel}</div>`;
  kotak.querySelector(".kal-grid").onclick = (ev) => {
    const t = ev.target.closest("[data-tgl]")?.dataset.tgl;
    if (t) bukaKoreksi(uid, t);
  };
  kotak.querySelectorAll("[data-geser]").forEach((b) => (b.onclick = () => {
    bulanKal = new Date(th, bl + Number(b.dataset.geser), 1);
    tampilKalender(uid);
  }));
}

/* ---------------- koreksi waktu belajar (ketuk tanggal di kalender) ---------------- */
// Mengisi total menit satu hari langsung ke tabel waktu_belajar (RLS: hanya baris sendiri).
let dialogKoreksi = null;
function bukaKoreksi(uid, tgl) {
  if (!dialogKoreksi) {
    dialogKoreksi = document.createElement("dialog");
    dialogKoreksi.className = "koreksi";
    dialogKoreksi.setAttribute("aria-label", "Koreksi waktu belajar");
    dialogKoreksi.innerHTML = `
      <form method="dialog" class="kr-form">
        <div class="sw-kepala"><b>Koreksi waktu belajar</b><button type="button" class="sw-tutup" aria-label="Tutup">×</button></div>
        <p class="kr-tgl"></p>
        <label for="kr-menit">Total menit hari ini</label>
        <input type="number" id="kr-menit" inputmode="numeric" min="0" max="1440" step="1" required>
        <p class="kecil kr-ket"></p>
        <p class="kecil kr-pesan" role="status"></p>
        <div class="sw-aksi">
          <button type="button" class="tombol garis kr-batal">Batal</button>
          <button type="submit" class="tombol kr-simpan">Simpan</button>
        </div>
      </form>`;
    document.body.appendChild(dialogKoreksi);
    dialogKoreksi.querySelector(".sw-tutup").onclick = () => dialogKoreksi.close();
    dialogKoreksi.querySelector(".kr-batal").onclick = () => dialogKoreksi.close();
    dialogKoreksi.addEventListener("click", (ev) => { if (ev.target === dialogKoreksi) dialogKoreksi.close(); });
  }
  const d = dialogKoreksi, form = d.querySelector("form"), pesan = d.querySelector(".kr-pesan");
  const w = bacaWaktu(uid), menit = Math.floor((w[tgl] || 0) / 60);
  const [th, bl, hr] = tgl.split("-").map(Number);
  d.querySelector(".kr-tgl").textContent = new Date(th, bl - 1, hr).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  d.querySelector(".kr-ket").textContent = `Sekarang tercatat ${formatJamMenit(menit * 60)}. Angka yang kamu isi menggantikan total hari ini.`;
  d.querySelector("#kr-menit").value = menit;
  pesan.textContent = "";
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const baru = Math.round(Number(d.querySelector("#kr-menit").value));
    if (!Number.isFinite(baru) || baru < 0 || baru > 1440) { pesan.textContent = "Isi 0 sampai 1440 menit."; return; }
    const tombol = d.querySelector(".kr-simpan");
    tombol.disabled = true;
    pesan.textContent = "Menyimpan...";
    try {
      await kirimWaktu(uid); // kirim dulu detik yang masih di antrean supaya tidak menimpa
      const { error } = await db.from("waktu_belajar").upsert({ user_id: uid, tgl, detik: baru * 60 }, { onConflict: "user_id,tgl" });
      if (error) throw error;
      // antrean tanggal ini sudah termasuk di angka yang dikoreksi
      const antre = bacaJson(kunciAntre(uid));
      delete antre[tgl];
      localStorage.setItem(kunciAntre(uid), JSON.stringify(antre));
      const lokal = bacaWaktu(uid);
      lokal[tgl] = baru * 60;
      localStorage.setItem(kunciWaktu(uid), JSON.stringify(lokal));
      d.close();
      tampilKalender(uid);
    } catch (e) {
      pesan.textContent = "Gagal menyimpan: " + (e.message || e);
    } finally {
      tombol.disabled = false;
    }
  };
  d.showModal();
  d.querySelector("#kr-menit").select();
}

/* ---------------- soal buatan sendiri (tabel soal_saya, db/soal-saya.sql) ---------------- */
const KATEGORI_SAYA = { tg2: "Tg 2", arti: "Arti perkata", singkatan: "Singkatan" };
// isian dibandingkan tanpa beda huruf besar/kecil, lebar penuh/setengah, dan spasi berlebih
const normIsian = (t) => String(t || "").normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");

async function soalSaya() {
  const daftar = el("ss-daftar"), form = el("ss-form");
  const atur = () => { // tampilkan input sesuai tipe jawaban
    const isian = el("ss-tipe").value === "isian";
    el("ss-isian").hidden = !isian;
    el("ss-pilihan").hidden = isian;
    el("ss-jawab-teks").required = isian;
    [0, 1].forEach((j) => { el(`ss-p${j}`).required = !isian; });
    form.querySelector('input[name="ss-benar"]').required = !isian;
  };
  el("ss-tipe").onchange = atur;
  form.addEventListener("reset", () => setTimeout(atur));
  atur();
  // pesan di dekat form: kabar() ada di atas halaman, tidak kelihatan dari sini
  const pesan = (t, ok = false) => { el("ss-pesan").textContent = t; el("ss-pesan").className = "kecil ss-pesan" + (ok ? " ok" : " salah"); };
  const muat = async () => {
    const { data, error } = await db.from("soal_saya").select("id,pertanyaan,pilihan,jawaban,kategori,tipe,jawaban_teks").order("dibuat", { ascending: false });
    if (error) { daftar.innerHTML = `<p class="kecil">Gagal memuat soal: ${esc2(error.message)}</p>`; return; }
    const kerjain = el("ss-kerjain");
    kerjain.hidden = !data.length;
    kerjain.textContent = `Kerjakan semua soal saya (${data.length})`;
    // satu tombol per kategori yang sudah berisi soal
    el("ss-kat-tombol").innerHTML = Object.entries(KATEGORI_SAYA).map(([k, nama]) => {
      const n = data.filter((s) => s.kategori === k).length;
      return n ? `<a class="tombol garis" href="kuis.html?saya=1&kat=${k}">${nama} (${n})</a>` : "";
    }).join("");
    daftar.innerHTML = data.length
      ? data.map((s) => `<div class="ss-item">
          <div class="ss-isi"><p class="ss-kat-label">${KATEGORI_SAYA[s.kategori] || ""} · ${s.tipe === "isian" ? "isian" : "pilihan ganda"}</p>
          <p class="ss-tanya">${esc2(s.pertanyaan)}</p>
          <p class="kecil">Jawaban: <b>${s.tipe === "isian" ? esc2(s.jawaban_teks) : `${String.fromCharCode(65 + s.jawaban)}. ${esc2(s.pilihan[s.jawaban])}`}</b></p></div>
          <button type="button" class="aksi ghost" data-hapus="${s.id}" aria-label="Hapus soal">Hapus</button></div>`).join("")
      : `<p class="kecil ss-kosong">Belum ada soal. Tekan "+ Tambah soal".</p>`;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const isian = el("ss-tipe").value === "isian";
    let pilihan = [], jawaban = 0, jawabanTeks = null;
    if (isian) {
      jawabanTeks = el("ss-jawab-teks").value.trim();
      if (!jawabanTeks) return pesan("Jawaban isian masih kosong.");
    } else {
      const isi = [0, 1, 2, 3].map((j) => el(`ss-p${j}`).value.trim());
      const pilih = Number(form.querySelector('input[name="ss-benar"]:checked')?.value);
      if (!isi[pilih]) return pesan("Pilihan yang ditandai benar masih kosong.");
      // pilihan kosong (C/D) dibuang, indeks jawaban digeser ikut
      pilihan = isi.filter(Boolean);
      jawaban = isi.slice(0, pilih).filter(Boolean).length;
    }
    const tombol = form.querySelector('[type="submit"]');
    tombol.disabled = true;
    const { error } = await db.from("soal_saya").insert({
      pertanyaan: el("ss-tanya").value.trim(), pilihan, jawaban,
      kategori: el("ss-kat").value, tipe: isian ? "isian" : "pilihan", jawaban_teks: jawabanTeks,
      penjelasan: el("ss-jelas").value.trim() || null,
    });
    tombol.disabled = false;
    if (error) return pesan("Gagal menyimpan: " + error.message);
    form.reset();
    pesan("Soal tersimpan.", true);
    muat();
  };

  daftar.onclick = async (e) => {
    const id = e.target.closest("[data-hapus]")?.dataset.hapus;
    if (!id || !confirm("Hapus soal ini?")) return;
    const { error } = await db.from("soal_saya").delete().eq("id", id);
    if (error) return pesan("Gagal menghapus: " + error.message);
    muat();
  };

  muat();
}

/* ---------------- beranda ---------------- */
async function halamanBeranda() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;
  tampilKalender(sesi.user.id);
  kirimWaktu(sesi.user.id).then(() => muatWaktu(sesi.user.id));
  if (el("ss-form")) soalSaya();

  // kotak pengingat selalu ada, walau HTML lama
  let kotak = el("pengingat");
  if (!kotak) {
    kotak = document.createElement("div");
    kotak.id = "pengingat";
    const jangkar = el("lihat-materi") || el("daftar");
    if (jangkar && jangkar.parentElement) jangkar.parentElement.insertBefore(kotak, jangkar);
    else document.querySelector(".bungkus")?.appendChild(kotak);
  }

  const SESI = ["pagi1", "pagi2", "pagi3", "siang", "malam"];
  const NAMA = { pagi1: "Pagi 1", pagi2: "Pagi 2", pagi3: "Pagi 3", siang: "Sesi siang", malam: "Sesi malam" };

  let hari = 1, sesiBerikut = "pagi1", sisaHari = 30, galat = null, hariTotal = 30;
  try {
    hariTotal = hariMaks(await kataBulan1());
    const { data: prog, error } = await db.from("progres").select("hari,sesi").eq("user_id", sesi.user.id);
    if (error) throw error;
    const selesai = new Set((prog || []).map((p) => `${p.hari}-${p.sesi}`));
    sisaHari = 0;
    for (let n = 1; n <= hariTotal; n++) {
      const belum = SESI.filter((s) => !selesai.has(`${n}-${s}`));
      if (belum.length) { sisaHari++; if (sisaHari === 1) { hari = n; sesiBerikut = belum[0]; } }
    }
  } catch (e) {
    galat = e?.message || "gagal membaca progres";
  }

  if (galat) {
    kotak.innerHTML = `<a class="kartu-ingat" href="belajar.html">
      <span class="kiri"><span class="label">Mulai belajar</span>
        <span class="nama">Program 30 hari</span>
        <span class="ket">progres belum terbaca — buka program untuk mulai</span></span>
      <span class="panah">→</span></a>`;
  } else if (!sisaHari) {
    kotak.innerHTML = `<div class="peti" style="border-color:var(--ok-solid);background:var(--ok-soft)">
      <p class="kecil" style="margin:0 0 4px;color:var(--ok);font-weight:800">✓ Selesai semua</p>
      <p style="margin:0">${hariTotal} hari program sudah tuntas. Ulangi kapan saja lewat Belajar ${hariTotal} hari.</p>
    </div>`;
  } else {
    const TOT_SESI = hariTotal * SESI.length;
    let selesaiSesi = 0, hariPenuh = 0;
    try {
      const { data: prog2 } = await db.from("progres").select("hari,sesi").eq("user_id", sesi.user.id);
      const ada = new Set((prog2 || []).map((p) => `${p.hari}-${p.sesi}`));
      selesaiSesi = SESI.reduce(
        (n, s) => n + Array.from({ length: hariTotal }, (_, i) => ada.has(`${i + 1}-${s}`)).filter(Boolean).length, 0);
      for (let n = 1; n <= hariTotal; n++) {
        if (SESI.every((s) => ada.has(`${n}-${s}`))) hariPenuh = n; else break;
      }
    } catch (_) {}
    const pct = Math.round((selesaiSesi / TOT_SESI) * 100);
    const urut = SESI.indexOf(sesiBerikut) + 1;
    kotak.innerHTML = `
      <div class="hero">
        <div class="hero-atas">
          <p class="hero-label">Lanjutkan</p>
          <p class="hero-streak">${hariPenuh} hari tuntas berturut</p>
        </div>
        <h2 class="hero-judul">${namaHari(hari)} · ${NAMA[sesiBerikut]}</h2>
        <p class="hero-ket">Sesi ${urut} dari ${SESI.length} hari ini · ${sisaHari} hari tersisa di program</p>
        <div class="hero-bar"><span style="width:${pct}%"></span></div>
        <p class="hero-angka"><b>${selesaiSesi}</b> / ${TOT_SESI} sesi selesai · ${pct}%</p>
        <a class="hero-aksi" href="latihan.html?n=${hari}&sesi=${sesiBerikut}">Mulai ${NAMA[sesiBerikut]}</a>
        <a class="hero-alt" href="belajar.html">lihat semua ${hariTotal} hari</a>
      </div>`;
  }

  // ---- materi bacaan (disembunyikan dulu) ----
  const { data, error } = await db
    .from("materi").select("id,kategori,judul,ringkas").order("urutan");
  if (error) return kabar("Gagal memuat materi: " + error.message);

  const unik = [];
  const kunci = new Set();
  for (const m of data) {
    const k = `${m.kategori}|${m.judul}`;
    if (kunci.has(k)) continue;
    kunci.add(k);
    unik.push(m);
  }

  const daftar = el("daftar");
  if (daftar) {
    daftar.hidden = true;
    daftar.innerHTML = unik
      .map((m) => `<a class="baris-materi" href="materi.html?id=${m.id}">
          <span class="teks">
            <span class="atas-baris"><span class="label-kategori kecil-chip">${m.kategori}</span><span class="judul">${m.judul}</span></span>
            <span class="isi">${m.ringkas || ""}</span>
          </span>
          <span class="panah">›</span></a>`)
      .join("");
  }

  const tombol = el("lihat-materi");
  if (tombol && daftar) {
    tombol.onclick = () => {
      daftar.hidden = !daftar.hidden;
      tombol.textContent = daftar.hidden ? "Materi bacaan" : "Tutup materi";
    };
  } else if (tombol) {
    tombol.hidden = true;
  }
}

/* ---------------- baca materi ---------------- */
async function halamanMateri() {
  if (!(await pastikanMasuk())) return;
  const id = new URLSearchParams(location.search).get("id");
  const { data, error } = await db.from("materi").select("*").eq("id", id).single();
  if (error) return kabar("Materi tidak ditemukan.");
  el("kategori").textContent = data.kategori;
  const berkas = { "2号": "2gou-shukuhaku.pdf", "宿泊分野": "2gou-shukuhaku.pdf", "1号": "1gou-shukuhaku.pdf", "picto": "pictogram.pdf" };
  const sm = el("sumber-materi");
  if (sm && data.sumber_pdf && berkas[data.sumber_pdf]) {
    sm.innerHTML = data.halaman
      ? `📖 <a class="tautan-pdf" href="aset/pdf/${berkas[data.sumber_pdf]}#page=${data.halaman}" target="_blank" rel="noopener">${data.sumber_pdf} PDF ・ halaman ${data.halaman} ↗</a>`
      : `📖 ${data.sumber_pdf} PDF`;
  }
  const lanjut = el("lanjut-kuis");
  if (lanjut) lanjut.href = `kuis.html?kategori=${encodeURIComponent(data.kategori)}&bab=${encodeURIComponent(data.judul)}`;
  el("judul").textContent = data.judul;
  // baris baru -> <p>, **teks** -> <b>
  const GARIS = String.fromCharCode(10);
  const MIRING = String.fromCharCode(92);
  const isi = String(data.isi || "").split(MIRING + "n").join(GARIS);
  el("isi").innerHTML = isi
    .split(GARIS)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => "<p>" + b.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>") + "</p>")
    .join("");
}

/* ---------------- kuis (satu soal satu layar) ---------------- */
async function halamanKuis() {
  if (!(await pastikanMasuk())) return;
  const sesi = (await db.auth.getSession()).data.session;
  const params = new URLSearchParams(location.search);
  const sumber = params.get("sumber");
  const jenis = params.get("jenis");           // "teks" | "gambar"
  const kategori = params.get("kategori");      // dari tombol "lanjut ke kuis"
  const bab = params.get("bab");                // bab spesifik (materi 宿泊)

  let q = db.from("soal").select("*").order("urutan");
  if (sumber) q = q.eq("sumber_pdf", sumber);
  if (jenis === "gambar") q = q.not("pilihan_gambar", "is", null);
  if (jenis === "teks") q = q.is("pilihan_gambar", null);
  if (kategori) q = q.eq("kategori", kategori);
  // kuis materi = soal 宿泊 saja (1号 + 2号), bukan ピクトグラム
  if (!sumber && !kategori) q = q.neq("kategori", "ピクトグラム");
  if (bab) q = q.eq("bab", bab);

  if (sumber === "picto") {
    document.body.classList.add("mode-picto");
    el("label-kuis").textContent = "ピクトグラム" + (jenis === "gambar" ? " · gambar" : jenis === "teks" ? " · teks" : "");
  } else {
    el("label-kuis").textContent = kategori || "宿泊 1号 + 2号";
  }
  el("judul-kuis").textContent = sumber === "picto" ? "Kuis ピクトグラム"
    : bab ? "Kuis bab" : "Kuis materi";
  if (bab === "専門用語") { // istilah (daftar 専門用語 di PDF 1号 hal. 44 dan 2号 hal. 56)
    el("label-kuis").textContent = "専門用語 · istilah";
    el("judul-kuis").textContent = "Kuis 専門用語";
  }
  if (bab && bab.startsWith("難問")) {
    el("label-kuis").textContent = "Bulan 1 · soal sulit";
    el("judul-kuis").textContent = "Kuis Bulan 1 (lebih sulit)";
  }
  // ?salah=1 : kuis ulang dari soal yang pernah dijawab salah (tabel salah), bukan soal acak baru
  const salahMode = params.has("salah");
  if (salahMode) {
    el("label-kuis").textContent = "Review salah";
    el("judul-kuis").textContent = "Kuis soal yang salah";
  }

  // ?saya=1 : soal buatan sendiri (tabel soal_saya, hanya milik user ini lewat RLS)
  const saya = params.has("saya");
  if (saya) {
    el("label-kuis").textContent = "Soal buatan sendiri";
    el("judul-kuis").textContent = "Kuis soal saya";
  }
  const kat = params.get("kat"); // ?saya=1&kat=tg2|arti|singkatan
  let qs = db.from("soal_saya").select("*").order("dibuat");
  if (saya && KATEGORI_SAYA[kat]) {
    qs = qs.eq("kategori", kat);
    el("judul-kuis").textContent = "Kuis soal saya · " + KATEGORI_SAYA[kat];
  }
  const qSalah = db.from("salah").select("soal_id,soal(*)").order("dibuat", { ascending: false }).limit(100);
  let { data: semuaSoal, error } = await (saya ? qs : salahMode ? qSalah : q);
  if (error) return kabar("Gagal memuat soal: " + error.message);
  if (salahMode) {
    const lihat = new Set(); // satu soal bisa salah berkali-kali: ambil sekali
    semuaSoal = (semuaSoal || []).filter((r) => r.soal && !lihat.has(r.soal_id) && lihat.add(r.soal_id)).map((r) => r.soal);
    if (!semuaSoal.length) return kabar("Belum ada soal yang salah. Bagus.", "ok");
  }
  if (saya) {
    if (!semuaSoal.length) return kabar("Belum ada soal buatan sendiri. Tambah dulu di beranda.");
    semuaSoal = semuaSoal.map((s) => ({ ...s, kategori: KATEGORI_SAYA[s.kategori] || "Soal saya" }));
  }

  if (bab === "専門用語" && !semuaSoal.length)
    return kabar("Soal 専門用語 belum ada di database. Jalankan db/senmon-yougo.sql di Supabase.");
  if (bab && bab.startsWith("難問") && !semuaSoal.length)
    return kabar("Soal Bulan 1 belum ada di database. Jalankan db/soal-bulan-01.sql di Supabase.");
  // kalau bab itu belum punya soal: coba kategori, lalu semua soal
  if (bab && !semuaSoal.length) {
    const dua = await db.from("soal").select("*").eq("kategori", kategori || "宿泊分野").order("urutan");
    semuaSoal = dua.data || [];
  }
  if (!semuaSoal.length) {
    const tiga = await db.from("soal").select("*").order("urutan");
    semuaSoal = tiga.data || [];
  }

  const maks = salahMode ? 20 : 10;
  const data = (semuaSoal.length > maks
    ? acakArr(semuaSoal).slice(0, maks)
    : semuaSoal
  ).map((x) => (saya ? x : kocokOpsi(x))); // soal buatan sendiri: urutan pilihan sesuai yang kamu tulis

  el("info-kuis").textContent = `${data.length} soal · satu soal satu layar`;
  let i = 0, benar = 0, mulaiMs = 0, kunci = false;
  const rincian = [];

  function tampil() {
    const s = data[i];
    kunci = false;
    el("k-hitung").textContent = `${i + 1} / ${data.length}`;
    el("k-baris").style.width = `${Math.round((i / data.length) * 100)}%`;
    el("k-tipe").textContent = s.kategori || "";
    el("k-tanya").textContent = s.pertanyaan;

    const g = el("k-gambar");
    const pakaiGambarOpsi = !!(s.pilihan_gambar && s.pilihan_gambar.length);
    if (s.gambar && !pakaiGambarOpsi) { g.src = s.gambar; g.hidden = false; }
    else { g.hidden = true; g.removeAttribute("src"); }

    const opsi = el("k-opsi");
    if (s.tipe === "isian") {
      opsi.className = "opsi-isian";
      opsi.innerHTML = `<form class="isian-form" autocomplete="off"><input type="text" id="k-isian" maxlength="300" placeholder="Ketik jawabanmu" required aria-label="Jawaban"><button type="submit" class="tombol penuh">Periksa</button></form>`;
      opsi.querySelector("form").onsubmit = (ev) => { ev.preventDefault(); jawab(s, null, null, el("k-isian").value); };
      el("k-isian").focus();
    } else if (s.pilihan_gambar && s.pilihan_gambar.length) {
      opsi.className = "pilihan-gambar";
      opsi.innerHTML = s.pilihan_gambar.map((g2, j) =>
        `<button class="pilihan opsi-gambar" data-j="${j}" aria-label="pilihan ${j + 1}"><img src="${g2}" alt=""></button>`).join("");
    } else {
      opsi.className = "opsi-satu";
      // teks soal buatan user di-escape; soal bank berasal dari SQL kita sendiri
      opsi.innerHTML = s.pilihan.map((p, j) => `<button class="pilihan" data-j="${j}">${saya ? esc2(p) : p}</button>`).join("");
    }
    opsi.querySelectorAll(".pilihan").forEach((b) => (b.onclick = () => jawab(s, Number(b.dataset.j), b)));

    const jel = el("k-jelasin");
    jel.hidden = true;
    jel.dataset.bahas = panelBahas(s);
    el("k-sumber").innerHTML = panelSumber(s);
    el("k-lanjut").hidden = true;
    mulaiMs = performance.now();
  }

  async function jawab(s, j, tombol, teks = "") {
    if (kunci) return;
    kunci = true;
    const ms = performance.now() - mulaiMs;
    const isian = s.tipe === "isian";
    const tepat = isian ? normIsian(teks) === normIsian(s.jawaban_teks) : j === s.jawaban;
    const semua = el("k-opsi").querySelectorAll(".pilihan");
    if (isian) {
      const f = el("k-isian");
      f.disabled = true;
      f.classList.add(tepat ? "benar" : "salah");
      el("k-opsi").querySelector("button").disabled = true;
    } else {
      tombol.classList.add(tepat ? "benar" : "salah");
      if (!tepat) semua[s.jawaban]?.classList.add("benar");
      semua.forEach((b) => (b.disabled = true));
    }

    if (tepat) benar++;
    else if (sesi && !saya && !salahMode) await db.from("salah").insert({ user_id: sesi.user.id, soal_id: s.id }); // soal_id merujuk tabel soal, bukan soal_saya; di mode review sudah ada di daftar

    const jelEl = el("k-jelasin");
    const nada = tepat
      ? '<p class="status-jawab ok">✓ Benar</p>'
      : `<p class="status-jawab no">✗ Salah — jawaban yang benar: ${isian ? "<b>" + esc2(s.jawaban_teks) + "</b>" : hurufOpsi(s, s.jawaban)}</p>`;
    jelEl.innerHTML = nada + (jelEl.dataset.bahas || panelBahas(s));
    jelEl.hidden = false;
    if (!isian) tandaOpsi(el("k-opsi"), s.jawaban, j);
    const panel = el("k-sumber").querySelector(".sumber");
    if (panel) panel.hidden = false;

    const pnJ = el("k-sumber").querySelector(".sumber");
    if (pnJ) pnJ.hidden = false;
    rincian.push({ no: i + 1, tanya: s.pertanyaan, benar: tepat, ms,
      jawab: isian ? teks : teksOpsi(s, j), kunci: isian ? s.jawaban_teks : teksOpsi(s, s.jawaban) });
    el("k-hitung").textContent = `${i + 1} / ${data.length}`;
    el("k-baris").style.width = `${Math.round(((i + 1) / data.length) * 100)}%`;

    const lanjut = el("k-lanjut");
    lanjut.hidden = false;
    lanjut.textContent = i + 1 < data.length ? "Soal berikutnya →" : "Lihat hasil →";
  }

  el("k-lanjut").onclick = async () => {
    i++;
    if (i < data.length) return tampil();
    el("arena").hidden = true;
    el("hasil").hidden = false;
    el("skor").textContent = `${benar}/${data.length}`;
    const totalMs = rincian.reduce((a2, r) => a2 + r.ms, 0);
    el("ringkas").innerHTML = `<b class="ok">Benar ${benar}</b> · <b class="bad">Salah ${data.length - benar}</b>` +
      `<br>rata-rata ${(totalMs / Math.max(rincian.length, 1) / 1000).toFixed(1).replace(".", ",")} s/soal`;
    el("rincian").innerHTML = rincian.map(barisHasil).join("");
    await db.from("nilai").insert({ user_id: sesi.user.id, skor: benar, total: data.length });
  };

  tampil();
}

/* ---------------- flashcard kosakata ---------------- */
async function halamanKartu() {
  if (!(await pastikanMasuk())) return;
  const hanyaPicto = new URLSearchParams(location.search).get("level") === "picto";
  // semuaKata() ambil per 1000 baris, jadi tidak kena batas Supabase
  const semua = await semuaKata(hanyaPicto);
  if (!semua.length) return kabar("Gagal memuat kosakata.");
  let daftar = hanyaPicto ? semua.filter((k) => k.level === "picto") : semua.slice();
  let i = 0;

  const lvUrl = new URLSearchParams(location.search).get("level") || "semua";
  if (lvUrl === "picto") document.body.classList.add("mode-picto");
  el("hitung").textContent = `${daftar.length} kartu`;
  function gambar() {
    const k = daftar[i];
    if (!k) return;
    el("kartu").classList.remove("terbuka");
    el("depan-grup").textContent = k.grup || "";
    el("depan-kanji").textContent = k.kanji;
    const g = el("depan-gambar");
    if (g) {
      if (k.gambar) { g.src = k.gambar; g.hidden = false; } else { g.hidden = true; g.removeAttribute("src"); }
    }
    el("belakang-kana").textContent = k.kana;
    el("belakang-arti").textContent = k.arti;
    el("hitung").textContent = `${i + 1} / ${daftar.length}`;
  }

  el("kartu").onclick = () => el("kartu").classList.toggle("terbuka");
  el("sesudah").onclick = () => {
    i = (i + 1) % daftar.length;
    gambar();
  };
  el("sebelum").onclick = () => {
    i = (i - 1 + daftar.length) % daftar.length;
    gambar();
  };
  el("acak").onclick = () => {
    daftar = daftar.sort(() => Math.random() - 0.5);
    i = 0;
    gambar();
  };

  gambar();
}




function esc2(t) {
  return String(t == null ? "" : t).replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

/* Banyak soal di bank kuncinya A (index 0), jadi "A semua". Urutan pilihan diacak saat soal ditampilkan
   dan kunci jawaban ikut dipindah. Pilihan gambar & pilihan teks diacak dengan urutan yang sama. */
function kocokOpsi(s) {
  const gambar = Array.isArray(s.pilihan_gambar) && s.pilihan_gambar.length ? s.pilihan_gambar : null;
  const teks = Array.isArray(s.pilihan) ? s.pilihan : null;
  const n = (gambar || teks || []).length;
  if (n < 2 || !(s.jawaban >= 0 && s.jawaban < n)) return s;
  const urut = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { // Fisher-Yates
    const j = Math.floor(Math.random() * (i + 1));
    [urut[i], urut[j]] = [urut[j], urut[i]];
  }
  const ikut = (arr) => (arr && arr.length === n ? urut.map((i) => arr[i]) : arr);
  return { ...s, pilihan: ikut(s.pilihan), pilihan_gambar: ikut(s.pilihan_gambar), jawaban: urut.indexOf(s.jawaban) };
}

// teks satu pilihan untuk ditampilkan di hasil, mis. "B. 30度"
function teksOpsi(s, j) {
  if (s.pilihan_gambar && s.pilihan_gambar.length) return `gambar ke-${j + 1}`;
  return `${String.fromCharCode(65 + j)}. ${(s.pilihan || [])[j] ?? ""}`;
}

// satu baris hasil: soal lengkap, ✓/✗, dan untuk yang salah: jawabanmu vs jawaban benar
function barisHasil(r) {
  const detik = r.ms != null ? `<span class="waktu">${(r.ms / 1000).toFixed(1).replace(".", ",")} s</span>` : "";
  const koreksi = r.benar ? "" : `<small class="koreksi-salah">Jawabanmu: <b>${esc2(r.jawab || "tidak dijawab")}</b></small>
      <small class="koreksi-benar">Jawaban benar: <b>${esc2(r.kunci)}</b></small>`;
  return `<div class="baris-rincian detail${r.benar ? "" : " lewat"}">
    <span class="no">${r.no}</span>
    <span class="kata-penuh">${esc2(r.tanya)}${koreksi}</span>${detik}
    <span class="tanda">${r.benar ? "✓" : "✗"}</span></div>`;
}

function hurufOpsi(s, j) {
  if (s.pilihan_gambar && s.pilihan_gambar.length) return `gambar ke-${j + 1}`;
  return String.fromCharCode(65 + j);
}

function tandaOpsi(wadah, benarIdx, dipilih) {
  if (!wadah) return;
  wadah.querySelectorAll(".pilihan").forEach((b, j) => {
    b.querySelectorAll(".tanda-opsi").forEach((x) => x.remove());
    if (j !== benarIdx && j !== dipilih) return;
    const t = document.createElement("span");
    t.className = "tanda-opsi " + (j === benarIdx ? "benar" : "salah");
    t.textContent = j === benarIdx ? "✓" : "✗";
    b.appendChild(t);
  });
}

function panelBahas(s) {
  const kata = Array.isArray(s.kata) ? s.kata : (typeof s.kata === "string" ? (() => {
    try { const v = JSON.parse(s.kata); return Array.isArray(v) ? v : []; } catch { return []; }
  })() : []);
  const blokKata = kata.length
    ? `<p class="bh-lbl">Kata kunci</p>
       <ul class="bh-kata">${kata.map((k) =>
        `<li><b class="bh-kanji">${esc2(k.k || k.kanji || "")}</b>
         <span class="bh-kana">${esc2(k.b || k.kana || "")}</span>
         <span class="bh-arti">${esc2(k.a || k.arti || "")}</span></li>`).join("")}</ul>`
    : "";
  const idSoal = s.pertanyaan_id
    ? `<p class="bh-id">${esc2(s.pertanyaan_id)}</p>` : "";
  const idJelas = s.penjelasan_id
    ? `<p class="bh-id">${esc2(s.penjelasan_id)}</p>` : "";
  const jpJelas = s.penjelasan
    ? `<p class="bh-jp">${esc2(s.penjelasan)}</p>` : "";
  return `<div class="bahas">
    <p class="bh-lbl">Soal</p>
    <p class="bh-jp">${esc2(s.pertanyaan)}</p>
    ${idSoal}
    ${blokKata}
    ${jpJelas || idJelas ? `<p class="bh-lbl">Pembahasan</p>` : ""}
    ${jpJelas}
    ${idJelas}
  </div>`;
}

// berkas PDF sumber soal. Dulu selalu 2gou, jadi soal 1号 membuka halaman yang salah.
const BERKAS_PDF = { "2号": "2gou-shukuhaku.pdf", "宿泊分野": "2gou-shukuhaku.pdf", "1号": "1gou-shukuhaku.pdf", "picto": "pictogram.pdf" };
function berkasPdf(s) {
  if (s.sumber_pdf && BERKAS_PDF[s.sumber_pdf]) return BERKAS_PDF[s.sumber_pdf];
  return /1号/.test(s.kategori || "") ? BERKAS_PDF["1号"] : BERKAS_PDF["2号"];
}

function panelSumber(s) {
  if (!s.bab && !s.kalimat) return "";
  const halaman = s.halaman
    ? ` ・ <a class="tautan-pdf" href="aset/pdf/${berkasPdf(s)}#page=${s.halaman}" target="_blank" rel="noopener">halaman ${s.halaman} ↗</a>`
    : "";
  return `<div class="sumber" hidden>
    <p class="kutipan">${s.kalimat ? "「" + s.kalimat + "」" : ""}</p>
    <p class="kecil asal">📖 ${s.bab || ""}${halaman}${s.sumber_pdf ? " ・ " + s.sumber_pdf + " PDF" : ""}</p>
  </div>`;
}

/* ---------------- nilai ---------------- */
async function halamanNilai() {
  if (!(await pastikanMasuk())) return;
  const { data, error } = await db
    .from("nilai")
    .select("skor,total,dibuat")
    .order("dibuat", { ascending: false })
    .limit(50);
  if (error) return kabar("Gagal memuat nilai: " + error.message);

  if (!data.length) {
    el("n-kuis").textContent = "0";
    el("n-rata").textContent = "–";
    el("n-terakhir").textContent = "–";
    el("riwayat").innerHTML = '<p class="kecil">Belum ada kuis yang dikerjakan.</p>';
    return;
  }

  const totalPersen = data.reduce((a, r) => a + r.skor / r.total, 0) / data.length;
  el("n-kuis").textContent = data.length;
  el("n-rata").textContent = Math.round(totalPersen * 100) + "%";
  el("n-terakhir").textContent = `${data[0].skor}/${data[0].total}`;
  el("riwayat").innerHTML = data
    .slice(0, 20)
    .map((r) => {
      const t = new Date(r.dibuat);
      const tgl = `${t.getDate()}/${t.getMonth() + 1} ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
      return `<div class="baris-nilai"><span>${tgl}</span><b>${r.skor}/${r.total}</b></div>`;
    })
    .join("");
}

/* ---------------- review salah ---------------- */
async function halamanReview() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;
  const { data, error } = await db
    .from("salah")
    .select("id,soal_id,soal(pertanyaan,pilihan,jawaban,penjelasan,kategori,bab,sumber_pdf,halaman,kalimat,kalimat_ruby,kosakata)")
    .order("dibuat", { ascending: false })
    .limit(50);
  if (error) return kabar("Gagal memuat review: " + error.message);

  const unik = [];
  const terlihat = new Set();
  for (const r of data) {
    if (!r.soal || terlihat.has(r.soal_id)) continue;
    terlihat.add(r.soal_id);
    unik.push({ ...r, soal: r.soal });
  }

  if (!unik.length) {
    el("kosong").hidden = false;
    return;
  }
  const tombolKuis = el("kuis-salah");
  if (tombolKuis) {
    tombolKuis.hidden = false;
    tombolKuis.textContent = `Kuis ulang soal yang salah (${Math.min(unik.length, 20)})`;
  }

  el("daftar").innerHTML = unik
    .map(
      (r) => `<div class="kartu-review">
        <p class="tanya">${r.soal.pertanyaan}</p>
        <p class="jawab">Jawaban benar: <b>${r.soal.pilihan[r.soal.jawaban]}</b></p>
        ${r.soal.penjelasan ? `<p class="jelas">${r.soal.penjelasan}</p>` : ""}
        ${panelSumber(r.soal).replace('class="sumber" hidden','class="sumber"')}
        <button class="tombol garis" data-hapus="${r.id}" style="margin-top:10px;min-height:36px;padding:6px 12px;font-size:13px">Sudah paham</button>
      </div>`
    )
    .join("");

  el("daftar").querySelectorAll("[data-hapus]").forEach((b) => {
    b.onclick = async () => {
      await db.from("salah").delete().eq("id", Number(b.dataset.hapus));
      b.closest(".kartu-review").remove();
    };
  });
}


/* ================= 30 hari x 3 sesi ================= */
const PER_HARI = 28;

async function semuaKata(denganPicto = false) {
  const kumpul = [];
  for (let mulai = 0; mulai < 3000; mulai += 1000) {
    let q = db
      .from("kosakata")
      .select("id,kanji,kana,arti,grup,level,gambar,urutan")
      .order("id")
      .range(mulai, mulai + 999);
    q = q.neq("level", "bulan1");                     // Bulan 1 punya daftar sendiri (kataBulan1)
    if (!denganPicto) q = q.neq("level", "picto");   // ピクトグラム punya tab sendiri
    const { data, error } = await q;
    if (error) return [];
    kumpul.push(...data);
    if (data.length < 1000) break;
  }
  // urutan program: 1号 -> 2号 -> ピクトグラム (urutan per level bikin rapih)
  const pangkat = (lv) => (lv === "1号" || lv === "1号・2号") ? 0 : lv === "2号" ? 1 : lv === "picto" ? 2 : 3;
  return kumpul.sort((x, y) =>
    pangkat(x.level) - pangkat(y.level) ||
    (x.urutan ?? 0) - (y.urutan ?? 0) ||
    x.id - y.id
  );
}


// Program: hari 1-30 = Desember/dasar (28 kata/hari). Hari 31-61 = Bulan 1 (Januari, 31 hari) (kata level 'bulan1',
// urutan = (hari Bulan 1)*100 + nomor, jumlah kata per hari mengikuti tema).
const HARI_DASAR = 30;
async function kataBulan1() {
  const { data, error } = await db.from("kosakata")
    .select("id,kanji,kana,arti,grup,level,gambar,urutan").eq("level", "bulan1").order("urutan").limit(1000);
  return error ? [] : data || [];
}
const hariMaks = (b1) => (b1 && b1.length ? HARI_DASAR + Math.max(...b1.map((k) => Math.floor(k.urutan / 100))) : HARI_DASAR);
const namaHari = (n) => (n > HARI_DASAR ? `Januari · Hari ${n - HARI_DASAR}` : `Hari ${n}`);
const kataHari = (semua, n, b1 = []) => n > HARI_DASAR
  ? b1.filter((k) => Math.floor(k.urutan / 100) === n - HARI_DASAR)
  : semua.slice((n - 1) * PER_HARI, n * PER_HARI);

async function progresSaya() {
  const { data } = await db.from("progres").select("hari,sesi,skor,total");
  const peta = {};
  for (const r of data || []) peta[`${r.hari}-${r.sesi}`] = r;
  return peta;
}

async function halamanBelajar() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;
  const semua = await semuaKata();
  const b1 = await kataBulan1();
  const total = Math.ceil(semua.length / PER_HARI);
  const prog = await progresSaya();

  const hariBulan1 = hariMaks(b1) - HARI_DASAR;
  const nomorHari = [...Array.from({ length: total }, (_, i) => i + 1), ...Array.from({ length: hariBulan1 }, (_, i) => HARI_DASAR + i + 1)];
  const kartuHari = (n) => {
    const m = prog[`${n}-materi`], p = prog[`${n}-pagi`];
    const status = p ? "selesai" : m ? "materi" : "";
    const tanda = p ? "✓" : m ? "◐" : n;
    return `<a class="kartu-hari ${status}" href="hari.html?n=${n}">
      <span class="tanda">${tanda}</span>
      <span class="ket">${n > HARI_DASAR ? "Jan · Hari " + (n - HARI_DASAR) : "Hari " + n}</span>
      <span class="jml">${kataHari(semua, n, b1).length} kata</span>
    </a>`;
  };
  el("daftar-hari").innerHTML =
    `<p class="judul-bagian" style="grid-column:1/-1;margin:0">Desember (bulan 12) · hari 1–${total}</p>` +
    nomorHari.filter((n) => n <= HARI_DASAR).map(kartuHari).join("") +
    (hariBulan1
      ? `<p class="judul-bagian" style="grid-column:1/-1;margin:14px 0 0">Januari (bulan 1) · ${hariBulan1} hari lanjutan</p>` +
        nomorHari.filter((n) => n > HARI_DASAR).map(kartuHari).join("")
      : "");
  document.querySelectorAll("[data-progres]").forEach((n) => (n.textContent = Object.keys(prog).length));
}

async function halamanHari() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;
  const n = Number(new URLSearchParams(location.search).get("n") || 1);
  const semua = await semuaKata();
  const b1 = n > HARI_DASAR ? await kataBulan1() : [];
  const kata = kataHari(semua, n, b1);
  const prog = await progresSaya();

  el("label-hari").textContent = n > HARI_DASAR ? `Januari (bulan 1) · Hari ${n - HARI_DASAR} / ${hariMaks(await kataBulan1()) - HARI_DASAR}` : `Hari ${n} / 30`;
  el("judul-hari").textContent = namaHari(n);
  el("info-hari").textContent = `${kata.length} kata · ${[...new Set(kata.map((k) => k.grup))].length} bagian`;

  const materiSelesai = true;

  const setBaris = (kunci, tombol, chip, kartu, ket) => {
    const status = prog[`${n}-${kunci}`];
    const selesai = !!status;
    if (selesai) {
      kartu.classList.add("selesai");
      chip.className = "chip ok";
      chip.textContent = `✓ ${status.skor}/${status.total}`;
      tombol.textContent = "Ulang";
      tombol.className = "aksi ghost";
      tombol.href = `latihan.html?n=${n}&sesi=${kunci}`;
      if (ket && status.waktu_ms) ket.textContent = `${status.total} soal · ${(status.waktu_ms / 1000).toFixed(1).replace(".", ",")} s total`;
      return true;
    }
    return false;
  };

  // akordeon: pakai <details> native, tidak perlu JS
  let terbuka = materiSelesai;
  let selesaiPagi = 0;
  [1, 2, 3].forEach((sub) => {
    const kunci = `pagi${sub}`;
    const tombol = el(`tombol-pagi${sub}`), chip = el(`chip-pagi${sub}`);
    const kartu = el(`sesi-pagi${sub}`), ket = el(`ket-pagi${sub}`);
    tombol.href = `latihan.html?n=${n}&sesi=${kunci}`;

    if (setBaris(kunci, tombol, chip, kartu, ket)) { terbuka = true; selesaiPagi++; return; }

    if (terbuka) {
      chip.className = "chip aktif";
      chip.textContent = "berikutnya";
      tombol.textContent = "Mulai";
      tombol.className = "aksi utama";
      terbuka = false;                    // hanya satu yang "berikutnya"
    } else {
      kartu.classList.add("mati");
      chip.className = "chip kunci";
      chip.textContent = "🔒";
      tombol.className = "aksi kosong";
      tombol.removeAttribute("href");
      tombol.textContent = "";
      ket.textContent = sub === 1 ? "selesaikan Pagi 1 dulu" : `selesaikan Pagi ${sub - 1} dulu`;
    }
  });

  const chipPagi = el("chip-pagi");
  chipPagi.className = "chip " + (selesaiPagi === 3 ? "ok" : "aktif");
  chipPagi.textContent = selesaiPagi === 3 ? "✓ 3/3" : `${selesaiPagi}/3 selesai`;

  // siang -> malam
  let bisaSiang = selesaiPagi === 3;
  const pasang = (kunci, nomor, bisa, ketBuka, ketKunci) => {
    const tombol = el(`tombol-${kunci}`), chip = el(`chip-${kunci}`);
    const kartu = el(`sesi-${kunci}`), ket = el(`ket-${kunci}`);
    tombol.href = `latihan.html?n=${n}&sesi=${kunci}`;
    if (setBaris(kunci, tombol, chip, kartu, ket)) return true;
    if (bisa) {
      chip.className = "chip aktif";
      chip.textContent = "berikutnya";
      tombol.textContent = "Mulai";
      tombol.className = "aksi utama";
      if (ket) ket.textContent = ketBuka;
    } else {
      kartu.classList.add("mati");
      chip.className = "chip kunci";
      chip.textContent = "🔒";
      tombol.className = "aksi kosong";
      tombol.removeAttribute("href");
      tombol.textContent = "";
      if (ket) ket.textContent = ketKunci;
    }
    return false;
  };

  const siangSelesai = pasang("siang", 4, bisaSiang, "15 soal · 8 bank + 7 kosakata hari ini", "selesaikan Pagi 1–3 dulu");
  if (!siangSelesai) bisaSiang = false;
  pasang("malam", 5, !!prog[`${n}-siang`] || siangSelesai, "40 soal · 30 hari ini + 10 ulangan (3 pagi : 7 siang)", "selesaikan Sesi siang dulu");
}

/* --- sesi latihan --- */
async function halamanLatihan() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;
  const params = new URLSearchParams(location.search);
  const n = Number(params.get("n") || 1);
  const jenis = params.get("sesi") || "pagi1";
  const semua = await semuaKata();
  const kata = kataHari(semua, n, n > HARI_DASAR ? await kataBulan1() : []);
  el("label-sesi").textContent = namaHari(n);

  if (jenis === "materi") return sesiMateri(n, kata);
  return sesiSoal(n, jenis, kata);
}

function sesiMateri(n, kata) {
  el("judul-sesi").textContent = "チェック materi";
  el("info-sesi").textContent = "Balik tiap kartu, lalu tekan “sudah hafal”.";
  el("materi").hidden = false;

  let i = 0;
  const kartu = el("kartu-materi");
  const gambar = () => {
    const k = kata[i];
    kartu.classList.remove("terbuka");
    el("m-kanji").textContent = k.kanji;
    el("m-kana").textContent = k.kana;
    el("m-arti").textContent = k.arti;
    el("m-hitung").textContent = `${i + 1} / ${kata.length}`;
  };
  kartu.onclick = () => kartu.classList.toggle("terbuka");

  const maju = async (aktif) => {
    if (aktif) {
      i++;
      if (i >= kata.length) {
        const s = (await db.auth.getSession()).data.session;
        await db.from("progres").upsert(
          { user_id: s.user.id, hari: n, sesi: "materi", skor: kata.length, total: kata.length },
          { onConflict: "user_id,hari,sesi" }
        );
        location.replace(`hari.html?n=${n}`);
        return;
      }
    } else {
      kata.push(kata.splice(i, 1)[0]);
    }
    gambar();
  };
  el("m-hafal").onclick = () => maju(true);
  el("m-lewat").onclick = () => maju(false);
  gambar();
}

async function sesiSoal(n, jenis, kata) {
  const NAMA_SESI = { pagi1: "Pagi 1", pagi2: "Pagi 2", pagi3: "Pagi 3",
                      siang: "Sesi siang", malam: "Sesi malam" };
  const judul = NAMA_SESI[jenis] || "Sesi";
  el("judul-sesi").textContent = judul;
  el("info-sesi").textContent = jenis === "malam"
    ? "40 soal · 30 materi hari ini + 10 ulangan kemarin"
    : "15 soal acak · gabungan bank 1号 + 2号";
  el("kuis").hidden = false;
  el("k-lanjut-soal").hidden = false;

  // bank soal: 1号 dan 2号 digabung jadi satu (level kosakata hari ini tidak lagi menentukan soalnya).
  // Hari piktogram tetap memakai bank piktogram sendiri.
  const lv = kata.length ? kata[0].level : "2号";
  let q = db.from("soal").select("*");
  if (lv === "picto") q = q.eq("sumber_pdf", "picto");
  else q = q.in("kategori", ["宿泊分野", "宿泊分野（1号）"]);
  const { data: bank, error } = await q.order("urutan");
  if (error) { el("kabar") && kabar("Gagal memuat soal: " + error.message); return; }
  if (!bank.length) { el("kabar") && kabar("Belum ada soal untuk level ini."); return; }

  // acak tiap sesi dibuka. Soal yang sudah dikerjakan di sesi lain hari ini dilewati (kalau bank masih cukup).
  const ses0 = (await db.auth.getSession()).data.session;
  let sudahHariIni = new Set();
  if (ses0) {
    const { data: rw } = await db.from("riwayat").select("soal_id").eq("user_id", ses0.user.id).eq("hari", n);
    sudahHariIni = new Set((rw || []).map((r) => r.soal_id));
  }
  let acakBank = acakArr(bank);
  if (n > HARI_DASAR) {
    // Bulan 1: soal sulit (bab 難問, db/soal-bulan-01.sql) selang-seling dengan soal biasa, jadi sekitar separuhnya sulit
    const sulit = acakBank.filter((x) => (x.bab || "").startsWith("難問"));
    const biasa = acakBank.filter((x) => !(x.bab || "").startsWith("難問"));
    acakBank = [];
    for (let k = 0; k < Math.max(sulit.length, biasa.length); k++) {
      if (sulit[k]) acakBank.push(sulit[k]);
      if (biasa[k]) acakBank.push(biasa[k]);
    }
  }
  const pool = acakBank.filter((x) => !sudahHariIni.has(x.id)).length >= 60
    ? acakBank.filter((x) => !sudahHariIni.has(x.id)) : acakBank;
  // ambil jml soal berbeda dari pool acak, lewati yang dilarang
  const ambil = (jml, larang = new Set()) => pool.filter((x) => !larang.has(x.id)).slice(0, jml);

  let daftar = [];
  const nomorPagi = Number(String(jenis).replace("pagi", "")) || 0;
  if (jenis === "siang" || nomorPagi) daftar = ambil(15); // pagi 1-3 dan siang: 15 soal acak (gaya ujian TG2)

  if (jenis === "malam") {
    // 40 soal = 30 materi hari ini + 10 ulangan hari kemarin (3 pagi : 7 siang)
    const ambilRiwayat = async (sesi) => {
      let q2 = db.from("riwayat").select("soal_id,benar").eq("user_id", ses0.user.id).eq("hari", n - 1);
      if (sesi) q2 = q2.eq("sesi", sesi);
      const { data } = await q2;
      return data || [];
    };
    const urut = (rows) => [...rows].sort((x, y) => Number(x.benar) - Number(y.benar));
    const uniq = (rows) => [...new Set(rows.map((r) => r.soal_id).filter(Boolean))];

    const semuaRiwayat = urut(await ambilRiwayat(null));
    const riwayatSiang = urut(await ambilRiwayat("siang"));
    const idSiang = uniq(riwayatSiang).slice(0, 7);
    const idPagi = uniq(semuaRiwayat).filter((id) => !idSiang.includes(id)).slice(0, 3);
    let idKemarin = [...idPagi, ...idSiang];

    if (idKemarin.length < 10) {
      const tambah = ambil(10 - idKemarin.length, new Set(idKemarin)).map((s) => s.id);
      idKemarin = [...idKemarin, ...tambah];
    }

    let soalKemarin = [];
    if (idKemarin.length) {
      const { data } = await db.from("soal").select("*").in("id", idKemarin);
      const peta = new Map((data || []).map((s) => [s.id, s]));
      soalKemarin = idKemarin.map((id) => peta.get(id)).filter(Boolean);
    }

    // 40 = 30 bank soal (gaya ujian) + 10 ulangan kemarin. Tanpa soal "cari arti" kosakata.
    const dariBank = ambil(30, new Set(soalKemarin.map((s) => s.id)));
    daftar = [...dariBank, ...soalKemarin].sort(() => Math.random() - 0.5);
  }
  daftar = daftar.map(kocokOpsi);
  const ses = (await db.auth.getSession()).data.session;
  let i = 0, benar = 0, mulaiMs = 0, kunciJawab = false;
  const rincian = [];

  function tampil() {
    const s = daftar[i];
    kunciJawab = false;
    el("k-hitung").textContent = `${i + 1} / ${daftar.length}`;
    el("k-baris").style.width = `${Math.round((i / daftar.length) * 100)}%`;
    el("k-tipe").textContent = s.bab || s.kategori || "";
    el("k-tanya").textContent = s.pertanyaan;

    const g = el("k-gambar");
    const pakaiGambar = !!(s.pilihan_gambar && s.pilihan_gambar.length);
    if (s.gambar && !pakaiGambar) { g.src = s.gambar; g.hidden = false; }
    else { g.hidden = true; g.removeAttribute("src"); }

    const opsi = el("k-opsi");
    if (pakaiGambar) {
      opsi.className = "pilihan-gambar";
      opsi.innerHTML = s.pilihan_gambar.map((g2, j) =>
        `<button class="pilihan opsi-gambar" data-j="${j}"><img src="${g2}" alt=""></button>`).join("");
    } else {
      opsi.className = "opsi-satu";
      opsi.innerHTML = s.pilihan.map((p, j) => `<button class="pilihan" data-j="${j}">${p}</button>`).join("");
    }
    opsi.querySelectorAll(".pilihan").forEach((b) => (b.onclick = () => jawab(s, Number(b.dataset.j), b)));

    // penjelasan & sumber disembunyikan sampai soal dijawab
    const jel = el("k-jelasin");
    jel.hidden = true;
    jel.dataset.bahas = panelBahas(s);
    el("k-sumber").innerHTML = panelSumber(s);
    const pn = el("k-sumber").querySelector(".sumber");
    if (pn) pn.hidden = true;

    el("k-lanjut-soal").hidden = true;
    el("k-antre").textContent = `${daftar.length - i - 1} soal lagi`;
    mulaiMs = performance.now();
  }

  async function jawab(s, j, tombol) {
    if (kunciJawab) return;
    kunciJawab = true;
    const ms = performance.now() - mulaiMs;
    const tepat = j === s.jawaban;
    const semua = el("k-opsi").querySelectorAll(".pilihan");
    tombol.classList.add(tepat ? "benar" : "salah");
    if (!tepat) semua[s.jawaban]?.classList.add("benar");
    semua.forEach((b) => (b.disabled = true));
    if (tepat) benar++;
    else if (ses) await db.from("salah").insert({ user_id: ses.user.id, soal_id: s.id });
    if (ses && s.id) {
      await db.from("riwayat").upsert(
        { user_id: ses.user.id, hari: n, sesi: jenis, soal_id: s.id, benar: tepat },
        { onConflict: "user_id,hari,sesi,soal_id" }
      );
    }
    const jelS = el("k-jelasin");
    jelS.innerHTML = (tepat
      ? '<p class="status-jawab ok">✓ Benar</p>'
      : `<p class="status-jawab no">✗ Salah — jawaban yang benar: ${hurufOpsi(s, s.jawaban)}</p>`)
      + (jelS.dataset.bahas || panelBahas(s));
    jelS.hidden = false;
    tandaOpsi(el("k-opsi"), s.jawaban, j);
    const pnJ = el("k-sumber").querySelector(".sumber");
    if (pnJ) pnJ.hidden = false;
    rincian.push({ no: i + 1, tanya: s.pertanyaan, benar: tepat, ms, jawab: teksOpsi(s, j), kunci: teksOpsi(s, s.jawaban) });
    el("k-baris").style.width = `${Math.round(((i + 1) / daftar.length) * 100)}%`;
    el("k-lanjut-soal").hidden = false;
    el("k-lanjut-soal").textContent = i + 1 < daftar.length ? "Soal berikutnya →" : "Lihat hasil →";
  }

  el("k-lanjut-soal").onclick = async () => {
    i++;
    if (i < daftar.length) return tampil();
    el("kuis").hidden = true;
    el("k-hasil").hidden = false;
    el("k-skor").textContent = `${benar}/${daftar.length}`;
    const totalMs = rincian.reduce((a2, r) => a2 + r.ms, 0);
    el("k-ringkas").innerHTML = `<b class="ok">Benar ${benar}</b> · <b class="bad">Salah ${daftar.length - benar}</b>` +
      `<br>rata-rata ${(totalMs / Math.max(rincian.length, 1) / 1000).toFixed(1).replace(".", ",")} s/soal`;
    el("k-rincian").innerHTML = rincian.map(barisHasil).join("");
    el("k-lanjut").href = `hari.html?n=${n}`;
    await db.from("progres").upsert(
      { user_id: ses.user.id, hari: n, sesi: jenis, skor: benar, total: daftar.length,
        jumlah_soal: daftar.length, waktu_ms: Math.round(totalMs) },
      { onConflict: "user_id,hari,sesi" }
    );
  };

  tampil();
}


/* ---------------- tab ピクトグラム ---------------- */
async function halamanPicto() {
  if (!(await pastikanMasuk())) return;
  const { data, error } = await db
    .from("materi").select("id,kategori,judul,ringkas")
    .eq("kategori", "ピクトグラム").order("urutan");
  if (error) return kabar("Gagal memuat materi: " + error.message);

  el("daftar").innerHTML = data
    .map((m) => `<a class="baris-materi" href="materi.html?id=${m.id}">
      <span class="teks">
        <span class="atas-baris"><span class="label-kategori kecil-chip">ピクトグラム</span><span class="judul">${m.judul}</span></span>
        <span class="isi">${m.ringkas || ""}</span>
      </span><span class="panah">›</span></a>`).join("");
}



/* ---------------- try out ---------------- */
const TRY_TEORI = 50;   // 学科 (written)
const TRY_KASUS = 20;   // 実技 (praktik / studi kasus)
const TRY_MENIT = 60;
const TRY_LULUS = 0.90; // lulus >= 90% di tiap bagian

function alokasiSeimbang(grup, total) {
  const kunci = Object.keys(grup);
  const bobot = kunci.map((k) => grup[k].length);
  const jmlSemua = bobot.reduce((a, b) => a + b, 0);
  if (!jmlSemua) return {};
  const dasar = {}, sisa = [];
  kunci.forEach((k, i) => {
    const tepat = (bobot[i] / jmlSemua) * total;
    dasar[k] = Math.max(1, Math.floor(tepat));
    sisa.push({ k, sisa: tepat - Math.floor(tepat) });
  });
  let sekarang = Object.values(dasar).reduce((a, b) => a + b, 0);
  sisa.sort((a, b) => b.sisa - a.sisa);
  let i = 0;
  while (sekarang > total) {
    const k = kunci.find((kk, j) => dasar[kk] > 1 && j === i % kunci.length);
    if (k) { dasar[k]--; sekarang--; }
    i++;
    if (i > kunci.length * 4) break;
  }
  i = 0;
  while (sekarang < total) {
    const k = sisa[i % sisa.length].k;
    if (dasar[k] < grup[k].length) { dasar[k]++; sekarang++; }
    i++;
    if (i > kunci.length * 6) break;
  }
  return dasar;
}

function acakArr(a) { // Fisher-Yates; sort(() => random - 0.5) itu bias
  const x = a.slice();
  for (let i = x.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [x[i], x[j]] = [x[j], x[i]];
  }
  return x;
}

// "1号 · 02 · 企画・広報" dan "02 · 企画・広報 (perencanaan & promosi)" = topik yang sama -> satu kelompok
const kunciBab = (b) => String(b || "lain").replace(/^1号\s*·\s*/, "").replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, " ").trim() || "lain";

async function halamanTryout() {
  const sesi = await pastikanMasuk();
  if (!sesi) return;

  const { data: bank, error } = await db.from("soal").select("*").neq("kategori", "ピクトグラム").order("urutan");
  if (error) return kabar("Gagal memuat soal: " + error.message);
  const semua = bank || [];

  // pisahkan kasus (実技) dan teori (学科)
  const isKasus = (s) => /実技|ケース/.test(s.bab || "");
  const kasusBank = semua.filter(isKasus);
  const teoriBank = semua.filter((s) => !isKasus(s));

  // teori: seimbang per bab
  const grup = {};
  teoriBank.forEach((s) => {
    const k = kunciBab(s.bab);
    (grup[k] = grup[k] || []).push(s);
  });
  const kuota = alokasiSeimbang(grup, TRY_TEORI);
  let teori = [];
  Object.keys(kuota).forEach((k) => {
    teori = teori.concat(acakArr(grup[k]).slice(0, kuota[k]));
  });
  teori = acakArr(teori).slice(0, TRY_TEORI);

  const kasus = acakArr(kasusBank).slice(0, TRY_KASUS);
  const soal = [...teori, ...kasus].map(kocokOpsi);
  const batasKasus = teori.length;   // index pertama bagian kasus
  if (!soal.length) return kabar("Belum ada soal di database.");

  // tampilkan komposisi
  const kon = el("komposisi");
  if (kon) {
    const hitung = {};
    soal.forEach((s) => {
      const k = kunciBab(s.bab);
      hitung[k] = (hitung[k] || 0) + 1;
    });
    kon.innerHTML =
      `<li><span>学科 · teori (${teori.length} soal)</span><b>pilihan ganda</b></li>` +
      Object.entries(hitung)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `<li><span>${k}</span><b>${n}</b></li>`).join("") +
      `<li><span>実技 · studi kasus (${kasus.length} soal)</span><b>analisis situasi</b></li>`;
  }

  let i = 0, benar = 0, salah = 0, sisaDetik = TRY_MENIT * 60;
  const jawaban = new Array(soal.length).fill(null);
  const tanda = new Set();          // soal berbendera, untuk ditinjau nanti
  const catatan = [];
  let waktuId = null, usai = false;
  const HURUF = ["A", "B", "C", "D", "E", "F"];
  // dua bagian seperti sistem aslinya; bagian yang sudah selesai tidak bisa dibuka lagi
  const bagian = [
    { nama: "学科", awal: 0, akhir: batasKasus },
    { nama: "実技", awal: batasKasus, akhir: soal.length },
  ].filter((b) => b.akhir > b.awal);
  let bg = 0;

  const BENDERA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 2h2v1h12l-3 5 3 5H7v9H5z"/></svg>';
  const segarkanNomor = () => {
    const { awal } = bagian[bg];
    el("pm-nomor").querySelectorAll(".pm-no").forEach((b, n) => {
      const k = awal + n, dijawab = jawaban[k] != null, bendera = tanda.has(k);
      b.className = "pm-no" + (k === i ? " kini" : "") + (dijawab ? " sudah" : "") + (bendera ? " tanda" : "");
      b.innerHTML = `<i>${n + 1}</i>${bendera ? BENDERA : ""}`;
      b.setAttribute("aria-label", `Soal ${n + 1}, ${dijawab ? "dijawab" : "belum dijawab"}${bendera ? ", ditinjau nanti" : ""}`);
      if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    el("t-mark").setAttribute("aria-pressed", String(tanda.has(i)));
  };

  const bukaBagian = (n) => {
    bg = n;
    const { nama, awal, akhir } = bagian[n];
    i = awal;
    el("t-bab").textContent = `Section: ${n + 1} (${nama})`;
    el("pm-bagian").innerHTML = bagian.map((_, k) =>
      `<li class="${k < n ? "lewat" : k === n ? "kini" : ""}"${k === n ? ' aria-current="step"' : ""}>${k + 1}<span></span></li>`).join("");
    const kolom = el("pm-nomor");
    kolom.innerHTML = Array.from({ length: akhir - awal }, () => '<button type="button" class="pm-no"></button>').join("");
    kolom.querySelectorAll(".pm-no").forEach((b, k) => (b.onclick = () => { i = awal + k; tampilSoal(); }));
    tampilSoal();
  };

  // pilihan = radio, tidak ada warna benar/salah selama ujian
  const tampilSoal = () => {
    const { awal, akhir } = bagian[bg];
    const s = soal[i];
    el("t-nomor").textContent = `Page: ${i - awal + 1} / ${akhir - awal}`;
    el("t-soal").textContent = s.pertanyaan || "";
    const g = el("t-gambar");
    if (s.gambar) { g.src = s.gambar; g.hidden = false; } else { g.hidden = true; g.removeAttribute("src"); }

    const ops = el("t-opsi");
    const pakaiGambar = Array.isArray(s.pilihan_gambar) && s.pilihan_gambar.length;
    const daftarOpsi = pakaiGambar ? s.pilihan_gambar : (s.pilihan || []);
    ops.innerHTML = daftarOpsi.map((p, j) =>
      `<label class="pm-pilih${jawaban[i] === j ? " dipilih" : ""}">
        <input type="radio" name="pm-jawab" value="${j}" ${jawaban[i] === j ? "checked" : ""}>
        <span class="pm-huruf">${HURUF[j] || j + 1}</span>
        <span class="pm-teks">${pakaiGambar ? `<img src="${p}" alt="gambar ${HURUF[j] || j + 1}" class="pm-gbr">` : p}</span>
      </label>`).join("");
    ops.querySelectorAll("input").forEach((r) => {
      r.onchange = () => {
        jawaban[i] = Number(r.value);
        ops.querySelectorAll(".pm-pilih").forEach((x) => x.classList.remove("dipilih"));
        r.closest(".pm-pilih").classList.add("dipilih");
        segarkanNomor();
      };
    });
    el("t-prev").disabled = i === awal;
    el("t-lanjut").disabled = i === akhir - 1;
    segarkanNomor();
    el("pm-isi").scrollTop = 0;
    // nomor yang aktif selalu kelihatan di kolom kiri
    const kolom = el("pm-nomor"), kini = kolom.querySelector(".kini");
    kolom.scrollTop = kini.offsetTop - kolom.clientHeight / 2 + kini.offsetHeight / 2;
  };

  const selesai = async (habis = false) => {
    if (usai) return;
    usai = true;
    clearInterval(waktuId);
    el("pm-modal").hidden = true;
    el("pm-kalk").hidden = true;
    el("pm-bantu").hidden = true;
    soal.forEach((s, k) => {
      const tepat = jawaban[k] === s.jawaban;
      if (tepat) benar++; else salah++;
      catatan.push({ no: k + 1, tanya: s.pertanyaan, bab: s.bab, benar: tepat,
        jawab: jawaban[k] == null ? "" : teksOpsi(s, jawaban[k]), kunci: teksOpsi(s, s.jawaban) });
    });
    el("layar-ujian").hidden = true;
    el("layar-feedback").hidden = false;
    const benarTeori = soal.slice(0, batasKasus).filter((s, k) => jawaban[k] === s.jawaban).length;
    const benarKasus = soal.slice(batasKasus).filter((s, k) => jawaban[k + batasKasus] === s.jawaban).length;
    const pctTeori = batasKasus ? Math.round((benarTeori / batasKasus) * 100) : 0;
    const pctKasus = kasus.length ? Math.round((benarKasus / kasus.length) * 100) : 0;
    const lulus = pctTeori >= TRY_LULUS * 100 && pctKasus >= TRY_LULUS * 100;
    const skor = Math.round((benar / soal.length) * 100);
    el("f-pesan").textContent = (habis ? "Time is up. " : "You have completed this test. ") +
      (lulus ? "Well done. You have passed." : "You have not passed.");
    el("f-grade").textContent = lulus ? "Pass" : "Fail";
    el("f-keluar").focus();
    el("h-judul").textContent = (habis ? "Waktu habis · " : "") + (lulus ? "LULUS" : "BELUM LULUS");
    el("h-benar").textContent = benar;
    el("h-salah").textContent = salah;
    el("h-skor").textContent = skor;
    const ket = el("h-waktu");
    if (ket) {
      ket.innerHTML = `学科 <b>${pctTeori}%</b> (${benarTeori}/${batasKasus}) · ` +
        `実技 <b>${pctKasus}%</b> (${benarKasus}/${kasus.length}) · ambang lulus 90% tiap bagian` +
        `<br>Waktu terpakai ${Math.floor((TRY_MENIT * 60 - sisaDetik) / 60)} menit`;
    }
    el("h-rincian").innerHTML = catatan.map(barisHasil).join("");
    try {
      await db.from("nilai").insert({ user_id: sesi.user.id, skor: benar, total: soal.length });
    } catch (_) {}
  };

  const mulaiUjian = () => {
    el("layar-mulai").hidden = true;
    el("layar-ujian").hidden = false;
    document.body.classList.add("pm-aktif");
    window.scrollTo(0, 0);
    bukaBagian(0);
    // hitung dari jam dinding, bukan sisaDetik--: setInterval melambat saat tab di background
    const akhirMs = Date.now() + sisaDetik * 1000;
    const detak = () => {
      sisaDetik = Math.max(0, Math.ceil((akhirMs - Date.now()) / 1000));
      const jam = String(Math.floor(sisaDetik / 3600)).padStart(2, "0");
      const m = String(Math.floor((sisaDetik % 3600) / 60)).padStart(2, "0");
      const d = String(sisaDetik % 60).padStart(2, "0");
      const t = el("t-timer");
      t.textContent = `${jam}:${m}:${d}`;
      t.classList.toggle("pet", sisaDetik <= 300);
      t.classList.toggle("kritis", sisaDetik <= 60);
      if (sisaDetik <= 0) selesai(true);
    };
    detak();
    waktuId = setInterval(detak, 1000);
  };

  // layar petunjuk: harus dicentang dulu
  const setuju = el("pm-setuju");
  if (setuju) { setuju.onchange = () => (el("mulai").disabled = !setuju.checked); }
  else el("mulai").disabled = false;
  el("mulai").onclick = mulaiUjian;

  el("t-prev").onclick = () => { if (i > bagian[bg].awal) { i--; tampilSoal(); } };
  el("t-lanjut").onclick = () => { if (i < bagian[bg].akhir - 1) { i++; tampilSoal(); } };
  el("t-mark").onclick = () => { if (!tanda.delete(i)) tanda.add(i); segarkanNomor(); };

  // roda gigi: ukuran huruf soal (biasa -> besar -> paling besar)
  let ukuran = 0;
  el("t-atur").onclick = () => {
    ukuran = (ukuran + 1) % 3;
    el("layar-ujian").style.setProperty("--pm-huruf", ["18px", "21px", "25px"][ukuran]);
  };

  // tanda tanya: arti warna nomor soal (salinan legenda dari layar petunjuk)
  el("pm-bantu-isi").append(document.querySelector(".pm-legenda-judul").cloneNode(true), document.querySelector(".pm-legenda").cloneNode(true));
  el("t-bantu").onclick = () => { el("pm-bantu").hidden = false; el("pm-bantu-tutup").focus(); };
  el("pm-bantu-tutup").onclick = () => { el("pm-bantu").hidden = true; el("t-bantu").focus(); };

  // Finish Section: dua kali konfirmasi, setelah itu bagian ini terkunci
  const tanyaModal = (teks, arti, ya, batal, lanjut) => {
    el("pm-modal-teks").textContent = teks;
    el("pm-modal-arti").textContent = arti;
    el("pm-ya").textContent = ya;
    el("pm-batal").textContent = batal;
    el("pm-ya").onclick = lanjut;
    el("pm-modal").hidden = false;
    el("pm-batal").focus();
  };
  const tutupModal = () => { el("pm-modal").hidden = true; el("t-akhir").focus(); };
  el("pm-batal").onclick = tutupModal;
  el("pm-modal").onkeydown = (e) => {
    if (e.key === "Escape") tutupModal();
    if (e.key === "Tab") { // fokus tetap di dalam dialog
      e.preventDefault();
      el(document.activeElement === el("pm-ya") ? "pm-batal" : "pm-ya").focus();
    }
  };
  el("t-akhir").onclick = () => {
    const { awal, akhir } = bagian[bg];
    const belum = jawaban.slice(awal, akhir).filter((x) => x == null).length;
    const bendera = [...tanda].filter((k) => k >= awal && k < akhir).length;
    tanyaModal(
      "If you choose Finish Section, you will not be able to return to this section. Are you sure you want to finish this section?",
      `Yakin selesai? Bagian ini tidak bisa dibuka lagi. Belum dijawab: ${belum}. Ditinjau nanti: ${bendera}.`,
      "✔ Yes, I want to finish this section.", "✕ No, I want to return to this section.",
      () => tanyaModal(
        "If you choose Finish Section, your answers will be submitted and you will not be able to return to this section.",
        "Jawaban bagian ini akan dikirim.",
        "✔ Finish Section", "✕ Cancel",
        () => {
          if (bg < bagian.length - 1) { tutupModal(); bukaBagian(bg + 1); }
          else selesai(false);
        }));
  };
  el("f-keluar").onclick = () => {
    el("layar-feedback").hidden = true;
    el("layar-hasil").hidden = false;
    document.body.classList.remove("pm-aktif");
    window.scrollTo(0, 0);
  };

  // kalkulator layar sederhana
  let ekspr = "";
  const layarKalk = el("kalk-layar");
  const hitungKalk = () => {
    try {
      if (!/^[0-9+\-*/.%() ]+$/.test(ekspr)) return "Error";
      const v = Function(`"use strict";return (${ekspr.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)")})`)();
      return String(Math.round(v * 1e9) / 1e9);
    } catch (_) { return "Error"; }
  };
  el("t-kalk").onclick = () => { el("pm-kalk").hidden = false; };
  el("kalk-tutup").onclick = () => { el("pm-kalk").hidden = true; };
  document.querySelectorAll("#pm-kalk [data-k]").forEach((b) => {
    b.onclick = () => {
      const k = b.dataset.k;
      if (k === "C") ekspr = "";
      else if (k === "⌫") ekspr = ekspr.slice(0, -1);
      else if (k === "=") ekspr = ekspr ? hitungKalk() : "";
      else { if (ekspr === "Error") ekspr = ""; ekspr += k; }
      layarKalk.value = ekspr || "0";
    };
  });
}

/* ---------------- kata motivasi harian ---------------- */
const MOTIVASI = [
  ["継続は力なり", "けいぞくはちからなり", "Konsistensi itu kekuatan — sedikit tapi tiap hari."],
  ["七転び八起き", "ななころびやおき", "Jatuh tujuh kali, bangun delapan kali."],
  ["石の上にも三年", "いしのうえにもさんねん", "Tekun di satu tempat, akhirnya berhasil juga."],
  ["塵も積もれば山となる", "ちりもつもればやまとなる", "Debu menumpuk pun jadi gunung."],
  ["習うより慣れよ", "ならうよりなれよ", "Lebih cepat paham kalau langsung dipraktikkan."],
  ["失敗は成功のもと", "しっぱいはせいこうのもと", "Kegagalan adalah dasar keberhasilan."],
  ["案ずるより産むが易し", "あんずるよりうむがやすし", "Dikerjakan lebih mudah daripada ditakutkan."],
  ["急がば回れ", "いそがばまわれ", "Kalau mau cepat, ambil jalan yang benar dulu."],
  ["為せば成る", "なせばなる", "Kalau dikerjakan, pasti tercapai."],
  ["努力に勝る天才なし", "どりょくにまさるてんさいなし", "Tidak ada bakat yang mengalahkan usaha."],
  ["好きこそ物の上手なれ", "すきこそもののじょうずなれ", "Yang disukai akan cepat dikuasai."],
  ["千里の道も一歩から", "せんりのみちもいっぽから", "Perjalanan seribu ri dimulai dari satu langkah."],
  ["雨降って地固まる", "あめふってじかたまる", "Setelah hujan, tanah jadi lebih padat."],
  ["笑う門には福来る", "わらうかどにはふくきたる", "Pintu yang selalu tersenyum didatangi keberuntungan."],
];

function tampilMotivasi() {
  const kotak = el("motivasi");
  if (!kotak) return;
  const hariKe = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
  const [jp, kana, arti] = MOTIVASI[hariKe % MOTIVASI.length];
  kotak.innerHTML = `<p class="jp">${jp}</p><p class="kana">${kana}</p><p class="arti">${arti}</p>`;
}

/* ---------------- jalan ---------------- */
const halaman = document.body.dataset.page;
if (halaman === "masuk") halamanMasuk();
if (halaman === "beranda") { tampilMotivasi(); halamanBeranda(); }
if (halaman === "picto") halamanPicto();
if (halaman === "materi") halamanMateri();
if (halaman === "kuis") halamanKuis();
if (halaman === "kartu") halamanKartu();
if (halaman === "nilai") halamanNilai();
if (halaman === "review") halamanReview();
if (halaman === "belajar") halamanBelajar();
if (halaman === "hari") halamanHari();
if (halaman === "latihan") halamanLatihan();
if (halaman === "tryout") halamanTryout();
