const assert = require('node:assert/strict')
const { after, test } = require('node:test')
const Module = require('node:module')
const path = require('node:path')
const { Op } = require('sequelize')

const projectRoot = path.resolve(__dirname, '..')
const modelsPath = require.resolve(path.join(projectRoot, 'dist/src/models'))
const originalModelsModule = require.cache[modelsPath]
let queryOptions

const User = {
  async findAll(options) {
    queryOptions = options
    const previousMonth = new Date()
    previousMonth.setDate(1)
    previousMonth.setMonth(previousMonth.getMonth() - 1)

    return [{
      month: `${previousMonth.getFullYear()}-${String(previousMonth.getMonth() + 1).padStart(2, '0')}`,
      value: '4',
    }]
  },
}
const modelsModule = new Module(modelsPath)
modelsModule.filename = modelsPath
modelsModule.loaded = true
modelsModule.exports = { User }
require.cache[modelsPath] = modelsModule

const { getMonthlyUserRegistrations } = require(
  path.join(projectRoot, 'dist/src/controllers/dashboardController'),
)

after(() => {
  if (originalModelsModule) require.cache[modelsPath] = originalModelsModule
  else delete require.cache[modelsPath]
})

function responseRecorder() {
  return {
    statusCode: 200,
    body: undefined,
    status(code) {
      this.statusCode = code
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

test('returns six months of registration counts and fills months without registrations', async () => {
  const res = responseRecorder()

  await getMonthlyUserRegistrations({}, res)

  assert.equal(queryOptions.raw, true)
  assert.equal(queryOptions.where.created_at[Op.gte].getDate(), 1)
  assert.equal(queryOptions.where.created_at[Op.lt].getDate(), 1)
  assert.equal(res.body.data.monthly_registrations.length, 6)
  assert.deepEqual(
    res.body.data.monthly_registrations.map(({ value }) => value),
    [0, 0, 0, 0, 4, 0],
  )
})
