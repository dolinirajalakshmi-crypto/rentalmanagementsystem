const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Fetch all records ordered by newest first
app.get('/api/items', (req, res) => {
  try {
    const items = db.prepare('SELECT * FROM items ORDER BY id DESC').all();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

// Create a new record
app.post('/api/items', (req, res) => {
  const {
    title,
    unit_type = '2BHK',
    agreement_type = 'Rental',
    monthly_rent = 20000,
    lease_amount = 0,
    notice_days = 60,
    status = 'Occupied',
  } = req.body || {};

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  try {
    const stmt = db.prepare(`
      INSERT INTO items (title, unit_type, agreement_type, monthly_rent, lease_amount, notice_days, status)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      title.trim(),
      unit_type,
      agreement_type,
      Number(monthly_rent) || 0,
      Number(lease_amount) || 0,
      Number(notice_days) || 60,
      status
    );

    const created = db.prepare('SELECT * FROM items WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create item' });
  }
});

// Delete a record by ID
app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item ID' });
  }

  try {
    const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete item' });
  }
});

app.listen(PORT, () => {
  console.log(`RentFlow backend server running on http://localhost:${PORT}`);
});
