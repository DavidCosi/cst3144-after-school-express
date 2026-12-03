// course details used by the api
// course descriptions, schedules, London branches and prices
const courseData = [
  ['Coding', 'Create programs and solve creative coding challenges.', 'Monday', 1, '15:00', '16:00', '2027-01-04', 'coding', 450],
  ['Robotics', 'Build and test robots while exploring code and engineering.', 'Tuesday', 2, '15:00', '16:00', '2027-01-05', 'robotics', 500],
  ['Art', 'Explore drawing, colour and mixed media in a creative studio.', 'Wednesday', 3, '15:00', '16:00', '2027-01-06', 'art', 350],
  ['Drama', 'Build confidence through storytelling and improvisation.', 'Thursday', 4, '15:00', '16:00', '2027-01-07', 'drama', 325],
  ['Music', 'Explore rhythm, listening and musical expression.', 'Friday', 5, '15:00', '16:00', '2027-01-08', 'music', 400],
  ['Dance', 'Learn movement patterns and create short routines.', 'Monday', 1, '16:15', '17:15', '2027-02-01', 'dance', 375],
  ['Science', 'Test ideas through hands-on experiments and observation.', 'Tuesday', 2, '16:15', '17:15', '2027-02-02', 'science', 450],
  ['Maths', 'Strengthen problem-solving with puzzles and practical challenges.', 'Wednesday', 3, '16:15', '17:15', '2027-02-03', 'maths', 300],
  ['French', 'Practise everyday French through games and conversations.', 'Thursday', 4, '16:15', '17:15', '2027-02-04', 'french', 325],
  ['Chess', 'Learn tactics, plan ahead and enjoy friendly games.', 'Friday', 5, '16:15', '17:15', '2027-02-05', 'chess', 300]
];

const londonLocationsByTopic = {
  Coding: 'Central London — One Canada Square, Room 301',
  Robotics: 'East London — Here East, Room 204',
  Art: 'West London — Television Centre, Room 112',
  Drama: 'Central London — Royal Festival Hall, Room 105',
  Music: 'East London — Queen Elizabeth Olympic Park, Room 203',
  Dance: 'West London — Hammersmith Town Hall, Room 118',
  Science: 'Central London — The Shard, Room 302',
  Maths: 'East London — Canary Wharf, Room 221',
  French: 'West London — Olympia London, Room 306',
  Chess: 'Central London — Paternoster Square, Room 108'
};

const classDetailsByTopic = {};
for (const course of courseData) {
  const [topic, description, day, weekday, startTime, endTime, startDate, bannerTone, price] = course;
  classDetailsByTopic[topic] = {
    description,
    schedule: [{ day, weekday, startTime, endTime }],
    startDate,
    durationWeeks: 8,
    price,
    bannerTone,
    location: londonLocationsByTopic[topic]
  };
}

module.exports = { classDetailsByTopic, londonLocationsByTopic };
