import React from 'react';
import './Checkbox.css';

const Checkbox = ({ 
  label, 
  checked, 
  onChange, 
  className = '',
  id,
  ...props 
}) => {
  const checkboxId = id || `checkbox-${Math.random().toString(36).substr(2, 9)}`;
  
  return (
    <div className={`checkbox-group ${className}`}>
      <input
        type="checkbox"
        id={checkboxId}
        checked={checked}
        onChange={onChange}
        className="form-checkbox"
        {...props}
      />
      {label && (
        <label htmlFor={checkboxId} className="checkbox-label">
          {label}
        </label>
      )}
    </div>
  );
};

export default Checkbox;
