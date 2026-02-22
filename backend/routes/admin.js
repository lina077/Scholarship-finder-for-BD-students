// adminRoutes.js
const express = require('express');
const router = express.Router();
const db = require('./db'); // your MySQL connection

// Get all scholarships (for admin view)
router.get('/scholarships', (req, res) => {
    db.query(
        "SELECT id, title, subject, cgpa_required, DATE_FORMAT(deadline, '%Y/%m/%d') AS deadline, description FROM scholarships ORDER BY deadline ASC",
        (err, results) => {
            if (err) throw err;
            res.json(results);
        }
    );
});

// Add scholarship
router.post('/scholarships', (req, res) => {
    const { title, subject, cgpa_required, deadline, description } = req.body;
    db.query(
        "INSERT INTO scholarships (title, subject, cgpa_required, deadline, description) VALUES (?, ?, ?, ?, ?)",
        [title, subject, cgpa_required, deadline, description],
        (err, result) => {
            if (err) throw err;
            res.json({ message: "Scholarship added successfully" });
        }
    );
});

// Update scholarship
router.put('/scholarships/:id', (req, res) => {
    const { id } = req.params;
    const { title, subject, cgpa_required, deadline, description } = req.body;
    db.query(
        "UPDATE scholarships SET title=?, subject=?, cgpa_required=?, deadline=?, description=? WHERE id=?",
        [title, subject, cgpa_required, deadline, description, id],
        (err, result) => {
            if (err) throw err;
            res.json({ message: "Scholarship updated successfully" });
        }
    );
});

// Delete scholarship
router.delete('/scholarships/:id', (req, res) => {
    const { id } = req.params;
    db.query("DELETE FROM scholarships WHERE id=?", [id], (err, result) => {
        if (err) throw err;
        res.json({ message: "Scholarship deleted successfully" });
    });
});

module.exports = router;

