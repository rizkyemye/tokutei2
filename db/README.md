# Folder db/ — file SQL untuk Supabase

Semua dijalankan manual di **Supabase → SQL Editor** (tempel isi file → Run). Hampir semuanya aman diulang.

## Setup awal (project baru) — cukup 1 file
- `jalankan-sekali.sql` : skema + materi + soal 1号, 2号, ピクトグラム. Idempoten.
- `semua.sql` / `skema.sql` / `isi-hotel.sql` / `sumber-*.sql` : versi lama / bagian dari file di atas. Tidak perlu dijalankan lagi.

## Tabel fitur (jalankan sekali kalau fiturnya belum jalan)
| File | Fungsi |
|---|---|
| `review.sql` | tabel `nilai` & `salah` (Nilai, Review salah) |
| `riwayat.sql` | riwayat jawaban (latihan malam) |
| `belajar.sql`, `sesi-pagi.sql` | progres belajar per hari & sesi |
| `waktu-belajar.sql` | kalender waktu belajar + koreksi manual |
| `soal-saya.sql`, `soal-saya-kategori.sql` | soal buatan sendiri (kategori, tipe isian) |

## Soal tambahan (dijalankan setelah setup awal)
| File | Isi |
|---|---|
| `soal-batch1.sql` / `2` / `3`, `soal-tambahan.sql`, `soal-2gou-02.sql` | tambahan soal 1号/2号 (kutipan & halaman dicek ke PDF) |
| `soal-kasus.sql` | 20 soal 実技・ケース |
| `ojigi-semua.sql` (+ `bahas-ojigi*.sql`) | soal おじぎ |
| `senmon-yougo.sql` | 53 soal 専門用語 (bab `専門用語`) |
| `soal-bulan-01.sql` | 34 soal Bulan 1, lebih sulit (bab `難問 · Bulan 1…`) |
| `picto*.sql` | soal & kosakata ピクトグラム |
| `bahas-1gou.sql`, `bahas-2gou.sql`, `bahas-semua.sql` | arti soal (Indonesia) + kosakata |

## Perbaikan data (sekali saja, kalau perlu)
`picto-halaman.sql` (halaman PDF piktogram 1–6), `perbaikan-*.sql`, `rapikan.sql` (hapus baris dobel), `cek.sql` (cek isi).

Aturan: setiap perubahan halaman `.html` wajib naikkan `?v=` di semua `.html` (lihat `AGENTS.md`).
