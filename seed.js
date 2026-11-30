// loads mongodb details from env variables
require("dotenv").config({ path: "./config.env" });
const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_PREFIX +
  process.env.MONGODB_USERNAME + ":" +
  process.env.MONGODB_PASSWORD +
  process.env.MONGODB_URL;
const client = new MongoClient(uri);

// teachers list (linked to lessons using teacherId)
const teachers = [
  { id: 1, firstName: "Sarah", lastName: "Patel" },
  { id: 2, firstName: "David", lastName: "Okafor" },
  { id: 3, firstName: "Hannah", lastName: "Clarke" },
  { id: 4, firstName: "Omar", lastName: "Hassan" },
  { id: 5, firstName: "Emily", lastName: "Wright" }
];

// 10 lessons, each starting with 5 spaces
const lessons = [
  { id: 1001, subject: "Computer Science", location: "Hendon", price: 120, availability: 5, teacherId: 1,
    image: "images/computerScience.svg", alt: "A computer screen showing code" },
  { id: 1002, subject: "Maths", location: "Colindale", price: 80, availability: 5, teacherId: 2,
    image: "images/math.svg", alt: "Maths sigma symbol" },
  { id: 1003, subject: "Art", location: "Brent Cross", price: 90, availability: 5, teacherId: 3,
    image: "images/art.svg", alt: "A pencil for art class" },
  { id: 1004, subject: "Music", location: "Golders Green", price: 95, availability: 5, teacherId: 4,
    image: "images/music.svg", alt: "A musical note" },
  { id: 1005, subject: "Science", location: "Finchley", price: 110, availability: 5, teacherId: 2,
    image: "images/science.svg", alt: "Water molecule symbol for science class" },
  { id: 1006, subject: "English", location: "Hendon", price: 75, availability: 5, teacherId: 5,
    image: "images/english.svg", alt: "Letters for English class" },
  { id: 1007, subject: "History", location: "Edgware", price: 85, availability: 5, teacherId: 5,
    image: "images/history.svg", alt: "Roman numeral for history class" },
  { id: 1008, subject: "Drama", location: "Mill Hill", price: 100, availability: 5, teacherId: 3,
    image: "images/drama.svg", alt: "A star for drama class" },
  { id: 1009, subject: "Chess", location: "Colindale", price: 65, availability: 5, teacherId: 2,
    image: "images/chess.svg", alt: "A chess knight piece" },
  { id: 1010, subject: "Robotics", location: "Brent Cross", price: 130, availability: 5, teacherId: 1,
    image: "images/robotics.svg", alt: "A robot icon for robotics class" }
];

async function seed() {
  try {
    await client.connect();
    const db = client.db(process.env.DB_NAME || "AfterClass");

    // add teachers if they are not already in mongodb
    let teachersCollection = db.collection("teachers");
    let addedTeachers = 0;
    for (let i = 0; i < teachers.length; i++) {
      let existingTeacher = await teachersCollection.findOne({ id: teachers[i].id });
      if (!existingTeacher) {
        await teachersCollection.insertOne(teachers[i]);
        addedTeachers = addedTeachers + 1;
      }
    }
    console.log("Added " + addedTeachers + " new teachers (total in script: " + teachers.length + ")");

    let collection = db.collection("lessons");

    // add missing lessons, or add teacherId to old ones
    let addedCount = 0;
    let updatedCount = 0;
    for (let i = 0; i < lessons.length; i++) {
      let existing = await collection.findOne({ id: lessons[i].id });
      if (!existing) {
        // add new lesson
        await collection.insertOne(lessons[i]);
        addedCount = addedCount + 1;
      } else if (existing.teacherId !== lessons[i].teacherId) {
        // add teacherId to lessons that were already in atlas
        await collection.updateOne(
          { id: lessons[i].id },
          { $set: { teacherId: lessons[i].teacherId } }
        );
        updatedCount = updatedCount + 1;
      }
    }

    console.log("Added " + addedCount + " new lessons, updated " + updatedCount + " lessons with teacherId");

    // make sure the orders collection exists
    try {
      await db.createCollection("orders");
    } catch (err) {
      // already exists
    }
  } catch (err) {
    console.dir(err);
  } finally {
    // close database connection
    await client.close();
  }
}

seed();
