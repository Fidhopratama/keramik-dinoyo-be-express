const express = require('express')

const {
  getDashboard,
  getMonthlyUserRegistrations,
} = require('../controllers/dashboardController')

const authenticateToken = require('../middleware/auth')
const authorizeRole = require('../middleware/authorizeRole')

const router = express.Router()

router.get(
  '/dashboard',
  authenticateToken,
  authorizeRole('admin'),
  getDashboard,
)

router.get(
  '/dashboard/user-growth',
  authenticateToken,
  authorizeRole('admin'),
  getMonthlyUserRegistrations,
)

module.exports = router