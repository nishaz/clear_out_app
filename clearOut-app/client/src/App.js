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
import AdminFunctions from './pages/AdminFunctions'; // ADDED THIS IMPORT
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
  const [editingListing, setEditingListing] = useState(null);

  // Check if user is already logged in on app start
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
  const handleShowCreateListing = (listing = null) => {
    console.log('handleShowCreateListing called with:', listing);
    setEditingListing(listing); // This will be null for create, or a listing for edit
    setShowCreateListing(true);
  };

  const handleShowCreateBroadcast = () => {
    setShowCreateBroadcast(true);
  };

  const handleCloseCreateListing = () => {
    console.log('Closing create listing, resetting editingListing to null');
    setShowCreateListing(false);
    setEditingListing(null);
  };

  const handleCloseCreateBroadcast = () => {
    setShowCreateBroadcast(false);
  };

  const handleCreateListing = (listingData) => {
    console.log('New listing created:', listingData);
    setShowCreateListing(false);
  };

  const handleCreateBroadcast = (broadcastData) => {
    console.log('New broadcast created:', broadcastData);
    setShowCreateBroadcast(false);
  };

  // ADD ADMIN PAGE TO ROUTING
  const renderCurrentPage = () => {
    switch(currentPage) {
      case 'marketplace':
        return (
          <Marketplace
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            onShowCreateListing={handleShowCreateListing}
            user={user} 
          />
        );
      case 'listing-details':
        return (
          <ListingDetails
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            listing={selectedListing}
            user={user} 
          />
        );
      case 'cart':
        return <Cart onLogout={handleLogout} onNavigate={handleNavigation} user={user} />; 
      case 'checkout':
        return (
          <Checkout
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            checkoutData={checkoutData}
            user={user} 
          />
        );
      case 'profile':
        return <Profile onLogout={handleLogout} onNavigate={handleNavigation} user={user} />; 
      case 'map':
        return (
          <Map 
            key={currentPage === 'map' ? 'map-active' : 'map-inactive'}
            onLogout={handleLogout} 
            onNavigate={handleNavigation} user={user} 
          />
        ); 
      case 'admin': // ADD THIS CASE
        return (
          <AdminFunctions 
            onLogout={handleLogout} 
            onNavigate={handleNavigation}
            user={user} 
          />
        );
      case 'home':
      default:
        return (
          <Dashboard
            onLogout={handleLogout}
            onNavigate={handleNavigation}
            onShowCreateBroadcast={handleShowCreateBroadcast}
            user={user} 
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
              editingListing={editingListing}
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