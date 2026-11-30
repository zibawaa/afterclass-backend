var express = require("express");
var cors = require("cors");
var path = require("path");
require("dotenv").config({ path: "./config.env" });

// mongodb connection using env variables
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

// logger middleware: prints every request to the console
app.use(function(request, response, next) {
  console.log("[" + new Date().toISOString() + "] " + request.method + " " + request.url);
  next();
});

// static middleware: serves lesson images from the images folder
app.use("/images", express.static(path.resolve(__dirname, "images")));

// runs if the image file was not found
app.use("/images", function(request, response) {
  response.status(404).send("Image not found: " + request.url);
});

app.get("/lessons", async function(request, response) {
  let collection = await db.collection("lessons");
  let results = await collection.find({}).toArray();
  response.json(results);
});

// search lessons across subject, location, price and spaces
app.get("/search", async function(request, response) {
  let query = request.query.q;
  let searchTerm = "";
  if (query) {
    searchTerm = query.trim().toLowerCase();
  }

  let collection = await db.collection("lessons");
  let allLessons = await collection.find({}).toArray();

  // send all lessons if search is empty
  if (searchTerm === "") {
    response.json(allLessons);
    return;
  }

  // turn price and availability into text so number searches work too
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

// get all teachers
app.get("/teachers", async function(request, response) {
  let collection = await db.collection("teachers");
  let results = await collection.find({}).toArray();
  response.json(results);
});

// get all lessons taught by one teacher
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

// get how many spaces have been booked for one lesson
app.get("/enrolment/:lessonid", async function(request, response) {
  let paramId = request.params.lessonid;
  let lessonsCollection = await db.collection("lessons");
  let lesson = null;

  // works with both mongodb _id and our lesson id (like 1001)
  if (paramId.length === 24 && ObjectId.isValid(paramId)) {
    lesson = await lessonsCollection.findOne({ _id: new ObjectId(paramId) });
  } else if (!isNaN(Number(paramId))) {
    lesson = await lessonsCollection.findOne({ id: Number(paramId) });
  }

  if (!lesson) {
    response.status(404).json({ error: "Lesson not found" });
    return;
  }

  // count how many times this lesson appears in all orders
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

  // stop bad requests from crashing the server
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

// update any field of a lesson, e.g. availability
app.put("/lessons/:_id", async function(request, response) {
  let tempid = request.params._id;

  // check the id is valid before using ObjectId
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
