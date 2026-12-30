# Folder db/ — file SQL untuk Supabase

Dijalankan manual di **Supabase → SQL Editor** (tempel isi file → Run). Semua aman diulang.

## Setup awal / project baru
- `jalankan-sekali.sql` — **cukup ini**: skema, RLS, materi, soal 1号 + 2号 + ピクトグラム, kosakata, review, riwayat, progres, perbaikan data.

## Fitur / soal yang dijalankan terpisah (setelah file di atas)
| File | Isi |
|---|---|
| `waktu-belajar.sql` | kalender waktu belajar + koreksi manual |
| `soal-saya.sql`, `soal-saya-kategori.sql` | soal buatan sendiri (kategori, tipe isian) |
| `soal-kasus.sql` | 20 soal 実技・ケース |
| `ojigi-semua.sql` | 18 soal おじぎ (teks + bergambar) |
| `perbaikan-ojigi.sql` | betulkan 4 soal おじぎ sesuai buku teks + sumber halaman (setelah `ojigi-semua.sql`) |
| `hapus-ojigi-tanpa-sumber.sql` | hapus 6 soal おじぎ yang tidak ada di buku teks (untuk database yang sudah terisi) |
| `bahas-semua.sql` | arti soal (Indonesia) + kosakata 1号 & 2号 |
| `bahas-tambahan.sql` | arti soal (Indonesia) + kata kunci 40 soal awal yang belum ada di `bahas-semua.sql` |
| `alasan-dan-kata.sql` | alasan tiap pilihan salah (`soal.alasan`) + tabel `kata_saya` (単語帳). Jalankan paling akhir, dan ulangi kalau soal ditambah |
| `bulan1.sql` | **Program Januari (bulan 1)**: 31 hari, kosakata baru (hari 31–61) + progres boleh sampai hari 61 (sudah ikut di `jalankan-sekali.sql`) |
| `senmon-yougo.sql` | 53 soal 専門用語 |
| `soal-bulan-01.sql` | 34 soal Bulan 1 (lebih sulit) |
| `picto-halaman.sql` | perbaiki halaman PDF soal piktogram (1–6) |

File lama (skema, batch soal, perbaikan, dll.) sudah digabung ke `jalankan-sekali.sql` dan dihapus dari folder ini; riwayatnya tetap ada di git.

Aturan: setiap perubahan halaman `.html` wajib naikkan `?v=` di semua `.html` (lihat `AGENTS.md`).
