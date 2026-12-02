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

const classDetailsByTopic = Object.fromEntries(courseData.map(([topic, description, day, weekday, startTime, endTime, startDate, bannerTone, price]) => [topic, {
  description,
  schedule: [{ day, weekday, startTime, endTime }],
  startDate,
  durationWeeks: 8,
  price,
  bannerTone
}]));

module.exports = { classDetailsByTopic };
