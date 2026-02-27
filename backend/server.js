import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { calculateSuccessProbability } from "./predictionEngine.js";
import { query } from "./db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const corsOrigin = process.env.CORS_ORIGIN || "http://localhost:3000";

app.use(
  cors({
    origin: corsOrigin,
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Student Performance Prediction API" });
});

app.post("/api/predict", async (req, res) => {
  try {
    const {
      attendance,
      studyHours,
      internalScore,
      studentName,
      teacherName,
      feedback,
    } = req.body || {};

    if (
      attendance === undefined ||
      studyHours === undefined ||
      internalScore === undefined
    ) {
      return res.status(400).json({
        error: "attendance, studyHours, and internalScore are required",
      });
    }

    const successProbability = calculateSuccessProbability({
      attendance,
      studyHours,
      internalScore,
    });

    const insertQuery = `
      INSERT INTO predictions (
        attendance,
        study_hours,
        internal_score,
        success_probability,
        student_name,
        teacher_name,
        feedback
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING
        id,
        attendance,
        study_hours AS "studyHours",
        internal_score AS "internalScore",
        success_probability AS "successProbability",
        student_name AS "studentName",
        teacher_name AS "teacherName",
        feedback,
        created_at AS "createdAt";
    `;

    const values = [
      Number(attendance),
      Number(studyHours),
      Number(internalScore),
      successProbability,
      studentName || null,
      teacherName || null,
      feedback || null,
    ];

    const result = await query(insertQuery, values);
    const row = result.rows[0];

    res.status(201).json({
      prediction: row,
    });
  } catch (err) {
    console.error("Error in /api/predict:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.get("/api/history", async (req, res) => {
  try {
    const historyQuery = `
      SELECT
        id,
        attendance,
        study_hours AS "studyHours",
        internal_score AS "internalScore",
        success_probability AS "successProbability",
        student_name AS "studentName",
        teacher_name AS "teacherName",
        feedback,
        created_at AS "createdAt"
      FROM predictions
      ORDER BY created_at DESC
      LIMIT 50;
    `;

    const result = await query(historyQuery);

    res.json({
      history: result.rows,
    });
  } catch (err) {
    console.error("Error in /api/history:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Update or add feedback for a specific prediction
app.post("/api/predictions/:id/feedback", async (req, res) => {
  try {
    const { id } = req.params;
    const { feedback } = req.body || {};

    const updateQuery = `
      UPDATE predictions
      SET feedback = $1
      WHERE id = $2
      RETURNING
        id,
        attendance,
        study_hours AS "studyHours",
        internal_score AS "internalScore",
        success_probability AS "successProbability",
        student_name AS "studentName",
        teacher_name AS "teacherName",
        feedback,
        created_at AS "createdAt";
    `;

    const result = await query(updateQuery, [feedback || null, id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Prediction not found" });
    }

    res.json({ prediction: result.rows[0] });
  } catch (err) {
    console.error("Error in /api/predictions/:id/feedback:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Fetch recent events for student dashboard
app.get("/api/events", async (req, res) => {
  try {
    const eventsQuery = `
      SELECT
        id,
        title,
        event_type AS "eventType",
        description,
        event_date AS "eventDate",
        audience_role AS "audienceRole",
        created_by AS "createdBy",
        created_at AS "createdAt"
      FROM events
      ORDER BY COALESCE(event_date, created_at) DESC
      LIMIT 50;
    `;

    const result = await query(eventsQuery);
    res.json({ events: result.rows });
  } catch (err) {
    console.error("Error in /api/events:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

// Teacher portal: create announcement that also surfaces as an event
app.post("/api/teacher/announcements", async (req, res) => {
  try {
    const {
      title,
      category, // Lecture, Workshop, Assignment, General
      content,
      audienceRole,
      eventDate,
      createdBy,
    } = req.body || {};

    if (!title || !category) {
      return res
        .status(400)
        .json({ error: "title and category are required" });
    }

    const audience = audienceRole || "Student";

    const announcementInsert = `
      INSERT INTO announcements (title, category, content, audience_role, created_by)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, title, category, content, audience_role AS "audienceRole",
                created_by AS "createdBy", created_at AS "createdAt";
    `;

    const aResult = await query(announcementInsert, [
      title,
      category,
      content || null,
      audience,
      createdBy || null,
    ]);

    const announcement = aResult.rows[0];

    const effectiveType =
      category === "Lecture" || category === "Workshop" || category === "Assignment"
        ? category
        : "Announcement";

    const eventInsert = `
      INSERT INTO events (title, event_type, description, event_date, audience_role, created_by)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING
        id,
        title,
        event_type AS "eventType",
        description,
        event_date AS "eventDate",
        audience_role AS "audienceRole",
        created_by AS "createdBy",
        created_at AS "createdAt";
    `;

    const eResult = await query(eventInsert, [
      title,
      effectiveType,
      content || null,
      eventDate || null,
      audience,
      createdBy || null,
    ]);

    const event = eResult.rows[0];

    res.status(201).json({ announcement, event });
  } catch (err) {
    console.error("Error in /api/teacher/announcements:", err);
    res.status(500).json({ error: "Internal server error" });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server listening on port ${PORT}`);
});
