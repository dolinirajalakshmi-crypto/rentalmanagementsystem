const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

// Enable WAL mode for better concurrency
db.pragma('journal_mode = WAL');

// Create initial table tailored to the Rental Management System (RentFlow)
db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    unit_type TEXT NOT NULL DEFAULT '2BHK',
    agreement_type TEXT NOT NULL DEFAULT 'Rental',
    monthly_rent INTEGER NOT NULL DEFAULT 20000,
    lease_amount INTEGER NOT NULL DEFAULT 0,
    notice_days INTEGER NOT NULL DEFAULT 60,
    status TEXT NOT NULL DEFAULT 'Occupied',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

// Seed 2 sample rows if the table is empty
const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO items (title, unit_type, agreement_type, monthly_rent, lease_amount, notice_days, status)
    VALUES (@title, @unit_type, @agreement_type, @monthly_rent, @lease_amount, @notice_days, @status)
  `);

  const seedRows = [
    {
      title: 'A-204 Sunshine Residency (2BHK Rental)',
      unit_type: '2BHK',
      agreement_type: 'Rental',
      monthly_rent: 20000,
      lease_amount: 0,
      notice_days: 60,
      status: 'Occupied',
    },
    {
      title: 'B-101 Greenview Villas (2BHK Lump-Sum Lease)',
      unit_type: '2BHK',
      agreement_type: 'Lease',
      monthly_rent: 0,
      lease_amount: 500000,
      notice_days: 60,
      status: 'Active Lease',
    },
  ];

  const seedMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row);
  });
  seedMany(seedRows);
}

module.exports = db;
