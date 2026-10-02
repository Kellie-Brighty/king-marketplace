import React from 'react';
import { Resource } from '../types';
import { MessageSquare, Repeat, CheckCircle, MapPin, ShoppingCart, Download } from 'lucide-react';

interface ResourceCardProps {
  resource: Resource;
  onChatClick: (resource: Resource) => void;
  onOrderClick: (resource: Resource) => void;
  onViewDetail?: (resource: Resource) => void;
}

export default function ResourceCard({ resource, onChatClick, onOrderClick, onViewDetail }: ResourceCardProps) {
  const isStore = resource.sellerType === 'store';
  const isExchange = resource.resourceType === 'exchange';
  const isShare = resource.resourceType === 'share';

  const formattedPrice = resource.price ? `₦${Number(resource.price).toLocaleString()}` : 'Free';

  const getCoverImage = () => {
    if (resource.imageUrl) {
      return resource.imageUrl;
    }
    if (resource.title.toLowerCase().includes('lab') || resource.categoryName?.includes('Laboratory')) {
      return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=400&q=80';
    }
    if (resource.title.toLowerCase().includes('math') || resource.title.toLowerCase().includes('stroud')) {
      return 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=400&q=80';
    }
    if (resource.categoryName?.includes('Past Questions')) {
      return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=400&q=80';
    }
    return 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=400&q=80';
  };

  const handleCardClick = () => {
    if (onViewDetail) {
      onViewDetail(resource);
    }
  };

  return (
    <div 
      onClick={handleCardClick}
      style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-light)',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        transition: 'all 0.2s ease',
        boxShadow: 'var(--shadow-sm)',
        cursor: 'pointer'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-3px)';
        e.currentTarget.style.boxShadow = '0 10px 24px -4px rgba(0, 0, 0, 0.1)';
        e.currentTarget.style.borderColor = 'var(--primary)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = 'var(--shadow-sm)';
        e.currentTarget.style.borderColor = 'var(--border-light)';
      }}
    >
      {/* Cover Image & Badges */}
      <div style={{ position: 'relative', height: '175px', overflow: 'hidden' }}>
        <img
          src={getCoverImage()}
          alt={resource.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
        />
        
        {/* Top Badges */}
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          right: '10px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <span style={{
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            color: '#FFFFFF',
            fontSize: '11px',
            fontWeight: '600',
            padding: '3px 8px',
            borderRadius: '6px'
          }}>
            {resource.categoryName || 'Academic Resource'}
          </span>

          {isStore ? (
            <span style={{
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: '700',
              padding: '3px 8px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <CheckCircle size={12} /> Verified Store
            </span>
          ) : isExchange ? (
            <span style={{
              backgroundColor: 'var(--exchange-purple)',
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: '700',
              padding: '3px 8px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              gap: '4px'
            }}>
              <Repeat size={12} /> Swap
            </span>
          ) : isShare ? (
            <span style={{
              backgroundColor: 'var(--share-teal)',
              color: '#FFFFFF',
              fontSize: '11px',
              fontWeight: '700',
              padding: '3px 8px',
              borderRadius: '6px'
            }}>
              Free Share
            </span>
          ) : (
            <span style={{
              backgroundColor: '#FFFFFF',
              color: 'var(--text-secondary)',
              fontSize: '11px',
              fontWeight: '600',
              padding: '3px 8px',
              borderRadius: '6px',
              boxShadow: 'var(--shadow-sm)'
            }}>
              {resource.condition || 'Used'}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', flexGrow: 1 }}>
        <h3 style={{
          fontSize: '16px',
          fontWeight: '700',
          color: 'var(--text-primary)',
          lineHeight: 1.35,
          marginBottom: '8px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}>
          {resource.title}
        </h3>

        <p style={{
          fontSize: '13px',
          color: 'var(--text-secondary)',
          lineHeight: 1.45,
          marginBottom: '14px',
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden'
        }}>
          {resource.description || 'No description provided.'}
        </p>

        {isExchange && resource.exchangePreference && (
          <div style={{
            backgroundColor: 'var(--exchange-light)',
            padding: '8px 10px',
            borderRadius: '8px',
            marginBottom: '12px',
            fontSize: '12px',
            color: 'var(--exchange-purple)',
            fontWeight: '600'
          }}>
            ⇄ Swap For: <span style={{ fontWeight: '500' }}>{resource.exchangePreference}</span>
          </div>
        )}

        {/* Seller Info & Location */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: '12px',
          color: 'var(--text-muted)',
          marginBottom: '16px',
          marginTop: 'auto'
        }}>
          <span style={{ fontWeight: '600', color: isStore ? 'var(--primary)' : 'var(--text-secondary)' }}>
            {isStore ? (resource.store?.storeName || 'OAU Bookstore SUB') : (resource.seller?.name || 'Student Peer')}
          </span>

          <span style={{ display: 'flex', alignItems: 'center', gap: '3px' }}>
            <MapPin size={12} /> {resource.campusPickupLocation || 'Campus Hub'}
          </span>
        </div>

        {/* Card Footer: Price & Actions */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingTop: '12px',
          borderTop: '1px solid var(--border-light)'
        }}>
          <div>
            <div style={{
              fontSize: '18px',
              fontWeight: '800',
              color: isExchange ? 'var(--exchange-purple)' : 'var(--primary)'
            }}>
              {isExchange ? 'Swap Only' : formattedPrice}
            </div>
            {isStore && resource.stockQuantity !== undefined && resource.stockQuantity > 0 && (
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '500' }}>
                {resource.stockQuantity} in stock
              </div>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onChatClick(resource);
              }}
              title="Chat with Seller"
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '8px',
                backgroundColor: '#F1F5F9',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease'
              }}
            >
              <MessageSquare size={16} />
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onOrderClick(resource);
              }}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                backgroundColor: isExchange ? 'var(--exchange-purple)' : 'var(--primary)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: isExchange 
                  ? '0 2px 8px rgba(109, 40, 217, 0.25)' 
                  : '0 2px 8px rgba(0, 135, 90, 0.25)',
                transition: 'all 0.15s ease'
              }}
            >
              {isShare ? <Download size={14} /> : isExchange ? <Repeat size={14} /> : <ShoppingCart size={14} />}
              <span>{isShare ? 'Get Free' : isExchange ? 'Swap' : isStore ? 'Reserve' : 'Buy'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
