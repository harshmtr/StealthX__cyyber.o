const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  latitude: { type: Number, required: true },
  longitude: { type: Number, required: true },
  mediaUrl: { type: String, default: null }
}, { timestamps: true });

module.exports = mongoose.model('Alert', alertSchema);
