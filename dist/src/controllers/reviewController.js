"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getReviews = getReviews;
exports.getMyReviews = getMyReviews;
exports.getReviewById = getReviewById;
exports.createReview = createReview;
exports.updateReview = updateReview;
exports.deleteReview = deleteReview;
const { Review, User, Product } = require('../models');
function getErrorMessage(error) {
    if (error instanceof Error) {
        return error.message;
    }
    return 'Terjadi kesalahan database.';
}
const reviewIncludes = [
    {
        model: User,
        as: 'user',
        attributes: ['id', 'name'],
    },
    {
        model: Product,
        as: 'product',
        attributes: ['id', 'name', 'slug', 'image'],
    },
];
// GET /api/reviews - daftar ulasan publik
async function getReviews(_req, res) {
    try {
        const reviews = await Review.findAll({
            where: { is_active: true },
            include: reviewIncludes,
            order: [['id', 'DESC']],
        });
        return res.json({
            success: true,
            data: reviews,
        });
    }
    catch (error) {
        console.error('Get reviews error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data ulasan.',
            error: getErrorMessage(error),
        });
    }
}
// GET /api/reviews/mine - ulasan milik user login
async function getMyReviews(req, res) {
    try {
        const reviews = await Review.findAll({
            where: {
                user_id: req.user.userId,
            },
            include: reviewIncludes,
            order: [['id', 'DESC']],
        });
        return res.json({
            success: true,
            data: reviews,
        });
    }
    catch (error) {
        console.error('Get my reviews error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil ulasan Anda.',
            error: getErrorMessage(error),
        });
    }
}
// GET /api/reviews/:id
async function getReviewById(req, res) {
    try {
        const review = await Review.findByPk(req.params.id, {
            include: reviewIncludes,
        });
        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Ulasan tidak ditemukan.',
            });
        }
        return res.json({
            success: true,
            data: review,
        });
    }
    catch (error) {
        console.error('Get review detail error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil detail ulasan.',
            error: getErrorMessage(error),
        });
    }
}
// POST /api/reviews
async function createReview(req, res) {
    try {
        const { product_id, rating, comment, tags } = req.body;
        if (rating === undefined || rating === null || rating === '') {
            return res.status(422).json({
                success: false,
                message: 'Rating wajib diisi.',
            });
        }
        const numericRating = Number(rating);
        if (!Number.isInteger(numericRating) ||
            numericRating < 1 ||
            numericRating > 5) {
            return res.status(422).json({
                success: false,
                message: 'Rating harus berupa angka 1 sampai 5.',
            });
        }
        if (tags !== undefined && !Array.isArray(tags)) {
            return res.status(422).json({
                success: false,
                message: 'Format tag ulasan tidak valid.',
            });
        }
        const userId = req.user.userId;
        const user = await User.findByPk(userId);
        if (!user) {
            return res.status(422).json({
                success: false,
                message: 'User tidak ditemukan.',
            });
        }
        const normalizedProductId = product_id === undefined || product_id === null || product_id === ''
            ? null
            : product_id;
        if (normalizedProductId !== null) {
            const product = await Product.findByPk(normalizedProductId);
            if (!product) {
                return res.status(422).json({
                    success: false,
                    message: 'Produk tidak ditemukan.',
                });
            }
        }
        const normalizedTags = Array.isArray(tags)
            ? [...new Set(tags
                    .filter((tag) => typeof tag === 'string')
                    .map((tag) => tag.trim())
                    .filter(Boolean))]
            : [];
        const review = await Review.create({
            user_id: userId,
            product_id: normalizedProductId,
            rating: numericRating,
            comment: comment?.trim() || null,
            tags: normalizedTags,
            is_active: true,
        });
        const createdReview = await Review.findByPk(review.id, {
            include: reviewIncludes,
        });
        return res.status(201).json({
            success: true,
            message: 'Ulasan berhasil dibuat.',
            data: createdReview,
        });
    }
    catch (error) {
        console.error('Create review error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal membuat ulasan.',
            error: getErrorMessage(error),
        });
    }
}
// PUT /api/reviews/:id
async function updateReview(req, res) {
    try {
        const review = await Review.findByPk(req.params.id);
        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Ulasan tidak ditemukan.',
            });
        }
        const isAdmin = req.user.role === 'admin';
        const isOwner = Number(review.user_id) === Number(req.user.userId);
        if (!isAdmin && !isOwner) {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki izin untuk mengubah ulasan ini.',
            });
        }
        const { rating, comment, is_active, tags } = req.body;
        if (rating !== undefined) {
            const numericRating = Number(rating);
            if (!Number.isInteger(numericRating) ||
                numericRating < 1 ||
                numericRating > 5) {
                return res.status(422).json({
                    success: false,
                    message: 'Rating harus berupa angka 1 sampai 5.',
                });
            }
            review.rating = numericRating;
        }
        if (comment !== undefined) {
            review.comment = comment?.trim() || null;
        }
        if (tags !== undefined) {
            if (!Array.isArray(tags)) {
                return res.status(422).json({
                    success: false,
                    message: 'Format tag ulasan tidak valid.',
                });
            }
            review.tags = [...new Set(tags
                    .filter((tag) => typeof tag === 'string')
                    .map((tag) => tag.trim())
                    .filter(Boolean))];
        }
        if (is_active !== undefined && isAdmin) {
            review.is_active = is_active;
        }
        await review.save();
        return res.json({
            success: true,
            message: 'Ulasan berhasil diperbarui.',
            data: review,
        });
    }
    catch (error) {
        console.error('Update review error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui ulasan.',
            error: getErrorMessage(error),
        });
    }
}
// DELETE /api/reviews/:id
async function deleteReview(req, res) {
    try {
        const review = await Review.findByPk(req.params.id);
        if (!review) {
            return res.status(404).json({
                success: false,
                message: 'Ulasan tidak ditemukan.',
            });
        }
        const isAdmin = req.user.role === 'admin';
        const isOwner = Number(review.user_id) === Number(req.user.userId);
        if (!isAdmin && !isOwner) {
            return res.status(403).json({
                success: false,
                message: 'Anda tidak memiliki izin untuk menghapus ulasan ini.',
            });
        }
        await review.destroy();
        return res.json({
            success: true,
            message: 'Ulasan berhasil dihapus.',
        });
    }
    catch (error) {
        console.error('Delete review error:', error);
        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus ulasan.',
            error: getErrorMessage(error),
        });
    }
}
