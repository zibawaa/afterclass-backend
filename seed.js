// loads the mongodb connection details from config.env or terminal env variables
// same dotenv setup we used in week 7 lab task 7.3 so no password goes on github
require("dotenv").config({ path: "./config.env" });
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_PREFIX +
  process.env.MONGODB_USERNAME + ":" +
  process.env.MONGODB_PASSWORD +
  process.env.MONGODB_URL;
const client = new MongoClient(uri);

// expanded from the 4 lab lessons to 10 lessons because the coursework brief asks for at least 10
// each lesson starts with 5 spaces and points to its svg image in the backend images folder
const lessons = [
  { id: 1001, subject: "Computer Science", location: "Hendon", price: 120, availability: 5,
    image: "images/computerScience.svg", alt: "A computer screen showing code" },
  { id: 1002, subject: "Maths", location: "Colindale", price: 80, availability: 5,
    image: "images/math.svg", alt: "Maths sigma symbol" },
  { id: 1003, subject: "Art", location: "Brent Cross", price: 90, availability: 5,
    image: "images/art.svg", alt: "A pencil for art class" },
  { id: 1004, subject: "Music", location: "Golders Green", price: 95, availability: 5,
    image: "images/music.svg", alt: "A musical note" },
  { id: 1005, subject: "Science", location: "Finchley", price: 110, availability: 5,
    image: "images/science.svg", alt: "Water molecule symbol for science class" },
  { id: 1006, subject: "English", location: "Hendon", price: 75, availability: 5,
    image: "images/english.svg", alt: "Letters for English class" },
  { id: 1007, subject: "History", location: "Edgware", price: 85, availability: 5,
    image: "images/history.svg", alt: "Roman numeral for history class" },
  { id: 1008, subject: "Drama", location: "Mill Hill", price: 100, availability: 5,
    image: "images/drama.svg", alt: "A star for drama class" },
  { id: 1009, subject: "Chess", location: "Colindale", price: 65, availability: 5,
    image: "images/chess.svg", alt: "A chess knight piece" },
  { id: 1010, subject: "Robotics", location: "Brent Cross", price: 130, availability: 5,
    image: "images/robotics.svg", alt: "A robot icon for robotics class" }
];

async function seed() {
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME || "AfterClass");
    let collection = db.collection("lessons");

    // I used a normal for loop and findOne here because it is easy to follow
    // we already have 4 lessons in atlas from earlier labs so this checks each id first
    // and only inserts the lessons that are not already in the collection
    let addedCount = 0;
    for (let i = 0; i < lessons.length; i++) {
      let existing = await collection.findOne({ id: lessons[i].id });
      if (!existing) {
        // insertOne is the same mongodb function we used in week 7 for adding a document
        await collection.insertOne(lessons[i]);
        addedCount = addedCount + 1;
      }
    }

    console.log("Added " + addedCount + " new lessons (total in script: " + lessons.length + ")");

    // make sure the orders collection exists before any POST /orders request runs
    try {
      await db.createCollection("orders");
    } catch (err) {
      // orders collection is already there so nothing else to do
    }
  } catch (err) {
    console.dir(err);
  } finally {
    // close the connection when done so the script exits cleanly
    await client.close();
  }
}

seed();
