import React, { useState, useEffect } from 'react';
import { collection, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Resource, Transaction, Category } from '../types';
import NotificationDropdown from './NotificationDropdown';
import UploadModal from './UploadModal';
import ResourceDetailModal from './ResourceDetailModal';
import { 
  Package, 
  ShoppingBag, 
  Settings, 
  ArrowLeft, 
  Loader, 
  Trash2, 
  CheckCircle, 
  XCircle, 
  PlusCircle, 
  MessageSquare, 
  Clock, 
  MapPin, 
  DollarSign, 
  Tag, 
  CheckCheck,
  Edit3,
  Eye,
  CreditCard,
  ShieldCheck
} from 'lucide-react';
import { openPaystackInline } from '../utils/paystack';

interface UserDashboardProps {
  onBackToMarket: () => void;
  onOpenChat?: (targetUser: any, resource?: Resource | null) => void;
  onOpenUpload?: () => void;
  categories?: Category[];
}

export default function UserDashboard({ onBackToMarket, onOpenChat, onOpenUpload, categories: propCategories }: UserDashboardProps) {
  const { currentUser, userProfile } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'listings' | 'orders' | 'settings'>('listings');
  const [ordersSubTab, setOrdersSubTab] = useState<'purchases' | 'sales'>('purchases');
  const [resources, setResources] = useState<Resource[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>(propCategories || []);
  const [loading, setLoading] = useState(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);
  const [unreadOrderCount, setUnreadOrderCount] = useState(0);

  // Edit Listing state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);

  // Listing Detail Modal preview
  const [selectedDetailResource, setSelectedDetailResource] = useState<Resource | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  useEffect(() => {
    if (currentUser) {
      loadDashboardData();
    }
  }, [currentUser]);

  const loadDashboardData = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [resRes, transRes] = await Promise.all([
        api.getResources({ userId: currentUser!.uid, status: 'all' }),
        api.getMyTransactions().catch(() => ({ data: [] }))
      ]);

      // CRITICAL: Strictly filter to only products belonging to the current user
      const myOwnListings = (resRes.data || []).filter(r => r.userId === currentUser!.uid);
      setResources(myOwnListings);
      setTransactions(transRes.data || []);

      if (categories.length === 0) {
        api.getCategories().then(c => {
          if (c && c.data) setCategories(c.data);
        }).catch(() => {});
      }
    } catch (err: any) {
      console.error('Failed to load dashboard data:', err);
      setFeedback({ message: 'Failed to load your dashboard records.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // Toggle listing status between 'sold' and 'approved' (active)
  const handleToggleSold = async (resourceId: string, currentStatus: string) => {
    setActionLoadingId(resourceId);
    setFeedback(null);
    const newStatus = currentStatus === 'sold' ? 'approved' : 'sold';
    try {
      await api.updateResource(resourceId, { status: newStatus as any });
      setResources(prev => prev.map(r => r.resourceId === resourceId ? { ...r, status: newStatus as any } : r));
      setFeedback({
        message: newStatus === 'sold' ? 'Listing marked as Sold Out.' : 'Listing marked as Active & Available.',
        type: 'success'
      });
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to update listing status', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Delete listing
  const handleDeleteListing = async (resourceId: string, title: string) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${title}"?`)) return;
    
    setActionLoadingId(resourceId);
    setFeedback(null);
    try {
      await api.deleteResource(resourceId);
      setResources(prev => prev.filter(r => r.resourceId !== resourceId));
      setFeedback({ message: `Listing "${title}" deleted successfully.`, type: 'success' });
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to delete listing', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Update order status (buyer or seller)
  const handleUpdateOrderStatus = async (transactionId: string, newStatus: string) => {
    setActionLoadingId(transactionId);
    setFeedback(null);
    try {
      await api.updateTransactionStatus(transactionId, newStatus);
      setTransactions(prev => prev.map(t => t.transactionId === transactionId ? { ...t, status: newStatus as any } : t));
      setFeedback({ message: `Order status updated to "${newStatus.replace('_', ' ')}".`, type: 'success' });
      
      // Notify the counterpart user
      const trans = transactions.find(t => t.transactionId === transactionId);
      if (trans && currentUser) {
        const recipientId = currentUser.uid === trans.buyerId ? trans.sellerId : trans.buyerId;
        let title = 'Order Update';
        let message = `Order for "${trans.resourceTitle}" status changed to ${newStatus.replace('_', ' ')}.`;
        if (newStatus === 'ready_for_pickup') {
          title = 'Item Ready for Pickup! 📍';
          message = `Your order for "${trans.resourceTitle}" is now ready for pickup at campus collection point.`;
        } else if (newStatus === 'completed') {
          title = 'Handshake Confirmed! 🤝';
          message = `Transaction for "${trans.resourceTitle}" has been verified and marked as complete.`;
        } else if (newStatus === 'cancelled') {
          title = 'Order Cancelled ❌';
          message = `The order for "${trans.resourceTitle}" was cancelled.`;
        }

        try {
          await setDoc(doc(db, 'notifications', `status_${transactionId}_${newStatus}`), {
            userId: recipientId,
            title,
            message,
            type: 'order',
            read: false,
            metadata: {
              transactionId,
              resourceId: trans.resourceId,
              status: newStatus
            },
            createdAt: new Date().toISOString()
          }, { merge: true });
        } catch (notifErr) {
          console.warn('Real-time order update notification skipped:', notifErr);
        }
      }

      // If completed, refresh listings because backend marks student item as sold
      if (newStatus === 'completed') {
        const resRes = await api.getResources({ userId: currentUser!.uid, status: 'all' });
        setResources((resRes.data || []).filter(r => r.userId === currentUser!.uid));
      }
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to update order status', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  // Chat with buyer or seller
  const handleStartChat = (targetUserId: string, targetName: string, resourceTitle: string, orderCode?: string) => {
    if (!onOpenChat) return;
    const target = {
      userId: targetUserId,
      name: targetName || 'Campus Peer',
      role: 'student'
    };
    const mockRes: any = {
      resourceId: '',
      title: resourceTitle
    };
    onOpenChat(target, mockRes);
  };

  // Pay for an existing unpaid transaction using Paystack
  const handlePayOrderWithPaystack = async (trans: Transaction) => {
    if (!currentUser) return;
    setPayingOrderId(trans.transactionId);
    setFeedback(null);

    try {
      const res = await api.payExistingOrder(trans.transactionId);
      const { reference, amount, publicKey } = res.data;

      await openPaystackInline({
        key: publicKey || import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || 'pk_test_1d4a9bcab936d49da8850b218be4b2fdfec9cb3b',
        email: currentUser.email || 'student@oauife.edu.ng',
        amount: Math.round(amount * 100),
        ref: reference,
        callback: async (response) => {
          try {
            setPayingOrderId(trans.transactionId);
            const verifyRes = await api.verifyPayment(response.reference);
            setTransactions(prev => prev.map(t => t.transactionId === trans.transactionId ? verifyRes.data.transaction : t));
            setFeedback({
              message: `Payment of ₦${amount.toLocaleString()} confirmed via Paystack!`,
              type: 'success'
            });
          } catch (err: any) {
            setFeedback({ message: err.message || 'Payment verification failed', type: 'error' });
          } finally {
            setPayingOrderId(null);
          }
        },
        onClose: () => {
          setPayingOrderId(null);
        }
      });
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to initialize Paystack payment', type: 'error' });
      setPayingOrderId(null);
    }
  };

  if (!currentUser) {
    return (
      <div style={{ textAlign: 'center', padding: 'clamp(40px, 8vw, 100px) 16px' }}>
        <h2 style={{ fontSize: 'clamp(20px, 4vw, 28px)', fontWeight: '700' }}>Please log in to view your dashboard.</h2>
        <button 
          onClick={onBackToMarket} 
          style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: 'var(--primary)', color: 'white', borderRadius: '8px', fontWeight: '600' }}
        >
          Back to Market
        </button>
      </div>
    );
  }

  const myPurchases = transactions.filter(t => t.buyerId === currentUser.uid);
  const mySales = transactions.filter(t => t.sellerId === currentUser.uid);
  const activeIncomingCount = mySales.filter(s => s.status === 'in_progress' || s.status === 'pending_pickup').length;

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC' }}>
      {/* Header */}
      <header style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid var(--border-light)', padding: '16px 0', position: 'sticky', top: 0, zIndex: 30 }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button 
              onClick={onBackToMarket}
              style={{ padding: '8px', borderRadius: '50%', backgroundColor: '#F1F5F9', color: 'var(--text-secondary)', cursor: 'pointer' }}
              title="Return to Market"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 style={{ fontSize: 'clamp(20px, 3.5vw, 24px)', fontWeight: '700', color: 'var(--text-primary)', lineHeight: 1.1 }}>Dashboard</h1>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{userProfile?.name || currentUser.email} &bull; <span style={{ textTransform: 'capitalize' }}>{userProfile?.role || 'Student'}</span></p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px', backgroundColor: '#F1F5F9', padding: '4px', borderRadius: '12px', flexWrap: 'wrap' }}>
            <button 
              onClick={() => setActiveTab('listings')}
              style={{ 
                padding: '7px 14px', 
                borderRadius: '8px', 
                fontSize: '13px', 
                fontWeight: '600', 
                backgroundColor: activeTab === 'listings' ? '#FFFFFF' : 'transparent', 
                color: activeTab === 'listings' ? 'var(--primary)' : 'var(--text-secondary)', 
                boxShadow: activeTab === 'listings' ? 'var(--shadow-sm)' : 'none',
                cursor: 'pointer'
              }}
            >
              <Package size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: '-2px' }} />
              My Listings ({resources.length})
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              style={{ 
                padding: '7px 14px', 
                borderRadius: '8px', 
                fontSize: '13px', 
                fontWeight: '600', 
                backgroundColor: activeTab === 'orders' ? '#FFFFFF' : 'transparent', 
                color: activeTab === 'orders' ? 'var(--primary)' : 'var(--text-secondary)', 
                boxShadow: activeTab === 'orders' ? 'var(--shadow-sm)' : 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <ShoppingBag size={15} />
              <span>Orders &amp; Swaps ({transactions.length})</span>
              {(activeIncomingCount > 0 || unreadOrderCount > 0) && (
                <span style={{
                  backgroundColor: '#EF4444',
                  color: '#FFFFFF',
                  fontSize: '10px',
                  fontWeight: '800',
                  padding: '1px 6px',
                  borderRadius: 'var(--radius-full)'
                }}>
                  {activeIncomingCount || unreadOrderCount} new
                </span>
              )}
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              style={{ 
                padding: '7px 14px', 
                borderRadius: '8px', 
                fontSize: '13px', 
                fontWeight: '600', 
                backgroundColor: activeTab === 'settings' ? '#FFFFFF' : 'transparent', 
                color: activeTab === 'settings' ? 'var(--primary)' : 'var(--text-secondary)', 
                boxShadow: activeTab === 'settings' ? 'var(--shadow-sm)' : 'none',
                cursor: 'pointer'
              }}
            >
              <Settings size={15} style={{ display: 'inline', marginRight: '6px', verticalAlign: '-2px' }} />
              Profile
            </button>
          </div>

          {/* Quick Actions (Notifications, Messages, New Listing) */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <NotificationDropdown
              unreadCount={unreadNotifCount}
              setUnreadCount={setUnreadNotifCount}
              onUnreadMessageCountChange={setUnreadMessageCount}
              onUnreadOrderCountChange={setUnreadOrderCount}
              onNavigateToDashboard={(tab) => {
                if (tab) setActiveTab(tab as any);
              }}
              onOpenChat={onOpenChat}
            />

            <button
              onClick={() => {
                if (onOpenChat) onOpenChat(null, null);
              }}
              title="Campus Messages"
              style={{
                position: 'relative',
                width: '38px',
                height: '38px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#F1F5F9',
                color: 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
                cursor: 'pointer'
              }}
            >
              <MessageSquare size={18} />
              {unreadMessageCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-2px',
                  right: '-2px',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: '800',
                  minWidth: '18px',
                  height: '18px',
                  borderRadius: 'var(--radius-full)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: '0 4px',
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.4)',
                  border: '2px solid #FFFFFF'
                }}>
                  {unreadMessageCount > 9 ? '9+' : unreadMessageCount}
                </span>
              )}
            </button>

            {onOpenUpload && (
              <button
                onClick={onOpenUpload}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: '13px',
                  boxShadow: '0 4px 12px rgba(0, 135, 90, 0.25)'
                }}
              >
                <PlusCircle size={16} />
                <span>List Item</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container" style={{ padding: 'clamp(20px, 4vw, 36px) 0 64px 0' }}>
        {feedback && (
          <div style={{
            backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            border: `1.5px solid ${feedback.type === 'success' ? '#10B981' : '#EF4444'}`,
            color: feedback.type === 'success' ? '#065F46' : '#991B1B',
            padding: '12px 18px',
            borderRadius: '10px',
            fontSize: '13px',
            fontWeight: '600',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} style={{ background: 'transparent', fontWeight: 'bold' }}>&times;</button>
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '100px 0', gap: '12px', color: 'var(--text-muted)' }}>
            <Loader className="animate-spin" size={28} color="var(--primary)" />
            <span>Loading your records...</span>
          </div>
        ) : (
          <>
            {/* TAB 1: MY LISTINGS */}
            {activeTab === 'listings' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: 'clamp(18px, 3vw, 22px)', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Items Listed by You
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Manage your textbooks, past exam solutions, and academic items offered to campus peers.
                    </p>
                  </div>

                  {onOpenUpload && (
                    <button
                      onClick={onOpenUpload}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '10px 18px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        fontWeight: '700',
                        fontSize: '13px',
                        boxShadow: '0 4px 12px rgba(0, 135, 90, 0.25)'
                      }}
                    >
                      <PlusCircle size={16} />
                      <span>List Another Item</span>
                    </button>
                  )}
                </div>

                {resources.length === 0 ? (
                  <div style={{ backgroundColor: '#FFFFFF', padding: 'clamp(36px, 6vw, 60px) 20px', borderRadius: '14px', textAlign: 'center', border: '1px solid var(--border-light)' }}>
                    <Package size={52} style={{ color: 'var(--text-muted)', margin: '0 auto 16px auto' }} />
                    <h3 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-primary)' }}>
                      You haven't listed any academic items yet
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px', maxWidth: '440px', margin: '0 auto 24px auto' }}>
                      Have past semester course textbooks, laboratory manuals, or study guides you no longer need? List them for cash or trade with other students!
                    </p>
                    {onOpenUpload && (
                      <button
                        onClick={onOpenUpload}
                        style={{
                          padding: '12px 24px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--primary)',
                          color: '#FFFFFF',
                          fontWeight: '700',
                          fontSize: '14px'
                        }}
                      >
                        List an Item Now
                      </button>
                    )}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: '20px' }}>
                    {resources.map((res) => {
                      const isSold = res.status === 'sold';
                      const isPending = res.status === 'pending';
                      const isApproved = res.status === 'approved';
                      const isLoadingThis = actionLoadingId === res.resourceId;

                      return (
                        <div
                          key={res.resourceId}
                          style={{
                            backgroundColor: '#FFFFFF',
                            borderRadius: '14px',
                            border: '1px solid var(--border-light)',
                            padding: '18px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            opacity: isSold ? 0.75 : 1,
                            transition: 'all 0.2s ease'
                          }}
                        >
                          <div>
                            {/* Status Header */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                              <span style={{
                                padding: '4px 10px',
                                borderRadius: 'var(--radius-full)',
                                fontSize: '11px',
                                fontWeight: '700',
                                textTransform: 'uppercase',
                                backgroundColor: isSold ? '#F1F5F9' : isPending ? '#FEF3C7' : '#DCFCE7',
                                color: isSold ? '#64748B' : isPending ? '#B45309' : '#15803D'
                              }}>
                                {isSold ? '● Sold Out' : isPending ? '⏳ Pending Approval' : '✓ Active Listing'}
                              </span>

                              <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                {new Date(res.createdAt).toLocaleDateString()}
                              </span>
                            </div>

                            {/* Optional Item Image Thumbnail */}
                            {res.imageUrl && (
                              <div style={{
                                width: '100%',
                                height: '140px',
                                borderRadius: '10px',
                                overflow: 'hidden',
                                marginBottom: '12px',
                                backgroundColor: '#F1F5F9',
                                border: '1px solid var(--border-light)'
                              }}>
                                <img
                                  src={res.imageUrl}
                                  alt={res.title}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                />
                              </div>
                            )}

                            <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px', lineHeight: 1.3 }}>
                              {res.title}
                            </h3>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-secondary)', marginBottom: '10px' }}>
                              <Tag size={13} style={{ color: 'var(--text-muted)' }} />
                              <span>{res.categoryName} &bull; {res.condition}</span>
                            </div>

                            <div style={{
                              fontSize: '18px',
                              fontWeight: '800',
                              color: res.resourceType === 'exchange' ? 'var(--exchange-purple)' : 'var(--primary)',
                              marginBottom: '12px'
                            }}>
                              {res.resourceType === 'exchange' 
                                ? `⇄ Swap: ${res.exchangePreference || 'Course Swap'}` 
                                : res.price ? `₦${Number(res.price).toLocaleString()}` : 'Free Sharing'}
                            </div>

                            {res.campusPickupLocation && (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--text-muted)', marginBottom: '16px' }}>
                                <MapPin size={13} style={{ flexShrink: 0 }} />
                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{res.campusPickupLocation}</span>
                              </div>
                            )}
                          </div>

                          {/* Action Buttons */}
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            paddingTop: '14px',
                            borderTop: '1px solid var(--border-light)',
                            gap: '8px',
                            flexWrap: 'wrap'
                          }}>
                            {/* View / Preview Listing Detail */}
                            <button
                              onClick={() => {
                                setSelectedDetailResource(res);
                                setIsDetailOpen(true);
                              }}
                              title="Preview Listing Detail"
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                backgroundColor: '#F1F5F9',
                                color: 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px',
                                cursor: 'pointer'
                              }}
                            >
                              <Eye size={13} />
                              <span>View</span>
                            </button>

                            {/* Edit Listing Button */}
                            <button
                              onClick={() => {
                                setEditingResource(res);
                                setIsEditModalOpen(true);
                              }}
                              disabled={isLoadingThis}
                              title="Edit Listing"
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                backgroundColor: '#F1F5F9',
                                color: 'var(--text-primary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '5px',
                                cursor: 'pointer'
                              }}
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </button>

                            <button
                              onClick={() => handleToggleSold(res.resourceId, res.status)}
                              disabled={isLoadingThis}
                              style={{
                                flex: 1,
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '700',
                                backgroundColor: isSold ? 'var(--primary-light)' : '#F1F5F9',
                                color: isSold ? 'var(--primary)' : 'var(--text-secondary)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '6px'
                              }}
                            >
                              <CheckCheck size={14} />
                              <span>{isSold ? 'Mark Available' : 'Mark as Sold'}</span>
                            </button>

                            <button
                              onClick={() => handleDeleteListing(res.resourceId, res.title)}
                              disabled={isLoadingThis}
                              title="Delete Listing"
                              style={{
                                padding: '8px 12px',
                                borderRadius: '8px',
                                fontSize: '12px',
                                fontWeight: '600',
                                backgroundColor: '#FEE2E2',
                                color: '#B91C1C',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ORDERS & SWAP HANDSHAKES */}
            {activeTab === 'orders' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <h2 style={{ fontSize: 'clamp(18px, 3vw, 22px)', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Transaction &amp; Handshake Records
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                      Track textbook purchases, swap fulfillment codes, and meetup pickups.
                    </p>
                  </div>

                  {/* Subtab Toggle */}
                  <div style={{ display: 'flex', backgroundColor: '#E2E8F0', padding: '3px', borderRadius: '10px' }}>
                    <button
                      onClick={() => setOrdersSubTab('purchases')}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '7px',
                        fontSize: '13px',
                        fontWeight: '700',
                        backgroundColor: ordersSubTab === 'purchases' ? '#FFFFFF' : 'transparent',
                        color: ordersSubTab === 'purchases' ? 'var(--primary)' : 'var(--text-secondary)',
                        boxShadow: ordersSubTab === 'purchases' ? 'var(--shadow-sm)' : 'none'
                      }}
                    >
                      My Purchases ({myPurchases.length})
                    </button>
                    <button
                      onClick={() => setOrdersSubTab('sales')}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '7px',
                        fontSize: '13px',
                        fontWeight: '700',
                        backgroundColor: ordersSubTab === 'sales' ? '#FFFFFF' : 'transparent',
                        color: ordersSubTab === 'sales' ? 'var(--primary)' : 'var(--text-secondary)',
                        boxShadow: ordersSubTab === 'sales' ? 'var(--shadow-sm)' : 'none',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px'
                      }}
                    >
                      <span>Incoming Sales ({mySales.length})</span>
                      {activeIncomingCount > 0 && (
                        <span style={{
                          backgroundColor: '#EF4444',
                          color: '#FFFFFF',
                          fontSize: '10px',
                          fontWeight: '800',
                          padding: '1px 6px',
                          borderRadius: 'var(--radius-full)'
                        }}>
                          {activeIncomingCount} new
                        </span>
                      )}
                    </button>
                  </div>
                </div>

                {ordersSubTab === 'purchases' ? (
                  myPurchases.length === 0 ? (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '48px 20px', borderRadius: '14px', textAlign: 'center', border: '1px solid var(--border-light)' }}>
                      <ShoppingBag size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 14px auto' }} />
                      <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '6px' }}>No purchases placed yet</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '20px' }}>
                        Browse course textbooks, swap previous semester materials, or order lab gear!
                      </p>
                      <button
                        onClick={onBackToMarket}
                        style={{
                          padding: '10px 20px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--primary)',
                          color: '#FFFFFF',
                          fontWeight: '700',
                          fontSize: '13px'
                        }}
                      >
                        Browse Campus Marketplace
                      </button>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {myPurchases.map((t) => {
                        const orderCode = `KNG-${t.transactionId.slice(-6).toUpperCase()}`;
                        const isCompleted = t.status === 'completed';
                        const isCancelled = t.status === 'cancelled';
                        const isLoading = actionLoadingId === t.transactionId;

                        return (
                          <div
                            key={t.transactionId}
                            style={{
                              backgroundColor: '#FFFFFF',
                              borderRadius: '12px',
                              border: '1px solid var(--border-light)',
                              padding: '18px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '16px'
                            }}
                          >
                            <div style={{ flexGrow: 1, minWidth: '240px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  backgroundColor: 'var(--primary-light)',
                                  color: 'var(--primary)',
                                  letterSpacing: '0.8px'
                                }}>
                                  {orderCode}
                                </span>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  textTransform: 'capitalize',
                                  backgroundColor: isCompleted ? '#DCFCE7' : isCancelled ? '#FEE2E2' : '#FEF3C7',
                                  color: isCompleted ? '#166534' : isCancelled ? '#991B1B' : '#B45309'
                                }}>
                                  {t.status.replace('_', ' ')}
                                </span>
                                {t.paymentStatus === 'paid' ? (
                                  <span style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    backgroundColor: '#ECFDF5',
                                    color: '#059669',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}>
                                    <ShieldCheck size={12} />
                                    <span>Paid (Paystack)</span>
                                  </span>
                                ) : t.amount > 0 ? (
                                  <span style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    backgroundColor: '#FEF3C7',
                                    color: '#B45309'
                                  }}>
                                    Pay on Meetup
                                  </span>
                                ) : null}
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                  {new Date(t.transactionDate).toLocaleDateString()}
                                </span>
                              </div>

                              <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                                {t.resourceTitle}
                              </h4>

                              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                Amount: <strong style={{ color: 'var(--text-primary)' }}>{t.amount ? `₦${t.amount.toLocaleString()}` : 'Book Swap / Free'}</strong> {t.quantity > 1 ? `(Qty: ${t.quantity})` : ''}
                                {t.notes && <span style={{ marginLeft: '12px', color: 'var(--text-muted)' }}>&bull; Notes: "{t.notes}"</span>}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              {/* Direct Pay with Paystack Button for unpaid purchases */}
                              {t.amount > 0 && t.paymentStatus !== 'paid' && !isCompleted && !isCancelled && (
                                <button
                                  onClick={() => handlePayOrderWithPaystack(t)}
                                  disabled={payingOrderId === t.transactionId}
                                  title="Pay securely online using Paystack"
                                  style={{
                                    padding: '8px 14px',
                                    borderRadius: '8px',
                                    fontSize: '12px',
                                    fontWeight: '700',
                                    backgroundColor: '#0BA4DB',
                                    color: '#FFFFFF',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                    boxShadow: '0 2px 8px rgba(11, 164, 219, 0.3)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <CreditCard size={14} />
                                  <span>{payingOrderId === t.transactionId ? 'Opening...' : 'Pay with Paystack'}</span>
                                </button>
                              )}

                              <button
                                onClick={() => handleStartChat(t.sellerId, 'Seller', t.resourceTitle, orderCode)}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  backgroundColor: '#F1F5F9',
                                  color: 'var(--text-primary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px',
                                  cursor: 'pointer'
                                }}
                              >
                                <MessageSquare size={14} style={{ color: 'var(--primary)' }} />
                                <span>Message Seller</span>
                              </button>

                              {!isCompleted && !isCancelled && (
                                <>
                                  <button
                                    onClick={() => handleUpdateOrderStatus(t.transactionId, 'completed')}
                                    disabled={isLoading}
                                    style={{
                                      padding: '8px 14px',
                                      borderRadius: '8px',
                                      fontSize: '12px',
                                      fontWeight: '700',
                                      backgroundColor: 'var(--primary)',
                                      color: '#FFFFFF',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    <CheckCircle size={14} />
                                    <span>Confirm Received</span>
                                  </button>

                                  <button
                                    onClick={() => handleUpdateOrderStatus(t.transactionId, 'cancelled')}
                                    disabled={isLoading}
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      fontSize: '12px',
                                      fontWeight: '600',
                                      backgroundColor: '#FEE2E2',
                                      color: '#B91C1C',
                                      cursor: 'pointer'
                                    }}
                                  >
                                    Cancel
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  mySales.length === 0 ? (
                    <div style={{ backgroundColor: '#FFFFFF', padding: '48px 20px', borderRadius: '14px', textAlign: 'center', border: '1px solid var(--border-light)' }}>
                      <ShoppingBag size={48} style={{ color: 'var(--text-muted)', margin: '0 auto 14px auto' }} />
                      <h3 style={{ fontSize: '17px', fontWeight: '700', marginBottom: '6px' }}>No incoming buyer orders yet</h3>
                      <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>
                        When students reserve your textbooks or request a swap, their order fulfillment codes will appear here!
                      </p>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {mySales.map((t) => {
                        const orderCode = `KNG-${t.transactionId.slice(-6).toUpperCase()}`;
                        const isCompleted = t.status === 'completed';
                        const isCancelled = t.status === 'cancelled';
                        const isLoading = actionLoadingId === t.transactionId;

                        return (
                          <div
                            key={t.transactionId}
                            style={{
                              backgroundColor: '#FFFFFF',
                              borderRadius: '12px',
                              border: '1px solid var(--border-light)',
                              padding: '18px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              flexWrap: 'wrap',
                              gap: '16px'
                            }}
                          >
                            <div style={{ flexGrow: 1, minWidth: '240px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '800',
                                  backgroundColor: 'var(--primary-light)',
                                  color: 'var(--primary)',
                                  letterSpacing: '0.8px'
                                }}>
                                  {orderCode}
                                </span>
                                <span style={{
                                  padding: '3px 8px',
                                  borderRadius: '6px',
                                  fontSize: '11px',
                                  fontWeight: '700',
                                  textTransform: 'capitalize',
                                  backgroundColor: isCompleted ? '#DCFCE7' : isCancelled ? '#FEE2E2' : '#FEF3C7',
                                  color: isCompleted ? '#166534' : isCancelled ? '#991B1B' : '#B45309'
                                }}>
                                  {t.status.replace('_', ' ')}
                                </span>
                                {t.paymentStatus === 'paid' ? (
                                  <span style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: '800',
                                    backgroundColor: '#ECFDF5',
                                    color: '#059669',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px'
                                  }}>
                                    <ShieldCheck size={12} />
                                    <span>Paid via Paystack</span>
                                  </span>
                                ) : t.amount > 0 ? (
                                  <span style={{
                                    padding: '3px 8px',
                                    borderRadius: '6px',
                                    fontSize: '11px',
                                    fontWeight: '700',
                                    backgroundColor: '#FEF3C7',
                                    color: '#B45309'
                                  }}>
                                    Collect Cash on Meetup
                                  </span>
                                ) : null}
                                <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                                  {new Date(t.transactionDate).toLocaleDateString()}
                                </span>
                              </div>

                              <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                                {t.resourceTitle}
                              </h4>

                              <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                                Buyer: <strong>{t.buyerName || 'Campus Student'}</strong> &bull; Total: <strong style={{ color: 'var(--primary)' }}>{t.amount ? `₦${t.amount.toLocaleString()}` : 'Book Swap'}</strong>
                                {t.notes && <div style={{ marginTop: '4px', fontSize: '12px', color: 'var(--text-muted)' }}>Buyer Meetup Note: "{t.notes}"</div>}
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                onClick={() => handleStartChat(t.buyerId, t.buyerName || 'Buyer', t.resourceTitle, orderCode)}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  fontSize: '12px',
                                  fontWeight: '600',
                                  backgroundColor: '#F1F5F9',
                                  color: 'var(--text-primary)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: '6px'
                                }}
                              >
                                <MessageSquare size={14} style={{ color: 'var(--primary)' }} />
                                <span>Message Buyer</span>
                              </button>

                              {!isCompleted && !isCancelled && (
                                <>
                                  {t.status !== 'ready_for_pickup' && (
                                    <button
                                      onClick={() => handleUpdateOrderStatus(t.transactionId, 'ready_for_pickup')}
                                      disabled={isLoading}
                                      style={{
                                        padding: '8px 14px',
                                        borderRadius: '8px',
                                        fontSize: '12px',
                                        fontWeight: '700',
                                        backgroundColor: '#FEF3C7',
                                        color: '#B45309'
                                      }}
                                    >
                                      Mark Ready
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleUpdateOrderStatus(t.transactionId, 'completed')}
                                    disabled={isLoading}
                                    style={{
                                      padding: '8px 14px',
                                      borderRadius: '8px',
                                      fontSize: '12px',
                                      fontWeight: '700',
                                      backgroundColor: 'var(--primary)',
                                      color: '#FFFFFF',
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '6px'
                                    }}
                                  >
                                    <CheckCircle size={14} />
                                    <span>Complete Handshake</span>
                                  </button>

                                  <button
                                    onClick={() => handleUpdateOrderStatus(t.transactionId, 'cancelled')}
                                    disabled={isLoading}
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      fontSize: '12px',
                                      fontWeight: '600',
                                      backgroundColor: '#FEE2E2',
                                      color: '#B91C1C'
                                    }}
                                  >
                                    Decline
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}
              </div>
            )}

            {/* TAB 3: PROFILE SETTINGS */}
            {activeTab === 'settings' && (
              <div style={{ maxWidth: '640px' }}>
                <h2 style={{ fontSize: 'clamp(18px, 3vw, 22px)', fontWeight: '800', marginBottom: '20px', color: 'var(--text-primary)' }}>
                  Profile &amp; Campus Verification
                </h2>
                <div style={{ backgroundColor: '#FFFFFF', padding: 'clamp(20px, 4vw, 32px)', borderRadius: '14px', border: '1px solid var(--border-light)' }}>
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>Email Address</label>
                    <input type="text" disabled value={currentUser.email || ''} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-secondary)', fontSize: '14px' }} />
                  </div>
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>Display Name</label>
                    <input type="text" disabled value={userProfile?.name || ''} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-secondary)', fontSize: '14px' }} />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px', marginBottom: '18px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>Account Role</label>
                      <input type="text" disabled value={userProfile?.role || 'student'} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-secondary)', textTransform: 'capitalize', fontSize: '14px' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>Matriculation Number</label>
                      <input type="text" disabled value={userProfile?.matricNumber || 'CSC/2019/120'} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-secondary)', fontSize: '14px' }} />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>Department / Faculty</label>
                    <input type="text" disabled value={userProfile?.department || 'Department of Computer Science & Engineering'} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-secondary)', fontSize: '14px' }} />
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '20px' }}>
                    Verified Obafemi Awolowo University (OAU) student academic account.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Edit Listing Modal */}
      <UploadModal
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setEditingResource(null);
        }}
        categories={categories}
        editingResource={editingResource}
        onResourceUpdated={(updatedRes) => {
          setResources(prev => prev.map(r => r.resourceId === updatedRes.resourceId ? updatedRes : r));
          setFeedback({ message: `Listing "${updatedRes.title}" updated successfully!`, type: 'success' });
        }}
      />

      {/* Product Detail Modal Preview */}
      <ResourceDetailModal
        isOpen={isDetailOpen}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedDetailResource(null);
        }}
        resource={selectedDetailResource}
        onOrderClick={(_res) => {
          setIsDetailOpen(false);
        }}
        onChatClick={(res) => {
          setIsDetailOpen(false);
          if (onOpenChat) onOpenChat(null, res);
        }}
      />
    </div>
  );
}
