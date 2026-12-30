-- Hapus 6 soal おじぎ yang tidak ada di buku teks 1号/2号 (607, 617, 621, 622, 624, 625).
-- Catatan jawaban untuk 6 soal ini ikut terhapus; nilai dan progres harian tidak berubah. Aman diulang.
begin;
create temp table buang on commit drop as
  select id from soal where kategori='宿泊分野' and bab='04 · おじぎ' and urutan in (607,617,621,622,624,625);
delete from salah where soal_id in (select id from buang);
delete from riwayat where soal_id in (select id from buang);
delete from soal where id in (select id from buang);
commit;
-- harus 18
select count(*) as sisa_soal_ojigi from soal where kategori='宿泊分野' and bab='04 · おじぎ';
