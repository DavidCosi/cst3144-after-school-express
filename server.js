require('dotenv').config();
const express = require('express');
const path = require('path');
const { MongoClient, ObjectId } = require('mongodb');
const { classDetailsByTopic } = require('./class-config');

const app = express();
const port = process.env.PORT || 3000;
const databaseName = process.env.DB_NAME || 'after_school';
let client;
let lessons;
let orders;
let courseStock;

app.use((request, response, next) => {
  const startedAt = Date.now();
  response.on('finish', () => console.log(`${request.method} ${request.originalUrl} ${response.statusCode} ${Date.now() - startedAt}ms`));
  next();
});
app.use((request, response, next) => {
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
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
    price: lesson.price ?? details.price,
    space: Math.max(0, Math.min(5, Number.isInteger(lesson.space) ? lesson.space : 5)),
    capacity: 5
  };
}

async function currentLessons() {
  const records = await lessons.find({}).toArray();
  const stock = await courseStock.find({}).toArray();
  const byId = new Map(stock.map((item) => [item._id, item.space]));
  return records.map((record) => decorateLesson({ ...record, space: byId.has(record._id.toString()) ? byId.get(record._id.toString()) : record.space }));
}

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
    response.json(records.filter((lesson) => [lesson.topic, lesson.location, lesson.price, lesson.space].some((value) => String(value ?? '').toLowerCase().includes(query))));
  } catch (error) {
    response.status(500).json({ error: 'Could not search classes.' });
  }
});

app.post('/orders', async (request, response) => {
  const { name, phone, lessons: requested } = request.body || {};
  if (typeof name !== 'string' || !/^[A-Za-z]+$/.test(name) || typeof phone !== 'string' || !/^\d+$/.test(phone) || !Array.isArray(requested) || !requested.length || !requested.every((item) => item && ObjectId.isValid(item.lessonId) && Number.isInteger(item.spaces) && item.spaces > 0 && item.spaces <= 5) || new Set(requested.map((item) => item.lessonId)).size !== requested.length) {
    return response.status(400).json({ error: 'Enter a letters-only name, digits-only phone and valid class places.' });
  }

  const session = client.startSession();
  try {
    let result;
    let spaceUpdates;
    await session.withTransaction(async () => {
      const savedLessons = [];
      spaceUpdates = [];
      for (const item of requested) {
        const record = await lessons.findOne({ _id: new ObjectId(item.lessonId) }, { session });
        if (!record) {
          const error = new Error('That course no longer exists.');
          error.status = 409;
          throw error;
        }
        await courseStock.updateOne({ _id: item.lessonId }, { $setOnInsert: { space: decorateLesson(record).space } }, { upsert: true, session });
        const stock = await courseStock.findOneAndUpdate({ _id: item.lessonId, space: { $gte: item.spaces } }, { $inc: { space: -item.spaces } }, { returnDocument: 'after', session });
        if (!stock) {
          const error = new Error('A course no longer has enough places. Refresh the cart and try again.');
          error.status = 409;
          throw error;
        }
        const course = decorateLesson(record);
        if (!course.startDate || !course.schedule || !course.schedule.length) {
          const error = new Error('This course has no enrolment schedule.');
          error.status = 400;
          throw error;
        }
        savedLessons.push({ lessonId: record._id.toString(), topic: course.topic, location: course.location, teacher: course.teacher || null, price: course.price, startDate: course.startDate, durationWeeks: course.durationWeeks, schedule: course.schedule, spaces: item.spaces });
        spaceUpdates.push({ lessonId: record._id.toString(), space: stock.space });
      }
      result = await orders.insertOne({ name, phone, lessons: savedLessons, createdAt: new Date(), type: 'course-enrolment' }, { session });
    });
    response.status(201).json({ message: 'Order submitted.', orderId: result.insertedId, spaceUpdates });
  } catch (error) {
    console.error('Could not save order:', error.message);
    response.status(error.status || 500).json({ error: error.status ? error.message : 'Could not save the booking. No places were confirmed.' });
  } finally {
    await session.endSession();
  }
});

