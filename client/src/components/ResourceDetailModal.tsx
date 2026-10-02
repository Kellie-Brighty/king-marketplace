import React, { useState } from 'react';
import { Resource } from '../types';
import { 
  X, 
  MapPin, 
  Store, 
  Repeat, 
  MessageSquare, 
  ShoppingCart, 
  Download, 
  ShieldCheck, 
  Share2, 
  CheckCircle, 
  Calendar, 
  Tag, 
  Layers, 
  ArrowLeft,
  Copy,
  Check
} from 'lucide-react';

interface ResourceDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  resource: Resource | null;
  onOrderClick: (resource: Resource) => void;
  onChatClick: (resource: Resource) => void;
}

export default function ResourceDetailModal({
  isOpen,
  onClose,
  resource,
  onOrderClick,
  onChatClick
}: ResourceDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  if (!isOpen || !resource) return null;

  const isStore = resource.sellerType === 'store';
  const isExchange = resource.resourceType === 'exchange';
  const isShare = resource.resourceType === 'share';
  const formattedPrice = resource.price ? `₦${Number(resource.price).toLocaleString()}` : 'Free';

  const getCoverImage = () => {
    if (resource.imageUrl) {
      return resource.imageUrl;
    }
    if (resource.title.toLowerCase().includes('lab') || resource.categoryName?.includes('Laboratory')) {
      return 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80';
    }
    if (resource.title.toLowerCase().includes('math') || resource.title.toLowerCase().includes('stroud')) {
      return 'https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=800&q=80';
    }
    if (resource.categoryName?.includes('Past Questions')) {
      return 'https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80';
    }
    return 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80';
  };

  const handleShare = () => {
    const url = `${window.location.origin}/?item=${resource.resourceId}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const sellerName = isStore 
    ? (resource.store?.storeName || 'OAU SUB Central Academic Bookstore') 
    : (resource.seller?.name || 'Verified Student Peer');

  return (
    <div className="modal-overlay" style={{ zIndex: 120 }}>
      <div 
        className="modal-content"
        style={{
          maxWidth: '780px',
          maxHeight: '92vh',
          padding: 0,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: '24px',
          boxShadow: '0 25px 60px -15px rgba(0, 0, 0, 0.3)'
        }}
      >
        {/* Top Sticky Header */}
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF',
          zIndex: 10
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: '11px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              backgroundColor: isStore ? 'var(--primary-light)' : isExchange ? 'var(--exchange-light)' : 'var(--share-light)',
              color: isStore ? 'var(--primary)' : isExchange ? 'var(--exchange-purple)' : 'var(--share-teal)'
            }}>
              {isStore ? 'Campus Store' : isExchange ? '⇄ Book Swap' : isShare ? 'Free Sharing' : 'Student Peer'}
            </span>

            <span style={{
              padding: '4px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: '11px',
              fontWeight: '600',
              backgroundColor: '#F1F5F9',
              color: 'var(--text-secondary)'
            }}>
              {resource.condition || 'Used - Good'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              onClick={handleShare}
              title="Share listing link"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#F1F5F9',
                color: 'var(--text-secondary)',
                fontSize: '12px',
                fontWeight: '600',
                transition: 'all 0.15s ease'
              }}
            >
              {copiedLink ? <Check size={14} style={{ color: 'var(--primary)' }} /> : <Share2 size={14} />}
              <span>{copiedLink ? 'Link Copied!' : 'Share'}</span>
            </button>

            <button
              onClick={onClose}
              style={{
                padding: '8px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#F1F5F9',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Body Content */}
        <div style={{
          overflowY: 'auto',
          flexGrow: 1,
          padding: '24px'
        }}>
          {/* Main Visual & Key Stats Layout */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '24px',
            marginBottom: '28px'
          }}>
            {/* Left: Product Image */}
            <div style={{
              position: 'relative',
              borderRadius: '16px',
              overflow: 'hidden',
              backgroundColor: '#F8FAFC',
              border: '1px solid var(--border-light)',
              minHeight: '260px',
              maxHeight: '340px'
            }}>
              <img
                src={getCoverImage()}
                alt={resource.title}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  display: 'block'
                }}
              />
              <div style={{
                position: 'absolute',
                bottom: '12px',
                left: '12px',
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                backdropFilter: 'blur(4px)',
                color: '#FFFFFF',
                padding: '4px 10px',
                borderRadius: '8px',
                fontSize: '11px',
                fontWeight: '600'
              }}>
                {resource.categoryName}
              </div>
            </div>

            {/* Right: Key Info & Pricing */}
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <h1 style={{
                  fontSize: 'clamp(20px, 3.5vw, 26px)',
                  fontWeight: '800',
                  color: 'var(--text-primary)',
                  lineHeight: 1.25,
                  marginBottom: '12px'
                }}>
                  {resource.title}
                </h1>

                {/* Price Display */}
                <div style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  gap: '10px',
                  marginBottom: '18px'
                }}>
                  <span style={{
                    fontSize: '30px',
                    fontWeight: '800',
                    color: isExchange ? 'var(--exchange-purple)' : 'var(--primary)',
                    letterSpacing: '-0.5px'
                  }}>
                    {isExchange ? 'Exchange / Swap' : formattedPrice}
                  </span>
                  {isStore && resource.stockQuantity !== undefined && (
                    <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: '600' }}>
                      ({resource.stockQuantity} available in store)
                    </span>
                  )}
                </div>

                {/* Swap Preference Box if exchange */}
                {isExchange && (
                  <div style={{
                    backgroundColor: 'var(--exchange-light)',
                    border: '1.5px solid #DDD6FE',
                    borderRadius: '12px',
                    padding: '14px',
                    marginBottom: '18px'
                  }}>
                    <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--exchange-purple)', textTransform: 'uppercase', marginBottom: '4px' }}>
                      ⇄ Seller's Swap Preference
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '600', color: '#4C1D95' }}>
                      {resource.exchangePreference || 'Any equivalent academic course material'}
                    </div>
                  </div>
                )}

                {/* Handshake Campus Pickup Location */}
                <div style={{
                  backgroundColor: '#F8FAFC',
                  borderRadius: '12px',
                  padding: '14px',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '12px',
                  border: '1px solid var(--border-light)',
                  marginBottom: '18px'
                }}>
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <MapPin size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                      Campus Pickup &amp; Handshake Point
                    </div>
                    <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '2px' }}>
                      {resource.campusPickupLocation || 'Hezekiah Library Foyer'}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      Obafemi Awolowo University Campus
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons in Header Column */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOrderClick(resource);
                  }}
                  style={{
                    flex: 1,
                    padding: '14px 20px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: isExchange ? 'var(--exchange-purple)' : 'var(--primary)',
                    color: '#FFFFFF',
                    fontWeight: '700',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    boxShadow: '0 4px 14px rgba(0, 135, 90, 0.28)'
                  }}
                >
                  {isShare ? <Download size={18} /> : isExchange ? <Repeat size={18} /> : <ShoppingCart size={18} />}
                  <span>{isShare ? 'Request Free Copy' : isExchange ? 'Propose Swap Handshake' : isStore ? 'Reserve Store Pickup' : 'Buy Item Handshake'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onChatClick(resource);
                  }}
                  title="Message Seller"
                  style={{
                    padding: '14px 18px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-primary)',
                    fontWeight: '700',
                    fontSize: '14px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <MessageSquare size={17} style={{ color: 'var(--primary)' }} />
                  <span>Chat</span>
                </button>
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div style={{
            borderTop: '1px solid var(--border-light)',
            paddingTop: '20px',
            marginBottom: '24px'
          }}>
            <h3 style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
              Resource Description &amp; Item Details
            </h3>
            <p style={{
              fontSize: '14px',
              color: 'var(--text-secondary)',
              lineHeight: 1.6,
              whiteSpace: 'pre-line',
              margin: 0
            }}>
              {resource.description || 'No additional notes provided by the seller.'}
            </p>
          </div>

          {/* Seller / Store Information Card */}
          <div style={{
            backgroundColor: '#F8FAFC',
            borderRadius: '16px',
            padding: '18px 20px',
            border: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: isStore ? 'var(--primary)' : 'var(--secondary-navy)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '800',
                fontSize: '18px'
              }}>
                {sellerName.charAt(0).toUpperCase()}
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>
                  <span>{sellerName}</span>
                  {isStore && <CheckCircle size={15} style={{ color: 'var(--primary)' }} />}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  {resource.seller?.department || resource.campusPickupLocation || 'Obafemi Awolowo University'}
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                onClose();
                onChatClick(resource);
              }}
              style={{
                padding: '8px 16px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#FFFFFF',
                border: '1.5px solid var(--border-hover)',
                fontSize: '13px',
                fontWeight: '600',
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <MessageSquare size={14} style={{ color: 'var(--primary)' }} />
              <span>Inquire via In-App Chat</span>
            </button>
          </div>

          {/* Campus Safety Reminder */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            backgroundColor: '#FFFBEB',
            borderRadius: '12px',
            padding: '12px 16px',
            marginTop: '20px',
            fontSize: '12px',
            color: '#92400E'
          }}>
            <ShieldCheck size={18} style={{ flexShrink: 0, color: '#B45309' }} />
            <span>
              <strong>Campus Handshake Safety:</strong> Inspect textbooks and equipment in daytime public hubs (Hezekiah Library foyer, SUB Complex, or Cafeteria) before paying.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
