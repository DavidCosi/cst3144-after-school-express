// this script adds example lesson data once without replacing existing records
require('dotenv').config();

const { MongoClient } = require('mongodb');
const { classDetailsByTopic } = require('./class-config');

const databaseName = process.env.DB_NAME || 'after_school';

const baseLessonData = [
  { topic: 'Coding', location: 'Central London — One Canada Square, Room 301', space: 5, icon: 'fa-solid fa-code', image: '/images/classroom.svg', teacher: { firstName: 'Ava', lastName: 'Chen' } },
  { topic: 'Robotics', location: 'East London — Here East, Room 204', space: 5, icon: 'fa-solid fa-robot', image: '/images/classroom.svg', teacher: { firstName: 'Ava', lastName: 'Chen' } },
  { topic: 'Art', location: 'West London — Television Centre, Room 112', space: 5, icon: 'fa-solid fa-palette', image: '/images/classroom.svg', teacher: { firstName: 'Maya', lastName: 'Lopez' } },
  { topic: 'Drama', location: 'Central London — Royal Festival Hall, Room 105', space: 5, icon: 'fa-solid fa-masks-theater', image: '/images/classroom.svg', teacher: { firstName: 'Maya', lastName: 'Lopez' } },
  { topic: 'Music', location: 'East London — Queen Elizabeth Olympic Park, Room 203', space: 5, icon: 'fa-solid fa-music', image: '/images/classroom.svg', teacher: { firstName: 'Omar', lastName: 'Khan' } },
  { topic: 'Dance', location: 'West London — Hammersmith Town Hall, Room 118', space: 5, icon: 'fa-solid fa-person', image: '/images/classroom.svg', teacher: { firstName: 'Omar', lastName: 'Khan' } },
  { topic: 'Science', location: 'Central London — The Shard, Room 302', space: 5, icon: 'fa-solid fa-flask', image: '/images/classroom.svg', teacher: { firstName: 'Noah', lastName: 'Patel' } },
  { topic: 'Maths', location: 'East London — Canary Wharf, Room 221', space: 5, icon: 'fa-solid fa-calculator', image: '/images/classroom.svg', teacher: { firstName: 'Noah', lastName: 'Patel' } },
  { topic: 'French', location: 'West London — Olympia London, Room 306', space: 5, icon: 'fa-solid fa-language', image: '/images/classroom.svg', teacher: { firstName: 'Lina', lastName: 'Haddad' } },
  { topic: 'Chess', location: 'Central London — Paternoster Square, Room 108', space: 5, icon: 'fa-solid fa-chess-knight', image: '/images/classroom.svg', teacher: { firstName: 'Ethan', lastName: 'Cole' } }
];

const lessonData = baseLessonData.map((lesson) => ({
  ...lesson,
  ...classDetailsByTopic[lesson.topic],
  capacity: lesson.space
}));

async function seedLessons() {
  const connectionString = process.env.MONGODB_URI;

  if (!connectionString) {
    throw new Error('Set MONGODB_URI before seeding the database.');
  }

  const client = new MongoClient(connectionString);

  try {
    await client.connect();
    const collection = client.db(databaseName).collection('lesson');
    const existingLessonCount = await collection.countDocuments();

    if (existingLessonCount > 0) {
      throw new Error(`The lesson collection already has ${existingLessonCount} records. Seeding stopped without changing them.`);
    }

    const result = await collection.insertMany(lessonData);
    console.log(`Added ${result.insertedCount} lessons, each with five spaces.`);
  } finally {
    await client.close();
  }
}

seedLessons().catch((error) => {
  console.error('Seed stopped:', error.message);
  process.exitCode = 1;
});
