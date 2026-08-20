const service = require('./loan.service.cjs');

async function list(req, res) {
  res.json(await service.list(req.user.userId));
}
async function create(req, res) {
  res.status(201).json(await service.create(req.user.userId, req.body));
}

module.exports = { list, create };
