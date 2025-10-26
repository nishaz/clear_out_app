import React, { useState, useEffect } from 'react';
import { marketService } from '../services/marketService';
import Input from '../components/Input';
import Dropdown from '../components/Dropdown';
import Button from '../components/Button';
import Checkbox from '../components/Checkbox';
import '../styles/CreateListing.css';

const CreateListing = ({ onClose, onSubmit, editingListing = null }) => {
  const isEditMode = Boolean(editingListing);
  
  const [formData, setFormData] = useState({
    itemName: '',
    category: '',
    condition: '',
    isFree: false,
    price: '',
    address: '',
    description: '',
    images: []
  });

  const categories = [
    'Electronics',
    'Furniture', 
    'Clothing',
    'Music',
    'Books',
    'Sports',
    'Home & Garden',
    'Other'
  ];

  const conditions = [
    'Excellent',
    'Very Good',
    'Good',
    'Fair',
    'Poor'
  ];

  // Pre-fill form when editing
  useEffect(() => {
    if (editingListing) {
      setFormData({
        itemName: editingListing.title || '',
        category: editingListing.category || '',
        condition: editingListing.condition || '',
        isFree: editingListing.price === 0,
        price: editingListing.price > 0 ? editingListing.price.toString() : '',
        quantity: editingListing.quantity || '',
        description: editingListing.description || '',
        images: editingListing.images || []
      });
    }
  }, [editingListing]);

  const handleInputChange = (field) => (e) => {
    const value = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    // Store the actual File objects, not base64
    setFormData(prev => ({
      ...prev,
      images: [...prev.images, ...files]
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('supabase_token');
      if (!token) throw new Error('Not authenticated');

      const listingPayload = {
        title: formData.itemName,
        description: formData.description,
        price: formData.isFree ? 0 : Number(formData.price || 0),
        quantity: formData.quantity,
        condition: formData.condition,
        category: formData.category
      };
      
      // If images were already uploaded, they contain public URLs returned by the upload endpoint
      const imageFile = formData.images.length > 0 ? formData.images[0] : null;
      console.log('Submitting with image file:', imageFile);

      if (isEditMode) {
        // Update existing listing
        await marketService.updateListing(token, editingListing.listingID, listingPayload, imageFile);
      } else {
        // Create new listing
        await marketService.createListing(token, listingPayload, imageFile);
      }

      if (onSubmit) onSubmit(listingPayload);
      if (onClose) onClose();

    } catch (err) {
      alert(err.message || `Failed to ${isEditMode ? 'update' : 'create'} listing`);
    }
  };

  const handleCancel = () => {
    if (onClose) {
      onClose();
    }
  };

  return (
    <div className="modal-overlay">
      <div className="create-listing-modal">
        <form onSubmit={handleSubmit} className="listing-form">
          <div className="form-header">
            <h2 className="form-title">
              {isEditMode ? 'Edit Listing' : 'Create New Listing'}
            </h2>
          </div>

          <div className="form-content">
            <Input
              label="Item Name"
              placeholder="Enter item name"
              value={formData.itemName}
              onChange={handleInputChange('itemName')}
              required
            />

            <Dropdown
              label="Category"
              value={formData.category}
              onChange={handleInputChange('category')}
              options={categories}
              placeholder="Choose option..."
              required
            />

            <Dropdown
              label="Condition"
              value={formData.condition}
              onChange={handleInputChange('condition')}
              options={conditions}
              placeholder="Choose option..."
              required
            />

            <Checkbox
              label="This item is free"
              checked={formData.isFree}
              onChange={handleInputChange('isFree')}
            />

            {!formData.isFree && (
              <Input
                label="Price"
                type="number"
                step="0.01" 
                min="0"
                placeholder="$ 0.00"
                value={formData.price}
                onChange={handleInputChange('price')}
                required
              />
            )}

             <Input
                label="Quantity"
                type="number"
                placeholder="0"
                value={formData.quantity}
                onChange={handleInputChange('quantity')}
                required
              />

            <Input
              label="Description"
              type="textarea"
              placeholder="Describe your item..."
              value={formData.description}
              onChange={handleInputChange('description')}
              rows={4}
              required
            />

            <div className="image-upload-section">
              <div className="upload-area">
                <input
                  type="file"
                  id="image-upload"
                  multiple
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden-input"
                />
                <label htmlFor="image-upload" className="upload-label">
                  <svg width="48" height="49" viewBox="0 0 48 49" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" clipRule="evenodd" d="M9.60005 7.69995C8.32701 7.69995 7.10611 8.20566 6.20594 9.10584C5.30576 10.006 4.80005 11.2269 4.80005 12.5V36.5C4.80005 37.773 5.30576 38.9939 6.20594 39.8941C7.10611 40.7942 8.32701 41.2999 9.60005 41.2999H38.4001C39.6731 41.2999 40.894 40.7942 41.7942 39.8941C42.6943 38.9939 43.2001 37.773 43.2001 36.5V12.5C43.2001 11.2269 42.6943 10.006 41.7942 9.10584C40.894 8.20566 39.6731 7.69995 38.4001 7.69995H9.60005ZM38.4001 36.5H9.60005L19.2 17.3L26.4 31.6999L31.2001 22.1L38.4001 36.5Z" fill="black"/>
                  </svg>
                  <div className="upload-text">Click to upload or drag and drop</div>
                  <div className="upload-hint">PNG, JPG, GIF up to 10MB</div>
                </label>
              </div>
              
              {formData.images.length > 0 && (
                <div className="uploaded-images">
                  {formData.images.map((img, index) => {
                    const label = typeof img === 'string' ? (img.split('/').pop() || 'image') : (img && img.name ? img.name : 'image');
                    return (
                      <div key={index} className="uploaded-image">
                        <span>{label}</span>
                      </div>
                    );
                  })}
                </div>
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
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="success"
              size="large"
              width="flex"
              className="create-btn"
            >
              {isEditMode ? 'Update' : 'Create'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateListing;
