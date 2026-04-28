import { useState } from 'react';
import Calculator from './components/Calculator';
import SettingsPanel from './components/SettingsPanel';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Called when trigger code is entered
  const handleTrigger = () => {
    setIsAuthenticated(true);
  };

  const handleLock = () => {
    setIsAuthenticated(false);
  };

  return (
    <div className="app-container">
      {!isAuthenticated ? (
        <Calculator onTrigger={handleTrigger} />
      ) : (
        <SettingsPanel onLock={handleLock} />
      )}
    </div>
  );
}

export default App;
