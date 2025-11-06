import React from 'react';
import './Input.css';

const Input = ({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  required = false,
  className = '',
  rows,
  error,
  ...props
}) => {
  const isTextarea = type === 'textarea';
  const Component = isTextarea ? 'textarea' : 'input';

  return (
    <div className={`input-group ${className}`}>
      {label && (
        <label className="input-label">
          {label} {required && <span className="required">*</span>}
        </label>
      )}
      <Component
        type={isTextarea ? undefined : type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        className={`form-input ${isTextarea ? 'textarea' : ''} ${error ? 'has-error' : ''}`}
        rows={isTextarea ? rows || 4 : undefined}
        {...props}
      />
      {error && <div className="input-error">{error}</div>}
    </div>
  );
};

export default Input;
