# AfterClass Backend (CST3144)

Express.js REST API for the AfterClass app, using the native MongoDB Node.js driver and MongoDB Atlas.

## Links
- **[Vue.js App] GitHub Repository:** https://github.com/zibawaa/afterclass-frontend
- **[Vue.js App] GitHub Pages:** https://zibawaa.github.io/afterclass-frontend/
- **[Express.js App] GitHub Repository:** https://github.com/zibawaa/afterclass-backend
- **[Express.js App] Render lessons route:** https://m00932446-after-school.onrender.com/lessons

## API Routes
- `GET /lessons` — returns all lessons
- `GET /images/:file` — serves lesson SVG images (returns 404 message if missing)
- `GET /search?q=<term>` — searches lessons across subject, location, price and availability
- `GET /teachers` — returns all teachers
- `GET /teachers/:id/lessons` — returns all lessons taught by a teacher
- `GET /enrolment/:lessonid` — returns total purchased slots for a lesson
- `POST /orders` — validates and saves a new order to the `orders` collection
- `PUT /lessons/:_id` — updates attributes on a lesson document

## Configuration

No credentials are stored in this repository. The server reads these environment variables
(on Render they are set in the service's Environment settings):

- `MONGODB_PREFIX` e.g. `mongodb+srv://`
- `MONGODB_USERNAME`
- `MONGODB_PASSWORD`
- `MONGODB_URL` e.g. `@cluster.xxxxx.mongodb.net/`
- `DB_NAME` (defaults to `AfterClass`)

## Run

    npm install
    node server.js

## Postman

`postman/AfterClass.postman_collection.json` and `postman/AfterClass-Render.postman_environment.json`
can be imported into Postman. The collection tests GET /lessons, static images (found and not found),
GET /search, GET /teachers, GET /teachers/:id/lessons, POST /orders, GET /enrolment/:lessonid and PUT /lessons/:_id.

## Database export

With the environment variables set, `node export-db.js` writes each collection to `db-export/`.
