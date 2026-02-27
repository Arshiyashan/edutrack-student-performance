import pkg from "pg";

const { Pool } = pkg;

const pool = new Pool({
  host: process.env.PGHOST || "localhost",
  port: Number(process.env.PGPORT) || 5432,
  database: process.env.PGDATABASE || "student_predictions",
  user: process.env.PGUSER || "student_user",
  password: process.env.PGPASSWORD || "student_password"
});

export async function query(text, params) {
  const client = await pool.connect();
  try {
    const res = await client.query(text, params);
    return res;
  } finally {
    client.release();
  }
}

export default {
  query
};
