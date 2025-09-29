import React from 'react';
import './Button.css';

const Button = ({
  children,
  variant = 'primary',
  size = 'medium',
  width = 'auto',
  onClick,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}) => {
  const buttonClass = `btn btn-${variant} btn-${size} btn-width-${width} ${className} ${disabled ? 'disabled' : ''}`.trim();
  
  return (
    <button
      type={type}
      className={buttonClass}
      onClick={onClick}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;
