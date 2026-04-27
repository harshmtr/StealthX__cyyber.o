import React, { useState } from 'react';
import './Calculator.css';

const Calculator = ({ onTrigger }) => {
  const [display, setDisplay] = useState('0');
  const [equation, setEquation] = useState('');
  const TRIGGER_CODE = '4+4=';

  const handleInput = (val) => {
    let newEq = equation + val;
    setEquation(newEq);
    
    // Check trigger
    if (newEq.endsWith(TRIGGER_CODE)) {
      onTrigger();
      setEquation('');
      setDisplay('0');
      return;
    }

    if (display === '0' && !isNaN(val)) {
      setDisplay(val);
    } else {
      setDisplay(display + val);
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setEquation('');
  };

  const handleCalculate = () => {
    try {
      // Basic eval for demo purposes. 
      // In prod, use a safer math parser, but since this is just a disguise, it's okay.
      // eslint-disable-next-line
      const result = eval(display).toString();
      setDisplay(result);
      
      let newEq = equation + '=';
      if (newEq.endsWith(TRIGGER_CODE)) {
        onTrigger();
        setEquation('');
        setDisplay('0');
        return;
      }
      setEquation(newEq);
    } catch (e) {
      setDisplay('Error');
    }
  };

  const buttons = [
    'C', '(', ')', '/',
    '7', '8', '9', '*',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '=', ''
  ];

  return (
    <div className="calculator-wrapper fade-in">
      <div className="calc-display">
        <div className="calc-equation">{equation}</div>
        <div className="calc-result">{display}</div>
      </div>
      <div className="calc-keypad">
        {buttons.map((btn, idx) => (
          <button
            key={idx}
            className={`calc-btn ${['/', '*', '-', '+', '='].includes(btn) ? 'operator' : ''} ${btn === 'C' ? 'clear' : ''} ${btn === '' ? 'hidden' : ''}`}
            onClick={() => {
              if (btn === 'C') handleClear();
              else if (btn === '=') handleCalculate();
              else if (btn !== '') handleInput(btn);
            }}
            disabled={btn === ''}
          >
            {btn}
          </button>
        ))}
      </div>
    </div>
  );
};

export default Calculator;
