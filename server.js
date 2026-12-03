// setup and database collections
require('dotenv').config();
const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');
const { classDetailsByTopic, londonLocationsByTopic } = require('./class-config');

// load local settings and create the express app
const app = express();
const port = process.env.PORT || 3000;
const databaseName = process.env.DB_NAME || 'after_school';
let client;
let lessons;
let orders;

// log each request and allow browser requests
app.use((request, response, next) => {
  const startedAt = Date.now();
  response.on('finish', () => {
    console.log(`${request.method} ${request.originalUrl} ${response.statusCode} ${Date.now() - startedAt}ms`);
  });
  next();
});
app.use((request, response, next) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (request.method === 'OPTIONS') return response.sendStatus(204);
  next();
});
app.use(express.json());
app.use('/images', express.static(path.join(__dirname, 'images')));
app.use('/images', (request, response) => response.status(404).json({ error: 'Lesson image not found.', requestedPath: request.originalUrl }));

function decorateLesson(lesson) {
  const details = classDetailsByTopic[lesson.topic] || {};
  return {
    ...details,
    ...lesson,
    location: londonLocationsByTopic[lesson.topic] || lesson.location,
    price: lesson.price ?? details.price,
    space: Math.max(0, Math.min(5, Number.isInteger(lesson.space) ? lesson.space : 5)),
    capacity: 5
  };
}

async function currentLessons() {
  const records = await lessons.find({}).toArray();
  return records.map((record) => decorateLesson(record));
}

/* Routes */
// get and search lessons
app.get('/lessons', async (request, response) => {
  try {
    response.json(await currentLessons());
  } catch (error) {
    response.status(500).json({ error: 'Could not load classes.' });
  }
});

app.get('/search', async (request, response) => {
  try {
    const query = String(request.query.q || '').trim().toLowerCase();
    const records = await currentLessons();
    const results = records.filter((lesson) => {
      const fields = [lesson.topic, lesson.location, lesson.price, lesson.space];
      return fields.some((value) => String(value ?? '').toLowerCase().includes(query));
    });
    response.json(results);
  } catch (error) {
    response.status(500).json({ error: 'Could not search classes.' });
  }
});

// save a booking with insertOne
app.post('/orders', async (request, response, next) => {
  const { name, phone, lessons: requested } = request.body || {};

  if (typeof name !== 'string' || !/^[A-Za-z]+$/.test(name) ||
      typeof phone !== 'string' || !/^\d+$/.test(phone) ||
      !Array.isArray(requested) || requested.length === 0) {
    return response.status(400).send({ msg: 'Enter a letters-only name, digits-only phone and at least one lesson.' });
  }

  try {
    for (const item of requested) {
      if (!item || !ObjectId.isValid(item.lessonId) || !Number.isInteger(item.spaces) || item.spaces <= 0) {
        return response.status(400).send({ msg: 'Each lesson needs a valid id and positive place count.' });
      }
    }

    const result = await orders.insertOne({
      name,
      phone,
      lessons: requested,
      createdAt: new Date()
    });

    response.status(201).send({ msg: 'success', orderId: result.insertedId });
  } catch (error) {
    next(error);
  }
});

// update lesson details or places
app.put('/lessons/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).send({ msg: 'Invalid ObjectId' });
    }

    const result = await lessons.updateOne(
      { _id: new ObjectId(request.params.id) },
      { $set: request.body }
    );

    response.send(result.matchedCount === 1 ? { msg: 'success' } : { msg: 'error' });
  } catch (error) {
    next(error);
  }
});

app.delete('/lessons/:id', async (request, response, next) => {
  try {
    if (!ObjectId.isValid(request.params.id)) {
      return response.status(400).send({ msg: 'Invalid ObjectId' });
    }

    const result = await lessons.deleteOne({ _id: new ObjectId(request.params.id) });
    response.send(result.deletedCount === 1 ? { msg: 'success' } : { msg: 'error' });
  } catch (error) {
    next(error);
  }
});

// count purchased places for one lesson
app.get('/enrolment/:lessonid', async (request, response) => {
  if (!ObjectId.isValid(request.params.lessonid)) return response.status(400).json({ error: 'Lesson ID is not valid.' });
  try {
    const records = await orders.find({ 'lessons.lessonId': request.params.lessonid }).toArray();
    const spacesPurchased = records.reduce((total, order) => total + order.lessons.filter((item) => item.lessonId === request.params.lessonid).reduce((sum, item) => sum + (Number(item.spaces) || 0), 0), 0);
    response.json({ lessonId: request.params.lessonid, spacesPurchased });
  } catch (error) {
    response.status(500).json({ error: 'Could not load enrolment.' });
  }
});

// taught root route
app.get('/', (request, response) => {
  response.send('After-school API. Use /lessons to view available classes.');
});

// central error middleware
app.use((error, request, response, next) => {
  console.error(error);
  response.status(error.status || 500).send({ msg: error.message || 'Server error.' });
});

/* Database startup */
// connect to mongodb and start the api
async function startServer() {
  // MongoDB connection setup
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before starting the API.');
  client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const database = client.db(databaseName);
  lessons = database.collection('lesson');
  orders = database.collection('order');
  app.listen(port, () => console.log(`After-school API listening on port ${port}`));
}

startServer().catch((error) => {
  console.error('API could not start:', error.message);
  process.exitCode = 1;
});
