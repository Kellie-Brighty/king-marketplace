import React from 'react';
import { Store as StoreType } from '../types';
import { Store, CheckCircle, MapPin, Phone, ArrowRight } from 'lucide-react';

interface StoresSectionProps {
  stores: StoreType[];
  onSelectStore: (store: StoreType) => void;
}

export default function StoresSection({ stores, onSelectStore }: StoresSectionProps) {
  return (
    <section id="stores-section" style={{ padding: 'clamp(40px, 6vw, 64px) 0', backgroundColor: '#FFFFFF', borderTop: '1px solid var(--border-light)' }}>
      <div className="container">
        <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto clamp(28px, 4vw, 48px) auto' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px 12px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            fontSize: '12px',
            fontWeight: '700',
            textTransform: 'uppercase',
            marginBottom: '12px'
          }}>
            <Store size={14} /> Official Campus Vendors
          </div>
          <h2 style={{ fontSize: 'clamp(24px, 4vw, 32px)', fontWeight: '800', letterSpacing: '-0.8px', color: 'var(--text-primary)' }}>
            Verified Campus Bookstores &amp; Stores
          </h2>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '8px' }}>
            Purchase brand-new STEM textbooks, laboratory gear, and course packs directly from authorized campus vendors with physical pickup points.
          </p>
        </div>

        <div className="stores-grid">
          {stores.map((store) => (
            <div
              key={store.storeId}
              style={{
                backgroundColor: 'var(--bg-main)',
                border: '1px solid var(--border-light)',
                borderRadius: 'var(--radius-md)',
                padding: 'clamp(16px, 3vw, 24px)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                transition: 'transform var(--transition-fast)'
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{
                      width: '44px',
                      height: '44px',
                      borderRadius: '12px',
                      backgroundColor: 'var(--primary)',
                      color: '#FFFFFF',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      boxShadow: 'var(--shadow-sm)',
                      flexShrink: 0
                    }}>
                      <Store size={22} />
                    </div>
                    <div>
                      <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)' }}>
                        {store.storeName}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--primary)', fontWeight: '700' }}>
                        <CheckCircle size={13} /> Verified Campus Partner
                      </div>
                    </div>
                  </div>
                </div>

                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                  {store.description || 'Authorized vendor for academic textbooks and equipment.'}
                </p>

                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '12px',
                  color: 'var(--text-secondary)',
                  marginBottom: '18px'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <MapPin size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                    <span><strong>Pickup Location:</strong> {store.campusLocation}</span>
                  </div>
                  {store.phone && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Phone size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      <span>{store.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingTop: '14px',
                borderTop: '1px solid var(--border-light)',
                flexWrap: 'wrap',
                gap: '8px'
              }}>
                <span style={{ fontSize: '12px', fontWeight: '700', color: 'var(--warning-amber)' }}>
                  ★ {store.rating || '4.9'} Campus Rating
                </span>

                <button
                  onClick={() => onSelectStore(store)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: 'var(--primary)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                >
                  <span>Browse Catalog</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
