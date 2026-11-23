const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { validate } = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { authLoginLimiter } = require('../middlewares/rateLimiter.middleware');
const { loginSchema, updateProfileSchema } = require('../validations/auth.validation');

router.post('/login', authLoginLimiter, validate(loginSchema), authController.login);
router.get('/me', authenticate, authController.getMe);
router.patch('/me', authenticate, validate(updateProfileSchema), authController.updateMe);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
