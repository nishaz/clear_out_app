import React, { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import Marketplace from './pages/Marketplace';
import ListingDetails from './pages/ListingDetails';
import Profile from './pages/Profile';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import CreateListing from './pages/CreateListing';
import CreateBroadcast from './pages/CreateBroadcast';
import Map from './pages/Map';
import ProtectedRoute from './components/protectedRoute';
import { authService } from './services/authService';
import './App.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedListing, setSelectedListing] = useState(null);
  const [checkoutData, setCheckoutData] = useState(null);
  const [showCreateListing, setShowCreateListing] = useState(false);
  const [showCreateBroadcast, setShowCreateBroadcast] = useState(false);
  const [loading, setLoading] = useState(true); 

  //Check if user is already logged in on app start
  useEffect(() => {
    checkExistingAuth();
  }, []);

  const checkExistingAuth = async () => {
    const token = localStorage.getItem('supabase_token');
    const storedUser = localStorage.getItem('user');
    
    if (token && storedUser) {
      try {
        const { user: currentUser } = await authService.getCurrentUser(token);
        setUser(currentUser);
        setIsLoggedIn(true);
      } catch (error) {
        // Invalid token, clear storage
        authService.logout();
      }
    }
    setLoading(false);
  };

  const handleLogin = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
    setCurrentPage('home');
  };

  const handleRegister = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
    setCurrentPage('home');
  };

  const handleLogout = () => {
    authService.logout();
    setIsLoggedIn(false);
    setUser(null);
    setCurrentPage('home');
    setSelectedListing(null);
    setCheckoutData(null);
    setShowCreateListing(false);
    setShowCreateBroadcast(false);
  };

  const handleNavigation = (page, data = null) => {
    setCurrentPage(page.toLowerCase());
    if (page.toLowerCase() === 'listing-details' && data) {
      setSelectedListing(data);
    } else if (page.toLowerCase() === 'checkout' && data) {
      setCheckoutData(data);
    }
  };

  // Handle pop ups
  const handleShowCreateListing = () => {
    setShowCreateListing(true);
  };

  const handleShowCreateBroadcast = () => {
    setShowCreateBroadcast(true);
  };

  const handleCloseCreateListing = () => {
    setShowCreateListing(false);
  };

  const handleCloseCreateBroadcast = () => {
    setShowCreateBroadcast(false);
  };

  const handleCreateListing = (listingData) => {
    console.log('New listing created:', listingData);
    // In a real app, you would send this to an API
    setShowCreateListing(false);
  };

  const handleCreateBroadcast = (broadcastData) => {
    console.log('New broadcast created:', broadcastData);
    // In a real app, you would send this to an API
    setShowCreateBroadcast(false);
  };

  // Routing pages- Decide what to show
  const renderCurrentPage = () => {
    switch(currentPage) {
      case 'marketplace':
        return (
          <Marketplace
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            onShowCreateListing={handleShowCreateListing}
          />
        );
      case 'listing-details':
        return (
          <ListingDetails
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            listing={selectedListing}
          />
        );
      case 'cart':
        return <Cart onLogout={handleLogout} onNavigate={handleNavigation} />;
      case 'checkout':
        return (
          <Checkout
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            checkoutData={checkoutData}
          />
        );
      case 'profile':
        return <Profile onLogout={handleLogout} onNavigate={handleNavigation} />;
      case 'map':
        return (
          <Map 
            key={currentPage === 'map' ? 'map-active' : 'map-inactive'}
            onLogout={handleLogout} 
            onNavigate={handleNavigation} 
          />
        );
      case 'home':
      default:
        return (
          <Dashboard
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            onShowCreateBroadcast={handleShowCreateBroadcast}
          />
        );
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div>Loading...</div>
      </div>
    );
  }

  return (
    <div className="App">
      {isLoggedIn ? (
        <>
          {renderCurrentPage()}
          {showCreateListing && (
            <CreateListing
              onClose={handleCloseCreateListing}
              onSubmit={handleCreateListing}
            />
          )}
          {showCreateBroadcast && (
            <CreateBroadcast
              onClose={handleCloseCreateBroadcast}
              onSubmit={handleCreateBroadcast}
            />
          )}
        </>
      ) : (
        <LoginPage onLogin={handleLogin} onRegister={handleRegister} />

      )}
    </div>
  );
}

export default App;
