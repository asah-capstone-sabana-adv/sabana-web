const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const env = require('../config/env');
const { AppError } = require('../utils/response');

const formatDisplayName = (email) => {
  const localPart = email.split('@')[0];
  if (localPart.toLowerCase().includes('admin')) {
    return 'Admin Toko';
  }
  return localPart
    .split(/[._-]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const mapPegawaiToUser = (pegawai) => {
  const savedName = typeof pegawai.nama === 'string' ? pegawai.nama.trim() : '';

  return {
    id_pegawai: pegawai.id_pegawai,
    id: pegawai.id_pegawai,
    email: pegawai.email,
    username: pegawai.email.includes('@') ? pegawai.email.split('@')[0] : pegawai.email,
    nama: savedName || formatDisplayName(pegawai.email),
    name: savedName || formatDisplayName(pegawai.email),
    role: 'STAFF',
  };
};

const login = async (username, password) => {
  const normalizedInput = String(username || '').trim().toLowerCase();

  let query;
  let params;

  if (normalizedInput.includes('@')) {
    // Pencarian eksak berdasarkan alamat email lengkap
    query = `
      SELECT id_pegawai, email, nama, password_hash
      FROM pegawai
      WHERE LOWER(email) = ?
      LIMIT 1
    `;
    params = [normalizedInput];
  } else {
    // Pencarian eksak berdasarkan username sebelum domain email (tanpa wildcard LIKE)
    query = `
      SELECT id_pegawai, email, nama, password_hash
      FROM pegawai
      WHERE LOWER(SUBSTRING_INDEX(email, '@', 1)) = ?
      LIMIT 1
    `;
    params = [normalizedInput];
  }

  const [rows] = await pool.query(query, params);

  if (!rows || rows.length === 0) {
    throw new AppError(401, 'Username atau password salah', 'INVALID_CREDENTIALS');
  }

  const pegawai = rows[0];

  const isPasswordValid = await bcrypt.compare(password, pegawai.password_hash);
  if (!isPasswordValid) {
    throw new AppError(401, 'Username atau password salah', 'INVALID_CREDENTIALS');
  }

  const expiresInSeconds = 28800; // 8 jam

  const tokenPayload = {
    id: pegawai.id_pegawai,
    email: pegawai.email,
    role: 'STAFF',
  };

  const token = jwt.sign(tokenPayload, env.jwtSecret, {
    expiresIn: expiresInSeconds,
  });

  return {
    token,
    expires_in: expiresInSeconds,
    user: mapPegawaiToUser(pegawai),
  };
};

const getProfile = async (userId) => {
  const query = `
    SELECT id_pegawai, email, nama
    FROM pegawai
    WHERE id_pegawai = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [userId]);

  if (!rows || rows.length === 0) {
    throw new AppError(401, 'Sesi tidak valid atau staf tidak ditemukan', 'UNAUTHORIZED');
  }

  return mapPegawaiToUser(rows[0]);
};

const updateProfile = async (userId, { name }) => {
  const trimmedName = name.trim();
  const [result] = await pool.query(
    `
      UPDATE pegawai
      SET nama = ?
      WHERE id_pegawai = ?
    `,
    [trimmedName, userId]
  );

  if (!result || result.affectedRows === 0) {
    throw new AppError(401, 'Sesi tidak valid atau staf tidak ditemukan', 'UNAUTHORIZED');
  }

  return getProfile(userId);
};

module.exports = {
  login,
  getProfile,
  updateProfile,
};
