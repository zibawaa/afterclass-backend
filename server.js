var express = require("express");
var cors = require("cors");
var path = require("path");
require("dotenv").config({ path: "./config.env" });

// MongoDB connection setup (credentials come from environment variables)
const { MongoClient, ObjectId } = require("mongodb");
const uri = process.env.MONGODB_PREFIX +
  process.env.MONGODB_USERNAME + ":" +
  process.env.MONGODB_PASSWORD +
  process.env.MONGODB_URL;
const client = new MongoClient(uri);
const db = client.db(process.env.DB_NAME || "AfterClass");

var app = express();

app.use(cors());
app.use(express.json());

// Logger middleware: runs for every request, logs time, method and url, then passes on
app.use(function(request, response, next) {
  console.log("[" + new Date().toISOString() + "] " + request.method + " " + request.url);
  next();
});

// Static file middleware: serves lesson images from the images folder
app.use("/images", express.static(path.resolve(__dirname, "images")));

// Reached only if express.static did not find the file
app.use("/images", function(request, response) {
  response.status(404).send("Image not found: " + request.url);
});

app.get("/lessons", async function(request, response) {
  let collection = await db.collection("lessons");
  let results = await collection.find({}).toArray();
  response.json(results);
});

// search route for the challenge task: searches lessons on the back-end using query parameter ?q=
// I kept this simple with find({}) and a normal for loop so it checks subject, location, price and availability
app.get("/search", async function(request, response) {
  let query = request.query.q;
  let searchTerm = "";
  if (query) {
    searchTerm = query.trim().toLowerCase();
  }

  let collection = await db.collection("lessons");
  let allLessons = await collection.find({}).toArray();

  // if nothing was typed, just send back all lessons
  if (searchTerm === "") {
    response.json(allLessons);
    return;
  }

  // convert price and availability to strings so searching a number like "8" matches 80 and 85 too
  let results = [];
  for (let i = 0; i < allLessons.length; i++) {
    let lesson = allLessons[i];
    let subjectMatch = lesson.subject.toLowerCase().includes(searchTerm);
    let locationMatch = lesson.location.toLowerCase().includes(searchTerm);
    let priceMatch = String(lesson.price).includes(searchTerm);
    let spacesMatch = String(lesson.availability).includes(searchTerm);

    if (subjectMatch || locationMatch || priceMatch || spacesMatch) {
      results.push(lesson);
    }
  }

  response.json(results);
});

// returns all teachers from mongodb so the front-end can show teacher names and the teacher dropdown
app.get("/teachers", async function(request, response) {
  let collection = await db.collection("teachers");
  let results = await collection.find({}).toArray();
  response.json(results);
});

// returns all lessons taught by one teacher using the teacherId field on each lesson
// I used a route parameter :id here like we practised in week 5 bonus task 5.6
app.get("/teachers/:id/lessons", async function(request, response) {
  let teacherId = Number(request.params.id);
  if (isNaN(teacherId)) {
    response.status(400).json({ error: "Invalid teacher id" });
    return;
  }

  let collection = await db.collection("lessons");
  let results = await collection.find({ teacherId: teacherId }).toArray();
  response.json(results);
});

// enrolment challenge route: returns how many slots have been purchased for one lesson
// works whether the url uses the numeric lesson id (like 1001) or the mongodb _id
app.get("/enrolment/:lessonid", async function(request, response) {
  let paramId = request.params.lessonid;
  let lessonsCollection = await db.collection("lessons");
  let lesson = null;

  // check for a 24-character mongodb ObjectId first, otherwise search by the numeric id field
  if (paramId.length === 24 && ObjectId.isValid(paramId)) {
    lesson = await lessonsCollection.findOne({ _id: new ObjectId(paramId) });
  } else if (!isNaN(Number(paramId))) {
    lesson = await lessonsCollection.findOne({ id: Number(paramId) });
  }

  if (!lesson) {
    response.status(404).json({ error: "Lesson not found" });
    return;
  }

  // I looped through the orders collection and counted every time this lesson appears in lessonIDs
  // because our front-end pushes a lesson id into the cart once per slot purchased
  let ordersCollection = await db.collection("orders");
  let allOrders = await ordersCollection.find({}).toArray();
  let enrolment = 0;

  for (let i = 0; i < allOrders.length; i++) {
    let order = allOrders[i];
    if (Array.isArray(order.lessonIDs)) {
      for (let j = 0; j < order.lessonIDs.length; j++) {
        let bookedId = order.lessonIDs[j];
        if (String(bookedId) === String(lesson.id) || String(bookedId) === String(lesson._id)) {
          enrolment = enrolment + 1;
        }
      }
    }
  }

  response.json({
    lessonId: lesson.id,
    subject: lesson.subject,
    enrolment: enrolment
  });
});

app.post("/orders", async function(request, response) {
  var order = request.body;

  // simple check before saving so missing fields or a missing lessonIDs array cannot crash the server
  if (!order || !order.name || !order.phone || !Array.isArray(order.lessonIDs) || order.lessonIDs.length === 0) {
    response.status(400).json({ error: "Order must include name, phone and a non-empty lessonIDs array" });
    return;
  }

  console.log("New order received: name=" + order.name + ", phone=" + order.phone +
    ", lessonIDs=[" + order.lessonIDs.join(", ") + "], spaces=" + order.spaces);
  let collection = await db.collection("orders");
  let result = await collection.insertOne(order);
  response.json(result);
});

// Updates any attributes of a lesson, e.g. { "availability": 3 }
app.put("/lessons/:_id", async function(request, response) {
  let tempid = request.params._id;

  // check the id format first because new ObjectId() throws an error if the id is not 24 hex characters
  if (!ObjectId.isValid(tempid)) {
    response.status(400).json({ error: "Invalid lesson id" });
    return;
  }

  let collection = await db.collection("lessons");
  const query = { _id: new ObjectId(tempid) };
  const updates = { $set: request.body };
  let result = await collection.updateOne(query, updates);

  if (result.matchedCount === 0) {
    response.status(404).json({ error: "Lesson not found" });
    return;
  }

  response.json(result);
});

app.use(function(request, response) {
  response.status(404).send("Page Not Found!");
});

const port = process.env.PORT || 3000;
app.listen(port, function() {
  console.log("App started on port " + port);
});
