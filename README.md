# Express API

This folder is the Express and MongoDB Atlas half of the CST3144 coursework. It uses the native `mongodb` driver and keeps route logic in `server.js`.

## Run locally

1. Install Node.js 18 or later.
2. In this folder, run `npm install`.
3. Add your Atlas connection string to `MONGODB_URI` in the local `.env` file. `DB_NAME` defaults to `after_school`.
4. Run `npm run seed` once only when the `lesson` collection is empty, then run `npm start`.
5. The API listens on port 3000 unless `PORT` is set.

The `.env` file is ignored by Git; do not share or commit your Atlas connection string.

The seed script refuses to add records when the `lesson` collection is already populated. It does not delete coursework data.

## Routes

- `GET /lessons` returns course details and confirmed remaining places.
- `GET /search?q=art` searches topic, location, price and spaces.
- `POST /orders` accepts lesson IDs and quantities and saves the order and stock changes in one transaction.
- `PUT /lessons/:id` updates any lesson fields. Space updates also synchronize `courseStock`; provide `expectedSpace` to make a space update conditional. An `orderId` synchronizes stock after a confirmed booking.
- `GET /enrolment/:lessonid` totals spaces purchased across saved orders.
- `GET /images/classroom.svg` serves the sample lesson image; a missing image returns JSON with status 404.

The sample course timetable, prices and descriptions are in `class-config.js`. Each course meets weekly for eight weeks, starts after 2 p.m. and has a distinct weekday/time combination. Existing lessons use matching course details without reseeding. The initial balance comes from each existing lesson's `space`, limited to five.

There is no booking calendar. Five courses start in January 2027 and five in February 2027. New confirmed course stock lives in `courseStock`; existing `classSession` and legacy orders remain untouched and cannot be mapped automatically to course enrolments. Cart items do not reserve places. Checkout transactions require Atlas or another MongoDB replica set. The unauthenticated update route is for the coursework demo, not public production use.

Requests with example bodies are in `postman/CST3144-After-School.postman_collection.json`.