app.put('/lessons/:id', async (request, response) => {
  if (!ObjectId.isValid(request.params.id)) return response.status(400).json({ error: 'Lesson ID is not valid.' });
  const body = request.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) return response.status(400).json({ error: 'Send lesson fields as a JSON object.' });

  const updateFields = { ...body };
  const orderId = updateFields.orderId;
  const expectedSpace = updateFields.expectedSpace;
  const isOrderSync = Object.hasOwn(updateFields, 'orderId');
  delete updateFields._id;
  delete updateFields.orderId;
  delete updateFields.expectedSpace;

  if (isOrderSync && !ObjectId.isValid(orderId)) return response.status(400).json({ error: 'Order ID is not valid.' });
  if (isOrderSync && Object.keys(updateFields).length) return response.status(400).json({ error: 'Order synchronization cannot include lesson fields.' });
  if (!isOrderSync && !Object.keys(updateFields).length) return response.status(400).json({ error: 'Send at least one lesson field to update.' });
  if (Object.keys(updateFields).some((field) => field.startsWith('$') || field.includes('.'))) return response.status(400).json({ error: 'Lesson field names cannot contain MongoDB operators or dot notation.' });

  const hasSpaceUpdate = Object.hasOwn(updateFields, 'space');
  if (hasSpaceUpdate && (!Number.isInteger(updateFields.space) || updateFields.space < 0 || updateFields.space > 5)) return response.status(400).json({ error: 'Space must be a whole number from 0 to 5.' });
  if (expectedSpace !== undefined && (!hasSpaceUpdate || !Number.isInteger(expectedSpace) || expectedSpace < 0 || expectedSpace > 5)) return response.status(400).json({ error: 'expectedSpace must be a whole number from 0 to 5 and can only be used when updating space.' });

  const session = client.startSession();
  try {
    let updated;
    await session.withTransaction(async () => {
      const record = await lessons.findOne({ _id: new ObjectId(request.params.id) }, { session });
      if (!record) { const error = new Error('Course not found.'); error.status = 404; throw error; }
      if (isOrderSync) {
        const order = await orders.findOne({ _id: new ObjectId(orderId), 'lessons.lessonId': request.params.id, type: 'course-enrolment' }, { session });
        if (!order) { const error = new Error('Order does not contain this course.'); error.status = 400; throw error; }
      }

      if (isOrderSync || hasSpaceUpdate) {
        await courseStock.updateOne({ _id: request.params.id }, { $setOnInsert: { space: decorateLesson(record).space } }, { upsert: true, session });
      }

      if (isOrderSync) {
        const stock = await courseStock.findOne({ _id: request.params.id }, { session });
        updated = await lessons.findOneAndUpdate({ _id: record._id }, { $set: { space: stock.space } }, { returnDocument: 'after', session });
      } else {
        if (hasSpaceUpdate) {
          const stockFilter = { _id: request.params.id };
          if (expectedSpace !== undefined) stockFilter.space = expectedSpace;
          const stock = await courseStock.findOneAndUpdate(stockFilter, { $set: { space: updateFields.space } }, { returnDocument: 'after', session });
          if (!stock) { const error = new Error('The class changed. Refresh its availability and try again.'); error.status = 409; throw error; }
        }
        updated = await lessons.findOneAndUpdate({ _id: record._id }, { $set: updateFields }, { returnDocument: 'after', session });
      }
    });
    response.json(decorateLesson(updated));
  } catch (error) {
    response.status(error.status || 500).json({ error: error.status ? error.message : 'Could not update class places.' });
  } finally { await session.endSession(); }
});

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

app.use((request, response) => response.status(404).json({ error: 'Route not found.' }));

async function startServer() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before starting the API.');
  client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const database = client.db(databaseName);
  lessons = database.collection('lesson');
  orders = database.collection('order');
  courseStock = database.collection('courseStock');
  await synchronizeConfiguredLessons();
  app.listen(port, () => console.log(`After-school API listening on port ${port}`));
}

startServer().catch((error) => {
  console.error('API could not start:', error.message);
  process.exitCode = 1;
});

async function synchronizeConfiguredLessons() {
  for (const [topic, details] of Object.entries(classDetailsByTopic)) {
    await lessons.updateMany(
      { topic },
      {
        $set: {
          price: details.price,
          description: details.description,
          schedule: details.schedule,
          startDate: details.startDate,
          durationWeeks: details.durationWeeks,
          bannerTone: details.bannerTone
        }
      }
    );
  }
}
