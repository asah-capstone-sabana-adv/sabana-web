/**
 * Authentication & Staff User Types
 * Sesuai Scope: Peran tunggal 'staff' (Pegawai Toko), tanpa hak akses bertingkat.
 */

export interface StaffUser {
  id: string;
  username: string;
  name: string;
  role: string;
  email?: string;
}

export interface LoginPayload {
  username: string;
  password: string;
  rememberMe?: boolean;
}

export interface LoginResult {
  token: string;
  expiresIn?: number;
  user: StaffUser;
}
