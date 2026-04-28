import React, { useState, useEffect } from 'react';
import { Lock, Plus, Trash2, AlertCircle, MapPin, Phone } from 'lucide-react';
import './SettingsPanel.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

const SettingsPanel = ({ onLock }) => {
  const [contacts, setContacts] = useState([]);
  const [newContact, setNewContact] = useState({ name: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [sosStatus, setSosStatus] = useState(null);

  // Load contacts from LocalStorage and Backend on mount
  useEffect(() => {
    const savedContacts = localStorage.getItem('contacts');
    if (savedContacts) {
      setContacts(JSON.parse(savedContacts));
    }

    fetch(`${API_URL}/api/contacts`)
      .then(res => res.json())
      .then(data => {
        if (data && Array.isArray(data)) {
            setContacts(data);
            localStorage.setItem('contacts', JSON.stringify(data));
        }
      })
      .catch(err => console.error('Using local storage, backend offline'));
  }, []);

  const addContact = () => {
    if (!newContact.name || !newContact.phone) return;
    
    // FIX: "Add from the start and replace"
    // 1. Filter out any existing contact with the SAME phone number (Replace logic)
    const otherContacts = contacts.filter(c => c.phone !== newContact.phone);

    // 2. Add the new contact at the BEGINNING of the list (Start logic)
    const updatedContacts = [
        { ...newContact, _id: Date.now().toString() },
        ...otherContacts
    ];

    setContacts(updatedContacts);
    localStorage.setItem('contacts', JSON.stringify(updatedContacts));
    setNewContact({ name: '', phone: '' });

    // Sync with server
    fetch(`${API_URL}/api/contacts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newContact)
    }).catch(err => console.log('Saved locally, server sync failed'));
  };

  const deleteContact = (id) => {
    const updatedContacts = contacts.filter(c => c._id !== id);
    setContacts(updatedContacts);
    localStorage.setItem('contacts', JSON.stringify(updatedContacts));

    fetch(`${API_URL}/api/contacts/${id}`, { method: 'DELETE' })
      .catch(err => console.log('Deleted locally, server sync failed'));
  };

  const triggerSOS = () => {
    setLoading(true);
    setSosStatus('Acquiring Location...');

    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setSosStatus('Sending Alerts...');
          
          const phoneNumbers = contacts.map(c => c.phone);
          
          if (phoneNumbers.length === 0) {
              setSosStatus('Add a contact first!');
              setLoading(false);
              return;
          }

          fetch(`${API_URL}/api/send-sos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              phoneNumbers,
              message: "🚨 Emergency! I need help.",
              latitude, 
              longitude 
            })
          })
            .then(res => res.json())
            .then(data => {
              if(data.success) {
                setSosStatus('SOS Alerts Sent Successfully!');
              } else {
                setSosStatus('Failed to send alerts.');
              }
              setTimeout(() => setSosStatus(null), 3000);
            })
            .catch(() => setSosStatus('Network Error.'))
            .finally(() => setLoading(false));
        },
        (error) => {
          setSosStatus('Location Denied. Sending SOS...');
          const phoneNumbers = contacts.map(c => c.phone);
          fetch(`${API_URL}/api/send-sos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              phoneNumbers,
              message: "🚨 Emergency! Location unknown.",
              latitude: 0, 
              longitude: 0 
            })
          }).finally(() => {
            setTimeout(() => setSosStatus(null), 3000);
            setLoading(false);
          });
        }
      );
    } else {
      setSosStatus('Geolocation not supported.');
      setLoading(false);
    }
  };

  return (
    <div className="settings-panel slide-up">
      <div className="settings-header">
        <h2>Secure Settings</h2>
        <button className="lock-btn" onClick={onLock}>
          <Lock size={20} />
          <span>Lock</span>
        </button>
      </div>

      <div className="sos-section">
        <button 
          className={`sos-btn ${loading ? 'loading' : ''}`} 
          onClick={triggerSOS}
          disabled={loading}
        >
          <AlertCircle size={32} />
          <span>{loading ? 'Processing...' : 'TRIGGER SOS'}</span>
        </button>
        {sosStatus && <div className="sos-status">{sosStatus}</div>}
      </div>

      <div className="settings-content">
        <h3>Emergency Contacts</h3>
        
        <div className="add-contact-form">
          <input 
            type="text" 
            placeholder="Name" 
            value={newContact.name}
            onChange={(e) => setNewContact({...newContact, name: e.target.value})}
          />
          <input 
            type="tel" 
            placeholder="Phone Number" 
            value={newContact.phone}
            onChange={(e) => setNewContact({...newContact, phone: e.target.value})}
          />
          <button className="add-btn" onClick={addContact}>
            <Plus size={20} />
          </button>
        </div>

        <div className="contacts-list">
          {contacts.map((contact) => (
            <div key={contact._id} className="contact-card">
              <div className="contact-info">
                <strong>{contact.name}</strong>
                <span><Phone size={14} /> {contact.phone}</span>
              </div>
              <button className="delete-btn" onClick={() => deleteContact(contact._id)}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          {contacts.length === 0 && (
            <div className="empty-state">No emergency contacts added.</div>
          )}
        </div>

        <div className="permissions-info">
          <MapPin size={16} />
          <p>Location permission will be requested when SOS is triggered.</p>
        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;
