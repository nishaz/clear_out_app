import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
import AdminFunctions from './pages/AdminFunctions';
import ProtectedRoute from './components/protectedRoute';
import { authService } from './services/authService';
import './App.css';

const queryClient = new QueryClient();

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
  const [editingBroadcast, setEditingBroadcast] = useState(null); 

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
    setEditingListing(null);
    setEditingBroadcast(null); 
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
    setEditingListing(listing);
    setShowCreateListing(true);
  };

  const handleShowCreateBroadcast = () => {
    setEditingBroadcast(null); 
    setShowCreateBroadcast(true);
  };

  const handleEditBroadcast = (broadcast) => {
    console.log('Editing broadcast:', broadcast);
    setEditingBroadcast(broadcast);
    setShowCreateBroadcast(true);
  };

  const handleCloseCreateListing = () => {
    console.log('Closing create listing, resetting editingListing to null');
    setShowCreateListing(false);
    setEditingListing(null);
  };

  const handleCloseCreateBroadcast = () => {
    setShowCreateBroadcast(false);
    setEditingBroadcast(null); 
  };

  const handleCreateListing = (listingData) => {
    console.log('New listing created:', listingData);
    setShowCreateListing(false);
    setEditingListing(null);
  };

  const handleCreateBroadcast = (broadcastData) => {
    console.log('Broadcast created/updated:', broadcastData);
    setShowCreateBroadcast(false);
    setEditingBroadcast(null); 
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
      case 'admin':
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
            onEditBroadcast={handleEditBroadcast} 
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
    <QueryClientProvider client={queryClient}>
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
                editingBroadcast={editingBroadcast} 
              />
            )}
          </>
        ) : (
          <LoginPage onLogin={handleLogin} onRegister={handleRegister} />
        )}
      </div>
    </QueryClientProvider>
  );
}

export default App;