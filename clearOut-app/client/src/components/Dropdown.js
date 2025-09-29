import React from 'react';
import './Dropdown.css';

const Dropdown = ({ 
  label, 
  value, 
  onChange, 
  options = [], 
  placeholder = 'Choose option...', 
  required = false, 
  className = '',
  ...props 
}) => {
  return (
    <div className={`dropdown-group ${className}`}>
      {label && (
        <label className="dropdown-label">
          {label} {required && <span className="required">*</span>}
        </label>
      )}
      <div className="dropdown-container">
        <select
          value={value}
          onChange={onChange}
          className="form-dropdown"
          {...props}
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {options.map((option, index) => (
            <option key={index} value={option.value || option}>
              {option.label || option}
            </option>
          ))}
        </select>
        <svg 
          className="dropdown-arrow" 
          width="11" 
          height="10" 
          viewBox="0 0 11 10" 
          fill="none" 
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M9.5 0.5H1.5L5.5 8.5L9.5 0.5Z" stroke="currentColor"/>
        </svg>
      </div>
    </div>
  );
};

export default Dropdown;
