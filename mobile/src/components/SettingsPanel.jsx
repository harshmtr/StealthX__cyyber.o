import React, { useState, useEffect } from 'react';
import { Lock, Plus, Trash2, AlertCircle, MapPin, Phone } from 'lucide-react';
import './SettingsPanel.css';

const SettingsPanel = ({ onLock }) => {
  const [contacts, setContacts] = useState([]);
  const [newContact, setNewContact] = useState({ name: '', phone: '' });
  const [loading, setLoading] = useState(false);
  const [sosStatus, setSosStatus] = useState(null);

  // In a real app, fetch from backend.
  useEffect(() => {
    // Load from localStorage first for immediate UI update
    const savedContacts = localStorage.getItem('contacts');
    if (savedContacts) {
      setContacts(JSON.parse(savedContacts));
    }

    fetch('http://localhost:3001/api/contacts')
      .then(res => res.json())
      .then(data => {
        setContacts(data);
        localStorage.setItem('contacts', JSON.stringify(data));
      })
      .catch(err => console.error('Failed to fetch contacts', err));
  }, []);

  const addContact = () => {
    if (!newContact.name || !newContact.phone) return;
    
    // Save locally first for offline support
    const updatedContacts = [...contacts, { ...newContact, _id: Date.now().toString() }];
    setContacts(updatedContacts);
    localStorage.setItem('contacts', JSON.stringify(updatedContacts));
    setNewContact({ name: '', phone: '' });

    fetch('http://localhost:3001/api/contacts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newContact)
    })
      .then(res => res.json())
      .then(data => {
        // Sync with server ID if needed
        const syncedContacts = updatedContacts.map(c => 
          (c.phone === data.phone && c.name === data.name) ? data : c
        );
        setContacts(syncedContacts);
        localStorage.setItem('contacts', JSON.stringify(syncedContacts));
      })
      .catch(err => console.error('Failed to save to server, kept local copy', err));
  };

  const deleteContact = (id) => {
    const updatedContacts = contacts.filter(c => c._id !== id);
    setContacts(updatedContacts);
    localStorage.setItem('contacts', JSON.stringify(updatedContacts));

    fetch(`http://localhost:3001/api/contacts/${id}`, { method: 'DELETE' })
      .catch(err => console.error('Failed to delete from server, kept local change', err));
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
          
          fetch('http://localhost:3001/api/send-sos', {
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
          setSosStatus('Location Access Denied. Sending SOS without GPS...');
          const phoneNumbers = contacts.map(c => c.phone);
          
          // Fallback SOS
          fetch('http://localhost:3001/api/send-sos', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
              phoneNumbers,
              message: "🚨 Emergency! I need help. Location unknown.",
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
