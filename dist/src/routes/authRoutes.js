"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express = require('express');
const { register, login, customerLogin, me, customerMe, logout, } = require('../controllers/authController');
const authenticateToken = require('../middleware/auth');
const router = express.Router();
// Customer mobile
router.post('/register', register);
router.post('/customer/login', customerLogin);
router.get('/customer/me', authenticateToken, customerMe);
// Admin website
router.post('/login', login);
router.get('/me', authenticateToken, me);
// Logout untuk semua user yang sudah terautentikasi
router.post('/logout', authenticateToken, logout);
module.exports = router;
