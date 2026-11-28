# Dokumentasi REST API — Sistem Deteksi Cerdas Status Gizi Balita (PoliGizi)

- **Base URL Backend Laravel:** `http://127.0.0.1:8000/api`
- **Base URL Python ML Service:** `http://127.0.0.1:8001`
- **Format Data:** `application/json`
- **Autentikasi:** Laravel Sanctum (`Authorization: Bearer <token>`)

---

## 1. Autentikasi (Auth)

### 1.1 Login
- **Endpoint:** `POST /login`
- **Akses:** Publik (Tanpa Token)
- **Request Body:**
```json
{
  "email": "admin@poligizi.test",
  "password": "password123"
}