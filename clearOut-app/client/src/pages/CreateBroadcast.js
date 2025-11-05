import React, { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query'; // ✅ ADD THIS
import { broadcastService } from '../services/broadcastService';
import Input from '../components/Input';
import Button from '../components/Button';
import '../styles/CreateBroadcast.css';

const CreateBroadcast = ({ onClose, onSubmit, editingBroadcast = null }) => {
  const isEditMode = Boolean(editingBroadcast);
  const queryClient = useQueryClient();
  const token = localStorage.getItem('supabase_token');
  
  const [formData, setFormData] = useState({
    eventTitle: '',
    address: '',
    description: '',
    fromDate: '',
    toDate: '',
    fromTime: '',
    toTime: ''
  });

  const [locationError, setLocationError] = useState('');
  const [dateError, setDateError] = useState('');
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  // Create broadcast mutation
  const createBroadcastMutation = useMutation({
    mutationFn: (broadcastData) => 
      broadcastService.createBroadcast(token, broadcastData),
    onSuccess: () => {
      queryClient.invalidateQueries(['broadcasts']);
      queryClient.invalidateQueries(['my-broadcasts']);
    },
  });

  // Update broadcast mutation
  const updateBroadcastMutation = useMutation({
    mutationFn: ({ broadcastID, updates }) => 
      broadcastService.updateBroadcast(token, broadcastID, updates),
    onSuccess: () => {
      queryClient.invalidateQueries(['broadcasts']);
      queryClient.invalidateQueries(['my-broadcasts']);
    },
  });

  const isSubmitting = createBroadcastMutation.isLoading || updateBroadcastMutation.isLoading;

  useEffect(() => {
    if (editingBroadcast) {
      const startDate = new Date(editingBroadcast.startDate);
      const endDate = new Date(editingBroadcast.endDate);
      
      setFormData({
        eventTitle: editingBroadcast.title || '',
        address: editingBroadcast.address || '',
        description: editingBroadcast.description || '',
        fromDate: startDate.toISOString().split('T')[0],
        toDate: endDate.toISOString().split('T')[0],
        fromTime: startDate.toTimeString().slice(0, 5),
        toTime: endDate.toTimeString().slice(0, 5)
      });
    }
  }, [editingBroadcast]);

  const reverseGeocodeWithGoogle = async (lat, lng) => {
    const apiKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey) {
      throw new Error('Google Maps API key not configured');
    }

    const response = await fetch(
      `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`
    );
    
    const data = await response.json();
    
    if (data.status === 'OK' && data.results[0]) {
      return data.results[0].formatted_address;
    } else {
      throw new Error(data.error_message || data.status || 'Geocoding failed');
    }
  };

  const getCurrentLocation = async () => {
    if (!navigator.geolocation) {
      setLocationError('Geolocation is not supported by this browser.');
      return;
    }

    setIsGettingLocation(true);
    setLocationError('');

    try {
      const position = await new Promise((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          timeout: 15000,
          enableHighAccuracy: true
        });
      });

      const { latitude, longitude } = position.coords;
      const address = await reverseGeocodeWithGoogle(latitude, longitude);

      setFormData(prev => ({
        ...prev,
        address: address
      }));

    } catch (error) {
      let errorMessage = 'Failed to get location. Please enter address manually.';
      
      if (error.code === error.PERMISSION_DENIED) {
        errorMessage = 'Location access denied. Please enable location permissions or enter address manually.';
      } else if (error.code === error.POSITION_UNAVAILABLE) {
        errorMessage = 'Location information unavailable. Please enter address manually.';
      } else if (error.code === error.TIMEOUT) {
        errorMessage = 'Location request timed out. Please enter address manually.';
      } else if (error.message.includes('API key not configured')) {
        errorMessage = 'Maps service not configured. Please enter address manually.';
      } else if (error.message.includes('REQUEST_DENIED')) {
        errorMessage = 'Maps service denied. Please enter address manually.';
      } else if (error.message.includes('OVER_QUERY_LIMIT')) {
        errorMessage = 'Maps service quota exceeded. Please enter address manually.';
      } else if (error.message.includes('ZERO_RESULTS')) {
        errorMessage = 'No address found. Please enter address manually.';
      }
      
      setLocationError(errorMessage);
    } finally {
      setIsGettingLocation(false);
    }
  };

  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));

    if (field === 'address') setLocationError('');
    if (field.includes('Date') || field.includes('Time')) setDateError('');
  };

  const validateDates = () => {
    if (!formData.fromDate || !formData.toDate || !formData.fromTime || !formData.toTime) {
      setDateError('Please fill in all date and time fields');
      return false;
    }

    const startDateTime = new Date(`${formData.fromDate}T${formData.fromTime}`);
    const endDateTime = new Date(`${formData.toDate}T${formData.toTime}`);
    const now = new Date();

    if (startDateTime >= endDateTime) {
      setDateError('End date/time must be after start date/time');
      return false;
    }

    if (startDateTime < now) {
      setDateError('Cannot set event in the past');
      return false;
    }

    return true;
  };

   const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateDates()) {
      return;
    }

    try {
      const startDate = new Date(`${formData.fromDate}T${formData.fromTime}`);
      const endDate = new Date(`${formData.toDate}T${formData.toTime}`);

      const broadcastPayload = {
        title: formData.eventTitle,
        description: formData.description,
        address: formData.address,
        startDate: startDate.toISOString(), 
        endDate: endDate.toISOString()
      };

      let result;
      if (isEditMode) {
        result = await updateBroadcastMutation.mutateAsync({
          broadcastID: editingBroadcast.broadcastID,
          updates: broadcastPayload
        });
      } else {
        result = await createBroadcastMutation.mutateAsync(broadcastPayload);
      }

      if (onSubmit) onSubmit(result);
      if (onClose) onClose();

    } catch (err) {
      if (err.message.includes('Unexpected token') || err.message.includes('JSON')) {
        alert('Server error: Received invalid response. Please check if the server is running correctly.');
      } else {
        alert(err.message || `Failed to ${isEditMode ? 'update' : 'create'} broadcast`);
      }
    }
  };

  const handleCancel = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="create-broadcast-modal">
        <form onSubmit={handleSubmit} className="broadcast-form">
          <div className="form-header">
            <h2 className="form-title">
              {isEditMode ? 'Edit Broadcast' : 'Create Broadcast'}
            </h2>
          </div>

          <div className="form-content">
            <Input
              label="Event Title"
              placeholder="Enter the title of your event"
              value={formData.eventTitle}
              onChange={handleInputChange('eventTitle')}
              required
            />

            <div className="input-group">
              <div className="address-header">
                <label className="input-label">
                  Address
                </label>
                <Button
                  type="button"
                  variant="secondary"
                  size="small"
                  onClick={getCurrentLocation}
                  disabled={isGettingLocation}
                  className="location-btn"
                >
                  {isGettingLocation ? 'Getting Location...' : 'Use Current Location'}
                </Button>
              </div>
              
              <Input
                placeholder="Enter the location of the event or use current location"
                value={formData.address}
                onChange={handleInputChange('address')}
                required
              />
              
              {locationError && (
                <div className="error-message">{locationError}</div>
              )}
            </div>

            <Input
              label="Description"
              type="textarea"
              placeholder="Enter the description of your event"
              value={formData.description}
              onChange={handleInputChange('description')}
              rows={5}
              required
            />

            <div className="date-time-section">
              <div className="input-group">
                <label className="input-label">
                  Event Date
                </label>
                <div className="date-inputs">
                  <div className="date-input-group">
                    <label className="date-label">From:</label>
                    <input
                      type="date"
                      value={formData.fromDate}
                      onChange={handleInputChange('fromDate')}
                      className="date-input"
                      required
                    />
                  </div>
                  <div className="date-input-group">
                    <label className="date-label">To:</label>
                    <input
                      type="date"
                      value={formData.toDate}
                      onChange={handleInputChange('toDate')}
                      className="date-input"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="input-group">
                <label className="input-label">
                  Event Time
                </label>
                <div className="time-inputs">
                  <div className="time-input-group">
                    <label className="time-label">From:</label>
                    <input
                      type="time"
                      value={formData.fromTime}
                      onChange={handleInputChange('fromTime')}
                      className="time-input"
                      required
                    />
                  </div>
                  <div className="time-input-group">
                    <label className="time-label">To:</label>
                    <input
                      type="time"
                      value={formData.toTime}
                      onChange={handleInputChange('toTime')}
                      className="time-input"
                      required
                    />
                  </div>
                </div>
              </div>
              
              {dateError && (
                <div className="error-message">{dateError}</div>
              )}
            </div>
          </div>

          <div className="form-actions">
            <Button
              type="button"
              variant="cancel"
              size="large"
              width="flex"
              onClick={handleCancel}
              className="cancel-btn"
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="success"
              size="large"
              width="flex"
              className="broadcast-btn"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Creating...' : (isEditMode ? 'Update' : 'Create Broadcast')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBroadcast;