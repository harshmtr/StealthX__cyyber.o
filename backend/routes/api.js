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
let mockAlerts = [];

// Get all contacts
router.get('/contacts', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      const contacts = await Contact.find();
      res.json(contacts);
    } else {
      res.json(mockContacts);
    }
  } catch (error) {
    res.json(mockContacts);
  }
});

// Add a contact
router.post('/contacts', async (req, res) => {
  try {
    const { name, phone, email } = req.body;
    if (mongoose.connection.readyState === 1) {
      const newContact = new Contact({ name, phone, email });
      await newContact.save();
      return res.status(201).json(newContact);
    }
    throw new Error("DB Disconnected");
  } catch (error) {
    // Fallback
    const newContact = { _id: Date.now().toString(), ...req.body };
    mockContacts.push(newContact);
    res.status(201).json(newContact);
  }
});

// Delete a contact
router.delete('/contacts/:id', async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.status(200).json({ message: 'Contact deleted' });
  } catch (error) {
    mockContacts = mockContacts.filter(c => c._id !== req.params.id);
    res.status(200).json({ message: 'Contact deleted (mock)' });
  }
});

// Trigger SOS (New Implementation requested by user)
router.post('/send-sos', async (req, res) => {
  try {
    const { phoneNumbers, message, latitude, longitude } = req.body;
    
    // Validate inputs
    if (!phoneNumbers || !Array.isArray(phoneNumbers) || phoneNumbers.length === 0) {
      return res.status(400).json({ error: 'phoneNumbers array is required and must not be empty' });
    }

    if (!latitude || !longitude) {
      return res.status(400).json({ error: 'latitude and longitude are required' });
    }

    const defaultMessage = "🚨 Emergency! I need help.";
    const userMessage = message || defaultMessage;
    const locationLink = `https://maps.google.com/?q=${latitude},${longitude}`;
    const smsBody = `${userMessage} My location: ${locationLink}`;

    console.log(`[SOS DISPATCH] Sending to ${phoneNumbers.length} contacts...`);

    // Send SMS to all phone numbers concurrently
    const smsPromises = phoneNumbers.map((phone) => {
      return twilioClient.messages.create({
        body: smsBody,
        to: phone, // The contact's phone number
        from: twilioPhoneNumber // Your Twilio phone number
      });
    });

    const results = await Promise.allSettled(smsPromises);
    
    // Log failures
    const failedMessages = results.filter(r => r.status === 'rejected');
    if (failedMessages.length > 0) {
      console.error('[SOS ERROR] Some messages failed to send:', failedMessages);
    }

    // Save alert to database
    try {
      if (mongoose.connection.readyState === 1) {
        const newAlert = new Alert({ latitude, longitude, mediaUrl: smsBody });
        await newAlert.save();
      } else {
        console.log('[SOS INFO] DB disconnected, skipping alert log.');
      }
    } catch (dbError) {
      console.error('[SOS ERROR] Failed to log alert in DB:', dbError.message);
    }

    res.status(200).json({ 
      success: true, 
      message: 'SOS messages processed', 
      totalRequested: phoneNumbers.length,
      successCount: results.length - failedMessages.length,
      failedCount: failedMessages.length
    });

  } catch (error) {
    console.error('[SOS CRITICAL ERROR]', error);
    res.status(500).json({ success: false, error: 'Internal server error while dispatching SOS' });
  }
});

module.exports = router;
