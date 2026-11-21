const authService = require('../services/auth.service');
const { success } = require('../utils/response');

const login = async (req, res, next) => {
  try {
    const { username, password } = req.body;
    const result = await authService.login(username, password);
    return res.status(200).json({
      message: 'Login berhasil',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    const user = await authService.getProfile(req.user.id);
    return res.status(200).json({
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const updateMe = async (req, res, next) => {
  try {
    const newName = req.body.nama || req.body.name;
    const user = await authService.updateProfile(req.user.id, {
      name: newName,
    });
    return res.status(200).json({
      message: 'Profil berhasil diperbarui',
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    return res.status(200).json({
      message: 'Logout berhasil',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  getMe,
  updateMe,
  logout,
};
