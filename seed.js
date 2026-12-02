// This script adds example lesson data once and never deletes existing records.
require('dotenv').config();

const { MongoClient } = require('mongodb');
const { classDetailsByTopic } = require('./class-config');

const databaseName = process.env.DB_NAME || 'after_school';

const baseLessonData = [
  { topic: 'Coding', location: 'Learning Lab', space: 5, icon: 'fa-solid fa-code', image: '/images/classroom.svg', teacher: { firstName: 'Ava', lastName: 'Chen' } },
  { topic: 'Robotics', location: 'Technology Room', space: 5, icon: 'fa-solid fa-robot', image: '/images/classroom.svg', teacher: { firstName: 'Ava', lastName: 'Chen' } },
  { topic: 'Art', location: 'Creative Studio', space: 5, icon: 'fa-solid fa-palette', image: '/images/classroom.svg', teacher: { firstName: 'Maya', lastName: 'Lopez' } },
  { topic: 'Drama', location: 'Main Hall', space: 5, icon: 'fa-solid fa-masks-theater', image: '/images/classroom.svg', teacher: { firstName: 'Maya', lastName: 'Lopez' } },
  { topic: 'Music', location: 'Music Room', space: 5, icon: 'fa-solid fa-music', image: '/images/classroom.svg', teacher: { firstName: 'Omar', lastName: 'Khan' } },
  { topic: 'Dance', location: 'Movement Studio', space: 5, icon: 'fa-solid fa-person', image: '/images/classroom.svg', teacher: { firstName: 'Omar', lastName: 'Khan' } },
  { topic: 'Science', location: 'Discovery Lab', space: 5, icon: 'fa-solid fa-flask', image: '/images/classroom.svg', teacher: { firstName: 'Noah', lastName: 'Patel' } },
  { topic: 'Maths', location: 'Learning Lab', space: 5, icon: 'fa-solid fa-calculator', image: '/images/classroom.svg', teacher: { firstName: 'Noah', lastName: 'Patel' } },
  { topic: 'French', location: 'Language Room', space: 5, icon: 'fa-solid fa-language', image: '/images/classroom.svg', teacher: { firstName: 'Lina', lastName: 'Haddad' } },
  { topic: 'Chess', location: 'Library Corner', space: 5, icon: 'fa-solid fa-chess-knight', image: '/images/classroom.svg', teacher: { firstName: 'Ethan', lastName: 'Cole' } }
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
