# sabana-web

Aplikasi web Sabana Adventure: katalog untuk pelanggan dan panel admin untuk
pegawai. Terdiri dari frontend dan backend API.

## Cara menjalankan

Dengan Docker (per layanan):

    cp .env.example .env
    docker compose up

Tanpa Docker:
(Isi: perintah install dan menjalankan frontend dan backend.)

## Konfigurasi

| Variabel | Fungsi |
| --- | --- |
| DATABASE_URL | Alamat database |
| AI_SERVICE_URL | Alamat layanan AI |
| AI_API_KEY | Kunci rahasia untuk memanggil layanan AI |

## Port
Frontend 5173, backend 8000.

## Endpoint
Kontrak lengkap ada di sabana-docs/contracts/openapi.yaml.
Pemeriksaan kesehatan: GET /health

## Pengujian
(Isi: perintah tes.)

## Pemilik
(Isi nama.)
