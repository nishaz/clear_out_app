import React, { useState, useEffect } from 'react';
import '../styles/LoginPage.css';
import { authService } from '../services/authService';

const LoginPage = ({ onLogin, onRegister }) => {
  // Login states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

   // Registration states
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regShowPassword, setRegShowPassword] = useState(false);
  
  // Toggle state
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Check for suspension message on component mount
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const message = urlParams.get('message');
    
    if (message === 'suspended') {
      setError('Your account has been suspended. Please contact support for assistance.');
    } else if (message === 'banned') {
      setError('Your account has been banned. Please contact support for more information.');
    }
  }, []);

  // Handle login with enhanced suspension handling
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setIsLoading(true);

    try {
      console.log('Attempting login with:', { email, password });
      const result = await authService.login(email, password);
      console.log('Login result:', result);
      
      // Store session and user data
      if (result.session && result.session.access_token) {
        localStorage.setItem('supabase_token', result.session.access_token);
        console.log('Token stored:', result.session.access_token.substring(0, 20) + '...');
      } else {
        console.log('No session in login response');
      }
      
      if (result.user) {
        localStorage.setItem('user', JSON.stringify(result.user));
        console.log('User stored:', result.user);
        
        // Start watching for suspensions
        authService.startSuspensionWatcher();
        
        onLogin(result.user);
      } else {
        console.log('No user in login response');
        setError('Login failed - no user data returned');
      }
      
    } catch (error) {
      console.log('Login error:', error.message);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle registration
  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // All form validations
    if (!regName.trim()) {
      setError('Please enter your full name');
      return;
    }
    if (!regEmail.includes('@')) {
      setError('Please enter a valid email address');
      return;
    }
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      const result = await authService.register(regEmail, regPassword, regName, regAddress);
      console.log('Registration result:', result);
    
      if (result.user) {
        console.log('User registered successfully:', result.user);
        setSuccess('Registration successful! Please sign in with your new account.');
        switchToLogin();
        setIsRegisterMode(false); // Switch back to login form
      } else {
        setError('Registration failed - no user data returned');
      }
    
    } catch (error) {
      console.log('Registration error:', error);
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Clear form when switching modes
  const switchToRegister = () => {
    setIsRegisterMode(true);
    setError('');
    // Clear login fields
    setEmail('');
    setPassword('');
  };
  
  const switchToLogin = () => {
    setIsRegisterMode(false);
    setError('');
    // Clear registration fields
    setRegName('');
    setRegEmail('');
    setRegPassword('');
    setRegConfirmPassword('');
    setRegAddress('');
  };

  return (
    <div className="login-container">
      {/* Left Side - Branding */}
      <div className="branding-section">
        <div className="branding-content">
          <h1 className="brand-title">Welcome to ClearOut</h1>
          <p className="brand-description">
            Join our community of eco-conscious neighbors sharing resources and reducing waste together.
          </p>
          
          <div className="logo-section">
            <div className="main-logo-circle">
              <svg className="main-logo-svg" width="200" height="201" viewBox="0 0 200 201" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path opacity="0.3" d="M100 180.5C144.183 180.5 180 144.683 180 100.5C180 56.3172 144.183 20.5 100 20.5C55.8172 20.5 20 56.3172 20 100.5C20 144.683 55.8172 180.5 100 180.5Z" stroke="#374151" strokeWidth="3"/>
                <path d="M60 100.5C60 78.4086 77.9086 60.5 100 60.5C122.091 60.5 140 78.4086 140 100.5" stroke="#374151" strokeWidth="4" strokeLinecap="round"/>
                <path d="M70 100.5C70 83.9315 83.4315 70.5 100 70.5C116.569 70.5 130 83.9315 130 100.5" stroke="#374151" strokeWidth="4" strokeLinecap="round"/>
                <path opacity="0.9" d="M100 125.5C113.807 125.5 125 114.307 125 100.5C125 86.6929 113.807 75.5 100 75.5C86.1929 75.5 75 86.6929 75 100.5C75 114.307 86.1929 125.5 100 125.5Z" fill="#374151"/>
                <path d="M90 95.5L98 103.5L110 91.5" stroke="#10B981" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            
            <div className="star-icon top-star">
              <svg width="32" height="33" viewBox="0 0 32 33" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path opacity="0.8" d="M16 4.5L20 12.5H28L22 18.5L24 28.5L16 22.5L8 28.5L10 18.5L4 12.5H12L16 4.5Z" fill="black"/>
              </svg>
            </div>
            
            <div className="plus-icon">
              <svg width="40" height="41" viewBox="0 0 40 41" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20 8.5V32.5M8 20.5H32" stroke="#1E293B" strokeWidth="3" strokeLinecap="round"/>
                <path opacity="0.6" d="M20 26.5C23.3137 26.5 26 23.8137 26 20.5C26 17.1863 23.3137 14.5 20 14.5C16.6863 14.5 14 17.1863 14 20.5C14 23.8137 16.6863 26.5 20 26.5Z" fill="#1E293B"/>
              </svg>
            </div>
          </div>
          
          <div className="feature-icons">
            <div className="feature-item">
              <div className="feature-icon-circle">
                <svg width="24" height="25" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M12 2.5L15.09 8.76L22 9.5L17 14.5L18.18 21.5L12 18.27L5.82 21.5L7 14.5L2 9.5L8.91 8.76L12 2.5Z" fill="#1E293B"/>
                </svg>
              </div>
              <span className="feature-text">Share Items</span>
            </div>
            
            <div className="feature-item">
              <div className="feature-icon-circle">
                <svg width="24" height="25" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M17 21.5V19.5C17 18.4391 16.5786 17.4217 15.8284 16.6716C15.0783 15.9214 14.0609 15.5 13 15.5H5C3.93913 15.5 2.92172 15.9214 2.17157 16.6716C1.42143 17.4217 1 18.4391 1 19.5V21.5M23 21.5V19.5C22.9993 18.6137 22.7044 17.7528 22.1614 17.0523C21.6184 16.3519 20.8581 15.8516 20 15.63M16 3.63C16.8604 3.85031 17.623 4.35071 18.1676 5.05232C18.7122 5.75392 19.0078 6.61683 19.0078 7.505C19.0078 8.39317 18.7122 9.25608 18.1676 9.95768C17.623 10.6593 16.8604 11.1597 16 11.38M13 7.5C13 9.70914 11.2091 11.5 9 11.5C6.79086 11.5 5 9.70914 5 7.5C5 5.29086 6.79086 3.5 9 3.5C11.2091 3.5 13 5.29086 13 7.5Z" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="feature-text">Build Community</span>
            </div>
            
            <div className="feature-item">
              <div className="feature-icon-circle">
                <svg width="24" height="25" viewBox="0 0 24 25" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M21 16.4999V8.4999C20.9996 8.14917 20.9071 7.80471 20.7315 7.50106C20.556 7.19741 20.3037 6.94526 20 6.7699L13 2.7699C12.696 2.59436 12.3511 2.50195 12 2.50195C11.6489 2.50195 11.304 2.59436 11 2.7699L4 6.7699C3.69626 6.94526 3.44398 7.19741 3.26846 7.50106C3.09294 7.80471 3.00036 8.14917 3 8.4999V16.4999C3.00036 16.8506 3.09294 17.1951 3.26846 17.4987C3.44398 17.8024 3.69626 18.0545 4 18.2299L11 22.2299C11.304 22.4054 11.6489 22.4978 12 22.4978C12.3511 22.4978 12.696 22.4054 13 22.2299L20 18.2299C20.3037 18.0545 20.556 17.8024 20.7315 17.4987C20.9071 17.1951 20.9996 16.8506 21 16.4999Z" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M7.5 4.70996L12 7.30996L16.5 4.70996M12 22.58V12.5M12 12.5L3 8.49996M12 12.5L21 8.49996" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
              <span className="feature-text">Reduce Waste</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side - Dynamic Form */}
      <div className="login-section">
        {isRegisterMode ? (
          /* REGISTRATION FORM */
          <form className="login-form" onSubmit={handleRegisterSubmit}>
            <div className="login-header">
              <h2 className="login-title">Create Account</h2>
              <p className="login-subtitle">Join our community today</p>
            </div>

            {error && (
              <div className="error-message" style={{color: 'red', padding: '10px', background: '#fee', border: '1px solid red', borderRadius: '4px', marginBottom: '15px'}}>
                {error}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter your full name"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Address *</label>
              <div className="input-wrapper">
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter your address"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-wrapper password-wrapper">
                <input
                  type={regShowPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password *</label>
              <div className="input-wrapper">
                <input
                  type="password"
                  className="form-input"
                  placeholder="Confirm your password"
                  value={regConfirmPassword}
                  onChange={(e) => setRegConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                />
              </div>
            </div>

            <button type="submit" className="sign-in-btn" disabled={isLoading}>
              {isLoading ? 'Creating Account...' : 'Create Account'}
            </button>

            <p className="signup-text">
              Already have an account? 
              <button type="button" onClick={switchToLogin} className="signup-link">
                Sign in
              </button>
            </p>
          </form>
        ) : (
          /* LOGIN FORM */
          <form className="login-form" onSubmit={handleLoginSubmit}>
            <div className="login-header">
              <h2 className="login-title">Welcome Back</h2>
              <p className="login-subtitle">Sign in to your account to continue</p>
            </div>

            {error && (
              <div className="error-message" style={{color: 'red', padding: '10px', background: '#fee', border: '1px solid red', borderRadius: '4px', marginBottom: '15px'}}>
                {error}
              </div>
            )}
            {success && (
              <div className="success-message" style={{color: 'green', padding: '10px', background: 'rgba(240, 255, 238, 1)', border: '1px solid green', borderRadius: '4px', marginBottom: '15px'}}>
                {success}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <div className="input-wrapper">
                <input
                  type="email"
                  className="form-input"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Password *</label>
              <div className="input-wrapper password-wrapper">
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label="Toggle password visibility"
                >
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 10C1 10 4 4 10 4C16 4 19 10 19 10C19 10 16 16 10 16C4 16 1 10 1 10Z" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M10 13C11.6569 13 13 11.6569 13 10C13 8.34315 11.6569 7 10 7C8.34315 7 7 8.34315 7 10C7 11.6569 8.34315 13 10 13Z" stroke="black" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
                </button>
              </div>
            </div>

            <button type="submit" className="sign-in-btn" disabled={isLoading}>
              {isLoading ? 'Signing In...' : 'Sign In'}
            </button>

            <a href="#" className="forgot-password">Forgot your password?</a>
            
            <div className="divider">or</div>
            
            <p className="signup-text">
              Don't have an account? 
              <button type="button" onClick={switchToRegister} className="signup-link">
                Sign up
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
};

export default LoginPage;
