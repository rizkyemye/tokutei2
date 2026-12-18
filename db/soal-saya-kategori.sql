-- soal buatan sendiri: tambah kategori (Tg 2 / Arti perkata / Singkatan) dan tipe jawaban (pilihan ganda / isian).
-- Jalankan SETELAH db/soal-saya.sql. Idempoten, aman diulang. Soal lama otomatis jadi: kategori 'tg2', tipe 'pilihan'.
alter table soal_saya add column if not exists kategori text not null default 'tg2';
alter table soal_saya add column if not exists tipe text not null default 'pilihan';
alter table soal_saya add column if not exists jawaban_teks text;

-- buang aturan lama (pilihan 2-6 dan jawaban < jumlah pilihan): soal isian tidak punya pilihan
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'soal_saya'::regclass and contype = 'c'
      and conname <> 'soal_saya_valid'
      and (pg_get_constraintdef(oid) ilike '%jsonb_array_length%' or pg_get_constraintdef(oid) ilike '%jawaban%')
  loop
    execute format('alter table soal_saya drop constraint %I', c.conname);
  end loop;
end $$;

alter table soal_saya drop constraint if exists soal_saya_kategori_cek;
alter table soal_saya add constraint soal_saya_kategori_cek check (kategori in ('tg2', 'arti', 'singkatan'));

alter table soal_saya drop constraint if exists soal_saya_valid;
alter table soal_saya add constraint soal_saya_valid check (
  (tipe = 'pilihan'
     and jsonb_typeof(pilihan) = 'array' and jsonb_array_length(pilihan) between 2 and 6
     and jawaban >= 0 and jawaban < jsonb_array_length(pilihan))
  or
  (tipe = 'isian'
     and jawaban_teks is not null and char_length(btrim(jawaban_teks)) between 1 and 300)
);

notify pgrst, 'reload schema';
