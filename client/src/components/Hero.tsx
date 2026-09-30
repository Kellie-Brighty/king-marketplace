import React from 'react';
import { ArrowRight } from 'lucide-react';

interface HeroProps {
  onExploreClick: () => void;
  onListItemClick: () => void;
}

export default function Hero({ onExploreClick, onListItemClick }: HeroProps) {
  return (
    <section style={{
      backgroundColor: '#FFFFFF',
      padding: 'clamp(36px, 6vw, 72px) 0',
      borderBottom: '1px solid var(--border-light)',
      overflow: 'hidden'
    }}>
      <div className="container hero-grid">
        {/* Left Column: Copy & Actions */}
        <div>
          {/* Status Pill Badge */}
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '6px 14px',
            borderRadius: 'var(--radius-full)',
            backgroundColor: 'var(--primary-light)',
            color: 'var(--primary)',
            fontSize: '12px',
            fontWeight: '700',
            letterSpacing: '0.6px',
            textTransform: 'uppercase',
            marginBottom: '20px'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: 'var(--primary)',
              display: 'inline-block'
            }} />
            Campus Academic Marketplace
          </div>

          {/* Main Headline */}
          <h1 style={{
            fontSize: 'clamp(32px, 5vw, 52px)',
            fontWeight: '800',
            lineHeight: 1.15,
            letterSpacing: '-1px',
            color: 'var(--text-primary)',
            marginBottom: '16px'
          }}>
            Buy, Sell &amp;<br />
            <span style={{ color: 'var(--primary)' }}>Exchange</span><br />
            Academic Resources
          </h1>

          {/* Subtitle */}
          <p style={{
            fontSize: 'clamp(14px, 2vw, 17px)',
            color: 'var(--text-secondary)',
            lineHeight: 1.6,
            maxWidth: '520px',
            marginBottom: '28px'
          }}>
            A verified platform designed specifically for university students. Discover affordable textbooks, trade previous semester materials, download past questions, or order directly from verified campus bookshops.
          </p>

          {/* Action CTAs */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              onClick={onExploreClick}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '12px 24px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: 'var(--primary)',
                color: '#FFFFFF',
                fontSize: '14px',
                fontWeight: '700',
                boxShadow: '0 8px 24px rgba(0, 135, 90, 0.32)'
              }}
            >
              <span>Explore Marketplace</span>
              <ArrowRight size={16} />
            </button>

            <button
              onClick={onListItemClick}
              style={{
                padding: '12px 24px',
                borderRadius: 'var(--radius-full)',
                backgroundColor: '#FFFFFF',
                color: 'var(--text-primary)',
                border: '1.5px solid var(--border-hover)',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              List an Item
            </button>
          </div>

          {/* Micro trust indicators */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginTop: '28px',
            fontSize: '12px',
            color: 'var(--text-muted)',
            fontWeight: '500',
            flexWrap: 'wrap'
          }}>
            <span>✓ Verified Student Profiles</span>
            <span>✓ Safe Campus Handshakes</span>
            <span>✓ Direct Peer Chat</span>
          </div>
        </div>

        {/* Right Column: Visual Academic Mosaic */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1.2fr 1fr',
          gap: '12px',
          height: 'clamp(280px, 40vw, 420px)'
        }}>
          {/* Large vertical photo */}
          <div style={{
            borderRadius: 'var(--radius-lg)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-lg)',
            position: 'relative'
          }}>
            <img
              src="https://images.unsplash.com/photo-1524995997946-a1c2e315a42f?auto=format&fit=crop&w=700&q=80"
              alt="University Library Bookshelves"
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(to top, rgba(10,25,47,0.85) 0%, transparent 100%)',
              padding: '16px',
              color: '#FFFFFF'
            }}>
              <div style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', color: 'var(--primary-light)' }}>Textbooks & Manuals</div>
              <div style={{ fontSize: '14px', fontWeight: '600' }}>Save up to 70% vs. Retail</div>
            </div>
          </div>

          {/* Right vertical stack of 2 photos */}
          <div style={{
            display: 'grid',
            gridTemplateRows: '1fr 1fr',
            gap: '12px'
          }}>
            <div style={{
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-md)',
              position: 'relative'
            }}>
              <img
                src="https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=500&q=80"
                alt="Student Study & Calculations"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute',
                top: '10px',
                right: '10px',
                backgroundColor: 'rgba(255,255,255,0.92)',
                borderRadius: 'var(--radius-full)',
                padding: '3px 8px',
                fontSize: '10px',
                fontWeight: '700',
                color: 'var(--exchange-purple)'
              }}>
                ⇄ Swaps Available
              </div>
            </div>

            <div style={{
              borderRadius: 'var(--radius-lg)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-md)',
              position: 'relative'
            }}>
              <img
                src="https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=500&q=80"
                alt="Laboratory Equipment"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
              <div style={{
                position: 'absolute',
                bottom: '10px',
                left: '10px',
                backgroundColor: 'rgba(10,25,47,0.85)',
                color: '#FFFFFF',
                borderRadius: '6px',
                padding: '3px 8px',
                fontSize: '10px',
                fontWeight: '600'
              }}>
                Verified Stores
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
