import React, { useState, FormEvent } from 'react';
import { setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Resource, Transaction } from '../types';
import { openPaystackInline } from '../utils/paystack';
import { 
  X, 
  CheckCircle, 
  MapPin, 
  Store, 
  Repeat, 
  MessageSquare, 
  ArrowRight, 
  CreditCard, 
  ShieldCheck, 
  Lock,
  DollarSign,
  AlertCircle
} from 'lucide-react';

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
  const [paymentMethod, setPaymentMethod] = useState<'paystack' | 'cash_handshake'>('paystack');
  const [loading, setLoading] = useState(false);
  const [successData, setSuccessData] = useState<Transaction | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !resource) return null;

  const isStore = resource.sellerType === 'store';
  const isExchange = resource.resourceType === 'exchange';
  const isShare = resource.resourceType === 'share';
  const totalPrice = (resource.price || 0) * quantity;
  const requiresPayment = !isExchange && !isShare && totalPrice > 0;

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setLoading(true);
    setError(null);

    // 1. ONLINE PAYMENT VIA PAYSTACK
    if (requiresPayment && paymentMethod === 'paystack') {
      try {
        const initRes = await api.initializePayment({
          resourceId: resource.resourceId,
          quantity,
          notes: notes.trim()
        });

        const { reference, amount, publicKey } = initRes.data;
        const buyerEmail = currentUser.email || 'student@oauife.edu.ng';

        // Launch official Paystack inline modal (zero unvetted dependencies)
        await openPaystackInline({
          key: publicKey || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_1d4a9bcab936d49da8850b218be4b2fdfec9cb3b',
          email: buyerEmail,
          amount: Math.round(amount * 100), // Kobo
          ref: reference,
          metadata: {
            resourceId: resource.resourceId,
            resourceTitle: resource.title,
            buyerName: userProfile?.name || 'Student'
          },
          callback: async (response) => {
            try {
              setLoading(true);
              const verifyRes = await api.verifyPayment(response.reference);
              setSuccessData(verifyRes.data.transaction);
              if (onOrderSuccess) onOrderSuccess(verifyRes.data.transaction);
            } catch (verifyErr: any) {
              setError(verifyErr.message || 'Payment verification encountered an issue. Please contact support.');
            } finally {
              setLoading(false);
            }
          },
          onClose: () => {
            setLoading(false);
          }
        });
      } catch (err: any) {
        setError(err.message || 'Failed to initialize Paystack gateway. Please try again or choose cash handshake.');
        setLoading(false);
      }
      return;
    }

    // 2. CASH HANDSHAKE OR FREE SWAP / SHARE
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
    const paidBadge = successData.paymentStatus === 'paid' ? ' [PAID VIA PAYSTACK]' : '';
    const defaultMsg = `Hi! I just placed an order for "${resource.title}"${paidBadge} (Digital Order Code: ${code}). When and where can we meet on campus?`;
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

  const isPaid = successData?.paymentStatus === 'paid';

  return (
    <div className="modal-overlay" style={{ zIndex: 110 }}>
      <div className="modal-content" style={{ maxWidth: '500px', maxHeight: '92vh', overflowY: 'auto' }}>
        <button
          onClick={handleClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            padding: '6px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: '#F1F5F9',
            cursor: 'pointer'
          }}
        >
          <X size={18} />
        </button>

        {successData ? (
          <div style={{ textAlign: 'center', padding: '16px 0' }}>
            <div style={{
              width: '68px',
              height: '68px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: isPaid ? '#DCFCE7' : 'var(--primary-light)',
              color: isPaid ? '#15803D' : 'var(--primary)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '16px'
            }}>
              {isPaid ? <ShieldCheck size={38} /> : <CheckCircle size={38} />}
            </div>

            {isPaid && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '4px 12px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#ECFDF5',
                color: '#059669',
                fontSize: '12px',
                fontWeight: '800',
                marginBottom: '10px'
              }}>
                <ShieldCheck size={15} />
                <span>Verified Paystack Payment</span>
              </div>
            )}

            <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
              {isPaid 
                ? 'Payment & Order Confirmed!' 
                : isStore 
                ? 'Pickup Reservation Confirmed!' 
                : isExchange 
                ? 'Swap Request Submitted!' 
                : 'Handshake Request Initiated!'}
            </h2>

            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px', lineHeight: 1.5 }}>
              {isPaid
                ? `₦${successData.amount.toLocaleString()} was successfully paid to KingMarket Escrow. Present your Digital Order Code to the seller upon pickup.`
                : isStore 
                ? `Present your Order ID #${successData.transactionId.slice(-6).toUpperCase()} at ${resource.campusPickupLocation || 'SUB Shop 14'} to collect your item.` 
                : 'The seller has received your request. Coordinate your campus meetup location using In-App Chat.'}
            </p>

            <div style={{
              backgroundColor: '#F8FAFC',
              border: '1.5px dashed var(--border-hover)',
              borderRadius: '14px',
              padding: '16px',
              marginBottom: '20px'
            }}>
              <div style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Digital Pickup &amp; Verification Code
              </div>
              <div style={{ fontSize: '26px', fontWeight: '800', color: 'var(--primary)', letterSpacing: '2px', marginTop: '4px' }}>
                KNG-{successData.transactionId.slice(-6).toUpperCase()}
              </div>
              {successData.paystackReference && (
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '6px' }}>
                  Paystack Ref: <strong style={{ color: 'var(--text-primary)' }}>{successData.paystackReference}</strong>
                </div>
              )}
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
                  boxShadow: '0 4px 12px rgba(0, 135, 90, 0.25)',
                  cursor: 'pointer'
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
                  gap: '6px',
                  cursor: 'pointer'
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
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Done &amp; Continue Browsing
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ marginBottom: '18px' }}>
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
              <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1.25 }}>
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
                marginBottom: '16px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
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
                fontSize: '13px',
                border: '1px solid var(--border-light)'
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
                  placeholder={isExchange ? 'I have MTH 201 by Stroud ready to trade' : 'Can meet after my 2 PM lecture at SUB'}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--border-light)',
                    fontSize: '14px'
                  }}
                />
              </div>

              {/* Payment Method Selector for items with a price */}
              {requiresPayment && (
                <div>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '8px' }}>
                    Choose Payment Option
                  </label>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    {/* Paystack Option */}
                    <div
                      onClick={() => setPaymentMethod('paystack')}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: paymentMethod === 'paystack' ? '2px solid #00C3F7' : '1.5px solid var(--border-light)',
                        backgroundColor: paymentMethod === 'paystack' ? '#F0F9FF' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        position: 'relative'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <CreditCard size={18} style={{ color: '#0BA4DB' }} />
                        <span style={{
                          fontSize: '10px',
                          fontWeight: '800',
                          backgroundColor: '#0BA4DB',
                          color: '#FFFFFF',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          letterSpacing: '0.4px'
                        }}>
                          PAYSTACK
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        Pay Online
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Card, USSD, Transfer
                      </div>
                    </div>

                    {/* Cash on Handshake Option */}
                    <div
                      onClick={() => setPaymentMethod('cash_handshake')}
                      style={{
                        padding: '12px',
                        borderRadius: '12px',
                        border: paymentMethod === 'cash_handshake' ? '2px solid var(--primary)' : '1.5px solid var(--border-light)',
                        backgroundColor: paymentMethod === 'cash_handshake' ? 'var(--primary-light)' : '#FFFFFF',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <DollarSign size={18} style={{ color: 'var(--primary)' }} />
                        <span style={{
                          fontSize: '10px',
                          fontWeight: '700',
                          backgroundColor: '#F1F5F9',
                          color: 'var(--text-secondary)',
                          padding: '2px 6px',
                          borderRadius: '4px'
                        }}>
                          CASH
                        </span>
                      </div>
                      <div style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        Pay on Pickup
                      </div>
                      <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Cash during meetup
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Price Breakdown */}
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
                    {paymentMethod === 'paystack' ? 'Total to Pay Online:' : 'Total Payable upon Pickup:'}
                  </span>
                  <span style={{ fontSize: '22px', fontWeight: '800', color: paymentMethod === 'paystack' ? '#0BA4DB' : 'var(--primary)' }}>
                    ₦{totalPrice.toLocaleString()}
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                style={{
                  padding: '13px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: requiresPayment && paymentMethod === 'paystack' 
                    ? '#0BA4DB' 
                    : isExchange 
                    ? 'var(--exchange-purple)' 
                    : 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '700',
                  fontSize: '14px',
                  marginTop: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: requiresPayment && paymentMethod === 'paystack' 
                    ? '0 4px 14px rgba(11, 164, 219, 0.35)' 
                    : '0 4px 14px rgba(0, 135, 90, 0.25)'
                }}
              >
                {loading ? (
                  <span>Connecting to Paystack...</span>
                ) : requiresPayment && paymentMethod === 'paystack' ? (
                  <>
                    <Lock size={16} />
                    <span>Pay ₦{totalPrice.toLocaleString()} with Paystack</span>
                  </>
                ) : isStore ? (
                  'Confirm Store Reservation'
                ) : isExchange ? (
                  'Send Swap Proposal'
                ) : (
                  'Confirm Handshake (Pay Cash on Meetup)'
                )}
              </button>

              {requiresPayment && paymentMethod === 'paystack' && (
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px',
                  fontSize: '11px',
                  color: 'var(--text-muted)'
                }}>
                  <ShieldCheck size={14} style={{ color: '#059669' }} />
                  <span>Secured with 256-bit encryption by Paystack</span>
                </div>
              )}
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
