import React, { useState, useEffect, useRef } from 'react';
import { collection, query, where, onSnapshot, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { Notification } from '../types';
import { api } from '../services/api';
import { 
  Bell, 
  ShoppingBag, 
  MessageSquare, 
  BookOpen, 
  CheckCheck, 
  Trash2, 
  X,
  ExternalLink,
  Sparkles
} from 'lucide-react';

interface NotificationDropdownProps {
  onNavigateToDashboard?: (tab?: string) => void;
  onOpenChat?: (targetUser: any, resource?: any) => void;
  unreadCount: number;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
  onUnreadMessageCountChange?: (count: number) => void;
  onUnreadOrderCountChange?: (count: number) => void;
}

export default function NotificationDropdown({
  onNavigateToDashboard,
  onOpenChat,
  unreadCount,
  setUnreadCount,
  onUnreadMessageCountChange,
  onUnreadOrderCountChange
}: NotificationDropdownProps) {
  const { currentUser } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [toastAlert, setToastAlert] = useState<Notification | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const isInitialLoad = useRef(true);
  const toastTimeoutRef = useRef<any>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const showToast = (notif: Notification) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastAlert(notif);
    toastTimeoutRef.current = setTimeout(() => {
      setToastAlert(null);
    }, 6500);
  };

  // Real-time Firestore subscription for notifications
  useEffect(() => {
    if (!currentUser) {
      setNotifications([]);
      setUnreadCount(0);
      if (onUnreadMessageCountChange) onUnreadMessageCountChange(0);
      if (onUnreadOrderCountChange) onUnreadOrderCountChange(0);
      return;
    }

    try {
      const q = query(
        collection(db, 'notifications'),
        where('userId', '==', currentUser.uid)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifs = snapshot.docs.map(doc => ({
          id: doc.id,
          notificationId: doc.id,
          ...doc.data()
        })) as Notification[];

        // Sort descending by creation date
        notifs.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

        // Check for new incoming unread alerts on real-time updates (after initial load)
        if (isInitialLoad.current) {
          isInitialLoad.current = false;
        } else {
          snapshot.docChanges().forEach((change) => {
            if (change.type === 'added') {
              const newDoc = { id: change.doc.id, notificationId: change.doc.id, ...change.doc.data() } as Notification;
              if (!newDoc.read) {
                showToast(newDoc);
              }
            }
          });
        }

        setNotifications(notifs);
        const unread = notifs.filter(n => !n.read).length;
        const unreadMsgs = notifs.filter(n => n.type === 'message' && !n.read).length;
        const unreadOrders = notifs.filter(n => n.type === 'order' && !n.read).length;

        setUnreadCount(unread);
        if (onUnreadMessageCountChange) onUnreadMessageCountChange(unreadMsgs);
        if (onUnreadOrderCountChange) onUnreadOrderCountChange(unreadOrders);
      }, (err) => {
        console.warn('Real-time notifications snapshot notice:', err.message);
        // Fallback to API poll
        fetchFromApi();
      });

      return () => {
        unsubscribe();
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
      };
    } catch (err) {
      console.warn('Error setting up notification listener:', err);
      fetchFromApi();
    }
  }, [currentUser]);

  const fetchFromApi = async () => {
    if (!currentUser) return;
    try {
      setLoading(true);
      const res = await api.getNotifications();
      if (res && res.data) {
        setNotifications(res.data);
        setUnreadCount(res.data.filter((n: any) => !n.read).length);
      }
    } catch (e) {
      console.error('API notifications fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  // Mark a single notification as read and trigger action
  const handleNotificationClick = async (notif: Notification) => {
    if (!notif.read && notif.id) {
      try {
        await updateDoc(doc(db, 'notifications', notif.id), {
          read: true,
          updatedAt: new Date().toISOString()
        });
        api.markNotificationRead(notif.id).catch(() => {});
      } catch (err) {
        api.markNotificationRead(notif.id).catch(() => {});
      }
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read: true } : n));
      setUnreadCount(prev => Math.max(0, prev - 1));
    }

    setIsOpen(false);

    // Contextual navigation / actions
    if (notif.type === 'order') {
      if (onNavigateToDashboard) {
        onNavigateToDashboard('orders');
      } else {
        window.history.pushState({}, '', '/dashboard');
        window.dispatchEvent(new Event('popstate'));
      }
    } else if (notif.type === 'message') {
      if (onOpenChat) {
        const target = {
          userId: notif.metadata?.senderId,
          name: notif.metadata?.senderName || 'Campus Student',
          role: 'student'
        };
        const resource = notif.metadata?.resourceId ? {
          resourceId: notif.metadata.resourceId,
          title: notif.metadata?.resourceTitle || 'Resource'
        } : null;
        onOpenChat(target, resource);
      }
    } else if (notif.type === 'listing') {
      if (onNavigateToDashboard) {
        onNavigateToDashboard('listings');
      } else {
        window.history.pushState({}, '', '/dashboard');
        window.dispatchEvent(new Event('popstate'));
      }
    }
  };

  // Mark all notifications as read
  const handleMarkAllRead = async () => {
    const unreadNotifs = notifications.filter(n => !n.read);
    if (unreadNotifs.length === 0) return;

    try {
      const promises = unreadNotifs.map(n => {
        if (n.id) {
          return updateDoc(doc(db, 'notifications', n.id), {
            read: true,
            updatedAt: new Date().toISOString()
          });
        }
        return Promise.resolve();
      });
      await Promise.all(promises);
      api.markAllNotificationsRead().catch(() => {});
    } catch (e) {
      api.markAllNotificationsRead().catch(() => {});
    }

    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  };

  // Clear / delete all notifications
  const handleClearAll = async () => {
    try {
      const promises = notifications.map(n => {
        if (n.id) return deleteDoc(doc(db, 'notifications', n.id));
        return Promise.resolve();
      });
      await Promise.all(promises);
      api.clearNotifications().catch(() => {});
    } catch (e) {
      api.clearNotifications().catch(() => {});
    }

    setNotifications([]);
    setUnreadCount(0);
  };

  // Delete single notification
  const handleDeleteSingle = async (e: React.MouseEvent, notifId?: string) => {
    e.stopPropagation();
    if (!notifId) return;

    try {
      await deleteDoc(doc(db, 'notifications', notifId));
    } catch (err) {
      console.warn('Could not delete notification doc:', err);
    }

    setNotifications(prev => prev.filter(n => n.id !== notifId));
  };

  // Format relative time helper
  const formatTimeAgo = (dateStr?: string) => {
    if (!dateStr) return 'Just now';
    const seconds = Math.floor((new Date().getTime() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(dateStr).toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'order':
        return (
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
            <ShoppingBag size={18} />
          </div>
        );
      case 'message':
        return (
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: '#EFF6FF',
            color: '#2563EB',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <MessageSquare size={18} />
          </div>
        );
      case 'listing':
        return (
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: 'var(--exchange-light)',
            color: 'var(--exchange-purple)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <BookOpen size={18} />
          </div>
        );
      default:
        return (
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            backgroundColor: '#FEF3C7',
            color: '#D97706',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}>
            <Sparkles size={18} />
          </div>
        );
    }
  };

  if (!currentUser) return null;

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        title="Activity Notifications"
        style={{
          position: 'relative',
          width: '38px',
          height: '38px',
          borderRadius: 'var(--radius-full)',
          backgroundColor: isOpen ? 'var(--primary-light)' : '#F1F5F9',
          color: isOpen ? 'var(--primary)' : 'var(--text-secondary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          transition: 'all 0.2s ease'
        }}
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-2px',
            right: '-2px',
            backgroundColor: '#EF4444',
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
            boxShadow: '0 2px 6px rgba(239, 68, 68, 0.4)',
            border: '2px solid #FFFFFF'
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div style={{
          position: 'absolute',
          top: '48px',
          right: '-60px',
          width: 'min(380px, calc(100vw - 32px))',
          maxHeight: 'min(520px, 80vh)',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 12px 36px -4px rgba(0, 0, 0, 0.16), 0 4px 12px rgba(0, 0, 0, 0.08)',
          border: '1px solid var(--border-light)',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 100,
          overflow: 'hidden'
        }}>
          {/* Header */}
          <div style={{
            padding: '14px 16px',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFFFF'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '15px', fontWeight: '800', color: 'var(--text-primary)' }}>
                Notifications
              </span>
              {unreadCount > 0 && (
                <span style={{
                  padding: '2px 8px',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '11px',
                  fontWeight: '700'
                }}>
                  {unreadCount} new
                </span>
              )}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  title="Mark all as read"
                  style={{
                    padding: '5px 8px',
                    borderRadius: '6px',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <CheckCheck size={13} />
                  <span>Read all</span>
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  title="Clear all"
                  style={{
                    padding: '5px 8px',
                    borderRadius: '6px',
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    fontSize: '11px',
                    fontWeight: '600'
                  }}
                >
                  Clear
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                style={{
                  padding: '4px',
                  borderRadius: 'var(--radius-full)',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {/* List Content */}
          <div style={{
            overflowY: 'auto',
            flexGrow: 1,
            maxHeight: '400px'
          }}>
            {loading ? (
              <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                Checking for updates...
              </div>
            ) : notifications.length === 0 ? (
              <div style={{
                padding: '48px 24px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center'
              }}>
                <div style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: '#F1F5F9',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '12px'
                }}>
                  <Bell size={24} />
                </div>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '4px' }}>
                  All caught up!
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, maxWidth: '220px' }}>
                  You will be notified here when an order is placed, updated, or when you receive a new message.
                </p>
              </div>
            ) : (
              notifications.map((notif) => {
                const isUnread = !notif.read;
                return (
                  <div
                    key={notif.id || notif.notificationId}
                    onClick={() => handleNotificationClick(notif)}
                    style={{
                      padding: '12px 16px',
                      borderBottom: '1px solid var(--border-light)',
                      backgroundColor: isUnread ? '#F0FDF4' : '#FFFFFF',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '12px',
                      cursor: 'pointer',
                      transition: 'background 0.15s ease',
                      position: 'relative'
                    }}
                    onMouseEnter={(e) => {
                      if (!isUnread) e.currentTarget.style.backgroundColor = '#F8FAFC';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = isUnread ? '#F0FDF4' : '#FFFFFF';
                    }}
                  >
                    {/* Icon */}
                    {getNotificationIcon(notif.type)}

                    {/* Content */}
                    <div style={{ flexGrow: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '2px' }}>
                        <span style={{
                          fontSize: '13px',
                          fontWeight: isUnread ? '700' : '600',
                          color: 'var(--text-primary)',
                          lineHeight: 1.2
                        }}>
                          {notif.title}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                          {formatTimeAgo(notif.createdAt)}
                        </span>
                      </div>

                      <p style={{
                        fontSize: '12px',
                        color: isUnread ? 'var(--text-primary)' : 'var(--text-secondary)',
                        margin: 0,
                        lineHeight: 1.4,
                        wordBreak: 'break-word'
                      }}>
                        {notif.message}
                      </p>

                      {notif.metadata?.code && (
                        <div style={{
                          display: 'inline-block',
                          marginTop: '6px',
                          padding: '2px 8px',
                          backgroundColor: '#E2E8F0',
                          borderRadius: '4px',
                          fontSize: '11px',
                          fontWeight: '700',
                          color: 'var(--text-primary)',
                          letterSpacing: '0.5px'
                        }}>
                          {notif.metadata.code}
                        </div>
                      )}
                    </div>

                    {/* Unread indicator / delete button */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                      {isUnread && (
                        <span style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--primary)',
                          boxShadow: '0 0 6px var(--primary)'
                        }} />
                      )}
                      <button
                        onClick={(e) => handleDeleteSingle(e, notif.id)}
                        title="Delete notification"
                        style={{
                          backgroundColor: 'transparent',
                          color: '#CBD5E1',
                          padding: '2px',
                          borderRadius: '4px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.color = '#EF4444')}
                        onMouseLeave={(e) => (e.currentTarget.style.color = '#CBD5E1')}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div style={{
              padding: '10px 16px',
              backgroundColor: '#F8FAFC',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: '11px',
              color: 'var(--text-muted)'
            }}>
              <span>Interacting with an item clears its badge</span>
              <button
                onClick={() => {
                  setIsOpen(false);
                  if (onNavigateToDashboard) onNavigateToDashboard('orders');
                }}
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--primary)',
                  fontWeight: '700',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <span>My Orders</span>
                <ExternalLink size={11} />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Real-time In-App Floating Toast Alert for Incoming Orders & Messages */}
      {toastAlert && (
        <div
          style={{
            position: 'fixed',
            top: '86px',
            right: '20px',
            zIndex: 9999,
            width: 'min(380px, calc(100vw - 32px))',
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            border: toastAlert.type === 'order' ? '2px solid var(--primary)' : '2px solid #2563EB',
            boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(0,0,0,0.05)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
            backdropFilter: 'blur(10px)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            {getNotificationIcon(toastAlert.type)}
            <div style={{ flexGrow: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                <span style={{ fontSize: '13px', fontWeight: '800', color: 'var(--text-primary)' }}>
                  {toastAlert.title}
                </span>
                <button
                  onClick={() => setToastAlert(null)}
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    padding: '2px',
                    borderRadius: '4px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <X size={15} />
                </button>
              </div>
              <p style={{
                fontSize: '12px',
                color: 'var(--text-secondary)',
                margin: '4px 0 0 0',
                lineHeight: 1.4,
                wordBreak: 'break-word'
              }}>
                {toastAlert.message}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '8px', paddingTop: '4px' }}>
            <button
              onClick={() => setToastAlert(null)}
              style={{
                padding: '6px 12px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#F1F5F9',
                color: 'var(--text-secondary)',
                fontSize: '11px',
                fontWeight: '600'
              }}
            >
              Dismiss
            </button>
            <button
              onClick={() => {
                const item = toastAlert;
                setToastAlert(null);
                handleNotificationClick(item);
              }}
              style={{
                padding: '6px 14px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: toastAlert.type === 'order' ? 'var(--primary)' : '#2563EB',
                color: '#FFFFFF',
                fontSize: '11px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: toastAlert.type === 'order' ? '0 2px 8px rgba(0, 135, 90, 0.3)' : '0 2px 8px rgba(37, 99, 235, 0.3)'
              }}
            >
              <span>{toastAlert.type === 'order' ? 'View Order' : 'Open Chat'}</span>
              <ExternalLink size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
