/**
 * Authentication & Staff User Types
 * Sesuai Scope: Peran tunggal 'staff' (Pegawai Toko), tanpa hak akses bertingkat.
 */

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  role: 'staff';
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResult {
  token: string;
  user: StaffUser;
}
