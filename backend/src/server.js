const express = require('express');
const cors = require('cors');
const path = require('path');
const { initSchema } = require('./db');
const pblRoutes = require('./routes/pbl');
const grantRoutes = require('./routes/grants');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Initialize database schema on startup
initSchema();

// API Routes
app.use('/api/pbl', pblRoutes);
app.use('/api/grants', grantRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(` Backend server running on http://localhost:${PORT}`);
});
