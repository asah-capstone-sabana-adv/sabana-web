# Best Capstone Checklist (Main Quest & Side Quest)

Dokumen acuan kriteria **Best Capstone** untuk 3 peran tim (**Full-Stack**, **Gen AI**, dan **Data Science**) berdasarkan rubrik resmi.

---

## 1. Main Quest (Minimum Viable Product) / Checklist Wajib

### Front End and Back End (Full-Stack)
- [ ] Menyelesaikan satu masalah UMKM yang jelas untuk pengguna yang spesifik.
- [ ] Memiliki minimal 2 fitur utama yang menjawab masalah tersebut.
- [ ] Memberikan hasil yang sesuai dengan aksi atau input pengguna.
- [ ] Memberi tanda yang jelas saat aksi berhasil, gagal, atau sedang diproses.
- [ ] Mudah digunakan pelaku UMKM dengan panduan yang jelas.
- [ ] Dapat diakses publik secara online melalui browser, termasuk di ponsel.

### Gen AI
- [ ] Menjelaskan permasalahan yang mau diselesaikan oleh model yang akan dibuat di README.
- [ ] Membangun model AI yang disesuaikan dengan keadaan data yang disediakan oleh tim Data Science.
- [ ] Menerapkan tahapan preprocessing data sebelum digunakan oleh model AI.
- [ ] Diperbolehkan menggunakan API data publik, sumber data, dataset, library, maupun data pribadi apa pun, dengan mencantumkan sumber setiap item yang digunakan di README.
- [ ] Membangun fitur tambahan generatif AI yang memanfaatkan API model proprietary seperti ChatGPT, Gemini, dll.
- [ ] Membandingkan minimal 2 model atau konfigurasi dengan metrik yang sama, lalu menuliskan tabel perbandingan dan alasan pemilihan model terbaik di README.
- [ ] Bekerja sama dengan anggota tim dari Full-stack dalam mengembangkan REST API menggunakan FastAPI atau Flask untuk melakukan serving model AI yang dapat diakses secara online oleh back-end aplikasi.

### Data Science
- [ ] Mengidentifikasi dan menganalisis bersama tim masalah UMKM yang akan diselesaikan dan menjelaskan peran data dalam solusi tersebut.
- [ ] Merumuskan pertanyaan bisnis yang dapat dijawab melalui analisis data.
- [ ] Melakukan seluruh tahapan pengolahan data (*data wrangling*).
- [ ] Mengolah dan menganalisis data untuk menjawab pertanyaan bisnis, disertai penjelasan proses dan hasilnya.
- [ ] Menyajikan temuan dan rekomendasi yang mudah dipahami serta relevan dengan solusi tim.
- [ ] Menyediakan data atau hasil analisis dalam bentuk yang dapat digunakan oleh anggota tim lain, disertai penjelasan cara penggunaannya.
- [ ] Memeriksa ketepatan data dan hasil analisis sebelum digunakan dalam solusi akhir.

---

## 2. Side Quest / Checklist Opsional (Nilai Tambah)

### A. Front End and Back End (Full-Stack)

#### Arsitektur & Teknologi
- [ ] Front-end dan Back-end dibangun terpisah (*decoupled*) dan saling terhubung melalui networking call.
- [ ] Front-end dibangun dengan module bundler (seperti Vite atau Webpack).
- [ ] Back-end dibangun dengan Express dan URL API sesuai konvensi (misal: `/api/v1/resource`).
- [ ] Antarmuka menggunakan CSS framework dan UI component modern.
- [ ] Networking calls menggunakan Axios.

#### Integrasi & Data
- [ ] Data tersimpan secara persisten.
- [ ] Layanan Gen AI diakses melalui Backend, bukan langsung dari Frontend.
- [ ] Hasil tim Data Science (dasbor, prediksi, atau rekomendasi) tampil pada fitur yang relevan.
- [ ] Riwayat hasil layanan Gen AI tersimpan di database.

#### Keandalan
- [ ] Backend memvalidasi data menggunakan schema validation (seperti Joi).
- [ ] Menangani kegagalan aplikasi maupun layanan Gen AI dan Data Science dengan pesan yang jelas.

#### Pengalaman Pengguna
- [ ] Mockup dibuat sebelum pengembangan.
- [ ] Antarmuka responsif dengan keputusan desain yang jelas, bukan sekadar mengikuti template umum.

#### Kolaborasi & Distribusi
- [ ] Riwayat kode dikelola dengan Git dan GitHub (atau layanan sejenis).
- [ ] Kontrak API atau format data disepakati dengan tim Gen AI dan Data Science sebelum pengembangan.
- [ ] Aplikasi di-deploy ke layanan gratis atau *free tier* (seperti Vercel, Netlify, Render, Neon, atau Cloudflare Pages).

