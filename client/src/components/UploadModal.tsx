import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Category, Resource, ResourceCondition, ResourceType } from '../types';
import { 
  X, 
  Repeat, 
  DollarSign, 
  Gift, 
  UploadCloud, 
  Image as ImageIcon, 
  Trash2, 
  Sparkles,
  Camera
} from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onResourceCreated?: (resource: Resource) => void;
  editingResource?: Resource | null;
  onResourceUpdated?: (resource: Resource) => void;
}

export default function UploadModal({
  isOpen,
  onClose,
  categories,
  onResourceCreated,
  editingResource,
  onResourceUpdated
}: UploadModalProps) {
  const { userProfile } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.categoryId || 'cat_textbooks');
  const [resourceType, setResourceType] = useState<ResourceType>('sell');
  const [price, setPrice] = useState('');
  const [exchangePreference, setExchangePreference] = useState('');
  const [condition, setCondition] = useState<ResourceCondition>('Used - Good');
  const [description, setDescription] = useState('');
  const [campusPickupLocation, setCampusPickupLocation] = useState('Hezekiah Library Foyer');
  const [imageUrl, setImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(editingResource);

  // Populate or reset form whenever modal opens or editingResource changes
  useEffect(() => {
    if (!isOpen) return;

    if (editingResource) {
      setTitle(editingResource.title || '');
      setCategoryId(editingResource.categoryId || categories[0]?.categoryId || '');
      setResourceType(editingResource.resourceType || 'sell');
      setPrice(editingResource.price ? editingResource.price.toString() : '');
      setExchangePreference(editingResource.exchangePreference || '');
      setCondition(editingResource.condition || 'Used - Good');
      setDescription(editingResource.description || '');
      setCampusPickupLocation(editingResource.campusPickupLocation || 'Hezekiah Library Foyer');
      setImageUrl(editingResource.imageUrl || '');
      setError(null);
    } else {
      setTitle('');
      setCategoryId(categories[0]?.categoryId || 'cat_textbooks');
      setResourceType('sell');
      setPrice('');
      setExchangePreference('');
      setCondition('Used - Good');
      setDescription('');
      setCampusPickupLocation('Hezekiah Library Foyer');
      setImageUrl('');
      setError(null);
    }
  }, [isOpen, editingResource]);

  if (!isOpen) return null;

  // Handle image upload and client-side compression
  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 12 * 1024 * 1024) {
      setError('Please select an image smaller than 12MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // High quality downscaling to max 800px
        const canvas = document.createElement('canvas');
        const maxDimension = 800;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxDimension) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          }
        } else {
          if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          setImageUrl(dataUrl);
          setError(null);
        }
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImageUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title for this item');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const selectedCat = categories.find(c => c.categoryId === categoryId);
      const payload: Partial<Resource> = {
        title: title.trim(),
        categoryId,
        categoryName: selectedCat ? selectedCat.categoryName : 'Academic Resource',
        resourceType,
        price: resourceType === 'sell' ? parseFloat(price) || 0 : 0,
        exchangePreference: resourceType === 'exchange' ? exchangePreference.trim() : undefined,
        condition: userProfile?.role === 'store' ? 'New' : condition,
        description: description.trim(),
        campusPickupLocation: campusPickupLocation.trim(),
        imageUrl: imageUrl || undefined
      };

      if (isEditing && editingResource) {
        const res = await api.updateResource(editingResource.resourceId, payload);
        if (onResourceUpdated) {
          onResourceUpdated(res.data);
        }
      } else {
        const res = await api.createResource(payload);
        if (onResourceCreated) {
          onResourceCreated(res.data);
        }
      }

      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save listing');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '580px', maxHeight: '92vh', overflowY: 'auto' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              color: 'var(--primary)',
              backgroundColor: 'var(--primary-light)',
              padding: '3px 8px',
              borderRadius: '6px',
              marginBottom: '6px'
            }}>
              <Sparkles size={12} />
              <span>{isEditing ? 'Update Listing' : 'Campus Marketplace'}</span>
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)' }}>
              {isEditing ? 'Edit Academic Listing' : 'List an Academic Resource'}
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
              {isEditing 
                ? 'Update your book price, swap preferences, pickup location, or item photo.' 
                : 'Make books, past papers, notes, or equipment available to peers on campus.'}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ padding: '8px', borderRadius: 'var(--radius-full)', backgroundColor: '#F1F5F9' }}
          >
            <X size={18} />
          </button>
        </div>

        {error && (
          <div style={{
            backgroundColor: '#FEE2E2',
            color: '#B91C1C',
            padding: '10px 14px',
            borderRadius: '8px',
            fontSize: '13px',
            marginBottom: '18px'
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Mode Selector */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
              Listing Mode
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setResourceType('sell')}
                style={{
                  padding: '12px 10px',
                  borderRadius: '10px',
                  border: resourceType === 'sell' ? '2px solid var(--primary)' : '1px solid var(--border-light)',
                  backgroundColor: resourceType === 'sell' ? 'var(--primary-light)' : '#FFFFFF',
                  color: resourceType === 'sell' ? 'var(--primary)' : 'var(--text-secondary)',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <DollarSign size={18} />
                <span>Sell (Cash)</span>
              </button>

              <button
                type="button"
                onClick={() => setResourceType('exchange')}
                style={{
                  padding: '12px 10px',
                  borderRadius: '10px',
                  border: resourceType === 'exchange' ? '2px solid var(--exchange-purple)' : '1px solid var(--border-light)',
                  backgroundColor: resourceType === 'exchange' ? 'var(--exchange-light)' : '#FFFFFF',
                  color: resourceType === 'exchange' ? 'var(--exchange-purple)' : 'var(--text-secondary)',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Repeat size={18} />
                <span>Swap / Barter</span>
              </button>

              <button
                type="button"
                onClick={() => setResourceType('share')}
                style={{
                  padding: '12px 10px',
                  borderRadius: '10px',
                  border: resourceType === 'share' ? '2px solid var(--share-teal)' : '1px solid var(--border-light)',
                  backgroundColor: resourceType === 'share' ? 'var(--share-light)' : '#FFFFFF',
                  color: resourceType === 'share' ? 'var(--share-teal)' : 'var(--text-secondary)',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Gift size={18} />
                <span>Free Share</span>
              </button>
            </div>
          </div>

          {/* Title */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
              Resource Title / Course Code *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Engineering Mathematics (7th Ed) - K.A. Stroud"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1.5px solid var(--border-light)',
                fontSize: '14px'
              }}
            />
          </div>

          {/* ITEM IMAGE UPLOAD (Vendors & Students) */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
              Item Photograph / Cover Image
            </label>
            
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFileChange}
              style={{ display: 'none' }}
              id="resource-image-input"
            />

            {imageUrl ? (
              <div style={{
                position: 'relative',
                borderRadius: '12px',
                overflow: 'hidden',
                border: '1.5px solid var(--border-light)',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                padding: '10px'
              }}>
                <img
                  src={imageUrl}
                  alt="Listing preview"
                  style={{
                    width: '90px',
                    height: '90px',
                    borderRadius: '8px',
                    objectFit: 'cover'
                  }}
                />
                <div style={{ flexGrow: 1 }}>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                    Item Image Uploaded
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                    Photo optimized for fast campus browsing.
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--border-light)',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: 'var(--text-primary)'
                      }}
                    >
                      Change Photo
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      style={{
                        padding: '5px 10px',
                        borderRadius: '6px',
                        backgroundColor: '#FEE2E2',
                        border: '1px solid #FECACA',
                        fontSize: '12px',
                        fontWeight: '600',
                        color: '#B91C1C',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <Trash2 size={13} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                style={{
                  border: '2px dashed var(--border-hover)',
                  borderRadius: '12px',
                  padding: '24px 16px',
                  textAlign: 'center',
                  backgroundColor: '#F8FAFC',
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F1F5F9')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
              >
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '8px'
                }}>
                  <Camera size={20} />
                </div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  Upload Photo of Textbook or Item
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>
                  Click to choose image file (JPG, PNG, WebP up to 10MB)
                </div>
              </div>
            )}
          </div>

          {/* Category & Condition */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-light)',
                  fontSize: '14px',
                  backgroundColor: '#FFFFFF'
                }}
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.categoryName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ResourceCondition)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-light)',
                  fontSize: '14px',
                  backgroundColor: '#FFFFFF'
                }}
              >
                <option value="New">Brand New</option>
                <option value="Used - Like New">Used - Like New</option>
                <option value="Used - Good">Used - Good</option>
                <option value="Used - Fair">Used - Fair</option>
              </select>
            </div>
          </div>

          {/* Price or Exchange Preference */}
          {resourceType === 'sell' && (
            <div>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                Selling Price (₦ Naira) *
              </label>
              <input
                type="number"
                min="0"
                step="100"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="4500"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-light)',
                  fontSize: '14px'
                }}
              />
            </div>
          )}

          {resourceType === 'exchange' && (
            <div>
              <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--exchange-purple)', display: 'block', marginBottom: '6px' }}>
                What are you looking to swap for? *
              </label>
              <input
                type="text"
                required
                value={exchangePreference}
                onChange={(e) => setExchangePreference(e.target.value)}
                placeholder="e.g. MTH 201 Real Analysis or CSC 202 Java"
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--exchange-purple)',
                  fontSize: '14px'
                }}
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
              Description &amp; Notes
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State any pencil notes, edition details, CD included, or condition remarks..."
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1.5px solid var(--border-light)',
                fontSize: '14px',
                resize: 'none'
              }}
            />
          </div>

          {/* Campus Pickup Point */}
          <div>
            <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
              Campus Handshake / Pickup Point
            </label>
            <input
              type="text"
              value={campusPickupLocation}
              onChange={(e) => setCampusPickupLocation(e.target.value)}
              placeholder="e.g. Hezekiah Library Foyer, SUB Complex Shop 14, Faculty of Technology"
              style={{
                width: '100%',
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1.5px solid var(--border-light)',
                fontSize: '14px'
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: '14px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: isEditing ? 'var(--secondary-navy)' : 'var(--primary)',
              color: '#FFFFFF',
              fontWeight: '700',
              fontSize: '15px',
              marginTop: '10px',
              boxShadow: isEditing 
                ? '0 4px 14px rgba(10, 25, 47, 0.28)' 
                : '0 4px 14px rgba(0, 135, 90, 0.28)',
              transition: 'all 0.15s ease'
            }}
          >
            {submitting ? 'Saving Listing...' : isEditing ? 'Save Changes' : 'Publish Listing'}
          </button>
        </form>
      </div>
    </div>
  );
}
