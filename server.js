const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const db = new sqlite3.Database('./hail_simulation.db', (err) => {
  if (err) {
    console.error('数据库连接错误:', err.message);
  } else {
    console.log('已连接到SQLite数据库');
    initDatabase();
  }
});

function initDatabase() {
  db.run(`CREATE TABLE IF NOT EXISTS cloud_parameters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cloud_base_temp REAL NOT NULL,
    updraft_strength REAL NOT NULL,
    supercooled_water REAL NOT NULL,
    hail_shape TEXT DEFAULT 'SPHERE',
    simulation_mode TEXT DEFAULT 'NORMAL',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS hail_trajectories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    param_id INTEGER NOT NULL,
    diameter REAL NOT NULL,
    velocity REAL NOT NULL,
    height REAL NOT NULL,
    kinetic_energy REAL NOT NULL,
    timestamp REAL NOT NULL,
    FOREIGN KEY (param_id) REFERENCES cloud_parameters(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS simulation_results (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    param_id INTEGER NOT NULL,
    termination_reason TEXT NOT NULL,
    final_diameter REAL NOT NULL,
    final_velocity REAL NOT NULL,
    final_height REAL NOT NULL,
    final_kinetic_energy REAL NOT NULL,
    total_steps INTEGER NOT NULL,
    total_time REAL NOT NULL,
    max_diameter REAL NOT NULL,
    max_kinetic_energy REAL NOT NULL,
    min_height REAL NOT NULL,
    ended_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (param_id) REFERENCES cloud_parameters(id)
  )`);
}

app.post('/api/parameters', (req, res) => {
  const { cloud_base_temp, updraft_strength, supercooled_water, hail_shape = 'SPHERE', simulation_mode = 'NORMAL' } = req.body;
  
  db.run(
    `INSERT INTO cloud_parameters (cloud_base_temp, updraft_strength, supercooled_water, hail_shape, simulation_mode) 
     VALUES (?, ?, ?, ?, ?)`,
    [cloud_base_temp, updraft_strength, supercooled_water, hail_shape, simulation_mode],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ param_id: this.lastID });
    }
  );
});

app.post('/api/simulation_end/:paramId', (req, res) => {
  const paramId = req.params.paramId;
  const {
    termination_reason,
    final_diameter,
    final_velocity,
    final_height,
    final_kinetic_energy,
    total_steps,
    total_time,
    max_diameter,
    max_kinetic_energy,
    min_height
  } = req.body;
  
  db.run(
    `INSERT INTO simulation_results 
     (param_id, termination_reason, final_diameter, final_velocity, final_height, final_kinetic_energy,
      total_steps, total_time, max_diameter, max_kinetic_energy, min_height) 
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [paramId, termination_reason, final_diameter, final_velocity, final_height, final_kinetic_energy,
     total_steps, total_time, max_diameter, max_kinetic_energy, min_height],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ result_id: this.lastID });
    }
  );
});

app.post('/api/trajectory/:paramId', (req, res) => {
  const paramId = req.params.paramId;
  const { diameter, velocity, height, kinetic_energy, timestamp } = req.body;
  
  db.run(
    `INSERT INTO hail_trajectories (param_id, diameter, velocity, height, kinetic_energy, timestamp) 
     VALUES (?, ?, ?, ?, ?, ?)`,
    [paramId, diameter, velocity, height, kinetic_energy, timestamp],
    function(err) {
      if (err) {
        res.status(500).json({ error: err.message });
        return;
      }
      res.json({ trajectory_id: this.lastID });
    }
  );
});

app.get('/api/parameters', (req, res) => {
  db.all(`SELECT * FROM cloud_parameters ORDER BY created_at DESC LIMIT 10`, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/trajectories/:paramId', (req, res) => {
  const paramId = req.params.paramId;
  db.all(`SELECT * FROM hail_trajectories WHERE param_id = ? ORDER BY timestamp`, [paramId], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/api/results/:paramId', (req, res) => {
  const paramId = req.params.paramId;
  db.get(`SELECT * FROM simulation_results WHERE param_id = ?`, [paramId], (err, row) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(row || null);
  });
});

app.get('/api/results', (req, res) => {
  db.all(`SELECT r.*, p.cloud_base_temp, p.updraft_strength, p.supercooled_water, p.hail_shape, p.simulation_mode
          FROM simulation_results r 
          JOIN cloud_parameters p ON r.param_id = p.id 
          ORDER BY r.ended_at DESC LIMIT 20`, [], (err, rows) => {
    if (err) {
      res.status(500).json({ error: err.message });
      return;
    }
    res.json(rows);
  });
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});