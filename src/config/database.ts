const { Sequelize } = require('sequelize')

const sequelize = new Sequelize(
  process.env.DB_DATABASE,
  process.env.DB_USERNAME,
  process.env.DB_PASSWORD,
  {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    dialect: 'mysql',
    logging: false,
    dialectOptions:
      process.env.DB_SSL === 'false'
        ? {}
        : { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } },
  },
)

module.exports = sequelize