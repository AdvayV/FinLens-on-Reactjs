const assert = require('node:assert/strict');
const { randomBytes, randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const test = require('node:test');

function testDatabaseUri() {
  const uri = new URL(process.env.FINLENS_TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017');
  if (uri.protocol !== 'mongodb:' || uri.hostname !== '127.0.0.1' ||
      uri.username || uri.password || uri.search || uri.hash || !['', '/'].includes(uri.pathname)) {
    throw new Error('FINLENS_TEST_MONGODB_URI must be a loopback MongoDB address without a database or credentials');
  }
  uri.pathname = '/finlens_test_' + randomUUID().replaceAll('-', '');
  uri.searchParams.set('serverSelectionTimeoutMS', '5000');
  return uri.toString();
}

test('MongoDB-backed API saves and isolates accounts, imported transactions and loan simulations', { timeout: 25_000 }, async (t) => {
  process.env.NODE_ENV = 'test';
  process.env.MONGODB_URI = testDatabaseUri();
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.GEMINI_API_KEY = '';

  const mongoose = require('mongoose');
  const connectDB = require('../config/db.cjs');
  const { createApp } = require('../app.cjs');

  const server = createApp().listen(0, '127.0.0.1');
  t.after(async () => {
    try {
      await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
      if (mongoose.connection.readyState === 1) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
    }
  });
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;

  async function request(route, { status = 200, method = 'GET', body, cookie } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const response = await fetch(origin + '/api' + route, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(5_000),
    });
    const payload = response.status === 204 ? null : await response.json();
    assert.equal(response.status, status, method + ' ' + route + ': ' + (payload?.error?.code || 'unexpected status'));
    return { payload, setCookie: response.headers.get('set-cookie') };
  }

  await request('/health/ready', { status: 503 });
  await connectDB(process.env.MONGODB_URI);
  await request('/health/ready');

  const owner = { firstName: 'Demo', lastName: 'Owner', email: 'owner@example.test', password: 'test-demo-password' };
  const visitor = { ...owner, lastName: 'Visitor', email: 'visitor@example.test' };
  const { payload: { user } } = await request('/auth/register', { method: 'POST', status: 201, body: owner });
  assert.equal(user.email, owner.email);
  assert.equal(Object.hasOwn(user, 'password'), false);
  const { setCookie: ownerCookie } = await request('/auth/login', {
    method: 'POST',
    body: { email: owner.email, password: owner.password },
  });
  const { setCookie: visitorCookie } = await request('/auth/register', { method: 'POST', status: 201, body: visitor });
  assert.match(ownerCookie, /^finlens_session=/);
  assert.match(ownerCookie, /HttpOnly/i);
  assert.match(visitorCookie, /^finlens_session=/);
  const ownerSession = { cookie: ownerCookie.split(';', 1)[0] };
  const visitorSession = { cookie: visitorCookie.split(';', 1)[0] };

  const { payload: me } = await request('/auth/me', ownerSession);
  assert.equal(me.user.id, user.id);
  await request('/transactions', { status: 401 });

  const csvContent = await readFile(path.join(__dirname, '../../examples/synthetic-transactions.csv'), 'utf8');
  const { payload: upload } = await request('/transactions/upload', {
    ...ownerSession, method: 'POST', body: { csvContent },
  });
  assert.equal(upload.count, 12);
  const { payload: transactions } = await request('/transactions', ownerSession);
  assert.equal(transactions.length, 12);
  assert.deepEqual((await request('/transactions', visitorSession)).payload, []);
  const record = '/transactions/' + transactions[0]._id;
  await request(record, { ...visitorSession, method: 'DELETE', status: 404 });
  await request(record, { ...ownerSession, method: 'DELETE', status: 204 });
  assert.equal((await request('/transactions', ownerSession)).payload.length, 11);

  const { payload: loan } = await request('/loans', {
    ...ownerSession, method: 'POST', status: 201,
    body: { amount: 400_000, tenure: 24, income: 80_000, credit: 'avg', dependents: 2, disciplineScore: 70 },
  });
  assert.equal(loan.calculationSource, 'server');
  assert.equal(loan.emi, 18_736);
  assert.equal(loan.verdict, 'Eligible');
  assert.deepEqual((await request('/loans', ownerSession)).payload.map((entry) => entry._id), [loan._id]);
  assert.deepEqual((await request('/loans', visitorSession)).payload, []);
});
