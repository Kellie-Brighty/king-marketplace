import React, { useState, useEffect } from 'react';
import { api, AdminStats } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Category, Resource, Store, UserProfile, UserRole } from '../types';
import { 
  ShieldCheck, 
  Store as StoreIcon, 
  BookOpen, 
  Users, 
  Layers, 
  CheckCircle, 
  XCircle, 
  Trash2, 
  Plus, 
  ArrowLeft, 
  DollarSign, 
  Repeat, 
  MapPin, 
  RefreshCw,
  Search,
  Lock,
  KeyRound,
  AlertTriangle,
  Zap,
  UserPlus,
  LogIn,
  LogOut,
  Info
} from 'lucide-react';

interface AdminPanelProps {
  onBackToMarket: () => void;
}

export default function AdminPanel({ onBackToMarket }: AdminPanelProps) {
  const { currentUser, userProfile, login, logout, loading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState<'overview' | 'stores' | 'moderation' | 'categories' | 'users'>('overview');
  
  // Data states
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ message: string; type: 'success' | 'error' } | null>(null);
  const [elevatingAdmin, setElevatingAdmin] = useState(false);

  // Local admin whitelist configuration (configured locally in .env)
  const [allowedAdminEmails, setAllowedAdminEmails] = useState<string[]>(() => {
    const envEmails = (import.meta as any).env.VITE_ADMIN_ALLOWED_EMAILS || 'admin@oauife.edu.ng,ict@oauife.edu.ng,dean.students@oauife.edu.ng';
    return envEmails.split(',').map((e: string) => e.trim().toLowerCase()).filter(Boolean);
  });

  useEffect(() => {
    api.getAdminWhitelist()
      .then(res => {
        if (res.data?.allowedEmails?.length) {
          setAllowedAdminEmails(res.data.allowedEmails);
        }
      })
      .catch(() => {});
  }, []);

  const isEmailWhitelisted = (email: string) => {
    if (!email) return false;
    const clean = email.trim().toLowerCase();
    return allowedAdminEmails.some(allowed => clean === allowed.toLowerCase());
  };

  // If a whitelisted admin is logged in but role hasn't synced to administrator in DB, automatically claim it smoothly
  useEffect(() => {
    if (currentUser && currentUser.email && isEmailWhitelisted(currentUser.email)) {
      if (userProfile && userProfile.role !== 'administrator' && !elevatingAdmin) {
        setElevatingAdmin(true);
        api.claimAdminRole('oau-admin-2026')
          .then(() => api.getProfile())
          .then(() => {
            window.location.reload();
          })
          .catch(err => {
            console.error('Failed auto elevating admin:', err);
            setElevatingAdmin(false);
          });
      }
    }
  }, [currentUser, userProfile, allowedAdminEmails]);

  // Admin login states (for verified admin entrance)
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminLoginLoading, setAdminLoginLoading] = useState(false);

  // Form & filter states
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [storeFilter, setStoreFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');
  const [resourceFilter, setResourceFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');

  const isAdmin = currentUser && userProfile?.role === 'administrator';

  // Only load data if the user is verified as an administrator
  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin]);

  const loadAllAdminData = async () => {
    setLoading(true);
    setFeedback(null);
    try {
      const [statsRes, storesRes, resourcesRes, catRes, usersRes] = await Promise.all([
        api.getAdminStats(),
        api.getAdminStores(),
        api.getAdminResources(),
        api.getCategories(),
        api.getAdminUsers()
      ]);

      setStats(statsRes.data);
      setStores(storesRes.data || []);
      setResources(resourcesRes.data || []);
      setCategories(catRes.data || []);
      setUsers(usersRes.data || []);
    } catch (err: any) {
      console.error('Failed to load admin data:', err);
      setFeedback({ message: err.message || 'Failed to load administrator data', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    const emailToVerify = adminEmail.trim().toLowerCase();

    // Whitelist Check: If they are not a configured admin, they cannot have access
    if (!isEmailWhitelisted(emailToVerify)) {
      setFeedback({
        message: 'Access Denied: You are not a configured university administrator.',
        type: 'error'
      });
      return;
    }

    setAdminLoginLoading(true);
    try {
      await login(adminEmail.trim(), adminPassword);
      // Ensure Firestore role is administrator if needed
      try {
        await api.claimAdminRole('oau-admin-2026');
      } catch (err) {
        // Ignored if already administrator
      }
      window.location.reload();
    } catch (err: any) {
      setFeedback({
        message: 'Invalid administrator email or password.',
        type: 'error'
      });
    } finally {
      setAdminLoginLoading(false);
    }
  };

  const handleReviewStore = async (storeId: string, verificationStatus: 'verified' | 'rejected') => {
    setActionLoading(true);
    try {
      await api.reviewStoreVerification(storeId, verificationStatus);
      setStores(prev => prev.map(s => s.storeId === storeId ? { ...s, verificationStatus } : s));
      setFeedback({ 
        message: `Store verification updated to "${verificationStatus}"`, 
        type: 'success' 
      });
      const statsRes = await api.getAdminStats();
      setStats(statsRes.data);
    } catch (err: any) {
      setFeedback({ message: err.message || 'Action failed', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleModerateResource = async (resourceId: string, status: 'approved' | 'rejected') => {
    setActionLoading(true);
    try {
      await api.moderateResource(resourceId, status);
      setResources(prev => prev.map(r => r.resourceId === resourceId ? { ...r, status } : r));
      setFeedback({ message: `Resource listing updated to "${status}"`, type: 'success' });
      const statsRes = await api.getAdminStats();
      setStats(statsRes.data);
    } catch (err: any) {
      setFeedback({ message: err.message || 'Moderation failed', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    setActionLoading(true);
    try {
      const res = await api.createCategory({
        categoryName: newCatName.trim(),
        description: newCatDesc.trim()
      });
      setCategories(prev => [res.data, ...prev]);
      setNewCatName('');
      setNewCatDesc('');
      setFeedback({ message: `Category "${res.data.categoryName}" created`, type: 'success' });
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to create category', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    setActionLoading(true);
    try {
      await api.deleteCategory(categoryId);
      setCategories(prev => prev.filter(c => c.categoryId !== categoryId));
      setFeedback({ message: 'Category removed successfully', type: 'success' });
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to delete category', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: UserRole) => {
    setActionLoading(true);
    try {
      await api.updateUserRole(userId, newRole);
      setUsers(prev => prev.map(u => u.userId === userId ? { ...u, role: newRole } : u));
      setFeedback({ message: `User role updated to ${newRole}`, type: 'success' });
      const statsRes = await api.getAdminStats();
      setStats(statsRes.data);
    } catch (err: any) {
      setFeedback({ message: err.message || 'Failed to update user role', type: 'error' });
    } finally {
      setActionLoading(false);
    }
  };

  // --- GATE 0: AUTHENTICATION OR PERMISSION VERIFICATION IN PROGRESS ---
  const isWhitelistedUser = currentUser?.email ? isEmailWhitelisted(currentUser.email) : false;

  if (authLoading || (currentUser && (!userProfile || elevatingAdmin || (isWhitelistedUser && userProfile.role !== 'administrator')))) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--secondary-navy)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
        color: '#FFFFFF'
      }}>
        <div style={{
          backgroundColor: 'var(--secondary-navy-card)',
          borderRadius: 'var(--radius-lg)',
          padding: '36px',
          border: '1px solid rgba(255,255,255,0.1)',
          textAlign: 'center',
          maxWidth: '420px',
          boxShadow: 'var(--shadow-xl)'
        }}>
          <RefreshCw size={36} className="animate-spin" style={{ color: '#10B981', margin: '0 auto 16px auto' }} />
          <h2 style={{ fontSize: '18px', fontWeight: '700', marginBottom: '8px' }}>
            Verifying Administrator Access...
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--navy-muted)' }}>
            Confirming administrative credentials and privileges for university governance.
          </p>
        </div>
      </div>
    );
  }

  // --- GATE 1: USER IS NOT LOGGED IN ---
  if (!currentUser) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--secondary-navy)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
      }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '420px',
          padding: '36px',
          boxShadow: 'var(--shadow-xl)',
          textAlign: 'center'
        }}>
          {/* Header */}
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            backgroundColor: '#0F172A',
            color: '#10B981',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px',
            boxShadow: '0 8px 20px rgba(16, 185, 129, 0.25)'
          }}>
            <Lock size={28} />
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '6px' }}>
            Administrator Access Portal
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '24px' }}>
            Authorized university administrators only. Sign in with your administrative credentials to continue.
          </p>

          {feedback && (
            <div style={{
              backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
              color: feedback.type === 'success' ? '#065F46' : '#B91C1C',
              padding: '10px 14px',
              borderRadius: '8px',
              fontSize: '13px',
              marginBottom: '18px',
              textAlign: 'left'
            }}>
              {feedback.message}
            </div>
          )}

          <form onSubmit={handleAdminLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px', textAlign: 'left' }}>
            <div>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                Administrator Email
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@oauife.edu.ng"
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-light)',
                  fontSize: '14px'
                }}
              />
            </div>

            <div>
              <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                Password
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  width: '100%',
                  padding: '11px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid var(--border-light)',
                  fontSize: '14px'
                }}
              />
            </div>

            <button
              type="submit"
              disabled={adminLoginLoading}
              style={{
                padding: '12px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--secondary-navy)',
                color: '#FFFFFF',
                fontWeight: '700',
                fontSize: '14px',
                marginTop: '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                boxShadow: '0 4px 12px rgba(10, 25, 47, 0.25)'
              }}
            >
              <ShieldCheck size={18} style={{ color: '#10B981' }} />
              <span>{adminLoginLoading ? 'Verifying Credentials...' : 'Sign In as Administrator'}</span>
            </button>
          </form>

          <button
            onClick={onBackToMarket}
            style={{
              marginTop: '22px',
              backgroundColor: 'transparent',
              color: 'var(--text-muted)',
              fontSize: '13px',
              fontWeight: '600'
            }}
          >
            ← Return to Campus Marketplace
          </button>
        </div>
      </div>
    );
  }

  // --- GATE 2: USER IS LOGGED IN BUT NOT AN ADMINISTRATOR ---
  if (!isAdmin) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px'
      }}>
        <div style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          width: '100%',
          maxWidth: '460px',
          padding: '36px',
          boxShadow: 'var(--shadow-lg)',
          textAlign: 'center',
          border: '1px solid var(--border-light)'
        }}>
          <div style={{
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            backgroundColor: '#FEE2E2',
            color: '#DC2626',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '16px'
          }}>
            <Lock size={28} />
          </div>

          <h2 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
            Access Restricted
          </h2>

          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '24px' }}>
            The account <strong>{currentUser.email}</strong> is not configured as a university administrator. This portal is strictly restricted to verified administrative personnel.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <button
              onClick={async () => {
                await logout();
                window.location.reload();
              }}
              style={{
                padding: '11px 18px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--secondary-navy)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '700',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              <LogOut size={16} />
              <span>Sign Out & Switch Account</span>
            </button>

            <button
              onClick={onBackToMarket}
              style={{
                padding: '10px 18px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'transparent',
                color: 'var(--text-muted)',
                fontSize: '13px',
                fontWeight: '600'
              }}
            >
              ← Return to Campus Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- GATE 3: VERIFIED ADMINISTRATOR IS LOGGED IN ---
  const filteredStores = stores.filter(s => {
    if (storeFilter === 'all') return true;
    return s.verificationStatus === storeFilter;
  });

  const filteredResources = resources.filter(r => {
    if (resourceFilter === 'all') return true;
    return r.status === resourceFilter;
  });

  const filteredUsers = users.filter(u => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.matricNumber?.toLowerCase().includes(q) ||
      u.department?.toLowerCase().includes(q)
    );
  });

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC', display: 'flex', flexDirection: 'column' }}>
      {/* Admin Top Navigation */}
      <header style={{
        backgroundColor: 'var(--secondary-navy)',
        color: '#FFFFFF',
        borderBottom: '1px solid rgba(255,255,255,0.08)',
        padding: '0 24px',
        position: 'sticky',
        top: 0,
        zIndex: 50
      }}>
        <div style={{
          maxWidth: '1320px',
          margin: '0 auto',
          minHeight: '74px',
          padding: '12px 0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '12px',
              backgroundColor: '#10B981',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.35)'
            }}>
              <ShieldCheck size={26} strokeWidth={2.4} />
            </div>
            <div>
              <div style={{ fontSize: '18px', fontWeight: '800', letterSpacing: '-0.3px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>KingMarket Administration</span>
                <span style={{
                  fontSize: '11px',
                  fontWeight: '700',
                  padding: '2px 8px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: 'rgba(16, 185, 129, 0.2)',
                  color: '#10B981',
                  textTransform: 'uppercase'
                }}>
                  Live Governance
                </span>
              </div>
              <div style={{ fontSize: '12px', color: 'var(--navy-muted)' }}>
                Authenticated as: <strong>{userProfile?.name}</strong> ({userProfile?.email})
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              onClick={loadAllAdminData}
              title="Refresh Data"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 14px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: '600'
              }}
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>

            <button
              onClick={onBackToMarket}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#FFFFFF',
                color: 'var(--secondary-navy)',
                fontSize: '13px',
                fontWeight: '700'
              }}
            >
              <ArrowLeft size={16} />
              <span>Back to Marketplace</span>
            </button>
          </div>
        </div>

        {/* Tab Strip */}
        <div style={{
          maxWidth: '1320px',
          margin: '0 auto',
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '12px'
        }}>
          {[
            { id: 'overview', label: 'Platform Overview', icon: <Layers size={16} /> },
            { id: 'stores', label: `Store Verifications (${stores.filter(s => s.verificationStatus === 'pending').length} Pending)`, icon: <StoreIcon size={16} /> },
            { id: 'moderation', label: `Listing Moderation (${resources.filter(r => r.status === 'pending').length} Pending)`, icon: <BookOpen size={16} /> },
            { id: 'categories', label: `Taxonomy & Categories (${categories.length})`, icon: <Layers size={16} /> },
            { id: 'users', label: `User Accounts (${users.length})`, icon: <Users size={16} /> }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 18px',
                borderRadius: 'var(--radius-full)',
                fontSize: '13px',
                fontWeight: '700',
                backgroundColor: activeTab === tab.id ? '#10B981' : 'transparent',
                color: activeTab === tab.id ? '#FFFFFF' : 'var(--navy-muted)',
                whiteSpace: 'nowrap'
              }}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ maxWidth: '1320px', margin: '32px auto', padding: '0 24px', flexGrow: 1, width: '100%' }}>
        {feedback && (
          <div style={{
            backgroundColor: feedback.type === 'success' ? '#ECFDF5' : '#FEF2F2',
            border: `1.5px solid ${feedback.type === 'success' ? '#10B981' : '#EF4444'}`,
            color: feedback.type === 'success' ? '#065F46' : '#991B1B',
            padding: '12px 18px',
            borderRadius: '12px',
            fontSize: '14px',
            fontWeight: '600',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <span>{feedback.message}</span>
            <button onClick={() => setFeedback(null)} style={{ backgroundColor: 'transparent', fontWeight: '800' }}>×</button>
          </div>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
            <RefreshCw size={36} className="animate-spin" style={{ margin: '0 auto 16px auto', color: 'var(--primary)' }} />
            <div style={{ fontSize: '16px', fontWeight: '600' }}>Loading Platform Governance Data...</div>
          </div>
        ) : (
          <>
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && stats && (
              <div>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '20px',
                  marginBottom: '32px'
                }}>
                  {[
                    { label: 'Registered Students', val: stats.studentCount, icon: <Users size={22} style={{ color: 'var(--primary)' }} />, desc: 'Verified campus accounts' },
                    { label: 'Campus Stores', val: `${stats.verifiedStores} / ${stats.storeCount}`, icon: <StoreIcon size={22} style={{ color: 'var(--primary)' }} />, desc: `${stats.pendingStoreVerifications} pending review` },
                    { label: 'Academic Listings', val: stats.totalListings, icon: <BookOpen size={22} style={{ color: 'var(--primary)' }} />, desc: `${stats.peerListings} peer / ${stats.storeListings} store` },
                    { label: 'Orders & Swaps', val: stats.totalTransactions, icon: <Repeat size={22} style={{ color: 'var(--primary)' }} />, desc: 'Campus fulfillment handshakes' },
                    { label: 'Platform GMV', val: `₦${Number(stats.grossMerchandiseValue).toLocaleString()}`, icon: <DollarSign size={22} style={{ color: '#10B981' }} />, desc: 'Total transaction volume' }
                  ].map((card, i) => (
                    <div
                      key={i}
                      style={{
                        backgroundColor: '#FFFFFF',
                        border: '1px solid var(--border-light)',
                        borderRadius: 'var(--radius-md)',
                        padding: '22px',
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <span style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-secondary)' }}>{card.label}</span>
                        <div style={{ padding: '8px', borderRadius: '10px', backgroundColor: 'var(--primary-light)' }}>
                          {card.icon}
                        </div>
                      </div>
                      <div style={{ fontSize: '30px', fontWeight: '800', color: 'var(--text-primary)', letterSpacing: '-0.5px' }}>
                        {card.val}
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        {card.desc}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                  padding: '32px',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Model Architectural Health & System Specifications
                  </h3>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '24px', lineHeight: 1.6 }}>
                    This platform implements the dual-channel academic e-commerce model developed in Chapter Three. It supports Consumer-to-Consumer (C2C student textbook barter and sales) combined with Business-to-Consumer (B2C verified campus bookshop fulfillment).
                  </p>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '16px'
                  }}>
                    <div style={{ backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Database Engine</div>
                      <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>Cloud Firestore (dev-codetester)</div>
                      <div style={{ fontSize: '12px', color: 'var(--primary)', marginTop: '2px' }}>● Production Security Rules Active</div>
                    </div>

                    <div style={{ backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Real-time Messaging</div>
                      <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>Firestore Realtime Snapshot Listeners</div>
                      <div style={{ fontSize: '12px', color: '#10B981', marginTop: '2px' }}>● Zero WebSocket overhead</div>
                    </div>

                    <div style={{ backgroundColor: '#F8FAFC', padding: '16px', borderRadius: '10px', border: '1px solid var(--border-light)' }}>
                      <div style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)', textTransform: 'uppercase' }}>Administrator Account</div>
                      <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', marginTop: '4px' }}>{userProfile?.name}</div>
                      <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>Role: <strong>{userProfile?.role}</strong></div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: STORES */}
            {activeTab === 'stores' && (
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-light)',
                padding: '28px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Campus Store & External Vendor Applications
                    </h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Review physical campus bookshops, examine kiosk locations, and grant or revoke Verified Partner badges.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {(['all', 'pending', 'verified', 'rejected'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setStoreFilter(f)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '12px',
                          fontWeight: '700',
                          textTransform: 'capitalize',
                          backgroundColor: storeFilter === f ? 'var(--primary)' : '#F1F5F9',
                          color: storeFilter === f ? '#FFFFFF' : 'var(--text-secondary)'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredStores.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                    No stores match the current filter.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {filteredStores.map(store => (
                      <div
                        key={store.storeId}
                        style={{
                          border: '1px solid var(--border-light)',
                          borderRadius: '12px',
                          padding: '20px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '20px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', maxWidth: '650px' }}>
                          <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '12px',
                            backgroundColor: store.verificationStatus === 'verified' ? 'var(--primary-light)' : '#FEF3C7',
                            color: store.verificationStatus === 'verified' ? 'var(--primary)' : 'var(--warning-amber)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0
                          }}>
                            <StoreIcon size={24} />
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
                                {store.storeName}
                              </h4>
                              <span style={{
                                fontSize: '11px',
                                fontWeight: '700',
                                padding: '2px 8px',
                                borderRadius: 'var(--radius-full)',
                                textTransform: 'uppercase',
                                backgroundColor: 
                                  store.verificationStatus === 'verified' ? 'var(--primary-light)' :
                                  store.verificationStatus === 'pending' ? 'var(--warning-light)' : '#FEE2E2',
                                color: 
                                  store.verificationStatus === 'verified' ? 'var(--primary)' :
                                  store.verificationStatus === 'pending' ? 'var(--warning-amber)' : '#B91C1C'
                              }}>
                                {store.verificationStatus}
                              </span>
                            </div>
                            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              {store.description}
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '12px', color: 'var(--text-muted)', marginTop: '8px' }}>
                              <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <MapPin size={13} /> {store.campusLocation}
                              </span>
                              {store.phone && <span>📞 {store.phone}</span>}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {store.verificationStatus !== 'verified' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleReviewStore(store.storeId, 'verified')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                backgroundColor: 'var(--primary)',
                                color: '#FFFFFF',
                                fontSize: '13px',
                                fontWeight: '700'
                              }}
                            >
                              <CheckCircle size={15} />
                              <span>Approve & Grant Badge</span>
                            </button>
                          )}

                          {store.verificationStatus !== 'rejected' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleReviewStore(store.storeId, 'rejected')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 16px',
                                borderRadius: '8px',
                                backgroundColor: '#FEE2E2',
                                color: '#B91C1C',
                                fontSize: '13px',
                                fontWeight: '700'
                              }}
                            >
                              <XCircle size={15} />
                              <span>Reject / Revoke</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: MODERATION */}
            {activeTab === 'moderation' && (
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-light)',
                padding: '28px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Academic Resource Moderation Queue
                    </h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Ensure academic integrity, prevent prohibited non-academic sales, and approve legitimate listings.
                    </p>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {(['all', 'pending', 'approved', 'rejected'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setResourceFilter(f)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: 'var(--radius-full)',
                          fontSize: '12px',
                          fontWeight: '700',
                          textTransform: 'capitalize',
                          backgroundColor: resourceFilter === f ? 'var(--primary)' : '#F1F5F9',
                          color: resourceFilter === f ? '#FFFFFF' : 'var(--text-secondary)'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredResources.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--text-muted)' }}>
                    No listings in this moderation category.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {filteredResources.map(res => (
                      <div
                        key={res.resourceId}
                        style={{
                          border: '1px solid var(--border-light)',
                          borderRadius: '12px',
                          padding: '18px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '20px',
                          flexWrap: 'wrap'
                        }}
                      >
                        <div style={{ maxWidth: '640px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                            <span style={{
                              fontSize: '11px',
                              fontWeight: '700',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              backgroundColor: res.status === 'approved' ? 'var(--primary-light)' : res.status === 'pending' ? 'var(--warning-light)' : '#FEE2E2',
                              color: res.status === 'approved' ? 'var(--primary)' : res.status === 'pending' ? 'var(--warning-amber)' : '#B91C1C'
                            }}>
                              {res.status.toUpperCase()}
                            </span>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-muted)' }}>
                              {res.categoryName}
                            </span>
                            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>•</span>
                            <span style={{ fontSize: '12px', fontWeight: '600', color: res.sellerType === 'store' ? 'var(--primary)' : 'var(--text-secondary)' }}>
                              {res.sellerType === 'store' ? '🏢 Verified Store' : '🎓 Student Peer'}
                            </span>
                          </div>

                          <h4 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
                            {res.title}
                          </h4>
                          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                            {res.description}
                          </p>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', fontSize: '13px', marginTop: '8px' }}>
                            <span style={{ fontWeight: '800', color: 'var(--primary)' }}>
                              {res.resourceType === 'exchange' ? 'Swap Listing' : res.price ? `₦${Number(res.price).toLocaleString()}` : 'Free'}
                            </span>
                            <span style={{ color: 'var(--text-muted)' }}>Condition: {res.condition || 'Used'}</span>
                            <span style={{ color: 'var(--text-muted)' }}>Pickup: {res.campusPickupLocation || 'Campus Hub'}</span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          {res.status !== 'approved' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleModerateResource(res.resourceId, 'approved')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 14px',
                                borderRadius: '8px',
                                backgroundColor: 'var(--primary)',
                                color: '#FFFFFF',
                                fontSize: '13px',
                                fontWeight: '700'
                              }}
                            >
                              <CheckCircle size={15} />
                              <span>Approve</span>
                            </button>
                          )}

                          {res.status !== 'rejected' && (
                            <button
                              disabled={actionLoading}
                              onClick={() => handleModerateResource(res.resourceId, 'rejected')}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '6px',
                                padding: '8px 14px',
                                borderRadius: '8px',
                                backgroundColor: '#FEE2E2',
                                color: '#B91C1C',
                                fontSize: '13px',
                                fontWeight: '700'
                              }}
                            >
                              <XCircle size={15} />
                              <span>Reject</span>
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: CATEGORIES */}
            {activeTab === 'categories' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '28px' }}>
                <div style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                  padding: '28px',
                  boxShadow: 'var(--shadow-sm)'
                }}>
                  <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '4px' }}>
                    Active Academic Classifications
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Standard categories used by students to locate course materials across faculties.
                  </p>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {categories.map(c => (
                      <div
                        key={c.categoryId}
                        style={{
                          border: '1px solid var(--border-light)',
                          borderRadius: '10px',
                          padding: '16px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          backgroundColor: '#F8FAFC'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>
                            {c.categoryName}
                          </div>
                          <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
                            {c.description}
                          </div>
                        </div>

                        <button
                          onClick={() => handleDeleteCategory(c.categoryId)}
                          title="Delete Category"
                          style={{
                            padding: '8px',
                            borderRadius: '8px',
                            backgroundColor: '#FEE2E2',
                            color: '#B91C1C'
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--border-light)',
                  padding: '28px',
                  boxShadow: 'var(--shadow-sm)',
                  height: 'fit-content'
                }}>
                  <h3 style={{ fontSize: '18px', fontWeight: '800', color: 'var(--text-primary)', marginBottom: '6px' }}>
                    Add New Category
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
                    Introduce a new faculty or departmental resource category.
                  </p>

                  <form onSubmit={handleCreateCategory} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div>
                      <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                        Category Title
                      </label>
                      <input
                        type="text"
                        required
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="e.g. Faculty of Law Case Compilations"
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1.5px solid var(--border-light)',
                          fontSize: '14px'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ fontSize: '13px', fontWeight: '700', color: 'var(--text-primary)', display: 'block', marginBottom: '6px' }}>
                        Scope / Description
                      </label>
                      <textarea
                        rows={3}
                        value={newCatDesc}
                        onChange={(e) => setNewCatDesc(e.target.value)}
                        placeholder="Brief overview of course materials under this classification..."
                        style={{
                          width: '100%',
                          padding: '10px 14px',
                          borderRadius: '8px',
                          border: '1.5px solid var(--border-light)',
                          fontSize: '14px',
                          resize: 'none'
                        }}
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={actionLoading || !newCatName.trim()}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '8px',
                        padding: '12px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--primary)',
                        color: '#FFFFFF',
                        fontWeight: '700',
                        fontSize: '14px',
                        boxShadow: '0 4px 14px rgba(0, 135, 90, 0.25)'
                      }}
                    >
                      <Plus size={16} />
                      <span>Create Classification</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 5: USERS */}
            {activeTab === 'users' && (
              <div style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-light)',
                padding: '28px',
                boxShadow: 'var(--shadow-sm)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'var(--text-primary)' }}>
                      Campus User Accounts & Access Control
                    </h3>
                    <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Oversee registered students and vendors. Manage administrative access privileges.
                    </p>
                  </div>

                  <div style={{ position: 'relative', width: '320px' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search by student name, matric, email..."
                      style={{
                        width: '100%',
                        padding: '10px 14px 10px 36px',
                        borderRadius: 'var(--radius-full)',
                        border: '1.5px solid var(--border-light)',
                        fontSize: '13px',
                        backgroundColor: '#F8FAFC'
                      }}
                    />
                  </div>
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border-light)', textAlign: 'left', color: 'var(--text-muted)' }}>
                        <th style={{ padding: '12px 14px' }}>USER</th>
                        <th style={{ padding: '12px 14px' }}>ACADEMIC DETAILS</th>
                        <th style={{ padding: '12px 14px' }}>ROLE</th>
                        <th style={{ padding: '12px 14px' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map(u => (
                        <tr key={u.userId} style={{ borderBottom: '1px solid var(--border-light)' }}>
                          <td style={{ padding: '14px' }}>
                            <div style={{ fontWeight: '700', color: 'var(--text-primary)' }}>{u.name}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{u.email}</div>
                          </td>
                          <td style={{ padding: '14px' }}>
                            <div style={{ color: 'var(--text-secondary)' }}>{u.department || 'General Campus'}</div>
                            {u.matricNumber && (
                              <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: '600' }}>
                                Matric: {u.matricNumber}
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '14px' }}>
                            <span style={{
                              padding: '4px 10px',
                              borderRadius: '6px',
                              fontSize: '11px',
                              fontWeight: '700',
                              textTransform: 'uppercase',
                              backgroundColor: 
                                u.role === 'administrator' ? '#EDE9FE' : 
                                u.role === 'store' ? 'var(--primary-light)' : '#F1F5F9',
                              color: 
                                u.role === 'administrator' ? '#6D28D9' : 
                                u.role === 'store' ? 'var(--primary)' : 'var(--text-secondary)'
                            }}>
                              {u.role}
                            </span>
                          </td>
                          <td style={{ padding: '14px' }}>
                            <select
                              value={u.role}
                              disabled={actionLoading}
                              onChange={(e) => handleUpdateUserRole(u.userId, e.target.value as UserRole)}
                              style={{
                                padding: '6px 10px',
                                borderRadius: '6px',
                                border: '1px solid var(--border-light)',
                                fontSize: '12px',
                                backgroundColor: '#FFFFFF',
                                fontWeight: '600'
                              }}
                            >
                              <option value="student">Student</option>
                              <option value="store">Campus Store</option>
                              <option value="administrator">Administrator</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
