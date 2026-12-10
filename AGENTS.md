# tokutei2 - catatan project

Supabase project: TG2 (org Emye Org)
- URL: https://nphwcopynomufmcguyer.supabase.co
- Publishable key ada di aset/konfig.js (aman, publik). JANGAN pakai service_role / sb_secret.
- SQL setup lengkap: db/jalankan-sekali.sql (idempoten, aman diulang).
- Kalender waktu belajar (beranda): tabel `waktu_belajar` + fungsi `tambah_waktu` di db/waktu-belajar.sql (idempoten).
- Perubahan halaman wajib naikkan cache-bust `?v=` di semua .html.
- Flashcard dan sesi "チェック materi" sudah dihapus (2026-11-07).
