# CST3144 After-School Express API

Express and MongoDB Atlas backend for the coursework.

## Live links

- Express repository: https://github.com/DavidCosi/cst3144-after-school-express
- Render API: https://m00979561-after-school.onrender.com
- Live lessons route: https://m00979561-after-school.onrender.com/lessons
- Vue Pages app: https://davidcosi.github.io/cst3144-after-school-vue/

## Run locally

1. Install Node.js 18 or later.
2. Run `npm install` inside this folder.
3. Add `MONGODB_URI` and `DB_NAME=after_school` to the local `.env` file.
4. Run `npm run seed` once only if the `lesson` collection is empty.
5. Run `npm start`.

Do not commit `.env`, MongoDB credentials or `node_modules`.

## API routes

- `GET /` returns a short API instruction.
- `GET /lessons` returns all lessons.
- `GET /search?q=text` searches topic, location, price and available places.
- `POST /orders` validates the name, phone and lessons, then saves the order with `insertOne`.
- `PUT /lessons/:id` updates lesson fields or available places with `updateOne` and `$set`.
- `DELETE /lessons/:id` removes one lesson with `deleteOne`.
- `GET /enrolment/:lessonid` totals purchased spaces for one lesson.
- `GET /images/classroom.svg` serves the lesson image.
- A missing image returns JSON with status 404.

## MongoDB

The API uses the native `mongodb` Node.js driver. It uses:

- `lesson` collection for course records and available places.
- `order` collection for customer name, phone, lesson IDs and purchased places.

The logger prints the request method, URL, status code and response time. CORS allows frontend requests, and static middleware serves the `images` folder.

## Render environment

Set these variables in Render:

- `MONGODB_URI` = the MongoDB Atlas connection string
- `DB_NAME` = `after_school`

Render supplies `PORT`; do not add it manually unless needed for a custom setup.
