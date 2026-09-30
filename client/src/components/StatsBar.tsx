import React from 'react';
import { Users, BookOpen, PiggyBank, ShieldCheck } from 'lucide-react';

export default function StatsBar() {
  const stats = [
    {
      value: '500+',
      label: 'Active Campus Students',
      icon: <Users size={20} style={{ color: 'var(--primary)' }} />
    },
    {
      value: '1,200+',
      label: 'Academic Resources Listed',
      icon: <BookOpen size={20} style={{ color: 'var(--primary)' }} />
    },
    {
      value: '₦2.5M+',
      label: 'Saved on Textbooks',
      icon: <PiggyBank size={20} style={{ color: 'var(--primary)' }} />
    },
    {
      value: '4.9 ★',
      label: 'Verified Peer Rating',
      icon: <ShieldCheck size={20} style={{ color: 'var(--primary)' }} />
    }
  ];

  return (
    <section style={{
      backgroundColor: 'var(--secondary-navy)',
      padding: '32px 0',
      borderTop: '1px solid rgba(255,255,255,0.06)',
      borderBottom: '1px solid rgba(255,255,255,0.06)'
    }}>
      <div className="container">
        <div className="stats-grid">
          {stats.map((stat, idx) => (
            <div 
              key={idx} 
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                padding: '8px 12px'
              }}
            >
              <div style={{
                fontSize: 'clamp(26px, 4vw, 36px)',
                fontWeight: '800',
                color: '#10B981',
                letterSpacing: '-0.5px',
                lineHeight: 1.1,
                marginBottom: '4px'
              }}>
                {stat.value}
              </div>
              <div style={{
                fontSize: '12px',
                fontWeight: '600',
                color: 'var(--navy-muted)',
                letterSpacing: '0.2px'
              }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
