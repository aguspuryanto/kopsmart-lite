import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("koperasi.db");

// Initialize Database Schema
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE,
    password TEXT,
    full_name TEXT,
    role TEXT CHECK(role IN ('admin', 'staff', 'member')) DEFAULT 'member',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER UNIQUE,
    address TEXT,
    phone TEXT,
    identity_number TEXT UNIQUE,
    status TEXT DEFAULT 'active',
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS savings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    type TEXT CHECK(type IN ('pokok', 'wajib', 'sukarela')),
    amount DECIMAL(15, 2),
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(member_id) REFERENCES members(id)
  );

  CREATE TABLE IF NOT EXISTS loans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    amount DECIMAL(15, 2),
    interest_rate DECIMAL(5, 2),
    tenor INTEGER, -- in months
    status TEXT CHECK(status IN ('pending', 'approved', 'rejected', 'paid')) DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(member_id) REFERENCES members(id)
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    type TEXT CHECK(type IN ('deposit', 'withdrawal', 'loan_disbursement', 'loan_repayment')),
    amount DECIMAL(15, 2),
    description TEXT,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(member_id) REFERENCES members(id)
  );
`);

// Helper to hash password (simple for demo, use bcrypt in real apps)
const hashPassword = (password: string) => crypto.createHash('sha256').update(password).digest('hex');

// Seed Admin if not exists
const adminExists = db.prepare("SELECT * FROM users WHERE role = 'admin'").get();
if (!adminExists) {
  db.prepare("INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)").run(
    "admin",
    hashPassword("admin123"),
    "Administrator",
    "admin"
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // --- API ROUTES ---

  // Auth
  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    const user = db.prepare("SELECT * FROM users WHERE username = ? AND password = ?").get(username, hashPassword(password)) as any;
    if (user) {
      const { password, ...userWithoutPassword } = user;
      res.json({ success: true, user: userWithoutPassword });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  app.post("/api/auth/register", (req, res) => {
    const { username, password, full_name, role = 'member', address, phone, identity_number } = req.body;
    try {
      const info = db.prepare("INSERT INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)").run(
        username,
        hashPassword(password),
        full_name,
        role
      );
      
      if (role === 'member') {
        db.prepare("INSERT INTO members (user_id, address, phone, identity_number) VALUES (?, ?, ?, ?)").run(
          info.lastInsertRowid,
          address,
          phone,
          identity_number
        );
      }
      
      res.json({ success: true, message: "User registered successfully" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  });

  // Members
  app.get("/api/members", (req, res) => {
    const members = db.prepare(`
      SELECT u.id, u.username, u.full_name, m.address, m.phone, m.identity_number, m.status, m.id as member_id
      FROM users u
      JOIN members m ON u.id = m.user_id
    `).all();
    res.json(members);
  });

  app.get("/api/members/:userId", (req, res) => {
    const member = db.prepare(`
      SELECT u.id, u.username, u.full_name, m.address, m.phone, m.identity_number, m.status, m.id as member_id
      FROM users u
      JOIN members m ON u.id = m.user_id
      WHERE u.id = ?
    `).get(req.params.userId);
    res.json(member);
  });

  // Savings
  app.get("/api/savings/:memberId", (req, res) => {
    const savings = db.prepare("SELECT * FROM savings WHERE member_id = ? ORDER BY date DESC").all(req.params.memberId);
    res.json(savings);
  });

  app.post("/api/savings", (req, res) => {
    const { member_id, type, amount } = req.body;
    db.prepare("INSERT INTO savings (member_id, type, amount) VALUES (?, ?, ?)").run(member_id, type, amount);
    db.prepare("INSERT INTO transactions (member_id, type, amount, description) VALUES (?, 'deposit', ?, ?)").run(
      member_id,
      amount,
      `Deposit ${type} savings`
    );
    res.json({ success: true });
  });

  // Loans
  app.get("/api/loans", (req, res) => {
    const loans = db.prepare(`
      SELECT l.*, u.full_name as member_name
      FROM loans l
      JOIN members m ON l.member_id = m.id
      JOIN users u ON m.user_id = u.id
      ORDER BY l.created_at DESC
    `).all();
    res.json(loans);
  });

  app.get("/api/loans/member/:memberId", (req, res) => {
    const loans = db.prepare("SELECT * FROM loans WHERE member_id = ? ORDER BY created_at DESC").all(req.params.memberId);
    res.json(loans);
  });

  app.post("/api/loans", (req, res) => {
    const { member_id, amount, interest_rate, tenor } = req.body;
    db.prepare("INSERT INTO loans (member_id, amount, interest_rate, tenor) VALUES (?, ?, ?, ?)").run(
      member_id,
      amount,
      interest_rate,
      tenor
    );
    res.json({ success: true });
  });

  app.patch("/api/loans/:id/status", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE loans SET status = ? WHERE id = ?").run(status, req.params.id);
    
    if (status === 'approved') {
      const loan = db.prepare("SELECT * FROM loans WHERE id = ?").get(req.params.id) as any;
      db.prepare("INSERT INTO transactions (member_id, type, amount, description) VALUES (?, 'loan_disbursement', ?, ?)").run(
        loan.member_id,
        loan.amount,
        `Pencairan pinjaman #${loan.id}`
      );
    }
    res.json({ success: true });
  });

  // Reports
  app.get("/api/reports/summary", (req, res) => {
    const totalSavings = db.prepare("SELECT SUM(amount) as total FROM savings").get() as any;
    const totalLoans = db.prepare("SELECT SUM(amount) as total FROM loans WHERE status = 'approved'").get() as any;
    const totalMembers = db.prepare("SELECT COUNT(*) as count FROM members").get() as any;
    const recentTransactions = db.prepare(`
      SELECT t.*, u.full_name
      FROM transactions t
      JOIN members m ON t.member_id = m.id
      JOIN users u ON m.user_id = u.id
      ORDER BY t.date DESC LIMIT 10
    `).all();

    res.json({
      totalSavings: totalSavings.total || 0,
      totalLoans: totalLoans.total || 0,
      totalMembers: totalMembers.count || 0,
      recentTransactions
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
