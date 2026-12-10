-- waktu belajar per hari (untuk kalender di beranda). Idempoten, aman diulang.
create table if not exists waktu_belajar (
  user_id uuid not null references auth.users(id) on delete cascade,
  tgl     date not null,
  detik   int  not null default 0 check (detik >= 0),
  primary key (user_id, tgl)
);

alter table waktu_belajar enable row level security;

drop policy if exists waktu_baca on waktu_belajar;
create policy waktu_baca on waktu_belajar for select to authenticated using (auth.uid() = user_id);

drop policy if exists waktu_tulis on waktu_belajar;
create policy waktu_tulis on waktu_belajar for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists waktu_ubah on waktu_belajar;
create policy waktu_ubah on waktu_belajar for update to authenticated using (auth.uid() = user_id);

-- tambah detik secara atomik: dua perangkat yang mengirim bersamaan tidak saling menimpa.
-- security invoker: tetap tunduk RLS, user hanya bisa menulis barisnya sendiri.
create or replace function tambah_waktu(p_tgl date, p_detik int)
returns void
language sql
security invoker
set search_path = public
as $$
  insert into waktu_belajar (user_id, tgl, detik)
  values (auth.uid(), p_tgl, least(greatest(p_detik, 0), 86400))
  on conflict (user_id, tgl)
  do update set detik = least(waktu_belajar.detik + excluded.detik, 86400);
$$;

revoke all on function tambah_waktu(date, int) from public, anon;
grant execute on function tambah_waktu(date, int) to authenticated;
