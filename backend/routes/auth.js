const express = require('express');
const router = express.Router();
const db = require('../db');

// Student Registration
router.post('/register', (req, res) => {
  const { name, email, password, subject, country, cgpa } = req.body;
  const sql = "INSERT INTO students (name, email, password, subject, country, cgpa) VALUES (?, ?, ?, ?, ?, ?)";
  db.query(sql, [name, email, password, subject, country, cgpa], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: "Student registered" });
  });
});

// Student Login
router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const sql = "SELECT * FROM students WHERE email = ? AND password = ?";
  db.query(sql, [email, password], (err, results) => {
    if (err || results.length === 0) return res.status(401).json({ message: "Login failed" });
    res.json({ message: "Login successful", student: results[0] });
  });
});

module.exports = router;
