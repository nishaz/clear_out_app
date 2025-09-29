import React, { useState } from 'react';
import Input from '../components/Input';
import Button from '../components/Button';
import '../styles/CreateBroadcast.css';

const CreateBroadcast = ({ onClose, onSubmit }) => {
  const [formData, setFormData] = useState({
    eventTitle: '',
    address: '',
    description: '',
    fromDate: '',
    toDate: '',
    fromTime: '',
    toTime: ''
  });

  const handleInputChange = (field) => (e) => {
    setFormData(prev => ({
      ...prev,
      [field]: e.target.value
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSubmit) {
      onSubmit(formData);
    }
    // Reset form
    setFormData({
      eventTitle: '',
      address: '',
      description: '',
      fromDate: '',
      toDate: '',
      fromTime: '',
      toTime: ''
    });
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
            <h2 className="form-title">Create Broadcast</h2>
          </div>

          <div className="form-content">
            <Input
              label="Event Title"
              placeholder="Enter the title of your event"
              value={formData.eventTitle}
              onChange={handleInputChange('eventTitle')}
              required
            />

            <Input
              label="Address"
              placeholder="Enter the location of the event"
              value={formData.address}
              onChange={handleInputChange('address')}
              required
            />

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
                  Event Date <span className="required">*</span>
                </label>
                <div className="date-inputs">
                  <div className="date-input-group">
                    <label className="date-label">From:</label>
                    <input
                      type="text"
                      placeholder="dd/mm/yy"
                      value={formData.fromDate}
                      onChange={handleInputChange('fromDate')}
                      className="date-input"
                      required
                    />
                  </div>
                  <div className="date-input-group">
                    <label className="date-label">To:</label>
                    <input
                      type="text"
                      placeholder="dd/mm/yy"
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
                  Event Time <span className="required">*</span>
                </label>
                <div className="time-inputs">
                  <div className="time-input-group">
                    <label className="time-label">From:</label>
                    <input
                      type="text"
                      placeholder="00:00"
                      value={formData.fromTime}
                      onChange={handleInputChange('fromTime')}
                      className="time-input"
                      required
                    />
                  </div>
                  <div className="time-input-group">
                    <label className="time-label">To:</label>
                    <input
                      type="text"
                      placeholder="00:00"
                      value={formData.toTime}
                      onChange={handleInputChange('toTime')}
                      className="time-input"
                      required
                    />
                  </div>
                </div>
              </div>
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
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="success"
              size="large"
              width="flex"
              className="broadcast-btn"
            >
              Broadcast
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateBroadcast;
