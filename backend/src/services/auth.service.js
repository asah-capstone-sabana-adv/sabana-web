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

const login = async (username, password) => {
  const query = `
    SELECT id_pegawai, email, password_hash
    FROM pegawai
    WHERE email = ? OR email LIKE ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [username, `${username}@%`]);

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

  const user = {
    id: pegawai.id_pegawai,
    username: pegawai.email.includes('@') ? pegawai.email.split('@')[0] : pegawai.email,
    name: formatDisplayName(pegawai.email),
    role: 'STAFF',
  };

  return {
    token,
    expires_in: expiresInSeconds,
    user,
  };
};

const getProfile = async (userId) => {
  const query = `
    SELECT id_pegawai, email
    FROM pegawai
    WHERE id_pegawai = ?
    LIMIT 1
  `;
  const [rows] = await pool.query(query, [userId]);

  if (!rows || rows.length === 0) {
    throw new AppError(401, 'Sesi tidak valid atau staf tidak ditemukan', 'UNAUTHORIZED');
  }

  const pegawai = rows[0];

  return {
    id: pegawai.id_pegawai,
    username: pegawai.email.includes('@') ? pegawai.email.split('@')[0] : pegawai.email,
    name: formatDisplayName(pegawai.email),
    role: 'STAFF',
  };
};

module.exports = {
  login,
  getProfile,
};
