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
- `POST /orders` saves an order.
- `PUT /lessons/:id` updates a lesson.
- `DELETE /lessons/:id` removes a lesson.
- `GET /enrolment/:lessonid` totals purchased places.
- `GET /images/classroom.svg` returns a lesson image.

use the mongodb `lesson` collection for course records and the `order` collection for saved bookings.
