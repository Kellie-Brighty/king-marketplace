import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { Resource, Transaction } from '../types';
import { Package, ShoppingBag, Settings, ArrowLeft, Loader } from 'lucide-react';
import ResourceCard from './ResourceCard';

interface UserDashboardProps {
  onBackToMarket: () => void;
}

export default function UserDashboard({ onBackToMarket }: UserDashboardProps) {
  const { currentUser, userProfile } = useAuth();
  
  const [activeTab, setActiveTab] = useState<'listings' | 'orders' | 'settings'>('listings');
  const [resources, setResources] = useState<Resource[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser) {
      loadDashboardData();
    }
  }, [currentUser]);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [resRes, transRes] = await Promise.all([
        api.getResources({ userId: currentUser!.uid }),
        api.getMyTransactions().catch(() => ({ data: [] }))
      ]);

      setResources(resRes.data || []);
      setTransactions(transRes.data || []);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div style={{ textAlign: 'center', padding: ' clamp(40px, 8vw, 100px) 16px' }}>
        <h2 style={{ fontSize: 'clamp(20px, 4vw, 28px)', fontWeight: '700' }}>Please log in to view your dashboard.</h2>
        <button onClick={onBackToMarket} style={{ marginTop: '20px', padding: '10px 20px', backgroundColor: 'var(--primary)', color: 'white', borderRadius: '8px', fontWeight: '600' }}>
          Back to Market
        </button>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F8FAFC' }}>
      {/* Header */}
      <header style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid var(--border-light)', padding: '16px 0' }}>
        <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button 
              onClick={onBackToMarket}
              style={{ padding: '8px', borderRadius: '50%', backgroundColor: '#F1F5F9', color: 'var(--text-secondary)' }}
              title="Return to Market"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 style={{ fontSize: 'clamp(20px, 3.5vw, 24px)', fontWeight: '700', color: 'var(--text-primary)' }}>Dashboard</h1>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Welcome back, {userProfile?.name || currentUser.email}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: '6px', backgroundColor: '#F1F5F9', padding: '4px', borderRadius: '12px', flexWrap: 'wrap', width: 'auto' }}>
            <button 
              onClick={() => setActiveTab('listings')}
              style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', backgroundColor: activeTab === 'listings' ? '#FFFFFF' : 'transparent', color: activeTab === 'listings' ? 'var(--primary)' : 'var(--text-secondary)', boxShadow: activeTab === 'listings' ? 'var(--shadow-sm)' : 'none' }}
            >
              <Package size={15} style={{ display: 'inline', marginRight: '5px', verticalAlign: '-2px' }} /> Listings ({resources.length})
            </button>
            <button 
              onClick={() => setActiveTab('orders')}
              style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', backgroundColor: activeTab === 'orders' ? '#FFFFFF' : 'transparent', color: activeTab === 'orders' ? 'var(--primary)' : 'var(--text-secondary)', boxShadow: activeTab === 'orders' ? 'var(--shadow-sm)' : 'none' }}
            >
              <ShoppingBag size={15} style={{ display: 'inline', marginRight: '5px', verticalAlign: '-2px' }} /> Orders ({transactions.length})
            </button>
            <button 
              onClick={() => setActiveTab('settings')}
              style={{ padding: '6px 12px', borderRadius: '8px', fontSize: '13px', fontWeight: '600', backgroundColor: activeTab === 'settings' ? '#FFFFFF' : 'transparent', color: activeTab === 'settings' ? 'var(--primary)' : 'var(--text-secondary)', boxShadow: activeTab === 'settings' ? 'var(--shadow-sm)' : 'none' }}
            >
              <Settings size={15} style={{ display: 'inline', marginRight: '5px', verticalAlign: '-2px' }} /> Settings
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container" style={{ padding: 'clamp(24px, 4vw, 40px) 0' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '80px 0' }}>
            <Loader className="spin" size={32} color="var(--primary)" />
          </div>
        ) : (
          <>
            {activeTab === 'listings' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: 'clamp(18px, 3vw, 20px)', fontWeight: '700' }}>Your Listed Items ({resources.length})</h2>
                </div>
                {resources.length === 0 ? (
                  <div style={{ backgroundColor: '#FFFFFF', padding: 'clamp(32px, 6vw, 48px) 16px', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-light)' }}>
                    <Package size={44} style={{ color: 'var(--text-muted)', margin: '0 auto 14px auto' }} />
                    <h3 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '6px' }}>No items listed yet</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Items you list for sale, exchange, or share will appear here.</p>
                  </div>
                ) : (
                  <div className="catalog-grid">
                    {resources.map(res => (
                      <ResourceCard 
                        key={res.resourceId} 
                        resource={res} 
                        onChatClick={() => {}} 
                        onOrderClick={() => {}} 
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'orders' && (
              <div>
                <h2 style={{ fontSize: 'clamp(18px, 3vw, 20px)', fontWeight: '700', marginBottom: '20px' }}>Your Transaction History</h2>
                {transactions.length === 0 ? (
                  <div style={{ backgroundColor: '#FFFFFF', padding: 'clamp(32px, 6vw, 48px) 16px', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border-light)' }}>
                    <ShoppingBag size={44} style={{ color: 'var(--text-muted)', margin: '0 auto 14px auto' }} />
                    <h3 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '6px' }}>No orders yet</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>Items you purchase or receive will appear here.</p>
                  </div>
                ) : (
                  <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid var(--border-light)', overflow: 'hidden' }}>
                    <div className="table-responsive">
                      <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '600px' }}>
                        <thead style={{ backgroundColor: '#F1F5F9', borderBottom: '1px solid var(--border-light)' }}>
                          <tr>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-secondary)' }}>Transaction ID</th>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-secondary)' }}>Type</th>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-secondary)' }}>Amount</th>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-secondary)' }}>Status</th>
                            <th style={{ padding: '14px 16px', textAlign: 'left', fontSize: '12px', color: 'var(--text-secondary)' }}>Date</th>
                          </tr>
                        </thead>
                        <tbody>
                          {transactions.map(t => (
                            <tr key={t.transactionId} style={{ borderBottom: '1px solid var(--border-light)' }}>
                              <td style={{ padding: '14px 16px', fontSize: '13px', fontFamily: 'monospace' }}>{t.transactionId.substring(0, 8)}...</td>
                              <td style={{ padding: '14px 16px', fontSize: '13px', textTransform: 'capitalize' }}>{t.transactionType}</td>
                              <td style={{ padding: '14px 16px', fontSize: '13px', fontWeight: '600' }}>
                                {t.amount !== undefined ? `₦${t.amount.toLocaleString()}` : 'N/A'} {t.quantity ? `(x${t.quantity})` : ''}
                              </td>
                              <td style={{ padding: '14px 16px' }}>
                                <span style={{ 
                                  padding: '4px 8px', 
                                  borderRadius: '4px', 
                                  fontSize: '11px', 
                                  fontWeight: '700',
                                  backgroundColor: t.status === 'completed' ? '#DCFCE7' : '#FEF9C3',
                                  color: t.status === 'completed' ? '#166534' : '#854D0E' 
                                }}>
                                  {t.status}
                                </span>
                              </td>
                              <td style={{ padding: '14px 16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                                {new Date(t.transactionDate || Date.now()).toLocaleDateString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && (
              <div style={{ maxWidth: '600px' }}>
                <h2 style={{ fontSize: 'clamp(18px, 3vw, 20px)', fontWeight: '700', marginBottom: '20px' }}>Profile Settings</h2>
                <div style={{ backgroundColor: '#FFFFFF', padding: 'clamp(20px, 4vw, 32px)', borderRadius: '12px', border: '1px solid var(--border-light)' }}>
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '6px' }}>Email Address</label>
                    <input type="text" disabled value={currentUser.email || ''} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-muted)', fontSize: '14px' }} />
                  </div>
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '6px' }}>Display Name</label>
                    <input type="text" disabled value={userProfile?.name || ''} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-muted)', fontSize: '14px' }} />
                  </div>
                  <div style={{ marginBottom: '18px' }}>
                    <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '6px' }}>Account Role</label>
                    <input type="text" disabled value={userProfile?.role || 'student'} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-light)', backgroundColor: '#F8FAFC', color: 'var(--text-muted)', textTransform: 'capitalize', fontSize: '14px' }} />
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '20px' }}>
                    Verified student academic profile.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
