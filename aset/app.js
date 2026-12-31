// 特定技能2号 — logika halaman (Supabase auth + baca data + kuis)
// JS dipakai karena login & database harus jalan di browser.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const AKAR = new URL("../", import.meta.url).href;
const k = window.KONFIG || {};
if (!k.supabaseUrl || k.supabaseUrl.includes("xxxx")) {
  alert("aset/konfig.js にSupabaseのURLと公開キーを設定してください。");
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

/* ---------------- judul dari database -> tampilan bahasa Jepang ---------------- */
// Hanya untuk ditampilkan. Nilai asli di database tetap dipakai untuk filter (?bab=...), jangan ditimpa.
const JUDUL_JP = {
  "umum": "一般",
  "Syarat naik ke 2号": "2号に移行するための要件",
  "ピクトグラム · 02 · Warna & contoh taman nasional": "ピクトグラム · 02 · 色と国立公園の使用例",
  "難問 · Bulan 1 (soal lebih sulit)": "難問 · 1月",
  "難問 · Bulan 1": "難問 · 1月",
  "lain": "その他",
};
// buang terjemahan dalam kurung di akhir: "01 · フロント業務 (resepsionis)" -> "01 · フロント業務"
const jp = (t) => JUDUL_JP[t] || String(t || "").replace(/\s*\([^)]*[a-z][^)]*\)\s*$/, "");
const RINGKAS_JP = {
  "特定技能2号とは": "特定技能2号の概要と1号との違い",
  "11 分野 (bidang)": "2号の対象となる分野の一覧",
  "Syarat naik ke 2号": "実務経験と分野別の試験",
  "00 · 旅館業法 (undang-undang usaha penginapan)": "許可、設備基準、衛生管理、宿泊者名簿、罰則",
  "01 · フロント業務 (resepsionis)": "予約、チェックイン、館内サービス、チェックアウトと会計",
  "02 · 企画・広報 (perencanaan & promosi)": "プランの作成、予算の管理、ホームページとSNSの運用",
  "03 · 接客 (layanan tamu)": "あいさつ、姿勢とおじぎ、敬語、接客の実践、電話、クレーム対応",
  "04 · レストランサービス": "おもてなし、配膳のマナー、食物アレルギー、衛生管理、用語",
  "05 · 安全衛生管理・その他": "リスク、お客様と従業員の安全、衛生、設備、環境",
  "1号 · 01 · フロント業務": "予約、チェックイン、館内での対応、チェックアウトと会計",
  "1号 · 02 · 企画・広報": "プランの企画、ホームページとSNSでの発信",
  "1号 · 03 · 接客": "あいさつ、おじぎ、言葉遣い、ご案内、電話、クレーム対応",
  "1号 · 04 · レストランサービス": "飲食の提供、基本動作、マナー、アレルギー、衛生管理",
  "1号 · 05 · 安全衛生管理": "リスク、お客様と従業員の安全、衛生、設備、環境",
  "ピクトグラム · 01 · 分類と使い方": "標準案内用図記号188種類、10の分類と使い方",
  "ピクトグラム · 02 · Warna & contoh taman nasional": "誘導の色と国立公園で使われる図記号の例",
};

