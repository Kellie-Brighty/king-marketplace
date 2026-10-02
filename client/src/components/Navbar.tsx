import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import NotificationDropdown from './NotificationDropdown';
import { 
  GraduationCap, 
  PlusCircle, 
  MessageSquare, 
  Store, 
  Repeat, 
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  Bell
} from 'lucide-react';

interface NavbarProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onOpenUpload: () => void;
  onOpenChatList: () => void;
  onOpenChatWithTarget?: (targetUser: any, resource?: any) => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export default function Navbar({ onOpenAuth, onOpenUpload, onOpenChatList, onOpenChatWithTarget, activeTab, setActiveTab }: NavbarProps) {
  const { currentUser, userProfile, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [unreadMessageCount, setUnreadMessageCount] = useState(0);

  const handleTabClick = (tab: string) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);

    // If currently on another page like /dashboard or /admin, navigate back to '/'
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
      window.dispatchEvent(new Event('popstate'));
    }

    // Smoothly scroll down to target section
    setTimeout(() => {
      if (tab === 'stores') {
        const storesEl = document.getElementById('stores-section');
        if (storesEl) {
          storesEl.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      const catalogEl = document.getElementById('catalog-section');
      if (catalogEl) {
        catalogEl.scrollIntoView({ behavior: 'smooth' });
      }
    }, 60);
  };

  const handleDashboardClick = () => {
    window.history.pushState({}, '', '/dashboard');
    window.dispatchEvent(new Event('popstate'));
    setMobileMenuOpen(false);
  };

  return (
    <nav style={{
      backgroundColor: '#FFFFFF',
      borderBottom: '1px solid var(--border-light)',
      position: 'sticky',
      top: 0,
      zIndex: 40,
      boxShadow: 'var(--shadow-sm)'
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '72px'
      }}>
        {/* Brand Logo */}
        <div 
          onClick={() => {
            setActiveTab('all');
            window.history.pushState({}, '', '/');
            window.dispatchEvent(new Event('popstate'));
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }}
        >
          <div style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            backgroundColor: 'var(--primary)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            boxShadow: '0 4px 12px rgba(0, 135, 90, 0.25)',
            flexShrink: 0
          }}>
            <GraduationCap size={24} strokeWidth={2.4} />
          </div>
          <div>
            <div style={{ fontSize: '19px', fontWeight: '800', letterSpacing: '-0.5px', color: 'var(--text-primary)', lineHeight: 1.1 }}>
              King<span style={{ color: 'var(--primary)' }}>Market</span>
            </div>
            <div style={{ fontSize: '10px', fontWeight: '600', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.8px' }}>
              Academic E-Commerce
            </div>
          </div>
        </div>

        {/* Navigation Tabs (Desktop) */}
        <div className="nav-desktop-tabs" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button
            onClick={() => handleTabClick('all')}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-full)',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              border: activeTab === 'all' ? '1.5px solid var(--primary)' : '1px solid transparent',
              backgroundColor: activeTab === 'all' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'all' ? 'var(--primary)' : 'var(--text-secondary)'
            }}
            onMouseEnter={(e) => {
              if (activeTab !== 'all') {
                e.currentTarget.style.backgroundColor = '#F8FAFC';
                e.currentTarget.style.color = 'var(--text-primary)';
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'all') {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }
            }}
          >
            All Resources
          </button>

          <button
            onClick={() => handleTabClick('exchange')}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-full)',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              border: activeTab === 'exchange' ? '1.5px solid var(--exchange-purple)' : '1px solid transparent',
              backgroundColor: activeTab === 'exchange' ? 'var(--exchange-light)' : 'transparent',
              color: activeTab === 'exchange' ? 'var(--exchange-purple)' : 'var(--text-secondary)'
            }}
            onMouseEnter={(e) => {
              if (activeTab !== 'exchange') {
                e.currentTarget.style.backgroundColor = 'var(--exchange-light)';
                e.currentTarget.style.color = 'var(--exchange-purple)';
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'exchange') {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }
            }}
          >
            <Repeat size={16} />
            <span>Book Swaps</span>
          </button>

          <button
            onClick={() => handleTabClick('stores')}
            style={{
              padding: '8px 18px',
              borderRadius: 'var(--radius-full)',
              fontSize: '14px',
              fontWeight: '700',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              gap: '7px',
              border: activeTab === 'stores' ? '1.5px solid var(--primary)' : '1px solid transparent',
              backgroundColor: activeTab === 'stores' ? 'var(--primary-light)' : 'transparent',
              color: activeTab === 'stores' ? 'var(--primary)' : 'var(--text-secondary)'
            }}
            onMouseEnter={(e) => {
              if (activeTab !== 'stores') {
                e.currentTarget.style.backgroundColor = 'var(--primary-light)';
                e.currentTarget.style.color = 'var(--primary)';
              }
            }}
            onMouseLeave={(e) => {
              if (activeTab !== 'stores') {
                e.currentTarget.style.backgroundColor = 'transparent';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }
            }}
          >
            <Store size={16} />
            <span>Campus Stores</span>
          </button>
        </div>

        {/* Right CTA Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {currentUser ? (
            <>
              {/* Desktop quick actions */}
              <NotificationDropdown
                unreadCount={unreadNotifCount}
                setUnreadCount={setUnreadNotifCount}
                onUnreadMessageCountChange={setUnreadMessageCount}
                onNavigateToDashboard={() => {
                  window.history.pushState({}, '', '/dashboard');
                  window.dispatchEvent(new Event('popstate'));
                }}
                onOpenChat={onOpenChatWithTarget}
              />

              <button
                onClick={onOpenChatList}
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
                <span className="hidden-sm" style={{ display: window.innerWidth < 480 ? 'none' : 'inline' }}>List Item</span>
              </button>

              {/* Desktop profile & dashboard */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                <button
                  onClick={handleDashboardClick}
                  title="Dashboard"
                  style={{
                    width: '34px',
                    height: '34px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: userProfile?.role === 'administrator' ? '#6D28D9' : 'var(--secondary-navy)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontWeight: '700',
                    fontSize: '13px'
                  }}
                >
                  {userProfile?.name?.charAt(0).toUpperCase() || 'U'}
                </button>

                <button
                  onClick={handleDashboardClick}
                  title="Dashboard"
                  className="nav-desktop-tabs"
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    padding: '6px',
                    borderRadius: '8px'
                  }}
                >
                  <LayoutDashboard size={18} />
                </button>

                <button
                  onClick={logout}
                  title="Log out"
                  className="nav-desktop-tabs"
                  style={{
                    backgroundColor: 'transparent',
                    color: 'var(--text-muted)',
                    padding: '6px',
                    borderRadius: '8px'
                  }}
                >
                  <LogOut size={18} />
                </button>
              </div>
            </>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <button
                onClick={() => onOpenAuth('login')}
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'transparent',
                  color: 'var(--text-primary)',
                  fontWeight: '600',
                  fontSize: '13px'
                }}
              >
                Log In
              </button>
              <button
                onClick={() => onOpenAuth('register')}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: '13px',
                  boxShadow: '0 4px 12px rgba(0, 135, 90, 0.22)'
                }}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Mobile Menu Hamburger Toggle */}
          <button
            className="nav-mobile-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <div className="mobile-menu-drawer" style={{
          backgroundColor: '#FFFFFF',
          borderTop: '1px solid var(--border-light)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          boxShadow: 'var(--shadow-md)'
        }}>
          {currentUser && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '10px 12px',
              backgroundColor: '#F8FAFC',
              borderRadius: 'var(--radius-md)'
            }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: userProfile?.role === 'administrator' ? '#6D28D9' : 'var(--secondary-navy)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '700',
                fontSize: '14px'
              }}>
                {userProfile?.name?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div style={{ flexGrow: 1, minWidth: 0 }}>
                <div style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {userProfile?.name || 'Student Account'}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                  {userProfile?.role || 'student'}
                </div>
              </div>
            </div>
          )}

          {/* Tab Navigation on Mobile */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <button
              onClick={() => handleTabClick('all')}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                backgroundColor: activeTab === 'all' ? 'var(--primary-light)' : 'transparent',
                color: activeTab === 'all' ? 'var(--primary)' : 'var(--text-primary)'
              }}
            >
              All Academic Resources
            </button>
            <button
              onClick={() => handleTabClick('exchange')}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: activeTab === 'exchange' ? 'var(--exchange-light)' : 'transparent',
                color: activeTab === 'exchange' ? 'var(--exchange-purple)' : 'var(--text-primary)'
              }}
            >
              <Repeat size={16} /> Book Swaps
            </button>
            <button
              onClick={() => handleTabClick('stores')}
              style={{
                width: '100%',
                padding: '10px 14px',
                borderRadius: '8px',
                textAlign: 'left',
                fontSize: '14px',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                backgroundColor: activeTab === 'stores' ? 'var(--primary-light)' : 'transparent',
                color: activeTab === 'stores' ? 'var(--primary)' : 'var(--text-primary)'
              }}
            >
              <Store size={16} /> Verified Campus Stores
            </button>
          </div>

          {currentUser ? (
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={() => {
                    onOpenChatList();
                    setMobileMenuOpen(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-primary)',
                    fontSize: '13px',
                    fontWeight: '600',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    position: 'relative'
                  }}
                >
                  <MessageSquare size={16} />
                  <span>Messages</span>
                  {unreadMessageCount > 0 && (
                    <span style={{
                      backgroundColor: '#2563EB',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: '800',
                      padding: '1px 6px',
                      borderRadius: 'var(--radius-full)'
                    }}>
                      {unreadMessageCount}
                    </span>
                  )}
                </button>

                <button
                  onClick={() => {
                    onOpenUpload();
                    setMobileMenuOpen(false);
                  }}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--primary-light)',
                    color: 'var(--primary)',
                    fontSize: '13px',
                    fontWeight: '700',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px'
                  }}
                >
                  <PlusCircle size={16} />
                  <span>List Item</span>
                </button>
              </div>

              <button
                onClick={handleDashboardClick}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  textAlign: 'left',
                  fontSize: '14px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: '#F1F5F9',
                  color: 'var(--text-primary)'
                }}
              >
                <LayoutDashboard size={16} style={{ color: 'var(--primary)' }} />
                <span>My Dashboard</span>
              </button>

              <button
                onClick={() => {
                  logout();
                  setMobileMenuOpen(false);
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  textAlign: 'left',
                  fontSize: '14px',
                  fontWeight: '600',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  backgroundColor: 'transparent',
                  color: '#EF4444'
                }}
              >
                <LogOut size={16} />
                <span>Log Out</span>
              </button>
            </div>
          ) : (
            <div style={{ borderTop: '1px solid var(--border-light)', paddingTop: '10px', display: 'flex', gap: '10px' }}>
              <button
                onClick={() => {
                  onOpenAuth('login');
                  setMobileMenuOpen(false);
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: '#F1F5F9',
                  color: 'var(--text-primary)',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Log In
              </button>
              <button
                onClick={() => {
                  onOpenAuth('register');
                  setMobileMenuOpen(false);
                }}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: '14px'
                }}
              >
                Sign Up
              </button>
            </div>
          )}
        </div>
      )}
    </nav>
  );
}
