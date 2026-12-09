// Integration tests: start a local replica set named clickytest on port 27777 first.
// This script only connects to localhost and creates a unique disposable database.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const path = require('node:path');
const net = require('node:net');
const { MongoClient, ObjectId } = require('mongodb');
const uri = 'mongodb://127.0.0.1:27777/?replicaSet=clickytest';
const dbName = `booking_test_${randomBytes(8).toString('hex')}`;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function run() {
  const port = await new Promise((resolve, reject) => {
    const socket = net.createServer();
    socket.once('error', reject);
    socket.listen(0, '127.0.0.1', () => { const port = socket.address().port; socket.close(() => resolve(port)); });
  });
  const base = `http://127.0.0.1:${port}`;
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  await client.connect();
  const db = client.db(dbName);
  const lessons = db.collection('lesson');
  const orders = db.collection('order');
  const ids = Array.from({ length: 4 }, () => new ObjectId());
  await lessons.insertMany(ids.map((_id) => ({ _id, topic: 'Test', space: 5 })));
  const server = spawn(process.execPath, ['server.js'], {
    cwd: path.join(__dirname, '..'),
    env: { ...process.env, MONGODB_URI: uri, DB_NAME: dbName, PORT: String(port) },
    stdio: 'ignore'
  });
  async function request(method, route, body, origin) {
    const result = await fetch(base + route, {
      method, headers: { 'Content-Type': 'application/json', ...(origin ? { Origin: origin } : {}) },
      body: JSON.stringify(body)
    });
    return { status: result.status, body: await result.json() };
  }
  const item = (index, spaces = 1) => ({ lessonId: ids[index].toHexString(), spaces });
  const post = (items) => request('POST', '/orders', { name: 'Test', phone: '000000', lessons: items });
  const space = async (index) => (await lessons.findOne({ _id: ids[index] })).space;
  try {
    for (let i = 0; i < 60; i++) {
      try { await fetch(base + '/'); break; } catch (error) { if (i === 59) throw error; await wait(200); }
    }
    let result = await post([item(0)]);
    assert.equal(result.status, 201);
    const orderId = result.body.orderId;
    assert.equal(await space(0), 4);
    for (let i = 0; i < 3; i++) assert.equal((await request('PUT', `/lessons/${ids[0]}`, { orderId })).status, 200);
    assert.equal(await space(0), 4);
    assert.equal((await lessons.findOne({ _id: ids[0] })).orderId, undefined);
    assert.equal((await request('PUT', `/lessons/${ids[1]}`, { orderId })).status, 404);
    assert.equal((await request('PUT', `/lessons/${ids[0]}`, { orderId, space: 0 })).status, 400);
    assert.equal((await request('PUT', `/lessons/${ids[0]}`, { space: 2 }, 'https://davidcosi.github.io')).status, 409);
    assert.equal(await space(0), 4);
    assert.equal((await post([item(1, 2), item(0, 5)])).status, 409);
    assert.equal(await space(1), 5);
    result = await post([item(1, 2), item(1, 3)]);
    assert.equal(result.status, 201);
    assert.equal(await space(1), 0);
    assert.equal((await orders.findOne({ _id: new ObjectId(result.body.orderId) })).lessons.length, 1);
    const competing = await Promise.all(Array.from({ length: 12 }, () => post([item(2)])));
    assert.equal(competing.filter((r) => r.status === 201).length, 5);
    assert.equal(competing.filter((r) => r.status === 409).length, 7);
    assert.equal(await space(2), 0);
    assert.equal((await request('PUT', `/lessons/${ids[0]}`, { space: 6 })).status, 400);
    assert.equal((await request('PUT', `/lessons/${ids[0]}`, { location: 'Test Room' })).status, 200);
    assert.equal((await request('PUT', `/lessons/${ids[0]}`, { space: 3 })).status, 200);
    const count = await orders.countDocuments();
    await db.command({ collMod: 'order', validator: { $jsonSchema: { required: ['intentionallyMissing'] } } });
    assert.equal((await post([item(3)])).status, 500);
    assert.equal(await space(3), 5);
    assert.equal(await orders.countDocuments(), count);
    console.log('Booking tests passed: reservations, sync, rollback, concurrent orders and manual updates.');
  } finally {
    server.kill('SIGTERM');
    await db.dropDatabase();
    await client.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
