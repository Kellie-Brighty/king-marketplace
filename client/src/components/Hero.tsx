import React from 'react';
import { ArrowRight } from 'lucide-react';

import solomonHeroImg from '../assets/solomon-hero.jpg';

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

        {/* Right Column: Solomon Adesina Hero Visual Showcase */}
        <div style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}>
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '480px',
            borderRadius: '24px',
            overflow: 'hidden',
            boxShadow: '0 20px 48px -12px rgba(10, 25, 47, 0.22), 0 0 0 1px rgba(0, 0, 0, 0.06)',
            backgroundColor: '#FFFFFF'
          }}>
            <img
              src={solomonHeroImg}
              alt="Solomon Adesina with academic project materials"
              style={{
                width: '100%',
                height: 'auto',
                maxHeight: '460px',
                objectFit: 'cover',
                display: 'block'
              }}
            />

            {/* Top Floating Badge */}
            <div style={{
              position: 'absolute',
              top: '14px',
              left: '14px',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(8px)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-full)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.12)'
            }}>
              <span style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                backgroundColor: 'var(--primary)',
                display: 'inline-block'
              }} />
              <span>Project Materials &amp; Textbooks</span>
            </div>

            {/* Top Right Verified Pill */}
            <div style={{
              position: 'absolute',
              top: '14px',
              right: '14px',
              backgroundColor: 'var(--primary)',
              color: '#FFFFFF',
              padding: '5px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: '11px',
              fontWeight: '700',
              boxShadow: '0 4px 12px rgba(0, 135, 90, 0.35)'
            }}>
              ✓ Verified Peer
            </div>

            {/* Bottom Gradient Caption */}
            <div style={{
              position: 'absolute',
              bottom: 0,
              left: 0,
              right: 0,
              background: 'linear-gradient(to top, rgba(10, 25, 47, 0.92) 0%, rgba(10, 25, 47, 0.6) 60%, transparent 100%)',
              padding: '24px 20px 18px 20px',
              color: '#FFFFFF'
            }}>
              <div style={{
                fontSize: '11px',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '0.8px',
                color: 'var(--primary-light)',
                marginBottom: '4px'
              }}>
                Final Year Academic Hub
              </div>
              <div style={{
                fontSize: '16px',
                fontWeight: '800',
                lineHeight: 1.25,
                color: '#FFFFFF'
              }}>
                Solomon Adesina &bull; Project Lead
              </div>
              <div style={{
                fontSize: '12px',
                color: '#CBD5E1',
                marginTop: '4px'
              }}>
                Trade engineering theses, past papers &amp; course texts directly on campus.
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
