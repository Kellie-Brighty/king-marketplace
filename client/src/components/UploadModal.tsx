import React, { useState, FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Category, Resource, ResourceCondition, ResourceType } from '../types';
import { X, Repeat, DollarSign, Gift } from 'lucide-react';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onResourceCreated: (resource: Resource) => void;
}

export default function UploadModal({ isOpen, onClose, categories, onResourceCreated }: UploadModalProps) {
  const { userProfile } = useAuth();
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState(categories[0]?.categoryId || 'cat_textbooks');
  const [resourceType, setResourceType] = useState<ResourceType>('sell');
  const [price, setPrice] = useState('');
  const [exchangePreference, setExchangePreference] = useState('');
  const [condition, setCondition] = useState<ResourceCondition>('Used - Good');
  const [description, setDescription] = useState('');
  const [campusPickupLocation, setCampusPickupLocation] = useState('Hezekiah Library Foyer');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please provide a title');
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
        campusPickupLocation: campusPickupLocation.trim()
      };

      const res = await api.createResource(payload);
      onResourceCreated(res.data);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to list resource');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '560px' }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px' }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)' }}>
              List an Academic Resource
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Make books, notes, or equipment available to peers on campus.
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
              Resource Title / Course Code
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
                Selling Price (₦ Naira)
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
                What are you looking to swap for?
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
              Description & Notes
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="State any markings, included summaries, or edition details..."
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
              placeholder="e.g. SUB Complex, Central Library, Faculty of Technology"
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
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              fontWeight: '700',
              fontSize: '15px',
              marginTop: '10px',
              boxShadow: '0 4px 14px rgba(0, 135, 90, 0.28)'
            }}
          >
            {submitting ? 'Publishing Listing...' : 'Publish Listing'}
          </button>
        </form>
      </div>
    </div>
  );
}
