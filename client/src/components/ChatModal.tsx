import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { collection, query, where, onSnapshot, addDoc, setDoc, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { ChatMessage, Resource } from '../types';
import { X, Send, ShieldAlert, CheckCircle } from 'lucide-react';

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUser: {
    userId?: string;
    uid?: string;
    name?: string;
    role?: string;
    department?: string;
    campusLocation?: string;
  } | null;
  resource?: Resource | null;
}

export default function ChatModal({ isOpen, onClose, targetUser, resource }: ChatModalProps) {
  const { currentUser, userProfile } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getConversationId = () => {
    if (!currentUser || !targetUser) return null;
    const targetId = targetUser.userId || targetUser.uid;
    if (!targetId) return null;
    const p = [currentUser.uid, targetId].sort();
    return `conv_${p[0]}_${p[1]}`;
  };

  const conversationId = getConversationId();

  useEffect(() => {
    if (!isOpen || !conversationId) return;

    setLoading(true);
    const q = query(
      collection(db, 'messages'),
      where('conversationId', '==', conversationId)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatMessage[];

      msgs.sort((a, b) => {
        const timeA = a.sentAt ? new Date(a.sentAt).getTime() : 0;
        const timeB = b.sentAt ? new Date(b.sentAt).getTime() : 0;
        return timeA - timeB;
      });

      setMessages(msgs);
      setLoading(false);
    }, (error) => {
      console.error('Firestore snapshot error:', error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [isOpen, conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !currentUser || !targetUser || !conversationId) return;

    const messageText = inputText.trim();
    const targetId = targetUser.userId || targetUser.uid;
    if (!targetId) return;

    setInputText('');

    try {
      const now = new Date().toISOString();
      const participants = [currentUser.uid, targetId].sort();

      await setDoc(doc(db, 'conversations', conversationId), {
        conversationId,
        participants,
        lastMessage: messageText,
        resourceId: resource?.resourceId || null,
        resourceTitle: resource?.title || null,
        updatedAt: now
      }, { merge: true });

      await addDoc(collection(db, 'messages'), {
        conversationId,
        senderId: currentUser.uid,
        senderName: userProfile?.name || 'Student',
        receiverId: targetId,
        message: messageText,
        sentAt: now,
        status: 'delivered'
      });
    } catch (err) {
      console.error('Failed to send message to Firestore:', err);
    }
  };

  if (!isOpen || !targetUser) return null;

  return (
    <div className="modal-overlay">
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: 'var(--radius-lg)',
        width: '100%',
        maxWidth: '540px',
        height: 'min(620px, 94vh)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: 'var(--shadow-xl)'
      }}>
        {/* Chat Header */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid var(--border-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#FFFFFF'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{
              width: '40px',
              height: '40px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: targetUser.role === 'store' ? 'var(--primary)' : 'var(--secondary-navy)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: '700'
            }}>
              {targetUser.name?.charAt(0) || 'U'}
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {targetUser.name || 'Campus Student'}
                {targetUser.role === 'store' && <CheckCircle size={14} style={{ color: 'var(--primary)' }} />}
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                {targetUser.department || targetUser.campusLocation || 'Obafemi Awolowo University'}
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              padding: '8px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: '#F1F5F9',
              color: 'var(--text-secondary)'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Resource Banner */}
        {resource && (
          <div style={{
            backgroundColor: 'var(--primary-light)',
            padding: '10px 16px',
            borderBottom: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '12px'
          }}>
            <span style={{ fontWeight: '600', color: 'var(--text-primary)' }}>
              Inquiring about: <strong>{resource.title}</strong>
            </span>
            <span style={{ fontWeight: '700', color: 'var(--primary)' }}>
              {resource.price ? `₦${Number(resource.price).toLocaleString()}` : 'Swap / Free'}
            </span>
          </div>
        )}

        {/* Campus Safety Notice */}
        <div style={{
          backgroundColor: '#FFFBEB',
          borderBottom: '1px solid #FEF3C7',
          padding: '8px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '11px',
          color: '#92400E'
        }}>
          <ShieldAlert size={14} style={{ flexShrink: 0 }} />
          <span>Campus Safety: Arrange physical handshakes in public hubs (Library, SUB Complex, or Cafeteria).</span>
        </div>

        {/* Messages */}
        <div style={{
          flexGrow: 1,
          overflowY: 'auto',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          backgroundColor: '#F8FAFC'
        }}>
          {loading ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '40px' }}>
              Connecting to real-time chat...
            </div>
          ) : messages.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '60px' }}>
              No messages yet. Say hello and introduce your request!
            </div>
          ) : (
            messages.map((msg, i) => {
              const isMine = msg.senderId === currentUser?.uid;
              return (
                <div
                  key={msg.id || i}
                  style={{
                    alignSelf: isMine ? 'flex-end' : 'flex-start',
                    maxWidth: '75%',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isMine ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div style={{
                    backgroundColor: isMine ? 'var(--primary)' : '#FFFFFF',
                    color: isMine ? '#FFFFFF' : 'var(--text-primary)',
                    padding: '10px 14px',
                    borderRadius: isMine ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                    fontSize: '14px',
                    lineHeight: 1.4,
                    boxShadow: 'var(--shadow-sm)',
                    border: isMine ? 'none' : '1px solid var(--border-light)'
                  }}>
                    {msg.message}
                  </div>
                  <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '4px' }}>
                    {msg.sentAt ? new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                  </span>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Chat Input */}
        <form
          onSubmit={handleSendMessage}
          style={{
            padding: '14px 16px',
            backgroundColor: '#FFFFFF',
            borderTop: '1px solid var(--border-light)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type your message here..."
            style={{
              flexGrow: 1,
              padding: '12px 16px',
              borderRadius: 'var(--radius-full)',
              border: '1.5px solid var(--border-light)',
              fontSize: '14px',
              backgroundColor: '#F8FAFC'
            }}
          />
          <button
            type="submit"
            disabled={!inputText.trim()}
            style={{
              width: '44px',
              height: '44px',
              borderRadius: 'var(--radius-full)',
              backgroundColor: inputText.trim() ? 'var(--primary)' : '#E2E8F0',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}
          >
            <Send size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
