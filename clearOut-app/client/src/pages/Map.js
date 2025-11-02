/*global initMap*/
import React, { useState, useEffect, useRef } from 'react';
import Navigation from '../components/Navigation';
import { mapService } from '../services/mapService';
import '../styles/Map.css';

const Map = ({ onLogout, onNavigate, user }) => { 
  const [activeTab] = useState('Map');
  const [selectedFilter, setSelectedFilter] = useState('ewaste');
  const [allLocations, setAllLocations] = useState([]);
  const [allNearbyLocations, setAllNearbyLocations] = useState([]);
  const [filteredLocations, setFilteredLocations] = useState([]);
  const [filteredNearbyLocations, setFilteredNearbyLocations] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [showNearby, setShowNearby] = useState(false);
  const [loading, setLoading] = useState(false);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState(null);
  const [locationError, setLocationError] = useState(null);
  const [mapLoading, setMapLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [directionsMode, setDirectionsMode] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [directions, setDirections] = useState(null);
  const [travelMode, setTravelMode] = useState('WALKING');
  
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markersRef = useRef([]);
  const infoWindowRef = useRef(null);
  const userLocationMarkerRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const directionsServiceRef = useRef(null);

  const locationTypes = [
    { id: 'ewaste', emoji: '💻', name: 'E-Waste Bins', color: '#3B82F6' },
    { id: 'recycling', emoji: '♻️', name: 'Recycling Bins', color: '#10B981' },
    { id: 'community', emoji: '🏘️', name: 'Community Sites', color: '#8B5CF6' },
    { id: 'donation', emoji: '🎁', name: 'Donation Centers', color: '#F59E0B' },
  ];

  const legendItems = [
    { name: 'E-Waste Bins', color: '#3B82F6' },
    { name: 'Recycling Centers', color: '#10B981' },
    { name: 'Community Sites', color: '#8B5CF6' },
    { name: 'Donation Centers', color: '#F59E0B' },
    { name: 'Your Location', color: '#FF0000' }
  ];

  //User locations 
  const getUserLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            timestamp: position.timestamp
          };
          resolve(location);
        },
        (error) => {
          reject(new Error('Failed to get location'));
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0
        }
      );
    });
  };

  const addUserLocationMarker = (location, showAccuracyCircle = true) => {
    if (!mapInstance.current || !window.google) return;

    if (userLocationMarkerRef.current && userLocationMarkerRef.current.accuracyCircle) {
      userLocationMarkerRef.current.accuracyCircle.setMap(null);
    }

    if (!userLocationMarkerRef.current) {
      userLocationMarkerRef.current = new window.google.maps.Marker({
        position: location,
        map: mapInstance.current,
        title: 'Your Current Location',
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          fillColor: '#FF0000',
          fillOpacity: 0.8,
          strokeWeight: 2,
          strokeColor: '#FFFFFF',
          scale: 8,
        },
        zIndex: 1000
      });
    } else {
      userLocationMarkerRef.current.setPosition(location);
    }

    if (location.accuracy && showAccuracyCircle) {
      userLocationMarkerRef.current.accuracyCircle = new window.google.maps.Circle({
        strokeColor: '#FF0000',
        strokeOpacity: 0.2,
        strokeWeight: 1,
        fillColor: '#FF0000',
        fillOpacity: 0.1,
        map: mapInstance.current,
        center: location,
        radius: location.accuracy
      });
    } else if (userLocationMarkerRef.current.accuracyCircle) {
      userLocationMarkerRef.current.accuracyCircle.setMap(null);
      userLocationMarkerRef.current.accuracyCircle = null;
    }
  };

  const getInitialUserLocation = async () => {
    try {
      const userLoc = await getUserLocation();
      setUserLocation(userLoc);
      addUserLocationMarker(userLoc, false);
    } catch (error) {}
  };

  //Data 
  const loadRealData = async () => {
    try {
      setLoading(true);
      setError(null);
     
      const realLocations = await mapService.getCombinedLocations();
     
      if (realLocations && realLocations.length > 0) {
        setAllLocations(realLocations);
      } else {
        setError('No location data available.');
        setAllLocations([]);
      }
    } catch (error) {
      setError('Failed to load map data.');
      setAllLocations([]);
    } finally {
      setLoading(false);
    }
  };

  // Filter and Nearby Locations 
  const getFilteredLocations = () => {
    let filtered = allLocations;

    if (selectedFilter !== 'all') {
      filtered = filtered.filter(location => location.type === selectedFilter);
    } else {
      filtered = filtered.filter(location => location.type !== 'recycling');
    }

    if (searchQuery) {
      filtered = filtered.filter(location => 
        location.name.toLowerCase().includes(searchQuery) ||
        location.address.toLowerCase().includes(searchQuery) ||
        (location.description && location.description.toLowerCase().includes(searchQuery)) ||
        (location.postalCode && location.postalCode.includes(searchQuery))
      );
    }

    return filtered;
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const distance = R * c;
    return distance;
  };

  const getNearbyLocations = (locations, userLoc, radiusKm = 2) => {
    if (!userLoc) return [];
    
    const locationsWithDistance = locations
      .filter(location => {
        if (!location.lat || !location.lng) return false;
        
        const distance = calculateDistance(
          userLoc.lat, userLoc.lng,
          location.lat, location.lng
        );
        location.distance = distance;
        return distance <= radiusKm;
      })
      .sort((a, b) => a.distance - b.distance);
    
    return locationsWithDistance;
  };

  const handleGetNearbyLocations = async () => {
    try {
      setLocationLoading(true);
      setLocationError(null);
      clearDirections();
      
      const firstLocation = await getUserLocation();
      await new Promise(resolve => setTimeout(resolve, 2000));
      const userLoc = await getUserLocation();
      
      setUserLocation(userLoc);
      
      const nearby = getNearbyLocations(allLocations, userLoc, 2);
      setAllNearbyLocations(nearby);
      
      addUserLocationMarker(userLoc, true);
      
      if (mapInstance.current) {
        mapInstance.current.setCenter(userLoc);
        mapInstance.current.setZoom(15);
      }
      
      setShowNearby(true);
    } catch (error) {
      setLocationError(error.message);
    } finally {
      setLocationLoading(false);
    }
  };

  const handleRefreshLocation = () => {
    handleGetNearbyLocations();
  };

  const getFilteredNearbyLocations = () => {
    let filtered = allNearbyLocations;
    
    if (selectedFilter === 'all') {
      filtered = filtered.filter(location => location.type !== 'recycling');
    } else {
      filtered = filtered.filter(location => location.type === selectedFilter);
    }
    
    if (searchQuery) {
      filtered = filtered.filter(location => 
        location.name.toLowerCase().includes(searchQuery) ||
        location.address.toLowerCase().includes(searchQuery) ||
        (location.description && location.description.toLowerCase().includes(searchQuery)) ||
        (location.postalCode && location.postalCode.includes(searchQuery))
      );
    }
    
    return filtered.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  };

  const handleShowAllLocations = () => {
    setShowNearby(false);
    setSearchQuery('');
    setDirectionsMode(false);
    setDirections(null);
    
    if (mapInstance.current) {
      mapInstance.current.setCenter({ lat: 1.3521, lng: 103.8198 });
      mapInstance.current.setZoom(11);
    }
    
    const filtered = getFilteredLocations();
    setFilteredLocations(filtered);
    
    if (userLocation) {
      addUserLocationMarker(userLocation, false);
    }
    
    if (mapInstance.current) {
      addMarkersToMap(filtered);
    }
    
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setDirections(null);
    }
  };

  const getDisplayLocations = () => {
    return showNearby ? filteredNearbyLocations : filteredLocations;
  };

  const getLocationCount = (typeId) => {
    if (loading) return '...';
    
    let sourceLocations = showNearby ? allNearbyLocations : allLocations;
    
    if (searchQuery) {
      sourceLocations = sourceLocations.filter(location => 
        location.name.toLowerCase().includes(searchQuery) ||
        location.address.toLowerCase().includes(searchQuery) ||
        (location.description && location.description.toLowerCase().includes(searchQuery)) ||
        (location.postalCode && location.postalCode.includes(searchQuery))
      );
    }
    
    if (typeId === 'all') {
      const count = sourceLocations.filter(loc => loc.type !== 'recycling').length;
      return `${count}`;
    }
    
    const count = sourceLocations.filter(loc => loc.type === typeId).length;
    return `${count}`;
  };

  const getSearchResultCount = () => {
    const locations = getDisplayLocations();
    if (!searchQuery) return '';
    return `${locations.length} found`;
  };

  const handleSearch = (query) => {
    setSearchQuery(query.toLowerCase().trim());
    if (query) {
      clearDirections();
    }
  };

  //Directions
  const getDirections = async (destination) => {
    if (!userLocation || !directionsServiceRef.current) {
      setError('Please enable location services to get directions');
      return;
    }

    try {
      setLoading(true);
      
      if (directionsMode) {
        clearDirections();
      }

      setDirectionsMode(true);
      setSelectedLocation(destination);

      const request = {
        origin: userLocation,
        destination: { lat: destination.lat, lng: destination.lng },
        travelMode: travelMode
      };

      directionsServiceRef.current.route(request, (result, status) => {
        setLoading(false);
        if (status === 'OK') {
          setDirections(result);
          directionsRendererRef.current.setDirections(result);
        } else {
          setError('Could not calculate directions. Please try again.');
        }
      });
    } catch (error) {
      setLoading(false);
      setError('Failed to get directions');
    }
  };

  const clearDirections = () => {
    setDirectionsMode(false);
    setSelectedLocation(null);
    setDirections(null);
    if (directionsRendererRef.current) {
      directionsRendererRef.current.setDirections(null);
    }
    
    if (mapInstance.current) {
      if (showNearby && userLocation) {
        mapInstance.current.setCenter(userLocation);
        mapInstance.current.setZoom(15);
      } else {
        mapInstance.current.setCenter({ lat: 1.3521, lng: 103.8198 });
        mapInstance.current.setZoom(11);
      }
    }
  };

  const handleFilterChange = (filterId) => {
    setSelectedFilter(filterId);
    clearDirections();
  };

  const handleLocationClick = (location) => {
    if (!mapInstance.current) return;

    if (directionsMode) {
      clearDirections();
    }

    const marker = markersRef.current.find(m =>
      m.locationData && m.locationData.id === location.id
    );

    if (marker) {
      openInfoWindow(marker, location);
    }
  };

  //Map
  const clearMarkers = () => {
    markersRef.current.forEach(marker => {
      if (marker) {
        window.google.maps.event.clearInstanceListeners(marker);
        marker.setMap(null);
      }
    });
    markersRef.current = [];
  };

  const initializeMap = () => {
    setMapLoading(true);
    if (!window.google) {
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${process.env.REACT_APP_GOOGLE_MAPS_API_KEY}&callback=initMap`;
      script.async = true;
      script.defer = true;
     
      script.onerror = () => {
        setError('Failed to load Google Maps. Check your API key.');
        loadRealData();
      };
     
      document.head.appendChild(script);
    } else {
      initMap();
    }
  };

  window.initMap = () => {
    createMap();
    loadRealData();
    setMapLoading(false);
  };

  const createMap = () => {
    if (mapRef.current && !mapInstance.current) {
      const singapore = { lat: 1.3521, lng: 103.8198 };
     
      const map = new window.google.maps.Map(mapRef.current, {
        zoom: 11,
        center: singapore,
        styles: [
          {
            featureType: 'poi',
            elementType: 'labels',
            stylers: [{ visibility: 'on' }]
          }
        ]
      });

      mapInstance.current = map;
      infoWindowRef.current = new window.google.maps.InfoWindow();

      directionsServiceRef.current = new window.google.maps.DirectionsService();
      directionsRendererRef.current = new window.google.maps.DirectionsRenderer({
        map: map,
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: '#3B82F6',
          strokeOpacity: 0.8,
          strokeWeight: 6
        }
      });

      const resizeObserver = new ResizeObserver(() => {
        setTimeout(() => {
          if (mapInstance.current) {
            window.google.maps.event.trigger(mapInstance.current, 'resize');
            if (!showNearby && !directionsMode) {
              mapInstance.current.setCenter(singapore);
            }
          }
        }, 100);
      });

      if (mapRef.current) {
        resizeObserver.observe(mapRef.current);
      }

      markersRef.current.resizeObserver = resizeObserver;

      setTimeout(() => {
        if (mapInstance.current) {
          window.google.maps.event.trigger(mapInstance.current, 'resize');
        }
      }, 500);
    }
  };

  const addMarkersToMap = (locations) => {
    if (!mapInstance.current) return;
   
    clearMarkers();
   
    locations.forEach(location => {
      if (location.lat && location.lng) {
        let markerSize = location.type === 'recycling' ? 5 : 7;
       
        const marker = new window.google.maps.Marker({
          position: { lat: location.lat, lng: location.lng },
          map: mapInstance.current,
          title: location.name,
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            fillColor: location.color,
            fillOpacity: 1,
            strokeWeight: 1,
            strokeColor: 'white',
            scale: markerSize,
          }
        });

        marker.locationData = location;

        marker.addListener('click', () => {
          if (directionsMode) {
            clearDirections();
          }
          openInfoWindow(marker, location);
        });

        markersRef.current.push(marker);
      }
    });
   
    window.google.maps.event.addListener(mapInstance.current, 'click', () => {
      if (infoWindowRef.current) {
        infoWindowRef.current.close();
      }
    });
  };

  const openInfoWindow = (marker, location) => {
    if (!infoWindowRef.current || !mapInstance.current) return;

    infoWindowRef.current.close();

    let distanceInfo = '';
    if (userLocation) {
      const distance = calculateDistance(
        userLocation.lat, userLocation.lng,
        location.lat, location.lng
      );
      distanceInfo = `
        <div style="margin-bottom: 8px; padding: 6px 10px; background: #e8f5e8; border-radius: 6px; border-left: 4px solid #10B981;">
          <p style="margin: 0; font-size: 13px; color: #2d5016; font-weight: 600;">
            📍 ${distance.toFixed(2)} km from your location
          </p>
        </div>
      `;
    }

    const infoContent = `
      <div style="padding: 12px; max-width: 300px; font-family: Arial, sans-serif;">
        <h3 style="margin: 0 0 8px 0; color: ${location.color}; font-size: 16px; line-height: 1.3;">
          ${location.name}
        </h3>
      
        <div style="margin-bottom: 8px;">
          <p style="margin: 0 0 4px 0; font-size: 14px; color: #333; line-height: 1.4;">
            <strong>Address:</strong> ${location.address}
          </p>
          ${location.postalCode ? `
            <p style="margin: 0 0 4px 0; font-size: 14px; color: #333;">
              <strong>Postal Code:</strong> ${location.postalCode}
            </p>
          ` : ''}
        </div>

        ${distanceInfo}

        ${location.description ? `
          <div style="margin-bottom: 8px; padding: 8px; background: #f8f9fa; border-radius: 4px;">
            <p style="margin: 0; font-size: 13px; color: #666; line-height: 1.4;">
              <strong>Description:</strong> ${location.description}
            </p>
          </div>
        ` : ''}

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 8px;">
          <span style="background-color: ${location.color}; color: white; padding: 4px 12px; border-radius: 12px; font-size: 12px; font-weight: 500;">
            ${location.displayType || location.type}
          </span>
          ${location.initial ? `
            <span style="background-color: ${location.color}; color: white; width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 12px; font-weight: bold;">
              ${location.initial}
            </span>
          ` : ''}
        </div>
        
        ${userLocation ? `
          <div style="margin-top: 12px; padding-top: 12px; border-top: 1px solid #e5e7eb;">
            <button onclick="window.getDirectionsToLocation(${JSON.stringify(location).replace(/"/g, '&quot;')})" 
                    style="width: 100%; padding: 8px 12px; background: #3B82F6; color: white; border: none; border-radius: 6px; font-size: 14px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px;">
              🗺️ Get Directions
            </button>
          </div>
        ` : ''}
      </div>
    `;

    infoWindowRef.current.setContent(infoContent);
    infoWindowRef.current.open(mapInstance.current, marker);
    mapInstance.current.panTo(marker.getPosition());

    window.getDirectionsToLocation = (loc) => {
      getDirections(loc);
      infoWindowRef.current.close();
    };
  };

  const handleTabChange = (tabId) => {
    onNavigate(tabId);
  };

  const handleZoomIn = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom();
      mapInstance.current.setZoom(currentZoom + 1);
    }
  };

  const handleZoomOut = () => {
    if (mapInstance.current) {
      const currentZoom = mapInstance.current.getZoom();
      mapInstance.current.setZoom(currentZoom - 1);
    }
  };

  const handleCenterMap = () => {
    if (mapInstance.current) {
      if (showNearby && userLocation) {
        mapInstance.current.setCenter(userLocation);
        mapInstance.current.setZoom(15);
      } else {
        mapInstance.current.setCenter({ lat: 1.3521, lng: 103.8198 });
        mapInstance.current.setZoom(11);
      }
    }
  };

  const handleRetryLoad = () => {
    loadRealData();
  };

  //Use Effects
  useEffect(() => {
    if (directionsMode && selectedLocation && directionsServiceRef.current) {
      const request = {
        origin: userLocation,
        destination: { lat: selectedLocation.lat, lng: selectedLocation.lng },
        travelMode: travelMode
      };

      directionsServiceRef.current.route(request, (result, status) => {
        if (status === 'OK') {
          setDirections(result);
          directionsRendererRef.current.setDirections(result);
        }
      });
    }
  }, [travelMode]);

  useEffect(() => {
    initializeMap();
    getInitialUserLocation();
    
    return () => {
      clearMarkers();
      if (markersRef.current.resizeObserver) {
        markersRef.current.resizeObserver.disconnect();
      }
      if (userLocationMarkerRef.current) {
        userLocationMarkerRef.current.setMap(null);
      }
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
      }
    };
  }, []);

  useEffect(() => {
    const filtered = getFilteredLocations();
    setFilteredLocations(filtered);
    
    if (mapInstance.current && !showNearby && !directionsMode) {
      addMarkersToMap(filtered);
    }
  }, [allLocations, selectedFilter, searchQuery, showNearby]);

  useEffect(() => {
    const filtered = getFilteredNearbyLocations();
    setFilteredNearbyLocations(filtered);
    
    if (mapInstance.current && showNearby && !directionsMode) {
      addMarkersToMap(filtered);
    }
  }, [allNearbyLocations, selectedFilter, searchQuery, showNearby]);


  return (
    <div className="map-page">
      <Navigation 
        activeTab={activeTab} 
        onTabChange={handleTabChange} 
        onNavigate={onNavigate} 
        onLogout={onLogout} 
        user={user}  
      />

      <main className="map-container">
        <aside className="map-sidebar">
          <div className="search-section">
            <div className="search-container">
              <input
                type="text"
                placeholder="Search locations by name, address, or postal code..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery('')}
                  className="clear-search-btn"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          <div className="filter-section">
            <h2 className="filter-title">Filter Locations</h2>

            <div className="nearby-toggle-section">
              <button
                className={`nearby-toggle-btn ${showNearby ? 'active' : ''}`}
                onClick={handleGetNearbyLocations}
                disabled={locationLoading}
              >
                {locationLoading ? '🔄 Getting Location...' : '📍 Show Nearby Locations (2km)'}
              </button>
              
              {showNearby && (
                <div className="nearby-controls">
                  <button
                    className="refresh-location-btn"
                    onClick={handleRefreshLocation}
                    disabled={locationLoading}
                  >
                    🔄 Refresh Location
                  </button>
                  <button
                    className="show-all-btn"
                    onClick={handleShowAllLocations}
                  >
                    🗺️ Show All Locations
                  </button>
                </div>
              )}
              
              {locationError && (
                <div className="error-banner">
                  <span>Location unavailable</span>
                  <button onClick={handleGetNearbyLocations} className="retry-btn">
                    Try Again
                  </button>
                </div>
              )}
            </div>

            <div className="filter-list">
              {locationTypes.map((location) => (
                <button
                  key={location.id}
                  className={`filter-item ${selectedFilter === location.id ? 'filter-item-active' : ''}`}
                  onClick={() => handleFilterChange(location.id)}
                >
                  <span className="filter-emoji">{location.emoji}</span>
                  <div className="filter-info">
                    <span className="filter-name">{location.name}</span>
                    <span className="filter-count">
                      {getLocationCount(location.id)}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="nearby-section">
            <div className="nearby-header">
              <h2 className="nearby-title">
                {searchQuery 
                  ? `Search Results for "${searchQuery}"` 
                  : showNearby 
                    ? 'Nearby Locations' 
                    : 'All Locations'
                }
                {showNearby && !searchQuery && <span className="nearby-badge">2km radius</span>}
              </h2>
              <div className="results-count">
                {getSearchResultCount()}
              </div>
              {error && (
                <div className="error-banner">
                  <span>{error}</span>
                  <button onClick={handleRetryLoad} className="retry-btn">Retry</button>
                </div>
              )}
              {loading && <div className="loading-text">Loading locations...</div>}
            </div>

            <div className="nearby-list">
              {getDisplayLocations().map((location) => (
                <div
                  key={location.id}
                  className="nearby-item"
                  onClick={() => handleLocationClick(location)}
                  style={{ cursor: 'pointer' }}
                >
                  <div className="nearby-avatar" style={{ backgroundColor: location.color }}>
                    <span className="avatar-initial">{location.initial}</span>
                  </div>
                  <div className="nearby-details">
                    <h3 className="nearby-name">{location.name}</h3>
                    <p className="nearby-address">{location.address}</p>
                    {showNearby && userLocation && !searchQuery && (
                      <p className="nearby-distance">
                        📍 {(location.distance || calculateDistance(
                          userLocation.lat, userLocation.lng,
                          location.lat, location.lng
                        )).toFixed(2)} km away
                        {location.distance < 0.2 && <span className="very-close-tag"> • Very Close!</span>}
                      </p>
                    )}
                    <div className="location-actions">
                      <span className="nearby-badge" style={{ backgroundColor: location.color }}>
                        {location.displayType || location.type}
                      </span>
                      {userLocation && (
                        <button 
                          className="directions-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            getDirections(location);
                          }}
                          title="Get directions"
                        >
                          🗺️
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {getDisplayLocations().length === 0 && !loading && !error && (
                <div className="no-locations">
                  {searchQuery 
                    ? `No locations found for "${searchQuery}"` 
                    : showNearby 
                      ? 'No nearby locations found within 2km.' 
                      : 'No locations found for this filter.'
                  }
                </div>
              )}
            </div>

            {(showNearby || searchQuery) && (
              <button 
                className="view-all-btn"
                onClick={handleShowAllLocations}
              >
                🗺️ Show All Locations
              </button>
            )}
          </div>
        </aside>

        <div className="map-content">
          <div className="map-display">
            <div
              ref={mapRef}
              id="map"
              className="google-map-container"
              style={{
                width: '100%',
                height: '100%',
                position: 'absolute',
                top: 0,
                left: 0
              }}
            />

            {directionsMode && (
              <div className="directions-controls">
                <div className="directions-header">
                  <h4>Directions</h4>
                  <button 
                    className="close-directions-btn"
                    onClick={clearDirections}
                    title="Close directions"
                  >
                    ✕
                  </button>
                </div>
                
                <div className="travel-mode-selector">
                  <label>Travel Mode:</label>
                  <select 
                    value={travelMode} 
                    onChange={(e) => setTravelMode(e.target.value)}
                    className="mode-select"
                  >
                    <option value="WALKING">Walking</option>
                    <option value="DRIVING">Driving</option>
                    <option value="BICYCLING">Cycling</option>
                    <option value="TRANSIT">Transit</option>
                  </select>
                </div>

                {directions && (
                  <div className="directions-info">
                    <div className="route-summary">
                      <strong>Route Summary:</strong>
                      <div>
                        Distance: {directions.routes[0].legs[0].distance.text}
                      </div>
                      <div>
                        Duration: {directions.routes[0].legs[0].duration.text}
                      </div>
                    </div>
                    
                    <div className="steps-list">
                      <strong>Steps:</strong>
                      {directions.routes[0].legs[0].steps.map((step, index) => (
                        <div key={index} className="step-item">
                          <div dangerouslySetInnerHTML={{ __html: step.instructions }} />
                          <small>{step.distance.text}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="map-controls">
              <button className="control-btn" aria-label="Zoom in" onClick={handleZoomIn}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
                </svg>
              </button>
              <button className="control-btn" aria-label="Zoom out" onClick={handleZoomOut}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 13H5v-2h14v2z"/>
                </svg>
              </button>
              <button className="control-btn" aria-label="Center map" onClick={handleCenterMap}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3A8.994 8.994 0 0 0 13 3.06V1h-2v2.06A8.994 8.994 0 0 0 3.06 11H1v2h2.06A8.994 8.994 0 0 0 11 20.94V23h2v-2.06A8.994 8.994 0 0 0 20.94 13H23v-2h-2.06zM12 19c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>
                </svg>
              </button>
              {showNearby && (
                <button 
                  className="control-btn refresh-btn" 
                  aria-label="Refresh location" 
                  onClick={handleRefreshLocation}
                  disabled={locationLoading}
                >
                  {locationLoading ? '🔄' : '📍'}
                </button>
              )}
            </div>

            <div className="map-legend">
              <h3 className="legend-title">Legend</h3>
              {legendItems.map((item, index) => (
                <div key={index} className="legend-item">
                  <div className="legend-color" style={{ backgroundColor: item.color }}></div>
                  <span className="legend-label">{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Map;