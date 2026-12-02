"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express = require('express');
const { getReviews, getMyReviews, getReviewById, createReview, updateReview, deleteReview, } = require('../controllers/reviewController');
const authenticateToken = require('../middleware/auth');
const router = express.Router();
// Public
router.get('/reviews', getReviews);
// User login
router.get('/reviews/mine', authenticateToken, getMyReviews);
router.post('/reviews', authenticateToken, createReview);
router.put('/reviews/:id', authenticateToken, updateReview);
router.delete('/reviews/:id', authenticateToken, deleteReview);
// Detail
router.get('/reviews/:id', getReviewById);
module.exports = router;
