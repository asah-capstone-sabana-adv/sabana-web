# Diagram Sistem — Platform Admin Tryout & Tryout Ujian CBT

Kumpulan diagram arsitektur, state machine, sequence diagram, dan ERD yang menjadi acuan implementasi Frontend dan Backend.

---

## 1. Arsitektur Sistem Keseluruhan

```mermaid
flowchart LR
    User["Peserta Ujian / Admin<br/>(Desktop Browser & Mobile PWA)"]
    CDN["Vercel Edge / Static Host<br/>(React + Vite + SW)"]
    API["Backend REST API<br/>(Express + JWT + Validation)"]
    DB[("Database SQL<br/>(TiDB / PostgreSQL / MySQL)")]
    Queue["Local Offline Buffer<br/>(localStorage / IndexedDB)"]

    User -->|"HTTPS + CSP"| CDN
    User -->|"Auto-save & API Calls<br/>(Network-Only)"| API
    User <-->|"Cadangan Jawaban Offline"| Queue
    API <-->|"Transaksi & Scoring Atomik"| DB
```

---

## 2. State Machine Sesi Ujian & Paket Tryout

### A. Siklus Hidup Paket Tryout (Admin)

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Admin buat paket & tambah soal
    DRAFT --> PUBLISHED: Validasi minimal 1 soal terpenuhi
    PUBLISHED --> ARCHIVED: Paket ditutup / selesai periode
    ARCHIVED --> PUBLISHED: Buka kembali paket
```

### B. Siklus Hidup Sesi Ujian Peserta

```mermaid
stateDiagram-v2
    [*] --> TERDAFTAR: Peserta mendaftar tryout
    TERDAFTAR --> BERLANGSUNG: Mulai ujian (server catat started_at & expires_at)
    BERLANGSUNG --> SELESAI: Peserta klik Kumpulkan Ujian
    BERLANGSUNG --> WAKTU_HABIS: Server timer habis / auto-close
    BERLANGSUNG --> DIBATALKAN: Admin membatalkan sesi (kendala teknis)
    SELESAI --> DINILAI: Server hitung skor & ranking atomik
    WAKTU_HABIS --> DINILAI: Server hitung skor dari jawaban tersimpan
```

---

## 3. Sequence Diagram Ujian CBT Tahan Gangguan (Auto-Save & Recovery)

```mermaid
sequenceDiagram
    actor P as Peserta (Browser/PWA)
    participant Q as Local Answer Cache
    participant API as Backend API
    participant DB as Database

    P->>API: POST /sessions/{id}/start
    API->>DB: Buat/ambil sesi BERLANGSUNG + expires_at
    API-->>P: Soal (tanpa kunci) + server_now + expires_at

    loop Saat peserta memilih jawaban / ragu-ragu
        P->>Q: Simpan jawaban lokal segera (optimistic)
        P->>API: PUT /sessions/{id}/answers/{q_id} { selected, is_flagged }
        alt Koneksi normal
            API->>DB: Upsert student_answers
            API-->>P: 200 OK (status: Tersimpan)
        else Koneksi terputus / 503
            API-->>P: Error jaringan
            Note over P,Q: Tandai pending sync & retry otomatis saat online
        end
    end

    P->>API: POST /sessions/{id}/submit (flush pending answers dulu)
    API->>DB: Hitung skor atomik & ubah status -> DINILAI
    API-->>P: 200 OK { score, summary }
```

---

## 4. ERD Konseptual Database Tryout

```mermaid
erDiagram
    USERS ||--o{ EXAM_SESSIONS : mengikuti
    TRYOUT_PACKAGES ||--o{ QUESTIONS : memiliki
    TRYOUT_PACKAGES ||--o{ EXAM_SESSIONS : diselenggarakan_dalam
    QUESTIONS ||--o{ QUESTION_CHOICES : mempunyai
    EXAM_SESSIONS ||--o{ STUDENT_ANSWERS : menyimpan
    QUESTIONS ||--o{ STUDENT_ANSWERS : dijawab_pada
    EXAM_SESSIONS ||--|| EXAM_RESULTS : menghasilkan

    USERS {
        string id PK
        string name
        string email
        string role "admin | student"
    }
    TRYOUT_PACKAGES {
        string id PK
        string title
        int duration_minutes
        string status "DRAFT | PUBLISHED | ARCHIVED"
        datetime open_at
        datetime close_at
    }
    QUESTIONS {
        string id PK
        string package_id FK
        int order_no
        text stem_content
        string question_type "PG | PG_KOMPLEKS | ISIAN"
        int weight
        text explanation
    }
    QUESTION_CHOICES {
        string id PK
        string question_id FK
        string label "A | B | C | D | E"
        text content
        boolean is_correct
    }
    EXAM_SESSIONS {
        string id PK
        string user_id FK
        string package_id FK
        string status "TERDAFTAR | BERLANGSUNG | SELESAI | WAKTU_HABIS | DINILAI"
        datetime started_at
        datetime expires_at
        datetime submitted_at
    }
    STUDENT_ANSWERS {
        string id PK
        string session_id FK
        string question_id FK
        string selected_choice_id
        boolean is_flagged
        datetime updated_at
    }
    EXAM_RESULTS {
        string session_id PK, FK
        float total_score
        int correct_count
        int wrong_count
        int empty_count
        datetime graded_at
    }
```
