const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Contact = require('../models/Contact');
const Alert = require('../models/Alert');
const twilio = require('twilio');

// Initialize Twilio Client
const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;
const twilioClient = new twilio(accountSid, authToken);

// Mock data array if DB is not connected
let mockContacts = [];

// Get all contacts - Sorted by newest first (Start of the list)
router.get('/contacts', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const contacts = await Contact.find().sort({ updatedAt: -1 });
      res.json(contacts);
    } else {
      res.json([...mockContacts].reverse());
    }
  } catch (error) {
    res.json([...mockContacts].reverse());
  }
});

// Add or Replace a contact (Upsert logic)
router.post('/contacts', async (req, res) => {
  try {
    const { name, phone, email } = req.body;

    if (mongoose.connection.readyState === 1) {
      // Find and update if phone exists, or create new (Replace logic)
      const contact = await Contact.findOneAndUpdate(
        { phone: phone },
        { name, email },
        { new: true, upsert: true }
      );
      return res.status(201).json(contact);
    }

    throw new Error("DB Disconnected");
  } catch (error) {
    // Fallback for Mock data
    mockContacts = mockContacts.filter(c => c.phone !== req.body.phone);
    const newContact = { _id: Date.now().toString(), ...req.body };
    mockContacts.push(newContact);
    res.status(201).json(newContact);
  }
});

// Delete a contact
router.delete('/contacts/:id', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Contact.findByIdAndDelete(req.params.id);
    } else {
      mockContacts = mockContacts.filter(c => c._id !== req.params.id);
    }
    res.status(200).json({ message: 'Contact deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Trigger SOS
router.post('/send-sos', async (req, res) => {
  try {
    const { phoneNumbers, message, latitude, longitude } = req.body;
    
    if (!phoneNumbers || !Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return res.status(400).json({ error: 'No phone numbers provided' });
    }

    const smsBody = `${message || "🚨 Emergency!"} https://maps.google.com/?q=${latitude},${longitude}`;

    const smsPromises = phoneNumbers.map((phone) => {
      return twilioClient.messages.create({
        body: smsBody,
        to: phone,
        from: twilioPhoneNumber
      });
    });

    await Promise.allSettled(smsPromises);
    
    if (mongoose.connection.readyState === 1) {
      const newAlert = new Alert({ latitude, longitude, mediaUrl: smsBody });
      await newAlert.save();
    }

    res.status(200).json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