---

### B. Gen AI

#### Pengembangan Model AI
- [ ] Memeriksa keseimbangan jumlah data antarkelas pada dataset dari tim Data Science dan menanganinya jika tidak seimbang, lalu menjelaskan penanganannya di README.
- [ ] Menerapkan teknik untuk meningkatkan kinerja model, seperti augmentasi data atau penyetelan hyperparameter, lalu menuliskan pengaruhnya terhadap hasil model di README.
- [ ] Menguji model menggunakan data uji yang disisihkan dengan metrik yang sesuai dengan jenis tugasnya (seperti F1-score untuk klasifikasi atau precision@k untuk rekomendasi), lalu menuliskan hasilnya di README.
- [ ] Melatih model tambahan yang melengkapi solusi, misalnya model klasifikasi sentimen ulasan pelanggan (minimal 2 kelas: positif & negatif), dan hasilnya dapat ditampilkan di aplikasi web atau dasbor Data Science.

#### Fitur AI Generatif dan Model Pendukung
- [ ] Membangun sistem RAG yang terdiri dari model generation (API proprietary atau SLM/LLM open-source yang di-host lokal), model embedding, dan vector database (ChromaDB, FAISS, Pinecone, Weaviate).
- [ ] Menjadikan model AI yang dilatih di Main Quest sebagai model klasifikasi intent dengan minimal 4 intent (misal: tanya produk, pemesanan, keluhan, lainnya) untuk mengarahkan alur jawaban (pertanyaan produk ke RAG, keluhan ke pemilik usaha).
- [ ] Menyusun prompt terstruktur (template, few-shot) agar hasil konsisten dengan gaya bahasa usaha.
- [ ] Membatasi chatbot agar menolak pertanyaan di luar konteks usaha dengan sopan, mengujinya dengan minimal 10 pertanyaan di luar konteks, dan menuliskan hasilnya di README.
- [ ] *Note*: Menggunakan SLM/LLM open-source yang di-host secara lokal sebagai komponen generation mendapat nilai tambah selama model dapat diakses oleh tim Web (Full-Stack).

#### Penyajian dan Integrasi Model
- [ ] Menyepakati kontrak API bersama tim Full-stack (endpoint, format request/response, dan kode error) sebelum pengembangan dimulai.
- [ ] Menangani input tidak valid dan kegagalan layanan AI (termasuk saat API model generatif lambat atau mencapai batas kuota gratis) dengan pesan yang jelas bagi pengguna.
- [ ] Mengintegrasikan solusi ke kanal yang dipakai UMKM, seperti Telegram atau WhatsApp (misal nomor uji gratis WhatsApp Cloud API).
- [ ] Menyediakan dokumentasi API yang dapat dicoba langsung, seperti Swagger atau OpenAPI.

---

### C. Data Science

#### Dasbor untuk Memantau Bisnis
- [ ] Mengembangkan dasbor interaktif menggunakan Streamlit atau teknologi visualisasi lain yang sesuai.
- [ ] Menampilkan indikator bisnis dan menyediakan filter yang relevan untuk membantu pengguna memahami kondisi bisnis.
- [ ] Menyediakan pembaruan data melalui unggahan file atau koneksi ke sumber data.
- [ ] Memprioritaskan penggunaan data primer yang diperoleh langsung dari UMKM (jika belum mencukupi, boleh memakai data dummy atau data publik yang sesuai karakteristik data asli).
- [ ] Mengintegrasikan dasbor ke aplikasi web bersama tim Full-stack.

#### Penyediaan Data untuk Model AI
- [ ] Menyepakati kebutuhan dan format data bersama tim Gen AI; data dummy/publik harus diberi label jelas beserta penjelasan sumber/cara pembuatan dan keterbatasan penggunaannya.
- [ ] Melakukan pelabelan, transformasi, atau feature engineering sesuai kebutuhan model.
- [ ] Menyusun kamus data (*data dictionary*) atau penjelasan isi dataset agar mudah digunakan.
- [ ] Menyiapkan pembagian data yang sesuai untuk training dan testing model serta mencegah kebocoran data.

#### Model Prediksi untuk Fitur Aplikasi
- [ ] Mengembangkan model classification, regression, forecasting, dan model lain yang sesuai kebutuhan fitur.
- [ ] Melakukan feature engineering dan mengevaluasi pengaruhnya terhadap kinerja model.
- [ ] Menguji model pada data yang tidak digunakan untuk training dengan pembagian data dan metrik evaluasi yang sesuai.
- [ ] Membandingkan hasil model dan menjelaskan keterbatasannya jika menguji lebih dari satu model.
- [ ] Mengintegrasikan hasil prediksi ke aplikasi web bersama tim Full-stack.