/* ---------------- login / daftar ---------------- */
async function halamanMasuk() {
  let mode = "masuk";
  const ganti = () => {
    el("judul").textContent = mode === "masuk" ? "ログイン" : "新規登録";
    el("tombol-utama").textContent = mode === "masuk" ? "ログイン" : "アカウントを作成";
    el("tanya").textContent = mode === "masuk" ? "アカウントをお持ちでない方は" : "アカウントをお持ちの方は";
    el("ganti").textContent = mode === "masuk" ? "新規登録" : "ログイン";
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
    if (nama.length < 3) return kabar("ユーザー名は3文字以上で入力してください。");
    if (sandi.length < 8) return kabar("パスワードは8文字以上で入力してください。");

    el("tombol-utama").disabled = true;
    try {
      if (mode === "daftar") {
        const { error } = await db.auth.signUp({ email: emailDari(nama), password: sandi });
        if (error) throw error;
        kabar("アカウントを作成しました。確認メールが届いた場合は、受信箱をご確認ください。", "ok");
      }
      const { error } = await db.auth.signInWithPassword({ email: emailDari(nama), password: sandi });
      if (error) throw error;
      location.replace(AKAR + "app.html");
    } catch (err) {
      kabar(/invalid login/i.test(err.message) ? "ユーザー名またはパスワードが違います。" : /already registered/i.test(err.message) ? "このユーザー名はすでに使われています。" : "エラーが発生しました。もう一度お試しください。" + (err.message ? `（${err.message}）` : ""));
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
  b.setAttribute("aria-label", "学習ストップウォッチを開く");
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
  d.setAttribute("aria-label", "学習ストップウォッチ");
  d.innerHTML = `
    <div class="sw-kepala"><b>ストップウォッチ</b><button type="button" class="sw-tutup" aria-label="閉じる">×</button></div>
    <p class="sw-waktu" role="timer">00:00.00</p>
    <p class="sw-ket">開始と停止は手動です。画面を切り替えても計測を続け、30分ごとに1周と数えます。</p>
    <div class="sw-tabel-bungkus"><table class="sw-tabel">
      <thead><tr><th>周</th><th>ラップ</th><th>合計</th></tr></thead>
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
      || `<tr><td colspan="3" class="sw-kosong">まだ記録がありません</td></tr>`;
    if (st !== statusTerakhir) { // tombol hanya diganti saat status berubah, supaya fokus tidak hilang
      statusTerakhir = st;
      d.querySelector(".sw-aksi").innerHTML = {
        diam: tombolSw("mulai", "開始", " penuh"),
        jalan: tombolSw("stop", "停止", " penuh bahaya"),
        jeda: tombolSw("lanjut", "再開") + tombolSw("baru", "最初から", " garis"),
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
  return j ? `${j}時間${m % 60 ? `${m % 60}分` : ""}` : `${m}分`;
};
const formatMenit = (detik) => {
  const m = Math.floor(detik / 60);
  return `${m}分 (${+(m / 60).toFixed(1)}H)`;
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
      ? `<button type="button" class="kal-sel${kelas}"${atribut} data-tgl="${t}" aria-label="${d}日の学習時間を修正"><b>${d}</b><small>${isi}</small></button>`
      : `<span class="kal-sel${kelas}"${atribut}><b>${d}</b><small>${isi}</small></span>`;
  }
  const namaBulan = bulanKal.toLocaleDateString("ja-JP", { month: "long", year: "numeric" });
  kotak.innerHTML = `
    <div class="kal-kepala">
      <button class="kal-nav" data-geser="-1" aria-label="前の月">‹</button>
      <span class="kal-bulan">${namaBulan}<small>合計 ${formatMenit(total)}</small></span>
      <button class="kal-nav" data-geser="1" aria-label="次の月">›</button>
    </div>
    ${(() => {
      const target = TARGET_BULAN_JAM * 3600, kurang = target - Math.floor(total / 60) * 60;
      const persen = Math.min(100, Math.floor((total / target) * 100));
      return `<div class="kal-target${kurang <= 0 ? " tercapai" : ""}">
        <div class="kal-target-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${persen}"><span style="width:${persen}%"></span></div>
        <p>目標 月${TARGET_BULAN_JAM}時間　学習済み <b>${formatJamMenit(total)}</b>　${kurang <= 0
          ? `<b class="ok">目標達成 ✓</b>` : `あと <b>${formatJamMenit(kurang)}</b>`}</p>
      </div>`;
    })()}
    <div class="kal-grid">${["月", "火", "水", "木", "金", "土", "日"].map((h) => `<span class="kal-hari">${h}</span>`).join("")}${sel}</div>`;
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
    dialogKoreksi.setAttribute("aria-label", "学習時間の修正");
    dialogKoreksi.innerHTML = `
      <form method="dialog" class="kr-form">
        <div class="sw-kepala"><b>学習時間の修正</b><button type="button" class="sw-tutup" aria-label="閉じる">×</button></div>
        <p class="kr-tgl"></p>
        <label for="kr-menit">この日の合計（分）</label>
        <input type="number" id="kr-menit" inputmode="numeric" min="0" max="1440" step="1" required>
        <p class="kecil kr-ket"></p>
        <p class="kecil kr-pesan" role="status"></p>
        <div class="sw-aksi">
          <button type="button" class="tombol garis kr-batal">キャンセル</button>
          <button type="submit" class="tombol kr-simpan">保存</button>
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
  d.querySelector(".kr-tgl").textContent = new Date(th, bl - 1, hr).toLocaleDateString("ja-JP", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  d.querySelector(".kr-ket").textContent = `現在の記録は${formatJamMenit(menit * 60)}です。入力した数字がこの日の合計になります。`;
  d.querySelector("#kr-menit").value = menit;
  pesan.textContent = "";
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    const baru = Math.round(Number(d.querySelector("#kr-menit").value));
    if (!Number.isFinite(baru) || baru < 0 || baru > 1440) { pesan.textContent = "0～1440の数字を入力してください。"; return; }
    const tombol = d.querySelector(".kr-simpan");
    tombol.disabled = true;
    pesan.textContent = "保存中…";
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
      pesan.textContent = "保存できませんでした：" + (e.message || e);
    } finally {
      tombol.disabled = false;
    }
  };
  d.showModal();
  d.querySelector("#kr-menit").select();
}

/* ---------------- soal buatan sendiri (tabel soal_saya, db/soal-saya.sql) ---------------- */
const KATEGORI_SAYA = { tg2: "特定技能2号", arti: "言葉の意味", singkatan: "略語" };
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
    if (error) { daftar.innerHTML = `<p class="kecil">問題を読み込めませんでした： ${esc2(error.message)}</p>`; return; }
    const kerjain = el("ss-kerjain");
    kerjain.hidden = !data.length;
    kerjain.textContent = `自作問題をすべて解く（${data.length}問）`;
    // satu tombol per kategori yang sudah berisi soal
    el("ss-kat-tombol").innerHTML = Object.entries(KATEGORI_SAYA).map(([k, nama]) => {
      const n = data.filter((s) => s.kategori === k).length;
      return n ? `<a class="tombol garis" href="kuis.html?saya=1&kat=${k}">${nama}（${n}）</a>` : "";
    }).join("");
    daftar.innerHTML = data.length
      ? data.map((s) => `<div class="ss-item">
          <div class="ss-isi"><p class="ss-kat-label">${KATEGORI_SAYA[s.kategori] || ""}・${s.tipe === "isian" ? "記述式" : "選択式"}</p>
          <p class="ss-tanya">${esc2(s.pertanyaan)}</p>
          <p class="kecil">正解：<b>${s.tipe === "isian" ? esc2(s.jawaban_teks) : `${String.fromCharCode(65 + s.jawaban)}. ${esc2(s.pilihan[s.jawaban])}`}</b></p></div>
          <button type="button" class="aksi ghost" data-hapus="${s.id}" aria-label="問題を削除">削除</button></div>`).join("")
      : `<p class="kecil ss-kosong">まだ問題がありません。「＋ 問題を追加」から作成してください。</p>`;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const isian = el("ss-tipe").value === "isian";
    let pilihan = [], jawaban = 0, jawabanTeks = null;
    if (isian) {
      jawabanTeks = el("ss-jawab-teks").value.trim();
      if (!jawabanTeks) return pesan("正解を入力してください。");
    } else {
      const isi = [0, 1, 2, 3].map((j) => el(`ss-p${j}`).value.trim());
      const pilih = Number(form.querySelector('input[name="ss-benar"]:checked')?.value);
      if (!isi[pilih]) return pesan("正解に選んだ選択肢が空欄です。");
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
    if (error) return pesan("保存できませんでした：" + error.message);
    form.reset();
    pesan("問題を保存しました。", true);
    muat();
  };

  daftar.onclick = async (e) => {
    const id = e.target.closest("[data-hapus]")?.dataset.hapus;
    if (!id || !confirm("この問題を削除しますか？")) return;
    const { error } = await db.from("soal_saya").delete().eq("id", id);
    if (error) return pesan("削除できませんでした：" + error.message);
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
  const NAMA = { pagi1: "朝 1", pagi2: "朝 2", pagi3: "朝 3", siang: "昼の学習", malam: "夜の学習" };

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
    galat = e?.message || "進捗を読み込めませんでした";
  }

  if (galat) {
    kotak.innerHTML = `<a class="kartu-ingat" href="belajar.html">
      <span class="kiri"><span class="label">学習を始める</span>
        <span class="nama">30日間プログラム</span>
        <span class="ket">進捗を読み込めませんでした。プログラムを開いて始めてください</span></span>
      <span class="panah">→</span></a>`;
  } else if (!sisaHari) {
    kotak.innerHTML = `<div class="peti" style="border-color:var(--ok-solid);background:var(--ok-soft)">
      <p class="kecil" style="margin:0 0 4px;color:var(--ok);font-weight:800">✓ すべて完了</p>
      <p style="margin:0">${hariTotal}日間のプログラムを完了しました。いつでも復習できます。</p>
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
          <p class="hero-label">次の学習</p>
          <p class="hero-streak">${hariPenuh}日連続で完了</p>
        </div>
        <h2 class="hero-judul">${namaHari(hari)}　${NAMA[sesiBerikut]}</h2>
        <p class="hero-ket">本日${SESI.length}回中の${urut}回目、プログラム残り${sisaHari}日</p>
        <div class="hero-bar"><span style="width:${pct}%"></span></div>
        <p class="hero-angka"><b>${selesaiSesi}</b> / ${TOT_SESI}回 完了（${pct}％）</p>
        <a class="hero-aksi" href="latihan.html?n=${hari}&sesi=${sesiBerikut}">${NAMA[sesiBerikut]}を始める</a>
        <a class="hero-alt" href="belajar.html">${hariTotal}日間の一覧を見る</a>
      </div>`;
  }

  // ---- materi bacaan (disembunyikan dulu) ----
  const { data, error } = await db
    .from("materi").select("id,kategori,judul,ringkas").order("urutan");
  if (error) return kabar("教材を読み込めませんでした：" + error.message);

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
            <span class="atas-baris"><span class="label-kategori kecil-chip">${m.kategori}</span><span class="judul">${jp(m.judul)}</span></span>
            <span class="isi">${RINGKAS_JP[m.judul] || m.ringkas || ""}</span>
          </span>
          <span class="panah">›</span></a>`)
      .join("");
  }

  const tombol = el("lihat-materi");
  if (tombol && daftar) {
    tombol.onclick = () => {
      daftar.hidden = !daftar.hidden;
      tombol.textContent = daftar.hidden ? "読み物教材" : "教材を閉じる";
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
  if (error) return kabar("教材が見つかりません。");
  el("kategori").textContent = data.kategori;
  const berkas = { "2号": "2gou-shukuhaku.pdf", "宿泊分野": "2gou-shukuhaku.pdf", "1号": "1gou-shukuhaku.pdf", "picto": "pictogram.pdf" };
  const sm = el("sumber-materi");
  if (sm && data.sumber_pdf && berkas[data.sumber_pdf]) {
    sm.innerHTML = data.halaman
      ? `📖 <a class="tautan-pdf" href="aset/pdf/${berkas[data.sumber_pdf]}#page=${data.halaman}" target="_blank" rel="noopener">${data.sumber_pdf} PDF ${data.halaman}ページ ↗</a>`
      : `📖 ${data.sumber_pdf} PDF`;
  }
  const lanjut = el("lanjut-kuis");
  if (lanjut) lanjut.href = `kuis.html?kategori=${encodeURIComponent(data.kategori)}&bab=${encodeURIComponent(data.judul)}`;
  el("judul").textContent = jp(data.judul);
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
    el("label-kuis").textContent = "ピクトグラム" + (jenis === "gambar" ? "（図記号）" : jenis === "teks" ? "（文字）" : "");
  } else {
    el("label-kuis").textContent = kategori || "宿泊 1号 + 2号";
  }
  el("judul-kuis").textContent = sumber === "picto" ? "ピクトグラムクイズ"
    : bab ? "単元クイズ" : "教材クイズ";
  if (bab === "専門用語") { // istilah (daftar 専門用語 di PDF 1号 hal. 44 dan 2号 hal. 56)
    el("label-kuis").textContent = "専門用語";
    el("judul-kuis").textContent = "専門用語クイズ";
  }
  if (bab && bab.startsWith("難問")) {
    el("label-kuis").textContent = "1月・難問";
    el("judul-kuis").textContent = "1月の難問クイズ";
  }
  // ?salah=1 : kuis ulang dari soal yang pernah dijawab salah (tabel salah), bukan soal acak baru
  const salahMode = params.has("salah");
  if (salahMode) {
    el("label-kuis").textContent = "間違い復習";
    el("judul-kuis").textContent = "間違えた問題のクイズ";
  }

  // ?saya=1 : soal buatan sendiri (tabel soal_saya, hanya milik user ini lewat RLS)
  const saya = params.has("saya");
  if (saya) {
    el("label-kuis").textContent = "自作問題";
    el("judul-kuis").textContent = "自作問題クイズ";
  }
  const kat = params.get("kat"); // ?saya=1&kat=tg2|arti|singkatan
  let qs = db.from("soal_saya").select("*").order("dibuat");
  if (saya && KATEGORI_SAYA[kat]) {
    qs = qs.eq("kategori", kat);
    el("judul-kuis").textContent = "自作問題クイズ：" + KATEGORI_SAYA[kat];
  }
  const qSalah = db.from("salah").select("soal_id,soal(*)").order("dibuat", { ascending: false }).limit(100);
  let { data: semuaSoal, error } = await (saya ? qs : salahMode ? qSalah : q);
  if (error) return kabar("問題を読み込めませんでした： " + error.message);
  if (salahMode) {
    const lihat = new Set(); // satu soal bisa salah berkali-kali: ambil sekali
    semuaSoal = (semuaSoal || []).filter((r) => r.soal && !lihat.has(r.soal_id) && lihat.add(r.soal_id)).map((r) => r.soal);
    if (!semuaSoal.length) return kabar("間違えた問題はありません。", "ok");
  }
  if (saya) {
    if (!semuaSoal.length) return kabar("自作問題がまだありません。ホームで追加してください。");
    semuaSoal = semuaSoal.map((s) => ({ ...s, kategori: KATEGORI_SAYA[s.kategori] || "自作問題" }));
  }

  if (bab === "専門用語" && !semuaSoal.length)
    return kabar("専門用語の問題がまだ登録されていません（db/senmon-yougo.sql）。");
  if (bab && bab.startsWith("難問") && !semuaSoal.length)
    return kabar("1月の問題がまだ登録されていません（db/soal-bulan-01.sql）。");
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

  el("info-kuis").textContent = `全${data.length}問、1問ずつ表示します`;
  await jalankanSoal({
    data, saya,
    saatJawab: (s, tepat) => { // soal_id merujuk tabel soal, bukan soal_saya; di mode review sudah ada di daftar
      if (!tepat && sesi && !saya && !salahMode) return db.from("salah").insert({ user_id: sesi.user.id, soal_id: s.id });
    },
    selesai: async ({ rincian, benar, totalMs }) => {
      el("arena").hidden = true;
      el("hasil").hidden = false;
      el("skor").textContent = `${benar}/${data.length}`;
      el("ringkas").innerHTML = ringkasHasil(benar, data.length, totalMs);
      el("rincian").innerHTML = rincian.map(barisHasil).join("");
      await db.from("nilai").insert({ user_id: sesi.user.id, skor: benar, total: data.length });
    },
  });
}

/* ---------------- mesin soal: dipakai kuis dan latihan harian ---------------- */
// Satu soal satu layar, bisa kembali ke soal sebelumnya (jawaban lama tampil, tidak bisa diubah).
// saatJawab(soal, tepat) dipanggil sekali per soal; selesai({rincian, benar, totalMs}) di akhir.
async function jalankanSoal({ data, saya = false, saatJawab, selesai }) {
  await muatKataTersimpan();
  const hasil = new Array(data.length).fill(null); // { j, teks, ms, tepat }
  const simpanan = [];
  let i = 0, mulaiMs = 0, tamat = false;

  // tombol di atas soal (langsung lanjut tanpa baca pembahasan) dan di bawah pembahasan
  const nav = [...document.querySelectorAll("[data-k-nav]")].map((kotak) => {
    kotak.innerHTML = `<button type="button" class="tombol garis">← 前の問題</button><button type="button" class="tombol">次の問題 →</button>`;
    const [mundur, maju] = kotak.children;
    mundur.onclick = () => pindah(-1);
    maju.onclick = () => pindah(1);
    return { kotak, mundur, maju };
  });
  const segarkanNav = () => nav.forEach(({ kotak, mundur, maju }) => {
    if (kotak.dataset.kNav === "bawah") kotak.hidden = !hasil[i];
    mundur.disabled = i === 0;
    maju.disabled = !hasil[i];
    maju.textContent = i + 1 < data.length ? "次の問題 →" : "結果を見る →";
  });

  const alat = document.createElement("div");
  alat.className = "k-alat";
  alat.innerHTML = `<button type="button" class="aksi">＋ 単語を保存</button><button type="button" class="aksi">電卓</button>`;
  el("k-opsi").before(alat);
  alat.children[0].onclick = () => bukaSimpanKata(data[i]);
  alat.children[1].onclick = bukaKalkulator;

  async function pindah(arah) {
    if (tamat || (arah > 0 && !hasil[i])) return;
    if (i + arah >= data.length) {
      tamat = true;
      await Promise.allSettled(simpanan);
      const rincian = data.map((s, n) => ({ no: n + 1, tanya: s.pertanyaan, benar: hasil[n].tepat, ms: hasil[n].ms,
        jawab: s.tipe === "isian" ? hasil[n].teks : teksOpsi(s, hasil[n].j),
        kunci: s.tipe === "isian" ? s.jawaban_teks : teksOpsi(s, s.jawaban),
        alasan: hasil[n].tepat ? "" : alasanSalah(s, hasil[n].j) }));
      await selesai({ rincian, benar: hasil.filter((h) => h.tepat).length, totalMs: hasil.reduce((a, h) => a + h.ms, 0) });
      window.scrollTo(0, 0);
      return;
    }
    i = Math.max(0, i + arah);
    tampil();
    document.querySelector(".baris-soal").scrollIntoView({ block: "start" });
  }

  function tampil() {
    const s = data[i], sudah = hasil[i];
    el("k-hitung").textContent = `${i + 1} / ${data.length}`;
    el("k-tipe").textContent = jp(s.bab || s.kategori);
    el("k-tanya").textContent = s.pertanyaan;
    alat.children[1].hidden = !soalHitungan(s);

    const g = el("k-gambar"), gambarOpsi = s.pilihan_gambar && s.pilihan_gambar.length ? s.pilihan_gambar : null;
    if (s.gambar && !gambarOpsi) { g.src = s.gambar; g.hidden = false; }
    else { g.hidden = true; g.removeAttribute("src"); }

    const opsi = el("k-opsi");
    if (s.tipe === "isian") {
      opsi.className = "opsi-isian";
      opsi.innerHTML = `<form class="isian-form" autocomplete="off"><input type="text" id="k-isian" maxlength="300" placeholder="答えを入力" required aria-label="答え"><button type="submit" class="tombol penuh">答え合わせ</button></form>`;
      opsi.querySelector("form").onsubmit = (ev) => { ev.preventDefault(); jawab(null, el("k-isian").value); };
      if (sudah) el("k-isian").value = sudah.teks; else el("k-isian").focus({ preventScroll: true });
    } else if (gambarOpsi) {
      opsi.className = "pilihan-gambar";
      opsi.innerHTML = gambarOpsi.map((g2, j) =>
        `<button class="pilihan opsi-gambar" data-j="${j}" aria-label="選択肢${j + 1}"><img src="${g2}" alt=""></button>`).join("");
    } else {
      opsi.className = "opsi-satu";
      // teks soal buatan user di-escape; soal bank berasal dari SQL kita sendiri
      opsi.innerHTML = s.pilihan.map((p, j) => `<button class="pilihan" data-j="${j}">${saya ? esc2(p) : p}</button>`).join("");
    }
    opsi.querySelectorAll(".pilihan").forEach((b) => (b.onclick = () => jawab(Number(b.dataset.j))));

    // penjelasan & sumber disembunyikan sampai soal dijawab
    el("k-jelasin").hidden = true;
    el("k-sumber").innerHTML = panelSumber(s);
    if (sudah) tampilJawaban();
    el("k-baris").style.width = `${Math.round((hasil.filter(Boolean).length / data.length) * 100)}%`;
    if (el("k-antre")) el("k-antre").textContent = `残り${data.length - i - 1}問`;
    segarkanNav();
    mulaiMs = performance.now();
  }

  function tampilJawaban() {
    const s = data[i], { j, tepat } = hasil[i], isian = s.tipe === "isian", opsi = el("k-opsi");
    if (isian) {
      el("k-isian").disabled = true;
      el("k-isian").classList.add(tepat ? "benar" : "salah");
      opsi.querySelector("button").disabled = true;
    } else {
      opsi.querySelectorAll(".pilihan").forEach((b, n) => {
        b.disabled = true;
        if (n === s.jawaban) b.classList.add("benar");
        else if (n === j) b.classList.add("salah");
      });
      tandaOpsi(opsi, s.jawaban, j);
    }
    const alasan = tepat ? "" : alasanSalah(s, j);
    const pilihanku = !isian && !(s.pilihan_gambar && s.pilihan_gambar.length) ? `「${esc2(s.pilihan[j])}」` : "選んだ答え";
    el("k-jelasin").innerHTML = (tepat
      ? '<p class="status-jawab ok">✓ 正解</p>'
      : `<p class="status-jawab no">✗ 不正解　正解は ${isian ? "<b>" + esc2(s.jawaban_teks) + "</b>" : hurufOpsi(s, s.jawaban)}</p>`)
      + (alasan ? `<div class="k-alasan"><p class="bh-lbl">${pilihanku}が違う理由</p><p class="bh-id" lang="id">${esc2(alasan)}</p></div>` : "")
      + panelBahas(s);
    el("k-jelasin").hidden = false;
    const panel = el("k-sumber").querySelector(".sumber");
    if (panel) panel.hidden = false;
  }

  function jawab(j, teks = "") {
    if (hasil[i]) return;
    const s = data[i];
    const tepat = s.tipe === "isian" ? normIsian(teks) === normIsian(s.jawaban_teks) : j === s.jawaban;
    hasil[i] = { j, teks, tepat, ms: performance.now() - mulaiMs };
    tampilJawaban();
    el("k-baris").style.width = `${Math.round((hasil.filter(Boolean).length / data.length) * 100)}%`;
    segarkanNav();
    simpanan.push(Promise.resolve(saatJawab(s, tepat))); // jalan di belakang, layar tidak menunggu
  }

  tampil();
}

const ringkasHasil = (benar, total, ms) => `<b class="ok">正解 ${benar}</b>　<b class="bad">不正解 ${total - benar}</b>` +
  `<br>1問あたり平均 ${(ms / Math.max(total, 1) / 1000).toFixed(1)}秒`;

// kolom soal.alasan: {"teks pilihan": "kenapa salah"}; soal bergambar tanpa teks memakai alamat gambarnya (db/alasan-dan-kata.sql)
const alasanSalah = (s, j) => (j == null || !s.alasan ? "" : s.alasan[(s.pilihan || [])[j]] || s.alasan[(s.pilihan_gambar || [])[j]] || "");

// soal hitungan: menyebut minimal dua angka bersatuan dan menanyakan "いくつ / いくら"
const soalHitungan = (s) => /いくつ|いくら/.test(s.pertanyaan || "") && ((s.pertanyaan || "").match(/[\d０-９][\d０-９,，]*\s*(?:室|円|万円|人|泊|%|％)/g) || []).length >= 2;

/* ---------------- kalkulator (soal hitungan + try out) ---------------- */
function bukaKalkulator() {
  let m = el("pm-kalk");
  if (!m) {
    m = document.createElement("div");
    m.id = "pm-kalk";
    m.className = "pm-modal";
    m.setAttribute("role", "dialog");
    m.setAttribute("aria-modal", "true");
    m.setAttribute("aria-label", "電卓");
    const tombol = [["C", "C"], ["⌫", "⌫"], ["%", "%"], ["/", "÷"], "7", "8", "9", ["*", "×"], "4", "5", "6", ["-", "−"], "1", "2", "3", ["+", "+"], "0", ".", ["=", "="]];
    m.innerHTML = `<div class="pm-dialog pm-kalkulator">
      <input id="kalk-layar" value="0" readonly aria-label="電卓">
      <div class="kalk-grid">${tombol.map((x) => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<button type="button" data-k="${k}"${k === "=" ? ' class="kalk-sama"' : ""}>${l}</button>`; }).join("")}</div>
      <button type="button" id="kalk-tutup" class="pm-btn" style="margin-top:10px;width:100%">閉じる</button></div>`;
    document.body.appendChild(m);
    let ekspr = "";
    const hitung = () => {
      try {
        if (!/^[0-9+\-*/.% ]+$/.test(ekspr)) return "Error";
        const v = Function(`"use strict";return (${ekspr.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)")})`)();
        return Number.isFinite(v) ? String(Math.round(v * 1e9) / 1e9) : "Error";
      } catch (_) { return "Error"; }
    };
    const tekan = (k) => {
      if (ekspr === "Error") ekspr = "";
      if (k === "C") ekspr = "";
      else if (k === "⌫") ekspr = ekspr.slice(0, -1);
      else if (k === "=") ekspr = ekspr ? hitung() : "";
      else ekspr += k;
      el("kalk-layar").value = ekspr.replace(/\*/g, "×").replace(/\//g, "÷") || "0";
    };
    const tutup = () => { m.hidden = true; m.asal?.focus(); };
    m.querySelectorAll("[data-k]").forEach((b) => (b.onclick = () => tekan(b.dataset.k)));
    el("kalk-tutup").onclick = tutup;
    m.onclick = (e) => { if (e.target === m) tutup(); };
    // bisa diketik dari keyboard laptop
    m.onkeydown = (e) => {
      if (e.key === "Escape") return tutup();
      const k = { Enter: "=", Backspace: "⌫", Delete: "C" }[e.key] || (/^[0-9+\-*/.%=]$/.test(e.key) ? e.key : "");
      if (!k || (e.key === "Enter" && e.target.id === "kalk-tutup")) return;
      e.preventDefault();
      tekan(k);
    };
  }
  m.asal = document.activeElement;
  m.hidden = false;
  el("kalk-layar").focus();
}

/* ---------------- simpan kata ke 単語帳 (tabel kata_saya, db/alasan-dan-kata.sql) ---------------- */
let kataTersimpan = new Set();
async function muatKataTersimpan() {
  try {
    const { data } = await db.from("kata_saya").select("kata");
    kataTersimpan = new Set((data || []).map((k) => k.kata));
  } catch (_) {}
}
async function simpanKata({ kata, kana, arti, contoh }) {
  const uid = (await db.auth.getSession()).data.session?.user.id;
  const { error } = await db.from("kata_saya").upsert(
    { user_id: uid, kata, kana: kana || null, arti: arti || null, contoh: contoh || null, hafal: false },
    { onConflict: "user_id,kata" });
  if (error) throw error;
  kataTersimpan.add(kata);
  document.querySelectorAll("[data-simpan-kata]").forEach((b) => { if (JSON.parse(b.dataset.simpanKata).kata === kata) tandaiTersimpan(b); });
}
const tandaiTersimpan = (b) => { b.textContent = "★ 保存済み"; b.disabled = true; };
const tombolSimpanKata = (kata, kana, arti, contoh) => (kataTersimpan.has(kata)
  ? '<button type="button" class="bh-simpan" disabled>★ 保存済み</button>'
  : `<button type="button" class="bh-simpan" data-simpan-kata="${esc2(JSON.stringify({ kata, kana, arti, contoh }))}">☆ 保存</button>`);
document.addEventListener("click", async (e) => { // ☆ di daftar キーワード: simpan sekali ketuk
  const b = e.target.closest("[data-simpan-kata]");
  if (!b || b.disabled) return;
  b.disabled = true;
  try { await simpanKata(JSON.parse(b.dataset.simpanKata)); }
  catch (_) { b.disabled = false; b.textContent = "保存できません"; }
});

// aset/kamus.json: { kata: {"選ぶ": ["えらぶ", "memilih"]}, bentuk: {"選んで": "選ぶ"} }. Mencakup semua kata di soal bank.
let kamus = null;
async function muatKamus() {
  if (kamus) return kamus;
  try {
    const url = new URL("kamus.json", import.meta.url);
    url.search = new URL(import.meta.url).search; // ikut cache-bust ?v= dari app.js
    const isi = await (await fetch(url)).json();
    kamus = { ...isi, panjang: Math.max(...Object.keys(isi.kata).map((k) => k.length)) };
  } catch (_) { return { kata: {}, bentuk: {}, panjang: 0 }; } // gagal: dicoba lagi lain kali
  return kamus;
}
const cariKamus = (w) => {
  const punya = (o, k) => (o && Object.hasOwn(o, k) ? o[k] : undefined);
  const dasar = punya(kamus?.kata, w) ? w : punya(kamus?.bentuk, w);
  const isi = dasar && punya(kamus.kata, dasar);
  return isi ? { kata: dasar, kana: isi[0], arti: isi[1] } : null;
};
// bacaan + arti satu kata: kamus dulu, lalu kosakata di database
async function artiKata(w) {
  await muatKamus();
  const ada = cariKamus(w);
  if (ada) return ada;
  try {
    const k = (await db.from("kosakata").select("kana,arti").eq("kanji", w).limit(1)).data?.[0];
    if (k) return { kata: w, kana: k.kana, arti: k.arti };
  } catch (_) {}
  return { kata: w, kana: "", arti: "" };
}

// potong kalimat jadi kata yang bisa diketuk: ambil kata terpanjang yang ada di kamus.
// Kanji / katakana / huruf latin yang tidak ada di kamus tetap bisa diketuk; partikel tidak.
function potongKata(teks) {
  const hasil = [], sambung = /^[ァ-ヶー]$/, latin = /^[A-Za-z]$/;
  for (let i = 0; i < teks.length;) {
    let w = "", kata = false;
    for (let n = Math.min(kamus?.panjang || 0, teks.length - i); n > 0; n--) {
      const x = teks.slice(i, i + n), akhir = x[n - 1], lanjut = teks[i + n] || "";
      if (!cariKamus(x)) continue;
      if (n === 1 && !/[一-鿿々]/.test(x)) continue;
      if (/^[ぁ-んー]+$/.test(x) && n < 3) continue;                       // "もの", "こと" dkk.
      if (sambung.test(akhir) && sambung.test(lanjut)) continue;           // jangan memotong di tengah katakana
      if (latin.test(akhir) && latin.test(lanjut)) continue;
      w = x; kata = true;
      break;
    }
    if (!w) {
      w = teks.slice(i).match(/^(?:[ァ-ヶー]+|[A-Za-z]+|[一-鿿々]+|[^])/)[0];
      kata = /[一-鿿々ァ-ヶA-Za-z]/.test(w);
    }
    hasil.push({ t: w, kata });
    i += w.length;
  }
  return hasil;
}

/* Dialog "単語を保存": ketuk kata di soal / pilihan -> langsung masuk 単語帳 dengan bacaan + arti */
let dialogKata = null;
async function bukaSimpanKata(s) {
  if (!dialogKata) {
    dialogKata = document.createElement("dialog");
    dialogKata.className = "koreksi kt-dialog";
    dialogKata.setAttribute("aria-label", "単語を保存");
    dialogKata.innerHTML = `<div class="sw-kepala"><b>単語を保存</b><button type="button" class="sw-tutup" aria-label="閉じる">×</button></div>
      <p class="kecil">知らない単語をタップすると、読み方と意味つきで単語帳に入ります。</p>
      <div class="kt-teks"></div>
      <form class="kt-lain"><input type="text" id="kt-lain" maxlength="100" autocomplete="off" placeholder="ほかの単語を入力" aria-label="ほかの単語を入力"><button type="submit" class="tombol garis">追加</button></form>
      <div class="kt-hasil" role="status" aria-live="polite"></div>`;
    document.body.appendChild(dialogKata);
    dialogKata.querySelector(".sw-tutup").onclick = () => dialogKata.close();
    dialogKata.addEventListener("click", (e) => { if (e.target === dialogKata) dialogKata.close(); });
  }
  const d = dialogKata, kotak = d.querySelector(".kt-teks"), hasil = d.querySelector(".kt-hasil"), lain = d.querySelector("#kt-lain");
  await muatKamus();
  const dasar = (w) => cariKamus(w)?.kata || w;
  const warnai = () => kotak.querySelectorAll(".kt-tok").forEach((x) => x.setAttribute("aria-pressed", String(kataTersimpan.has(dasar(x.textContent)))));
  const baris = [s.pertanyaan, ...(s.pilihan_gambar && s.pilihan_gambar.length ? [] : s.pilihan || [])];
  kotak.innerHTML = baris.map((b) => `<p>${potongKata(String(b)).map((x) =>
    x.kata ? `<button type="button" class="kt-tok" aria-pressed="false">${esc2(x.t)}</button>` : esc2(x.t)).join("")}</p>`).join("");
  warnai();
  hasil.innerHTML = "";
  lain.value = "";

  const tambah = async (w, contoh = null) => {
    // kata kunci soal ini paling pas artinya, jadi didahulukan
    const lokal = daftarKata(s).find((k) => (k.k || k.kanji) === dasar(w));
    const k = lokal ? { kata: dasar(w), kana: lokal.b || lokal.kana, arti: lokal.a || lokal.arti } : await artiKata(w);
    const sudah = kataTersimpan.has(k.kata);
    try { if (!sudah) await simpanKata({ ...k, contoh }); }
    catch (err) { hasil.innerHTML = `<p class="kt-pesan salah">保存できませんでした：${esc2(err.message || err)}</p>`; return; }
    warnai();
    hasil.innerHTML = `<div><p><b class="bh-kanji">${esc2(k.kata)}</b> <span class="bh-kana">${esc2(k.kana)}</span></p>
      ${k.arti ? `<p lang="id">${esc2(k.arti)}</p>` : '<p class="kecil">意味が見つかりません。単語帳の「編集」で入力できます。</p>'}
      <p class="kt-pesan ok">${sudah ? "★ 単語帳に入っています" : "★ 単語帳に入れました"}</p></div>
      <button type="button" class="aksi">取り消す</button>`;
    hasil.querySelector("button").onclick = async () => {
      const { error } = await db.from("kata_saya").delete().eq("kata", k.kata); // RLS: hanya baris sendiri
      if (error) return (hasil.innerHTML = `<p class="kt-pesan salah">削除できませんでした：${esc2(error.message)}</p>`);
      kataTersimpan.delete(k.kata);
      warnai();
      hasil.innerHTML = `<p class="kecil">「${esc2(k.kata)}」を単語帳から外しました。</p>`;
    };
  };
  kotak.onclick = (e) => { const x = e.target.closest(".kt-tok"); if (x) tambah(x.textContent, x.parentElement.textContent); };
  d.querySelector(".kt-lain").onsubmit = (e) => {
    e.preventDefault();
    const w = lain.value.trim();
    if (w) { lain.value = ""; tambah(w); }
  };
  d.showModal();
}

// ubah bacaan / arti kata yang sudah tersimpan (dari halaman 単語帳)
let dialogUbah = null;
function ubahKata(isi, sesudah) {
  if (!dialogUbah) {
    dialogUbah = document.createElement("dialog");
    dialogUbah.className = "koreksi kt-ubah";
    dialogUbah.setAttribute("aria-label", "単語を編集");
    dialogUbah.innerHTML = `<form method="dialog" class="kr-form">
      <div class="sw-kepala"><b></b><button type="button" class="sw-tutup" aria-label="閉じる">×</button></div>
      <label for="kt-f-kana">読み方</label><input type="text" id="kt-f-kana" maxlength="200" autocomplete="off">
      <label for="kt-f-arti">意味（インドネシア語）</label><input type="text" id="kt-f-arti" maxlength="500" autocomplete="off" lang="id">
      <p class="kecil kt-pesan salah" role="status"></p>
      <div class="sw-aksi"><button type="button" class="tombol garis kt-batal">キャンセル</button><button type="submit" class="tombol">保存</button></div></form>`;
    document.body.appendChild(dialogUbah);
    dialogUbah.querySelector(".sw-tutup").onclick = dialogUbah.querySelector(".kt-batal").onclick = () => dialogUbah.close();
    dialogUbah.addEventListener("click", (e) => { if (e.target === dialogUbah) dialogUbah.close(); });
  }
  const d = dialogUbah, fB = d.querySelector("#kt-f-kana"), fA = d.querySelector("#kt-f-arti"), pesan = d.querySelector(".kt-pesan");
  d.querySelector("b").textContent = isi.kata;
  fB.value = isi.kana || ""; fA.value = isi.arti || ""; pesan.textContent = "";
  d.querySelector("form").onsubmit = async (e) => {
    e.preventDefault();
    const { error } = await db.from("kata_saya").update({ kana: fB.value.trim() || null, arti: fA.value.trim() || null }).eq("id", isi.id);
    if (error) return (pesan.textContent = "保存できませんでした：" + error.message);
    d.close();
    sesudah();
  };
  d.showModal();
}

/* ---------------- 単語帳: kartu dari kata yang disimpan ---------------- */
// semua kata tersimpan, terbaru dulu; null kalau gagal (pesan sudah ditampilkan)
async function ambilKataSaya() {
  const { data, error } = await db.from("kata_saya").select("*").order("dibuat", { ascending: false });
  if (error) { kabar("単語帳を読み込めませんでした（db/alasan-dan-kata.sql を実行してください）：" + error.message); return null; }
  // kata yang dulu tersimpan kosong diisi otomatis dari kamus
  for (const k of (data || []).filter((x) => !x.kana && !x.arti)) {
    const { kana, arti } = await artiKata(k.kata);
    if (!kana && !arti) continue;
    Object.assign(k, { kana, arti });
    db.from("kata_saya").update({ kana, arti }).eq("id", k.id).then(() => {});
  }
  return data || [];
}

/* ---------------- soal 4 pilihan dari kata tersimpan (単語練習) ---------------- */
// pengecoh = kata lain (tersimpan + kosakata program); null kalau pengecohnya kurang dari 3
function soalDariKata(k, lain, [, ke]) {
  const benar = SISI[ke].isi(k), pakai = new Set([benar]), pengecoh = [];
  for (const x of acakArr(lain)) {
    const isi = SISI[ke].isi(x);
    // jangan sampai pengecoh juga benar: bacaan, tulisan, atau arti yang sama
    if (!isi || pakai.has(isi) || x.kata === k.kata || x.kana === k.kana || x.arti === k.arti) continue;
    pakai.add(isi);
    pengecoh.push(x);
    if (pengecoh.length === 3) break;
  }
  if (pengecoh.length < 3) return null;
  const pilihan = acakArr([k, ...pengecoh]);
  return {
    pilihan: pilihan.map(SISI[ke].isi), jawaban: pilihan.indexOf(k),
    alasan: Object.fromEntries(pengecoh.map((x) => [SISI[ke].isi(x), `Itu ${x.kata}（${x.kana}）, artinya ${x.arti}.`])),
  };
}

/* ---------------- 単語練習: 4択 atau kartu, 6 arah (?arah=kana-kanji&cara=pilihan|kartu) ---------------- */
const SISI = {
  kana: { nama: "ひらがな", isi: (k) => k.kana },
  kanji: { nama: "漢字", isi: (k) => k.kata },
  arti: { nama: "意味", isi: (k) => k.arti },
};
const ARAH = [["kana", "kanji"], ["kana", "arti"], ["kanji", "kana"], ["kanji", "arti"], ["arti", "kana"], ["arti", "kanji"]];

async function halamanKataLatihan() {
  if (!(await pastikanMasuk())) return;
  const semua = await ambilKataSaya();
  if (!semua) return;
  if (!semua.length) { el("kl-kosong").hidden = false; return; }

  const params = new URLSearchParams(location.search);
  let saring = params.get("saring") === "semua" || semua.every((k) => k.hafal) ? "semua" : "belum";
  let cara = params.get("cara") === "kartu" ? "kartu" : "pilihan";
  // dilewati: sisi yang kosong, atau dua sisi yang sama persis (kata katakana di 漢字 ⇄ ひらがな)
  const cocok = (dari, ke) => semua.filter((k) => (saring === "semua" || !k.hafal)
    && SISI[dari].isi(k) && SISI[ke].isi(k) && SISI[dari].isi(k) !== SISI[ke].isi(k));

  // ?arah=semua: tiap kata di semua arah yang bisa, jadi satu latihan
  const soalSemua = () => ARAH.flatMap((a) => cocok(...a).map((k) => ({ k, arah: a })));
  const campur = params.get("arah") === "semua";
  const pilihan = ARAH.find((a) => a.join("-") === params.get("arah"));
  if (!pilihan && !campur) {
    el("kl-menu").hidden = false;
    const gambarMenu = () => {
      document.querySelectorAll("[data-cara]").forEach((b) => {
        b.classList.toggle("utama", b.dataset.cara === cara);
        b.setAttribute("aria-pressed", String(b.dataset.cara === cara));
        b.onclick = () => { cara = b.dataset.cara; gambarMenu(); };
      });
      document.querySelectorAll("[data-saring]").forEach((b) => {
        const n = b.dataset.saring === "semua" ? semua.length : semua.filter((k) => !k.hafal).length;
        b.textContent = `${b.dataset.saring === "semua" ? "すべて" : "まだ覚えていない"}（${n}）`;
        b.disabled = !n;
        b.classList.toggle("utama", b.dataset.saring === saring);
        b.setAttribute("aria-pressed", String(b.dataset.saring === saring));
        b.onclick = () => { saring = b.dataset.saring; gambarMenu(); };
      });
      const total = soalSemua().length;
      el("kl-arah").innerHTML = (total ? `<a class="kartu-utama kl-semua" href="kata-latihan.html?arah=semua&saring=${saring}&cara=${cara}">
        <span class="kiri"><span class="nama">すべてまとめて練習</span><span class="ket">6つの向きをランダムに出題、全${total}問</span></span><span class="panah">→</span></a>` : "")
        + Object.keys(SISI).map((dari) => `<p class="judul-bagian">${SISI[dari].nama}を見て答える</p>
        <div class="grid-alat">${ARAH.filter((a) => a[0] === dari).map(([, ke]) => {
          const n = cocok(dari, ke).length, isi = `<span class="nama">${SISI[dari].nama} → ${SISI[ke].nama}</span><span class="ket">${n ? n + "語" : "単語がありません"}</span>`;
          return n ? `<a class="alat" href="kata-latihan.html?arah=${dari}-${ke}&saring=${saring}&cara=${cara}">${isi}</a>` : `<span class="alat kl-mati">${isi}</span>`;
        }).join("")}</div>`).join("");
    };
    gambarMenu();
    return;
  }

  const RONDE = 30; // latihan panjang dibagi per 30 soal
  const lang = (sisi) => (sisi === "arti" ? "id" : "ja");
  let antre = [], sisa = [], jumlah = 0, salah = new Map(), terbuka = false, soal = null;
  const empat = cara === "pilihan";
  const pengecoh = empat ? [...semua, ...(await semuaKata()).map((k) => ({ kata: k.kanji, kana: k.kana, arti: k.arti }))] : [];
  el("kl-nilai").hidden = empat;
  el("kl-opsi").hidden = !empat;
  el("kl-kartu").disabled = empat;
  if (empat) { el("kl-opsi").after(el("kl-jawab")); el("kl-jawab").classList.add("panel"); } // di bawah pilihan, supaya pilihannya tidak bergeser
  el("kl-petunjuk").textContent = empat ? "答えを選んでください" : "タップして答えを見る";
  el("kl-tombol").textContent = empat ? "キーボード：1～4で答え、→で次へ" : "キーボード：スペースで答え、←で「まだ」、→で「わかった」";

  // daftar = [{ k: kata, arah: [dari, ke] }]
  const mulai = (daftar) => { sisa = acakArr(daftar); ronde(); };
  const ronde = () => {
    antre = sisa.splice(0, RONDE); jumlah = antre.length; salah = new Map();
    el("kl-hasil").hidden = true;
    el("kl-main").hidden = false;
    gambar();
  };
  const buka = (ya) => {
    terbuka = ya;
    el("kl-jawab").hidden = !ya;
    el("kl-petunjuk").hidden = ya && !empat;
    el("kl-belum").disabled = el("kl-tahu").disabled = !ya; // lihat jawabannya dulu
    el("kl-lanjut").hidden = !(empat && ya);
  };
  // pilihan ganda: jawab -> tandai benar/salah, buka jawabannya, lalu 次へ
  const pilih = (j) => {
    if (terbuka || !soal || j >= soal.pilihan.length) return;
    soal.tepat = j === soal.jawaban;
    el("kl-opsi").querySelectorAll(".pilihan").forEach((b, n) => {
      b.disabled = true;
      if (n === soal.jawaban) b.classList.add("benar"); else if (n === j) b.classList.add("salah");
    });
    tandaOpsi(el("kl-opsi"), soal.jawaban, j);
    buka(true);
    el("kl-jawab").insertAdjacentHTML("afterbegin", soal.tepat ? '<span class="status-jawab ok">✓ 正解</span>'
      : `<span class="status-jawab no">✗ 不正解</span><span class="kl-alasan" lang="id">${esc2(soal.alasan[soal.pilihan[j]] || "")}</span>`);
    el("kl-lanjut").focus({ preventScroll: true });
  };
  const gambar = () => {
    if (!antre.length) return selesai();
    const { k, arah: [dari, ke] } = antre[0];
    el("kl-label").textContent = (campur ? "すべて：" : "") + `${SISI[dari].nama} → ${SISI[ke].nama}`;
    el("kl-hitung").textContent = `残り${antre.length}問`;
    el("kl-baris").style.width = `${Math.round(((jumlah - antre.length) / jumlah) * 100)}%`;
    el("kl-jenis").textContent = SISI[dari].nama;
    el("kl-depan").textContent = SISI[dari].isi(k);
    el("kl-depan").lang = lang(dari);
    el("kl-depan").classList.toggle("panjang", SISI[dari].isi(k).length > 8);
    // jawaban arah ini paling besar, sisi ketiga dan contoh kalimat di bawahnya
    const lain = Object.keys(SISI).find((x) => x !== dari && x !== ke), isiLain = SISI[lain].isi(k);
    el("kl-jawab").innerHTML = `<span class="kl-jenis">${SISI[ke].nama}</span>
      <span class="kl-utama${SISI[ke].isi(k).length > 8 ? " panjang" : ""}" lang="${lang(ke)}">${esc2(SISI[ke].isi(k))}</span>
      ${isiLain && isiLain !== SISI[ke].isi(k) && isiLain !== SISI[dari].isi(k) ? `<span class="kl-lain" lang="${lang(lain)}">${esc2(isiLain)}</span>` : ""}
      ${k.contoh ? `<span class="kt-contoh">${esc2(k.contoh)}</span>` : ""}`;
    buka(false);
    if (empat) {
      soal = soalDariKata(k, pengecoh, [dari, ke]);
      if (!soal) { antre.shift(); jumlah--; return gambar(); } // pengecohnya kurang dari 3
      el("kl-opsi").lang = lang(ke);
      el("kl-opsi").innerHTML = soal.pilihan.map((p) => `<button type="button" class="pilihan">${esc2(p)}</button>`).join("");
      el("kl-opsi").querySelectorAll(".pilihan").forEach((b, j) => (b.onclick = () => pilih(j)));
    }
  };
  const nilai = (tahu) => {
    if (!terbuka || !antre.length) return;
    const x = antre.shift();
    if (!tahu) { salah.set(`${x.k.id}:${x.arah}`, x); antre.push(x); } // muncul lagi sampai bisa
    gambar();
  };
  const selesai = () => {
    el("kl-main").hidden = true;
    el("kl-hasil").hidden = false;
    el("kl-skor").textContent = `${jumlah - salah.size}/${jumlah}`;
    el("kl-salah").innerHTML = salah.size ? `<p class="judul-bagian">まちがえた単語</p>` + [...new Set([...salah.values()].map((x) => x.k))].map((k) =>
      `<div class="ss-item"><div class="ss-isi"><p class="ss-tanya">${esc2(k.kata)} <span class="bh-kana">${esc2(k.kana || "")}</span></p><p class="kecil" lang="id">${esc2(k.arti || "")}</p></div></div>`).join("") : "";
    el("kl-ulang-salah").hidden = !salah.size;
    el("kl-ulang-salah").textContent = `まちがえた問題だけ練習（${salah.size}問）`;
    el("kl-ulang").textContent = sisa.length ? `次の${Math.min(RONDE, sisa.length)}問へ →` : "もう一度";
    window.scrollTo(0, 0);
  };
  const semuaSoal = () => (campur ? soalSemua() : cocok(...pilihan).map((k) => ({ k, arah: pilihan })));

  el("kl-kartu").onclick = () => { if (!empat) buka(!terbuka); };
  el("kl-lanjut").onclick = () => nilai(soal.tepat);
  el("kl-tahu").onclick = () => nilai(true);
  el("kl-belum").onclick = () => nilai(false);
  el("kl-ulang").onclick = () => (sisa.length ? ronde() : mulai(semuaSoal()));
  el("kl-ulang-salah").onclick = () => { // yang belum sempat keluar tetap menunggu di belakang
    const nanti = sisa;
    sisa = acakArr([...salah.values()]);
    ronde();
    sisa = [...sisa, ...nanti];
  };
  document.addEventListener("keydown", (e) => {
    if (el("kl-main").hidden || document.querySelector("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (empat) {
      if (/^[1-4]$/.test(e.key)) pilih(Number(e.key) - 1);
      else if (e.key === "ArrowRight" && terbuka) nilai(soal.tepat);
      return;
    }
    if (e.key === "ArrowRight") nilai(true);
    else if (e.key === "ArrowLeft") nilai(false);
    else if (e.key === " " && !e.target.closest("button, a")) { e.preventDefault(); buka(!terbuka); }
  });
  if (!semuaSoal().length) return location.replace("kata-latihan.html");
  mulai(semuaSoal());
}

async function halamanKata() {
  if (!(await pastikanMasuk())) return;
  let semua = [], antre = [], saring = "belum";
  const kartu = el("kt-kartu");

  const gambarKartu = () => {
    const k = antre[0];
    el("kt-main").hidden = !k;
    el("kt-habis").hidden = !!k;
    if (!k) {
      const belum = semua.filter((x) => !x.hafal).length;
      el("kt-habis-teks").textContent = belum || saring === "semua" ? "カードをすべて見ました。" : "すべての単語を覚えました。";
      return;
    }
    kartu.classList.remove("terbuka");
    el("kt-kanji").textContent = k.kata;
    el("kt-kana").textContent = k.kana || "";
    el("kt-arti").textContent = k.arti || "（意味は未入力）";
    el("kt-contoh").textContent = k.contoh || "";
    el("kt-hitung").textContent = `残り${antre.length}枚`;
  };
  const isiAntre = () => { antre = acakArr(semua.filter((k) => saring === "semua" || !k.hafal)); gambarKartu(); };
  const gambarDaftar = () => {
    const ada = semua.length > 0;
    el("kt-latihan").hidden = el("kt-bagian-daftar").hidden = !ada;
    el("kt-kosong").hidden = ada;
    document.querySelectorAll("[data-saring]").forEach((b) => {
      const n = b.dataset.saring === "semua" ? semua.length : semua.filter((k) => !k.hafal).length;
      b.textContent = `${b.dataset.saring === "semua" ? "すべて" : "まだ覚えていない"}（${n}）`;
      b.classList.toggle("utama", b.dataset.saring === saring);
      b.setAttribute("aria-pressed", String(b.dataset.saring === saring));
    });
    el("kt-daftar").innerHTML = semua.map((k) => `<div class="ss-item"><div class="ss-isi">
        <p class="ss-tanya">${esc2(k.kata)}${k.kana ? ` <span class="bh-kana">${esc2(k.kana)}</span>` : ""}${k.hafal ? ' <span class="chip ok">覚えた</span>' : ""}</p>
        <p class="kecil" lang="id">${esc2(k.arti || "")}</p></div>
        <button type="button" class="aksi ghost" data-ubah="${k.id}">編集</button>
        <button type="button" class="aksi ghost" data-hapus="${k.id}">削除</button></div>`).join("");
  };
  const muat = async () => {
    const isi = await ambilKataSaya();
    if (!isi) return;
    semua = isi;
    gambarDaftar();
    isiAntre();
  };
  const nilai = async (hafal) => {
    const k = antre.shift();
    if (!hafal) antre.push(k); // belum hafal: muncul lagi di akhir
    if (k.hafal !== hafal) {
      k.hafal = hafal;
      gambarDaftar();
      const { error } = await db.from("kata_saya").update({ hafal }).eq("id", k.id);
      if (error) kabar("保存できませんでした：" + error.message);
    }
    gambarKartu();
  };
  kartu.onclick = () => kartu.classList.toggle("terbuka");
  el("kt-hafal").onclick = () => nilai(true);
  el("kt-belum").onclick = () => nilai(false);
  el("kt-ulang").onclick = () => { if (!semua.some((k) => !k.hafal)) saring = "semua"; gambarDaftar(); isiAntre(); };
  document.querySelectorAll("[data-saring]").forEach((b) => (b.onclick = () => { saring = b.dataset.saring; gambarDaftar(); isiAntre(); }));
  el("kt-daftar").onclick = async (e) => {
    const ubah = e.target.closest("[data-ubah]")?.dataset.ubah, hapus = e.target.closest("[data-hapus]")?.dataset.hapus;
    if (ubah) return ubahKata(semua.find((k) => String(k.id) === ubah), muat);
    if (!hapus || !confirm("この単語を削除しますか？")) return;
    const { error } = await db.from("kata_saya").delete().eq("id", hapus);
    if (error) return kabar("削除できませんでした：" + error.message);
    muat();
  };
  muat();
}

/* ---------------- flashcard kosakata ---------------- */
async function halamanKartu() {
  if (!(await pastikanMasuk())) return;
  const hanyaPicto = new URLSearchParams(location.search).get("level") === "picto";
  // semuaKata() ambil per 1000 baris, jadi tidak kena batas Supabase
  const semua = await semuaKata(hanyaPicto);
  if (!semua.length) return kabar("単語を読み込めませんでした。");
  let daftar = hanyaPicto ? semua.filter((k) => k.level === "picto") : semua.slice();
  let i = 0;

  const lvUrl = new URLSearchParams(location.search).get("level") || "semua";
  if (lvUrl === "picto") document.body.classList.add("mode-picto");
  el("hitung").textContent = `${daftar.length}枚`;
  function gambar() {
    const k = daftar[i];
    if (!k) return;
    el("kartu").classList.remove("terbuka");
    el("depan-grup").textContent = jp(k.grup);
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
  if (s.pilihan_gambar && s.pilihan_gambar.length) return `${j + 1}番目の図`;
  return `${String.fromCharCode(65 + j)}. ${(s.pilihan || [])[j] ?? ""}`;
}

// satu baris hasil: soal lengkap, ✓/✗, dan untuk yang salah: jawabanmu vs jawaban benar
function barisHasil(r) {
  const detik = r.ms != null ? `<span class="waktu">${(r.ms / 1000).toFixed(1)}秒</span>` : "";
  const koreksi = r.benar ? "" : `<small class="koreksi-salah">あなたの答え：<b>${esc2(r.jawab || "未解答")}</b></small>
      <small class="koreksi-benar">正解：<b>${esc2(r.kunci)}</b></small>${r.alasan ? `
      <small class="koreksi-alasan" lang="id">${esc2(r.alasan)}</small>` : ""}`;
  return `<div class="baris-rincian detail${r.benar ? "" : " lewat"}">
    <span class="no">${r.no}</span>
    <span class="kata-penuh">${esc2(r.tanya)}${koreksi}</span>${detik}
    <span class="tanda">${r.benar ? "✓" : "✗"}</span></div>`;
}

function hurufOpsi(s, j) {
  if (s.pilihan_gambar && s.pilihan_gambar.length) return `${j + 1}番目の図`;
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

function daftarKata(s) {
  if (Array.isArray(s?.kata)) return s.kata;
  try { const v = JSON.parse(s?.kata || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}

function panelBahas(s) {
  const kata = daftarKata(s);
  const blokKata = kata.length
    ? `<p class="bh-lbl">キーワード</p>
       <ul class="bh-kata">${kata.map((k) =>
        `<li><b class="bh-kanji">${esc2(k.k || k.kanji || "")}</b>
         <span class="bh-kana">${esc2(k.b || k.kana || "")}</span>
         <span class="bh-arti" lang="id">${esc2(k.a || k.arti || "")}</span>
         ${tombolSimpanKata(k.k || k.kanji || "", k.b || k.kana || "", k.a || k.arti || "", s.pertanyaan)}</li>`).join("")}</ul>`
    : "";
  const idSoal = s.pertanyaan_id
    ? `<p class="bh-id" lang="id">${esc2(s.pertanyaan_id)}</p>` : "";
  const idJelas = s.penjelasan_id
    ? `<p class="bh-id" lang="id">${esc2(s.penjelasan_id)}</p>` : "";
  const jpJelas = s.penjelasan
    ? `<p class="bh-jp">${esc2(s.penjelasan)}</p>` : "";
  return `<div class="bahas">
    <p class="bh-lbl">問題</p>
    <p class="bh-jp">${esc2(s.pertanyaan)}</p>
    ${idSoal}
    ${blokKata}
    ${jpJelas || idJelas ? `<p class="bh-lbl">解説</p>` : ""}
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
    ? ` ・ <a class="tautan-pdf" href="aset/pdf/${berkasPdf(s)}#page=${s.halaman}" target="_blank" rel="noopener">${s.halaman}ページ ↗</a>`
    : "";
  return `<div class="sumber" hidden>
    <p class="kutipan">${s.kalimat ? "「" + s.kalimat + "」" : ""}</p>
    <p class="kecil asal">📖 ${jp(s.bab)}${halaman}${s.sumber_pdf ? " ・ " + s.sumber_pdf + " PDF" : ""}</p>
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
  if (error) return kabar("成績を読み込めませんでした：" + error.message);

  if (!data.length) {
    el("n-kuis").textContent = "0";
    el("n-rata").textContent = "–";
    el("n-terakhir").textContent = "–";
    el("riwayat").innerHTML = '<p class="kecil">まだクイズの記録がありません。</p>';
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
    .select("id,soal_id,soal(*)")
    .order("dibuat", { ascending: false })
    .limit(50);
  if (error) return kabar("復習問題を読み込めませんでした：" + error.message);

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
    tombolKuis.textContent = `間違えた問題を解き直す（${Math.min(unik.length, 20)}問）`;
  }

  el("daftar").innerHTML = unik
    .map(
      (r) => `<div class="kartu-review">
        <p class="tanya">${r.soal.pertanyaan}</p>
        ${r.soal.pertanyaan_id ? `<p class="bh-id" lang="id">${esc2(r.soal.pertanyaan_id)}</p>` : ""}
        <p class="jawab">正解：<b>${r.soal.pilihan[r.soal.jawaban]}</b></p>
        ${r.soal.penjelasan ? `<p class="jelas">${r.soal.penjelasan}</p>` : ""}
        ${r.soal.penjelasan_id ? `<p class="bh-id" lang="id">${esc2(r.soal.penjelasan_id)}</p>` : ""}
        ${panelSumber(r.soal).replace('class="sumber" hidden','class="sumber"')}
        <button class="tombol garis" data-hapus="${r.id}" style="margin-top:10px;min-height:36px;padding:6px 12px;font-size:13px">理解した</button>
        <button class="tombol garis" data-kata-dari="${r.id}" style="margin-top:10px;min-height:36px;padding:6px 12px;font-size:13px">＋ 単語を保存</button>
      </div>`
    )
    .join("");

  el("daftar").querySelectorAll("[data-kata-dari]").forEach((b) => {
    b.onclick = () => bukaSimpanKata(unik.find((r) => String(r.id) === b.dataset.kataDari).soal);
  });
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
const namaHari = (n) => (n > HARI_DASAR ? `1月 ${n - HARI_DASAR}日目` : `${n}日目`);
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
  // tiap kartu: 朝 (3 sesi) / 昼 / 夜, supaya kelihatan sudah belajar sampai mana
  const WAKTU = [["朝", ["pagi1", "pagi2", "pagi3"]], ["昼", ["siang"]], ["夜", ["malam"]]];
  const selesaiDi = (n, sesi) => sesi.filter((x) => prog[`${n}-${x}`]).length;
  const semuaSesi = WAKTU.flatMap(([, x]) => x);
  const berikut = nomorHari.find((n) => selesaiDi(n, semuaSesi) < semuaSesi.length);
  const kartuHari = (n) => {
    const jml = selesaiDi(n, semuaSesi), tuntas = jml === semuaSesi.length;
    const bagian = WAKTU.map(([nama, x]) => {
      const k = selesaiDi(n, x);
      return { nama, kelas: k === x.length ? "penuh" : k ? "sebagian" : "", ket: k === x.length ? "完了" : k ? `${k}/${x.length}` : "まだ" };
    });
    return `<a class="kartu-hari${tuntas ? " selesai" : jml ? " jalan" : ""}${n === berikut ? " berikut" : ""}" href="hari.html?n=${n}"
      aria-label="${namaHari(n)}、${tuntas ? "すべて完了" : bagian.map((b) => b.nama + b.ket).join("、")}">
      <span class="tanda">${tuntas ? "✓ " : ""}${n}</span>
      <span class="ket">${namaHari(n)}</span>
      <span class="jml">${kataHari(semua, n, b1).length}語</span>
      <span class="kh-waktu" aria-hidden="true">${bagian.map((b) => `<i class="${b.kelas}">${b.nama}</i>`).join("")}</span>
    </a>`;
  };
  const tuntas = nomorHari.filter((n) => selesaiDi(n, semuaSesi) === semuaSesi.length).length;
  const kini = berikut && WAKTU.filter(([, x]) => selesaiDi(berikut, x) === x.length).map(([nama]) => nama).pop();
  el("ringkas-hari").innerHTML = `<b>${tuntas}日</b> 完了` + (berikut
    ? `　次は <a href="hari.html?n=${berikut}">${namaHari(berikut)}</a>${kini ? `（${kini}まで完了）` : ""}` : "　すべて終わりました");
  el("daftar-hari").innerHTML =
    `<p class="judul-bagian" style="grid-column:1/-1;margin:0">12月（1～${total}日目）</p>` +
    nomorHari.filter((n) => n <= HARI_DASAR).map(kartuHari).join("") +
    (hariBulan1
      ? `<p class="judul-bagian" style="grid-column:1/-1;margin:14px 0 0">1月（続きの${hariBulan1}日間）</p>` +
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

  el("label-hari").textContent = n > HARI_DASAR ? `1月 ${n - HARI_DASAR} / ${hariMaks(await kataBulan1()) - HARI_DASAR}日目` : `12月 ${n} / 30日目`;
  el("judul-hari").textContent = namaHari(n);
  el("info-hari").textContent = `${kata.length}語・${[...new Set(kata.map((k) => k.grup))].length}分野`;

  const materiSelesai = true;

  const setBaris = (kunci, tombol, chip, kartu, ket) => {
    const status = prog[`${n}-${kunci}`];
    const selesai = !!status;
    if (selesai) {
      kartu.classList.add("selesai");
      chip.className = "chip ok";
      chip.textContent = `✓ ${status.skor}/${status.total}`;
      tombol.textContent = "もう一度";
      tombol.className = "aksi ghost";
      tombol.href = `latihan.html?n=${n}&sesi=${kunci}`;
      if (ket && status.waktu_ms) ket.textContent = `${status.total}問・合計${(status.waktu_ms / 1000).toFixed(1)}秒`;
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
      chip.textContent = "次はここ";
      tombol.textContent = "開始";
      tombol.className = "aksi utama";
      terbuka = false;                    // hanya satu yang "berikutnya"
    } else {
      kartu.classList.add("mati");
      chip.className = "chip kunci";
      chip.textContent = "🔒";
      tombol.className = "aksi kosong";
      tombol.removeAttribute("href");
      tombol.textContent = "";
      ket.textContent = `先に「朝 ${Math.max(1, sub - 1)}」を終えてください`;
    }
  });

  const chipPagi = el("chip-pagi");
  chipPagi.className = "chip " + (selesaiPagi === 3 ? "ok" : "aktif");
  chipPagi.textContent = selesaiPagi === 3 ? "✓ 3/3" : `${selesaiPagi}/3 完了`;

  // siang -> malam
  let bisaSiang = selesaiPagi === 3;
  const pasang = (kunci, nomor, bisa, ketBuka, ketKunci) => {
    const tombol = el(`tombol-${kunci}`), chip = el(`chip-${kunci}`);
    const kartu = el(`sesi-${kunci}`), ket = el(`ket-${kunci}`);
    tombol.href = `latihan.html?n=${n}&sesi=${kunci}`;
    if (setBaris(kunci, tombol, chip, kartu, ket)) return true;
    if (bisa) {
      chip.className = "chip aktif";
      chip.textContent = "次はここ";
      tombol.textContent = "開始";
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

  const siangSelesai = pasang("siang", 4, bisaSiang, "15問", "先に「朝 1～3」を終えてください");
  if (!siangSelesai) bisaSiang = false;
  pasang("malam", 5, !!prog[`${n}-siang`] || siangSelesai, "40問（今日30問＋前日の復習10問）", "先に「昼の学習」を終えてください");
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
  el("judul-sesi").textContent = "教材チェック";
  el("info-sesi").textContent = "カードをめくって、覚えたら「覚えた」を押してください。";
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
  const NAMA_SESI = { pagi1: "朝 1", pagi2: "朝 2", pagi3: "朝 3",
                      siang: "昼の学習", malam: "夜の学習" };
  const judul = NAMA_SESI[jenis] || "学習";
  el("judul-sesi").textContent = judul;
  el("info-sesi").textContent = jenis === "malam"
    ? "40問（今日30問＋前日の復習10問）"
    : "1号・2号の問題からランダムに15問";
  el("kuis").hidden = false;

  // bank soal: 1号 dan 2号 digabung jadi satu (level kosakata hari ini tidak lagi menentukan soalnya).
  // Hari piktogram tetap memakai bank piktogram sendiri.
  const lv = kata.length ? kata[0].level : "2号";
  let q = db.from("soal").select("*");
  if (lv === "picto") q = q.eq("sumber_pdf", "picto");
  else q = q.in("kategori", ["宿泊分野", "宿泊分野（1号）"]);
  const { data: bank, error } = await q.order("urutan");
  if (error) { el("kabar") && kabar("問題を読み込めませんでした： " + error.message); return; }
  if (!bank.length) { el("kabar") && kabar("このレベルの問題はまだありません。"); return; }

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
  // tombol di layar hasil: sesi berikutnya, atau hari berikutnya setelah sesi malam
  const URUT = Object.keys(NAMA_SESI), ke = URUT.indexOf(jenis) + 1;
  const berikut = ke < URUT.length ? { hari: n, sesi: URUT[ke] }
    : n < hariMaks(await kataBulan1()) ? { hari: n + 1, sesi: URUT[0] } : null;
  el("k-berikut").hidden = !berikut;
  if (berikut) {
    el("k-berikut").href = `latihan.html?n=${berikut.hari}&sesi=${berikut.sesi}`;
    el("k-berikut").textContent = `${berikut.hari !== n ? namaHari(berikut.hari) + " " : ""}${NAMA_SESI[berikut.sesi]}へ →`;
  }

  await jalankanSoal({
    data: daftar,
    saatJawab: async (s, tepat) => {
      if (!ses) return;
      if (!tepat) await db.from("salah").insert({ user_id: ses.user.id, soal_id: s.id });
      if (s.id) await db.from("riwayat").upsert(
        { user_id: ses.user.id, hari: n, sesi: jenis, soal_id: s.id, benar: tepat },
        { onConflict: "user_id,hari,sesi,soal_id" });
    },
    selesai: async ({ rincian, benar, totalMs }) => {
      el("kuis").hidden = true;
      el("k-hasil").hidden = false;
      el("k-skor").textContent = `${benar}/${daftar.length}`;
      el("k-ringkas").innerHTML = ringkasHasil(benar, daftar.length, totalMs);
      el("k-rincian").innerHTML = rincian.map(barisHasil).join("");
      await db.from("progres").upsert(
        { user_id: ses.user.id, hari: n, sesi: jenis, skor: benar, total: daftar.length,
          jumlah_soal: daftar.length, waktu_ms: Math.round(totalMs) },
        { onConflict: "user_id,hari,sesi" });
    },
  });
}


/* ---------------- tab ピクトグラム ---------------- */
async function halamanPicto() {
  if (!(await pastikanMasuk())) return;
  const { data, error } = await db
    .from("materi").select("id,kategori,judul,ringkas")
    .eq("kategori", "ピクトグラム").order("urutan");
  if (error) return kabar("教材を読み込めませんでした：" + error.message);

  el("daftar").innerHTML = data
    .map((m) => `<a class="baris-materi" href="materi.html?id=${m.id}">
      <span class="teks">
        <span class="atas-baris"><span class="label-kategori kecil-chip">ピクトグラム</span><span class="judul">${jp(m.judul)}</span></span>
        <span class="isi">${RINGKAS_JP[m.judul] || m.ringkas || ""}</span>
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
  if (error) return kabar("問題を読み込めませんでした： " + error.message);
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
  if (!soal.length) return kabar("問題がまだ登録されていません。");

  // tampilkan komposisi
  const kon = el("komposisi");
  if (kon) {
    const hitung = {};
    soal.forEach((s) => {
      const k = kunciBab(s.bab);
      hitung[k] = (hitung[k] || 0) + 1;
    });
    kon.innerHTML =
      `<li><span>学科（${teori.length}問）</span><b>選択式</b></li>` +
      Object.entries(hitung)
        .sort((a, b) => b[1] - a[1])
        .map(([k, n]) => `<li><span>${jp(k)}</span><b>${n}</b></li>`).join("") +
      `<li><span>実技（${kasus.length}問）</span><b>事例問題</b></li>`;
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
      b.setAttribute("aria-label", `問題${n + 1}、${dijawab ? "解答済み" : "未解答"}${bendera ? "、後で見直す" : ""}`);
      if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
    });
    el("t-mark").setAttribute("aria-pressed", String(tanda.has(i)));
  };

  const bukaBagian = (n) => {
    bg = n;
    const { nama, awal, akhir } = bagian[n];
    i = awal;
    el("t-bab").textContent = `セクション：${n + 1}（${nama}）`;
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
    el("t-nomor").textContent = `ページ：${i - awal + 1} / ${akhir - awal}`;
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
        <span class="pm-teks">${pakaiGambar ? `<img src="${p}" alt="図 ${HURUF[j] || j + 1}" class="pm-gbr">` : p}</span>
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
    if (el("pm-kalk")) el("pm-kalk").hidden = true;
    el("pm-bantu").hidden = true;
    soal.forEach((s, k) => {
      const tepat = jawaban[k] === s.jawaban;
      if (tepat) benar++; else salah++;
      catatan.push({ no: k + 1, tanya: s.pertanyaan, bab: s.bab, benar: tepat,
        jawab: jawaban[k] == null ? "" : teksOpsi(s, jawaban[k]), kunci: teksOpsi(s, s.jawaban), alasan: tepat ? "" : alasanSalah(s, jawaban[k]) });
    });
    el("layar-ujian").hidden = true;
    el("layar-feedback").hidden = false;
    const benarTeori = soal.slice(0, batasKasus).filter((s, k) => jawaban[k] === s.jawaban).length;
    const benarKasus = soal.slice(batasKasus).filter((s, k) => jawaban[k + batasKasus] === s.jawaban).length;
    const pctTeori = batasKasus ? Math.round((benarTeori / batasKasus) * 100) : 0;
    const pctKasus = kasus.length ? Math.round((benarKasus / kasus.length) * 100) : 0;
    const lulus = pctTeori >= TRY_LULUS * 100 && pctKasus >= TRY_LULUS * 100;
    const skor = Math.round((benar / soal.length) * 100);
    el("f-pesan").textContent = (habis ? "時間切れです。" : "試験が終了しました。") +
      (lulus ? "おめでとうございます。合格です。" : "不合格です。");
    el("f-grade").textContent = lulus ? "合格" : "不合格";
    el("f-keluar").focus();
    el("h-judul").textContent = (habis ? "時間切れ　" : "") + (lulus ? "合格" : "不合格");
    el("h-benar").textContent = benar;
    el("h-salah").textContent = salah;
    el("h-skor").textContent = skor;
    const ket = el("h-waktu");
    if (ket) {
      ket.innerHTML = `学科 <b>${pctTeori}%</b> (${benarTeori}/${batasKasus})　` +
        `実技 <b>${pctKasus}%</b> (${benarKasus}/${kasus.length})　合格ラインは各90％` +
        `<br>所要時間 ${Math.floor((TRY_MENIT * 60 - sisaDetik) / 60)}分`;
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
      "「セクション終了」を選択すると、このセクションには戻れません。このセクションを終了しますか？",
      `未解答：${belum}問　後で見直す：${bendera}問`,
      "✔ はい、このセクションを終了します", "✕ いいえ、このセクションに戻ります",
      () => tanyaModal(
        "「セクション終了」を選択すると、解答が送信され、このセクションには戻れなくなります。",
        "",
        "✔ セクション終了", "✕ キャンセル",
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

  el("t-kalk").onclick = bukaKalkulator;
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
  kotak.innerHTML = `<p class="jp">${jp}</p><p class="kana">${kana}</p><p class="arti" lang="id">${arti}</p>`;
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
if (halaman === "kata") halamanKata();
if (halaman === "kata-latihan") halamanKataLatihan();
