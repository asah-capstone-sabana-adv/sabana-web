-- Data Awal (Seed) Sabana Adventure untuk Inisialisasi Lokal

-- Akun Staf Default (email: admin@sabana.id | password: sabana2026!)
INSERT IGNORE INTO pegawai (id_pegawai, email, nama, password_hash) VALUES
  (1, 'admin@sabana.id', 'Admin Toko', '$2a$10$KD2VYGdi6Bxg5.DMsDrkZ.IN92T/hP/fF503tL69vCFLnNta216o.');

-- Kategori Alat
INSERT IGNORE INTO kategori (id_kategori, nama_kategori) VALUES
  (1, 'Tenda'),
  (2, 'Carrier & Tas'),
  (3, 'Alat Tidur'),
  (4, 'Masak & Makan'),
  (5, 'Penerangan');

-- Katalog Alat Awal (stok_tersedia dihitung otomatis oleh kolom GENERATED VIRTUAL)
INSERT IGNORE INTO alat (
  id_alat, id_kategori, nama_alat, kapasitas_unit,
  harga_per_hari, harga_3hari, total_stok,
  stok_kotor, stok_dicuci, stok_rusak, stok_diperbaiki, is_active
) VALUES
  ('TND-01', 1, 'Tenda Dome Kapasitas 4 Orang', '4 Orang', 45000.00, 65000.00, 10, 0, 0, 0, 0, 1),
  ('CRR-01', 2, 'Carrier 60L Gunung', '60 Liter', 35000.00, 50000.00, 8, 0, 0, 0, 0, 1),
  ('SLT-01', 3, 'Sleeping Bag Polar', '1 Orang', 15000.00, 22000.00, 15, 0, 0, 0, 0, 1),
  ('MSK-01', 4, 'Kompor Portable + Nesting', '2-3 Orang', 20000.00, 30000.00, 12, 0, 0, 0, 0, 1),
  ('PNR-01', 5, 'Headlamp LED Rechargeable', '1 Unit', 10000.00, 15000.00, 20, 0, 0, 0, 0, 1);
