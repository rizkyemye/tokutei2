# tokutei2 - catatan project

Supabase project: TG2 (org Emye Org)
- URL: https://nphwcopynomufmcguyer.supabase.co
- Publishable key ada di aset/konfig.js (aman, publik). JANGAN pakai service_role / sb_secret.
- SQL setup lengkap: db/jalankan-sekali.sql (idempoten, aman diulang).
- Kalender waktu belajar (beranda): tabel `waktu_belajar` + fungsi `tambah_waktu` di db/waktu-belajar.sql (idempoten).
- Perubahan halaman wajib naikkan cache-bust `?v=` di semua .html.
- Flashcard kosakata umum dan sesi "チェック materi" sudah dihapus (2026-11-07). 単語帳 (`kata.html`) beda: hanya kata yang disimpan sendiri.
- Tema: "Matcha" (teal + kuning, M PLUS Rounded 1c), token warna di `:root` aset/desain.css.
- Layar ujian try out (`.pm*`) punya gaya sendiri: meniru sistem Prometric asli (nomor soal di kiri, bendera, Finish Section 2x konfirmasi, Test Feedback). Jangan ikut diwarnai tema.
- Teks tampilan (UI) bahasa Jepang (です・ます). Yang tetap Indonesia: arti kosakata, terjemahan soal/pembahasan, isi materi, arti motivasi (beri `lang="id"`). Judul dari database lewat `jp()` / `RINGKAS_JP` di aset/app.js, nilai di database jangan diubah.
- Kuis dan latihan harian memakai satu mesin soal: `jalankanSoal()` di aset/app.js.
- `aset/kamus.json`: bacaan + arti Indonesia semua kata di soal (dipakai 単語帳). Kalau menambah soal, tambahkan juga kata barunya: `kata` = bentuk dasar, `bentuk` = bentuk lain → bentuk dasar.
- Kata tersimpan TIDAK dimunculkan di soal harian (permintaan 2026-12-31); latihannya khusus di 単語練習 (`kata-latihan.html`: 4択 / kartu, 6 arah).
