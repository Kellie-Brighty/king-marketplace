import React, { useState, FormEvent } from 'react';
import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Resource, Transaction } from '../types';
import { X, CheckCircle, MapPin, Store, Repeat, MessageSquare, ArrowRight } from 'lucide-react';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  resource: Resource | null;
  onOrderSuccess?: (transaction: Transaction) => void;
  onOpenChat?: (resource: Resource, defaultMessage?: string) => void;
  onNavigateDashboard?: () => void;
}

export default function OrderModal({ isOpen, onClose, resource, onOrderSuccess, onOpenChat, onNavigateDashboard }: OrderModalProps) {
  const { currentUser, userProfile } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<Transaction | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !resource) return null;

  const isStore = resource.sellerType === 'store';
  const isExchange = resource.resourceType === 'exchange';
  const isShare = resource.resourceType === 'share';
  const totalPrice = (resource.price || 0) * quantity;

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setLoading(true);
    setError(null);

    try {
      const res = await api.createTransaction({
        resourceId: resource.resourceId,
        quantity,
        transactionType: isExchange ? 'exchange' : isStore ? 'store_pickup' : 'purchase',
        notes: notes.trim()
      });

      setSuccessData(res.data);

      // Publish real-time notification to the seller
      try {
        const orderCode = `KNG-${res.data.transactionId.slice(-6).toUpperCase()}`;
        await setDoc(doc(db, 'notifications', `order_${res.data.transactionId}`), {
          userId: resource.userId,
          title: 'New Order Received! 📦',
          message: `${userProfile?.name || 'A student'} placed an order for "${resource.title}". Code: ${orderCode}`,
          type: 'order',
          read: false,
          metadata: {
            transactionId: res.data.transactionId,
            resourceId: resource.resourceId,
            code: orderCode
          },
          createdAt: new Date().toISOString()
        }, { merge: true });
      } catch (notifErr) {
        console.warn('Real-time order notification write skipped:', notifErr);
      }

      if (onOrderSuccess) onOrderSuccess(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSuccessData(null);
    setError(null);
    onClose();
  };

  const handleOpenChatWithSeller = () => {
    if (!successData || !onOpenChat) return;
    const code = `KNG-${successData.transactionId.slice(-6).toUpperCase()}`;
    const defaultMsg = `Hi! I just placed an order for "${resource.title}" (Digital Order Code: ${code}). When and where can we meet on campus?`;
    handleClose();
    onOpenChat(resource, defaultMsg);
  };

  const handleGoToDashboard = () => {
    handleClose();
    if (onNavigateDashboard) {
      onNavigateDashboard();
    } else {
      window.history.pushState({}, '', '/dashboard');
      window.dispatchEvent(new Event('popstate'));
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal-content" style={{ maxWidth: '480px' }}>
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            padding: '6px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#F1F5F9'
          }}
        >
          <X size={18} />
        </button>

        {successData ? (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{
              width: '64px',
              height: '64px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: 'var(--primary-light)',
              color: 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              <CheckCircle size={36} />
            </div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
              {isStore ? 'Pickup Reservation Confirmed!' : isExchange ? 'Swap Request Submitted!' : 'Handshake Request Initiated!'}
            </h2>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
              {isStore 
                ? `Present your Order ID #${successData.transactionId.slice(-6).toUpperCase()} at ${resource.campusPickupLocation || 'SUB Shop 14'} to collect your item.` 
                : 'The seller has received your request. Open In-App Chat to coordinate meetup location.'}
            </p>

            <div style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px dashed var(--border-hover)',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '24px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Digital Order Code
              </div>
              <div style={{ fontSize: '24px', fontWeight: '800', color: 'var(--primary)', letterSpacing: '2px', marginTop: '4px' }}>
                KNG-{successData.transactionId.slice(-6).toUpperCase()}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="button"
                onClick={handleOpenChatWithSeller}
                style={{
                  width: '100%',
                  padding: '12px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '700',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(0, 135, 90, 0.25)'
                }}
              >
                <MessageSquare size={16} />
                <span>Message Seller with Order Code</span>
              </button>

              <button
                type="button"
                onClick={handleGoToDashboard}
                style={{
                  width: '100%',
                  padding: '11px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: '#F1F5F9',
                  color: 'var(--text-primary)',
                  fontWeight: '700',
                  fontSize: '13px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <span>Track Handshake in My Orders</span>
                <ArrowRight size={15} />
              </button>

              <button
                type="button"
                onClick={handleClose}
                style={{
                  width: '100%',
                  padding: '10px',
                  backgroundColor: 'transparent',
                  color: 'var(--text-muted)',
                  fontWeight: '600',
                  fontSize: '13px'
                }}
              >
                Done &amp; Continue Browsing
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '20px' }}>
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 10px',
                borderRadius: '6px',
                backgroundColor: isStore ? 'var(--primary-light)' : 'var(--exchange-light)',
                color: isStore ? 'var(--primary)' : 'var(--exchange-purple)',
                fontSize: '12px',
                fontWeight: '700',
                marginBottom: '8px'
              }}>
                {isStore ? <Store size={14} /> : <Repeat size={14} />}
                <span>{isStore ? 'Campus Store Order' : isExchange ? 'Academic Swap' : 'Peer Purchase'}</span>
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
                {resource.title}
              </h2>
            </div>

            {error && (
              <div style={{
                backgroundColor: '#FEE2E2',
                color: '#B91C1C',
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '16px'
              }}>
                {error}
              </div>
            )}

            <form onSubmit={handleConfirm} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{
                backgroundColor: '#F8FAFC',
                borderRadius: '10px',
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '13px'
              }}>
                <MapPin size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                <div>
                  <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>Campus Collection Point</div>
                  <div style={{ color: 'var(--text-secondary)' }}>{resource.campusPickupLocation || 'Hezekiah Library Foyer'}</div>
                </div>
              </div>

              {isStore && resource.stockQuantity !== undefined && resource.stockQuantity > 1 && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                    Select Quantity
                  </label>
                  <select
                    value={quantity}
                    onChange={(e) => setQuantity(parseInt(e.target.value, 10))}
                    style={{
                      width: '100%',
                      padding: '10px 14px',
                      borderRadius: '8px',
                      border: '1.5px solid var(--border-light)',
                      fontSize: '14px',
                      backgroundColor: '#FFFFFF'
                    }}
                  >
                    {[1, 2, 3, 4, 5].slice(0, resource.stockQuantity).map(num => (
                      <option key={num} value={num}>{num} item{num > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                  {isExchange ? 'Specify your barter item' : 'Note for Seller (optional)'}
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={isExchange ? 'I have MTH 201 by Stroud ready to trade' : 'Can meet after my 2 PM lecture'}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--border-light)',
                    fontSize: '14px'
                  }}
                />
              </div>

              {!isExchange && !isShare && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 0',
                  borderTop: '1px solid var(--border-light)',
                  borderBottom: '1px solid var(--border-light)'
                }}>
                  <span style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)' }}>
                    Total Payable upon Pickup:
                  </span>
                  <span style={{ fontSize: '20px', fontWeight: '800', color: 'var(--primary)' }}>
                    ₦{totalPrice.toLocaleString()}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: isExchange ? 'var(--exchange-purple)' : 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '700',
                  fontSize: '14px',
                  marginTop: '6px'
                }}
              >
                {loading ? 'Processing...' : isStore ? 'Confirm Store Reservation' : isExchange ? 'Send Swap Proposal' : 'Initiate Purchase Handshake'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
