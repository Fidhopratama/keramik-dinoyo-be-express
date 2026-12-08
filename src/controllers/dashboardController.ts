
import type { Request, Response } from 'express'
const { col, fn, Op } = require('sequelize')

const {
  User,
  Shop,
  Product,
  Workshop,
  Transaction,
  Review,
} = require('../models')

export async function getDashboard(
  _req: Request,
  res: Response
): Promise<Response> {
  try {
    const [
      totalUsers,
      totalShops,
      totalProducts,
      totalWorkshops,
      totalTransactions,
      totalReviews,
      pendingTransactions,
      activeProducts,
      upcomingWorkshops,
    ] = await Promise.all([
      User.count(),

      Shop.count({
        where: {
          is_active: true,
        },
      }),

      Product.count({
        where: {
          status: 'active',
        },
      }),

      Workshop.count({
        where: {
          status: 'upcoming',
        },
      }),

      Transaction.count(),

      Review.count({
        where: {
          is_active: true,
        },
      }),

      Transaction.count({
        where: {
          status: 'pending',
        },
      }),

      Product.count({
        where: {
          status: 'active',
        },
      }),

      Workshop.count({
        where: {
          status: 'upcoming',
        },
      }),
    ])

    return res.json({
      success: true,
      data: {
        statistics: {
          total_users: totalUsers,
          total_shops: totalShops,
          total_products: totalProducts,
          total_workshops: totalWorkshops,
          total_transactions: totalTransactions,
          total_reviews: totalReviews,
          pending_transactions: pendingTransactions,
          active_products: activeProducts,
          upcoming_workshops: upcomingWorkshops,
        },
      },
    })
  } catch (error: unknown) {
    console.error('Get dashboard error:', error)

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data dashboard.',
    })
  }
}

export async function getMonthlyUserRegistrations(
  _req: Request,
  res: Response
): Promise<Response> {
  try {
    const now = new Date()
    const firstMonth = new Date(now.getFullYear(), now.getMonth() - 5, 1)
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    const monthExpression = fn('DATE_FORMAT', col('created_at'), '%Y-%m')

    const registrations = await User.findAll({
      attributes: [
        [monthExpression, 'month'],
        [fn('COUNT', col('id')), 'value'],
      ],
      where: {
        created_at: {
          [Op.gte]: firstMonth,
          [Op.lt]: nextMonth,
        },
      },
      group: [monthExpression],
      raw: true,
    })

    const registrationsByMonth = new Map(
      registrations.map((registration: { month: string; value: number | string }) => [
        registration.month,
        Number(registration.value),
      ]),
    )

    const monthlyRegistrations = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date(
        firstMonth.getFullYear(),
        firstMonth.getMonth() + index,
        1,
      )
      const month = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, '0')}`
      const value = registrationsByMonth.get(month) ?? 0

      if (!Number.isFinite(value)) {
        throw new Error(`Jumlah pendaftaran untuk ${month} tidak valid.`)
      }

      return { month, value }
    })

    return res.json({
      success: true,
      data: {
        monthly_registrations: monthlyRegistrations,
      },
    })
  } catch (error: unknown) {
    console.error('Get monthly user registrations error:', error)

    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data pertumbuhan pengguna.',
    })
  }
}