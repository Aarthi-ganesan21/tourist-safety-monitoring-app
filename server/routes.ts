import { Router } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import db from "./db";

const router = Router();
const JWT_SECRET = process.env.JWT_SECRET || "super-secret-key";

// Auth Middleware
export const authenticate = (req: any, res: any, next: any) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Unauthorized" });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
};

router.post("/auth/register", async (req, res) => {
  const { name, email, password, role } = req.body;
  const hashedPassword = await bcrypt.hash(password, 10);
  try {
    const [result]: any = await db.execute(
      "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
      [name, email, hashedPassword, role]
    );
    if (role === 'Tourist') {
      await db.execute("INSERT INTO tourist_profiles (user_id) VALUES (?)", [result.insertId]);
    }
    res.json({ success: true });
  } catch (e) {
    console.error(e);
    res.status(400).json({ error: "Email already exists or database error" });
  }
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  const [rows]: any = await db.execute("SELECT * FROM users WHERE email = ?", [email]);
  const user = rows[0];
  
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET);
  res.json({ token, user: { id: user.id, name: user.name, role: user.role, email: user.email } });
});

router.get("/unsafe-zones", async (req, res) => {
  const [zones] = await db.query("SELECT * FROM unsafe_zones");
  res.json(zones);
});

router.post("/unsafe-zones", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  const { name, latitude, longitude, radius, description } = req.body;
  await db.execute(
    "INSERT INTO unsafe_zones (name, latitude, longitude, radius, description) VALUES (?, ?, ?, ?, ?)",
    [name, latitude, longitude, radius, description]
  );
  res.json({ success: true });
});

router.delete("/unsafe-zones/:id", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  await db.execute("DELETE FROM unsafe_zones WHERE id = ?", [req.params.id]);
  res.json({ success: true });
});

router.get("/incidents", authenticate, async (req: any, res) => {
  const [incidents] = await db.query(`
    SELECT i.*, u.name as tourist_name 
    FROM incidents i 
    JOIN users u ON i.user_id = u.id 
    ORDER BY timestamp DESC
  `);
  res.json(incidents);
});

router.post("/incidents", authenticate, async (req: any, res) => {
  const { description, latitude, longitude } = req.body;
  await db.execute(
    "INSERT INTO incidents (user_id, description, latitude, longitude) VALUES (?, ?, ?, ?)",
    [req.user.id, description, latitude, longitude]
  );
  res.json({ success: true });
});

router.patch("/incidents/:id", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Authority' && req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  const { status } = req.body;
  await db.execute("UPDATE incidents SET status = ? WHERE id = ?", [status, req.params.id]);
  res.json({ success: true });
});

router.get("/alerts", authenticate, async (req: any, res) => {
  const [alerts] = await db.query(`
    SELECT a.*, u.name as tourist_name 
    FROM emergency_alerts a 
    JOIN users u ON a.user_id = u.id 
    ORDER BY timestamp DESC
  `);
  res.json(alerts);
});

router.get("/profile", authenticate, async (req: any, res) => {
  const [rows]: any = await db.execute("SELECT * FROM tourist_profiles WHERE user_id = ?", [req.user.id]);
  res.json(rows[0] || { phone: "", emergency_contact: "" });
});

router.post("/profile", authenticate, async (req: any, res) => {
  const { phone, emergency_contact } = req.body;
  const [rows]: any = await db.execute("SELECT * FROM tourist_profiles WHERE user_id = ?", [req.user.id]);
  if (rows.length > 0) {
    await db.execute("UPDATE tourist_profiles SET phone = ?, emergency_contact = ? WHERE user_id = ?", [phone, emergency_contact, req.user.id]);
  } else {
    await db.execute("INSERT INTO tourist_profiles (user_id, phone, emergency_contact) VALUES (?, ?, ?)", [req.user.id, phone, emergency_contact]);
  }
  res.json({ success: true });
});

router.patch("/alerts/:id", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Authority' && req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  const { status } = req.body;
  await db.execute("UPDATE emergency_alerts SET status = ? WHERE id = ?", [status, req.params.id]);
  res.json({ success: true });
});

router.get("/tourist-history/:userId", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Authority' && req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  const [history] = await db.query("SELECT * FROM tourist_locations WHERE user_id = ? ORDER BY timestamp DESC LIMIT 100", [req.params.userId]);
  res.json(history);
});

router.get("/safety-tips", async (req, res) => {
  const [tips] = await db.query("SELECT * FROM safety_tips ORDER BY timestamp DESC");
  res.json(tips);
});

router.post("/safety-tips", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  const { title, content, category } = req.body;
  await db.execute("INSERT INTO safety_tips (title, content, category) VALUES (?, ?, ?)", [title, content, category]);
  res.json({ success: true });
});

router.delete("/safety-tips/:id", authenticate, async (req: any, res) => {
  if (req.user.role !== 'Admin') return res.status(403).json({ error: "Forbidden" });
  await db.execute("DELETE FROM safety_tips WHERE id = ?", [req.params.id]);
  res.json({ success: true });
});

export default router;
