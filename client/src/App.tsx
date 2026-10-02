import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { api } from './services/api';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import StatsBar from './components/StatsBar';
import ResourceCard from './components/ResourceCard';
import StoresSection from './components/StoresSection';
import UploadModal from './components/UploadModal';
import ChatModal from './components/ChatModal';
import OrderModal from './components/OrderModal';
import AuthModal from './components/AuthModal';
import Footer from './components/Footer';
import AdminPanel from './components/AdminPanel';
import UserDashboard from './components/UserDashboard';
import ResourceDetailModal from './components/ResourceDetailModal';
import { Category, Resource, Store } from './types';

import { Search, BookOpen } from 'lucide-react';

function MarketplaceApp() {
  const { currentUser } = useAuth();

  // URL-driven route detection: '/' vs '/admin'
  const [currentPath, setCurrentPath] = useState<string>(window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  const navigateTo = (path: string) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  // State
  const [categories, setCategories] = useState<Category[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'student' | 'exchange' | 'stores' | 'share'

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatTargetUser, setChatTargetUser] = useState<any>(null);
  const [chatResource, setChatResource] = useState<Resource | null>(null);
  const [chatInitialMessage, setChatInitialMessage] = useState<string | undefined>(undefined);
  const [isOrderOpen, setIsOrderOpen] = useState(false);
  const [selectedOrderResource, setSelectedOrderResource] = useState<Resource | null>(null);

  // Item Detail Modal
  const [selectedDetailResource, setSelectedDetailResource] = useState<Resource | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  const handleOpenDetail = (resource: Resource) => {
    setSelectedDetailResource(resource);
    setIsDetailOpen(true);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('item', resource.resourceId);
      window.history.pushState({}, '', url.toString());
    } catch (e) {}
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setSelectedDetailResource(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('item');
      window.history.pushState({}, '', url.toString());
    } catch (e) {}
  };

  // Direct URL deep-link support: ?item=<resourceId>
  useEffect(() => {
    if (resources.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const itemId = urlParams.get('item');
      if (itemId) {
        const found = resources.find(r => r.resourceId === itemId);
        if (found) {
          setSelectedDetailResource(found);
          setIsDetailOpen(true);
        }
      }
    }
  }, [resources]);

  // Fetch initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [catRes, resRes, storeRes] = await Promise.all([
        api.getCategories(),
        api.getResources({ status: 'approved' }),
        api.getStores()
      ]);

      setCategories(catRes.data || []);
      setResources(resRes.data || []);
      setStores(storeRes.data || []);
    } catch (err) {
      console.error('Failed to load marketplace data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Filter logic
  const filteredResources = resources.filter((item) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title?.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      const matchPref = item.exchangePreference?.toLowerCase().includes(q);
      if (!matchTitle && !matchDesc && !matchPref) return false;
    }

    if (selectedCategory && item.categoryId !== selectedCategory) {
      return false;
    }

    if (activeTab === 'exchange') return item.resourceType === 'exchange';
    if (activeTab === 'stores') return item.sellerType === 'store';
    if (activeTab === 'student') return item.sellerType === 'student';
    if (activeTab === 'share') return item.resourceType === 'share';

    return true;
  });

  const handleOpenChat = (resource: Resource, defaultMsg?: string) => {
    if (!currentUser) {
      setAuthMode('login');
      setIsAuthOpen(true);
      return;
    }

    const target = {
      userId: resource.userId,
      name: resource.sellerType === 'store' ? resource.store?.storeName : resource.seller?.name || 'Student Peer',
      role: resource.sellerType,
      department: resource.seller?.department,
      campusLocation: resource.campusPickupLocation || resource.store?.campusLocation
    };

    setChatTargetUser(target);
    setChatResource(resource);
    setChatInitialMessage(defaultMsg);
    setIsChatOpen(true);
  };

  const handleOpenOrder = (resource: Resource) => {
    if (!currentUser) {
      setAuthMode('login');
      setIsAuthOpen(true);
      return;
    }
    setSelectedOrderResource(resource);
    setIsOrderOpen(true);
  };

  const handleResourceCreated = (newRes: Resource) => {
    setResources(prev => [newRes, ...prev]);
  };

  // If the user navigates directly to /admin, render AdminPanel
  if (currentPath === '/admin') {
    return <AdminPanel onBackToMarket={() => navigateTo('/')} />;
  }

  // If the user navigates to /dashboard, render UserDashboard with modals available
  if (currentPath === '/dashboard') {
    return (
      <>
        <UserDashboard
          onBackToMarket={() => navigateTo('/')}
          onOpenChat={(targetUser, resource) => {
            setChatTargetUser(targetUser);
            setChatResource(resource || null);
            setChatInitialMessage(undefined);
            setIsChatOpen(true);
          }}
          onOpenUpload={() => setIsUploadOpen(true)}
          categories={categories}
        />
        <UploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          categories={categories}
          onResourceCreated={handleResourceCreated}
        />
        <ChatModal
          isOpen={isChatOpen}
          onClose={() => {
            setIsChatOpen(false);
            setChatInitialMessage(undefined);
          }}
          targetUser={chatTargetUser}
          resource={chatResource}
          initialMessage={chatInitialMessage}
        />
      </>
    );
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Navigation Bar (No admin button on landing page) */}
      <Navbar
        onOpenAuth={(mode) => { setAuthMode(mode); setIsAuthOpen(true); }}
        onOpenUpload={() => {
          if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); }
          else setIsUploadOpen(true);
        }}
        onOpenChatList={() => {
          if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); }
          else {
            setChatTargetUser(null);
            setChatResource(null);
            setChatInitialMessage(undefined);
            setIsChatOpen(true);
          }
        }}
        onOpenChatWithTarget={(targetUser, resource) => {
          if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); }
          else {
            setChatTargetUser(targetUser);
            setChatResource(resource || null);
            setChatInitialMessage(undefined);
            setIsChatOpen(true);
          }
        }}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Hero Section */}
      <Hero
        onExploreClick={() => {
          document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
        onListItemClick={() => {
          if (!currentUser) { setAuthMode('login'); setIsAuthOpen(true); }
          else setIsUploadOpen(true);
        }}
      />

      {/* Navy Metric Counter Bar */}
      <StatsBar />

      {/* Discovery / Catalog Section */}
      <main id="catalog-section" style={{ padding: '64px 0', flexGrow: 1 }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 40px auto' }}>
            <h2 style={{
              fontSize: 'clamp(26px, 4vw, 36px)',
              fontWeight: '800',
              letterSpacing: '-1px',
              color: 'var(--text-primary)',
              marginBottom: '10px'
            }}>
              What students are buying & selling
            </h2>
            <p style={{ fontSize: 'clamp(14px, 2vw, 16px)', color: 'var(--text-secondary)' }}>
              Browse verified course listings, request textbook swaps, or purchase directly from campus stores.
            </p>
          </div>

          {/* Search Bar & Filters */}
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: 'clamp(14px, 3vw, 20px)',
            border: '1px solid var(--border-light)',
            boxShadow: 'var(--shadow-sm)',
            marginBottom: '32px'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <div style={{
                position: 'relative',
                flexGrow: 1,
                minWidth: 'min(100%, 260px)'
              }}>
                <Search
                  size={19}
                  style={{
                    position: 'absolute',
                    left: '14px',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'var(--text-muted)'
                  }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by title, author, course code (e.g. MTH 201, Stroud)..."
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 42px',
                    borderRadius: 'var(--radius-full)',
                    border: '1.5px solid var(--border-light)',
                    fontSize: '14px',
                    backgroundColor: '#F8FAFC'
                  }}
                />
              </div>

              <div style={{ flexGrow: 1, minWidth: 'min(100%, 200px)' }}>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 'var(--radius-full)',
                    border: '1.5px solid var(--border-light)',
                    fontSize: '14px',
                    backgroundColor: '#FFFFFF',
                    color: 'var(--text-primary)',
                    fontWeight: '500'
                  }}
                >
                  <option value="">All Academic Categories</option>
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.categoryId}>
                      {c.categoryName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginTop: '16px',
              flexWrap: 'wrap',
              paddingTop: '16px',
              borderTop: '1px solid var(--border-light)'
            }}>
              <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase', marginRight: '4px' }}>
                Filter:
              </span>
              {[
                { id: 'all', label: 'All Items' },
                { id: 'student', label: 'Student Peer' },
                { id: 'stores', label: 'Campus Stores' },
                { id: 'exchange', label: '⇄ Book Swaps' },
                { id: 'share', label: 'Free Share' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 'var(--radius-full)',
                    fontSize: '12px',
                    fontWeight: '600',
                    border: activeTab === tab.id ? '1.5px solid var(--primary)' : '1px solid var(--border-light)',
                    backgroundColor: activeTab === tab.id ? 'var(--primary-light)' : '#FFFFFF',
                    color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Results Grid */}
          {loading ? (
            <div style={{ textAlign: 'center', padding: '64px 0', color: 'var(--text-muted)' }}>
              Loading campus marketplace listings...
            </div>
          ) : filteredResources.length === 0 ? (
            <div style={{
              textAlign: 'center',
              padding: '48px 20px',
              backgroundColor: '#FFFFFF',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-light)'
            }}>
              <BookOpen size={44} style={{ color: 'var(--text-muted)', margin: '0 auto 12px auto' }} />
              <h3 style={{ fontSize: '18px', fontWeight: '700', color: 'var(--text-primary)' }}>
                No academic resources match your filter
              </h3>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Try adjusting your search terms or be the first to list this course material!
              </p>
            </div>
          ) : (
            <div className="catalog-grid">
              {filteredResources.map((res) => (
                <ResourceCard
                  key={res.resourceId}
                  resource={res}
                  onChatClick={handleOpenChat}
                  onOrderClick={handleOpenOrder}
                  onViewDetail={handleOpenDetail}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Verified Campus Stores Section */}
      <StoresSection
        stores={stores}
        onSelectStore={(_st) => {
          setActiveTab('stores');
          document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      {/* Modals */}
      <ResourceDetailModal
        isOpen={isDetailOpen}
        onClose={handleCloseDetail}
        resource={selectedDetailResource}
        onOrderClick={(res) => {
          handleCloseDetail();
          handleOpenOrder(res);
        }}
        onChatClick={(res) => {
          handleCloseDetail();
          handleOpenChat(res);
        }}
      />

      <UploadModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        categories={categories}
        onResourceCreated={handleResourceCreated}
      />

      <ChatModal
        isOpen={isChatOpen}
        onClose={() => {
          setIsChatOpen(false);
          setChatInitialMessage(undefined);
        }}
        targetUser={chatTargetUser}
        resource={chatResource}
        initialMessage={chatInitialMessage}
      />

      <OrderModal
        isOpen={isOrderOpen}
        onClose={() => setIsOrderOpen(false)}
        resource={selectedOrderResource}
        onOrderSuccess={(_order) => {
          loadData();
        }}
        onOpenChat={(res, defaultMsg) => {
          handleOpenChat(res, defaultMsg);
        }}
        onNavigateDashboard={() => navigateTo('/dashboard')}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        initialMode={authMode}
      />

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MarketplaceApp />
    </AuthProvider>
  );
}
