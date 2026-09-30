import React from 'react';
import { GraduationCap, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer style={{
      backgroundColor: 'var(--secondary-navy)',
      color: '#FFFFFF',
      padding: 'clamp(40px, 6vw, 64px) 0 32px 0',
      borderTop: '1px solid rgba(255,255,255,0.08)'
    }}>
      <div className="container">
        <div className="footer-grid">
          {/* Brand & Thesis Abstract */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <div style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                backgroundColor: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#FFFFFF'
              }}>
                <GraduationCap size={20} />
              </div>
              <span style={{ fontSize: '18px', fontWeight: '800' }}>
                King<span style={{ color: 'var(--primary)' }}>Market</span>
              </span>
            </div>
            <p style={{ fontSize: '13px', color: 'var(--navy-muted)', lineHeight: 1.6, maxWidth: '340px' }}>
              A Web-Based Academic E-Commerce Model designed to eliminate access friction for university textbooks, past examinations, lecture materials, and campus store equipment.
            </p>
            <div style={{
              marginTop: '16px',
              fontSize: '12px',
              color: 'var(--navy-muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <ShieldCheck size={16} style={{ color: '#10B981' }} />
              <span>Campus Verified Peer-to-Peer Model</span>
            </div>
          </div>

          {/* Academic Categories */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '14px', color: '#FFFFFF' }}>
              Categories
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--navy-muted)' }}>
              <li>Core Course Textbooks</li>
              <li>Past Examination Papers</li>
              <li>Lecture Summaries</li>
              <li>Laboratory Manuals &amp; Coats</li>
              <li>Project Templates</li>
            </ul>
          </div>

          {/* Marketplace Features */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '14px', color: '#FFFFFF' }}>
              Exchange &amp; Stores
            </h4>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--navy-muted)' }}>
              <li>Peer-to-Peer Swaps</li>
              <li>Direct In-App Messaging</li>
              <li>SUB Campus Bookshop</li>
              <li>Faculty Pickup Points</li>
              <li>Free Notes Sharing</li>
            </ul>
          </div>

          {/* Institution Reference */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: '700', marginBottom: '14px', color: '#FFFFFF' }}>
              Academic Research
            </h4>
            <p style={{ fontSize: '12px', color: 'var(--navy-muted)', lineHeight: 1.6 }}>
              Department of Computer Science &amp; Engineering<br />
              Faculty of Technology<br />
              Obafemi Awolowo University (OAU), Ile-Ife, Nigeria.
            </p>
            <div style={{
              marginTop: '14px',
              padding: '10px 14px',
              backgroundColor: 'var(--secondary-navy-card)',
              borderRadius: '8px',
              fontSize: '11px',
              color: 'var(--navy-muted)'
            }}>
              Model by <strong>Adesina Solomon Oluwakorede</strong> (CSC/2019/120)
            </div>
          </div>
        </div>

        {/* Bottom copyright */}
        <div className="footer-bottom">
          <div>
            © 2026 Academic E-Commerce Platform. All rights reserved.
          </div>
          <div>
            Built with React, TypeScript, Node.js &amp; Cloud Firestore Realtime Messaging
          </div>
        </div>
      </div>
    </footer>
  );
}
