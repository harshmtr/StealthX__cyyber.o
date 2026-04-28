require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const apiRoutes = require('./routes/api');
app.use('/api', apiRoutes);

// Database Mock / Memory for initial testing since no URI provided
// In a real scenario, use mongoose.connect(process.env.MONGODB_URI)
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart_sos';

mongoose.connect(MONGODB_URI)
  .then(() => console.log('Connected to MongoDB (or local mock DB)'))
  .catch(err => {
    console.error('Failed to connect to MongoDB. Is it running locally?');
    console.error('For testing purposes, we will continue running the server without DB persistence if it fails.');
  });

app.get('/', (req, res) => {
  res.send('SOS Calculator API is running.');
});

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

module.exports = app;
