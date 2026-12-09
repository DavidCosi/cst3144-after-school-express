# Express API

this is the back end for the after-school app.

## links

- github repository: https://github.com/DavidCosi/cst3144-after-school-express
- live api: https://m00979561-after-school.onrender.com
- lessons: https://m00979561-after-school.onrender.com/lessons

## run locally

1. install node.js.
2. run `npm install`.
3. add `MONGODB_URI` and `DB_NAME=after_school` to a local `.env` file.
4. run `npm run seed` once if the lesson collection is empty.
5. run `npm start`.

## main routes

- `GET /` shows a short api message.
- `GET /lessons` returns all lessons.
- `GET /search?q=text` searches lesson text and numbers.
- `POST /orders` saves an order and reserves its places together in one MongoDB transaction. It returns 409 if a lesson is missing or lacks places.
- `PUT /lessons/:id` updates lesson details. Send `{ "orderId": "..." }` to confirm an order's lesson without changing its places again. Manual `{ "space": 4 }` updates are available from Postman; browser checkouts must use `orderId` to avoid stale counts.
- `GET /booking-status` confirms which booking update is deployed.
- `DELETE /lessons/:id` removes a lesson.
- `GET /enrolment/:lessonid` totals purchased places.
- `GET /images/classroom.svg` returns a lesson image.

use the mongodb `lesson` collection for course records and the `order` collection for saved bookings. The database must support transactions (an Atlas replica set or sharded cluster). Existing order records and existing lesson availability are not recalculated.

## isolated booking tests

Start a local MongoDB replica set on `127.0.0.1:27777` named `clickytest`, then run `npm run test:booking`. The test uses a uniquely named temporary local database, not the Atlas URI in `.env`, and removes only that temporary database afterwards.
