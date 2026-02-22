const express = require('express');
const router = express.Router();
const db = require('../db');

// Bookmark a scholarship
router.post('/bookmark', (req, res) => {
  const { student_id, scholarship_id } = req.body;
  db.query("INSERT INTO bookmarks (student_id, scholarship_id) VALUES (?, ?)", [student_id, scholarship_id], (err) => {
    if (err) return res.status(500).json({ error: err });
    res.json({ message: "Bookmarked successfully" });
  });
});

module.exports = router;
