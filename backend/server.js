const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const dotenv = require('dotenv');
const bodyParser = require('body-parser');
const nodemailer = require('nodemailer');
const cron = require('node-cron');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

const db = mysql.createConnection({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME
});

db.connect(err => {
  if (err) throw err;
  console.log('✅ MySQL connected');
});

// Register Student
app.post('/api/students/register', (req, res) => {
  const { name, email, password, cgpa, subject, country } = req.body;
  db.query('INSERT INTO students SET ?', { name, email, password, cgpa, subject, country }, err => {
    if (err) return res.status(400).json({ message: 'Error registering student' });
    res.json({ message: 'Student registered successfully' });
  });
});

// Student Login
app.post('/api/students/login', (req, res) => {
  const { email, password } = req.body;
  db.query('SELECT * FROM students WHERE email = ? AND password = ?', [email, password], (err, result) => {
    if (err || result.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ message: 'Login successful', student: result[0] });
  });
});



// Admin Login
app.post('/api/admins/login', (req, res) => {
  const { username, password } = req.body;
  db.query('SELECT * FROM admins WHERE username = ? AND password = ?', [username, password], (err, result) => {
    if (err || result.length === 0) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ message: 'Login successful', admin: result[0] });
  });
});

// Add Scholarship
app.post('/api/scholarships/add', (req, res) => {
  db.query('INSERT INTO scholarships SET ?', req.body, err => {
    if (err) return res.status(400).json({ message: 'Failed to add scholarship' });
    res.json({ message: 'Scholarship added successfully' });
  });
});

// List Scholarships
app.get('/api/scholarships', (req, res) => {
  db.query('SELECT * FROM scholarships', (err, results) => {
    if (err) return res.status(500).json({ message: 'Error loading scholarships' });
    res.json(results);
  });
});
// Search Scholarships
app.get('/api/scholarships/search', (req, res) => {
  const { cgpa, subject, country, deadline } = req.query;
  let query = 'SELECT * FROM scholarships WHERE 1=1';
  const params = [];

  if (cgpa) {
    query += ' AND min_cgpa <= ?';
    params.push(parseFloat(cgpa));
  }
  if (subject) {
    query += ' AND subject LIKE ?';
    params.push(`%${subject}%`);
  }
  if (country) {
    query += ' AND country LIKE ?';
    params.push(`%${country}%`);
  }
  if (deadline) {
    query += ' AND deadline <= ?';
    params.push(deadline);
  }

  db.query(query, params, (err, results) => {
    if (err) return res.status(500).json({ message: 'Error searching scholarships' });
    res.json(results);
  });
});
// Update Scholarship
app.put('/api/scholarships/:id', (req, res) => {
  const { id } = req.params;
  db.query('UPDATE scholarships SET ? WHERE id = ?', [req.body, id], (err) => {
    if (err) return res.status(500).json({ message: 'Error updating scholarship' });
    res.json({ message: 'Scholarship updated successfully' });
  });
});

// Delete Scholarship
app.delete('/api/scholarships/:id', (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM scholarships WHERE id = ?', [id], (err) => {
    if (err) return res.status(500).json({ message: 'Error deleting scholarship' });
    res.json({ message: 'Scholarship deleted successfully' });
  });
});


// Add Bookmark
app.post('/api/bookmarks', (req, res) => {
  const { student_id, scholarship_id } = req.body;
  db.query(
    'INSERT INTO bookmarks SET ?',
    { student_id, scholarship_id },
    err => {
      if (err) return res.status(500).json({ message: 'Error bookmarking' });
      res.json({ message: 'Scholarship bookmarked' });
    }
  );
});

/// Get bookmarks for a student
app.get('/api/bookmarks/:student_id', (req, res) => {
  const { student_id } = req.params;
  db.query(`
    SELECT b.id AS bookmark_id, s.* , b.status
    FROM bookmarks b
    JOIN scholarships s ON b.scholarship_id = s.id
    WHERE b.student_id = ?
  `, [student_id], (err, results) => {
    if (err) return res.status(500).json({ message: 'Error fetching bookmarks' });
    res.json(results);
  });
});
// Update bookmark status
app.put('/api/bookmarks/:bookmark_id', (req, res) => {
  const { bookmark_id } = req.params;
  const { status } = req.body;
  db.query('UPDATE bookmarks SET status = ? WHERE id = ?', [status, bookmark_id], (err) => {
    if (err) return res.status(500).json({ message: 'Error updating bookmark status' });
    res.json({ message: 'Status updated successfully' });
  });
});

// Remove Bookmark
app.delete('/api/bookmarks/:student_id/:scholarship_id', (req, res) => {
  const { student_id, scholarship_id } = req.params;
  db.query(
    'DELETE FROM bookmarks WHERE student_id = ? AND scholarship_id = ?',
    [student_id, scholarship_id],
    err => {
      if (err) return res.status(500).json({ message: 'Error removing bookmark' });
      res.json({ message: 'Bookmark removed successfully' });
    }
  );
});


// Email Deadline Reminders (Runs daily at 10 AM)
cron.schedule('0 10 * * *', () => {
  db.query('SELECT s.email, sc.title, sc.deadline FROM students s JOIN bookmarks b ON s.id = b.student_id JOIN scholarships sc ON b.scholarship_id = sc.id WHERE sc.deadline = CURDATE()', (err, rows) => {
    if (err) return console.error('Error sending reminders:', err);

    rows.forEach(({ email, title, deadline }) => {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL,
          pass: process.env.APP_PASSWORD
        }
      });

      const mailOptions = {
        from: process.env.EMAIL,
        to: email,
        subject: 'Scholarship Deadline Reminder',
        text: `Reminder: The deadline for "${title}" is today (${deadline}).`
      };

      transporter.sendMail(mailOptions, (err) => {
        if (err) console.error('Mail error:', err);
      });
    });
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
