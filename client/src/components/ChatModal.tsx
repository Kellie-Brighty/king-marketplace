import React, { useState, useEffect, useRef, FormEvent } from 'react';
import { collection, query, where, onSnapshot, addDoc, setDoc, doc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { ChatMessage, Resource, Conversation } from '../types';
import { 
  X, 
  Send, 
  ShieldAlert, 
  CheckCircle, 
  ArrowLeft, 
  MessageSquare, 
  Search, 
  Clock, 
  User, 
  Store,
  Sparkles
} from 'lucide-react';

interface ChatTargetUser {
  userId?: string;
  uid?: string;
  name?: string;
  role?: string;
  department?: string;
  campusLocation?: string;
}

interface ChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  targetUser?: ChatTargetUser | null;
  resource?: Resource | null;
  initialMessage?: string;
}

export default function ChatModal({
  isOpen,
  onClose,
  targetUser: externalTargetUser,
  resource: externalResource,
  initialMessage
}: ChatModalProps) {
  const { currentUser, userProfile } = useAuth();

  // Active view: 'inbox' (all conversations) or 'chat' (specific conversation)
  const [viewMode, setViewMode] = useState<'inbox' | 'chat'>('inbox');
  const [activeTargetUser, setActiveTargetUser] = useState<ChatTargetUser | null>(null);
  const [activeResource, setActiveResource] = useState<Resource | null>(null);

  // Conversations list state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [inboxLoading, setInboxLoading] = useState(false);

  // Chat conversation state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState(initialMessage || '');
  const [chatLoading, setChatLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Whenever modal opens or externalTargetUser changes:
  useEffect(() => {
    if (!isOpen) return;

    if (externalTargetUser && (externalTargetUser.userId || externalTargetUser.uid)) {
      setActiveTargetUser(externalTargetUser);
      setActiveResource(externalResource || null);
      setViewMode('chat');
      if (initialMessage) {
        setInputText(initialMessage);
      }
    } else {
      setViewMode('inbox');
      setActiveTargetUser(null);
      setActiveResource(null);
    }
  }, [isOpen, externalTargetUser, externalResource, initialMessage]);

  // Subscribe to all conversations involving the current user (Inbox)
  useEffect(() => {
    if (!isOpen || !currentUser) return;

    setInboxLoading(true);

    try {
      const q = query(
        collection(db, 'conversations'),
        where('participants', 'array-contains', currentUser.uid)
      );

      const unsubscribe = onSnapshot(q, (snapshot) => {
        const convs = snapshot.docs.map(doc => ({
          conversationId: doc.id,
          ...doc.data()
        })) as Conversation[];

        convs.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
        setConversations(convs);
        setInboxLoading(false);
      }, (err) => {
        console.warn('Real-time conversations snapshot error:', err);
        // Fallback: query without index filter if collection contains data
        fallbackLoadConversations();
      });

      return () => unsubscribe();
    } catch (e) {
      fallbackLoadConversations();
    }
  }, [isOpen, currentUser]);

  const fallbackLoadConversations = async () => {
    if (!currentUser) return;
    try {
      const snap = await getDocs(collection(db, 'conversations'));
      const convs = snap.docs
        .map(doc => ({ conversationId: doc.id, ...doc.data() })) as Conversation[];
      const userConvs = convs.filter(c => c.participants && c.participants.includes(currentUser.uid));
      userConvs.sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime());
      setConversations(userConvs);
    } catch (e) {
      console.error('Fallback load conversations error:', e);
    } finally {
      setInboxLoading(false);
    }
  };

  // Derive conversation ID for active conversation
  const getActiveConversationId = () => {
    if (!currentUser || !activeTargetUser) return null;
    const targetId = activeTargetUser.userId || activeTargetUser.uid;
    if (!targetId) return null;
    const p = [currentUser.uid, targetId].sort();
    return `conv_${p[0]}_${p[1]}`;
  };

  const activeConversationId = getActiveConversationId();

  // Subscribe to messages in active conversation
  useEffect(() => {
    if (!isOpen || viewMode !== 'chat' || !activeConversationId) return;

    setChatLoading(true);
    const q = query(
      collection(db, 'messages'),
      where('conversationId', '==', activeConversationId)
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
      setChatLoading(false);
    }, (error) => {
      console.error('Messages snapshot error:', error);
      setChatLoading(false);
    });

    return () => unsubscribe();
  }, [isOpen, viewMode, activeConversationId]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (viewMode === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, viewMode]);

  // Send message
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !currentUser || !activeTargetUser || !activeConversationId) return;

    const messageText = inputText.trim();
    const targetId = activeTargetUser.userId || activeTargetUser.uid;
    if (!targetId) return;

    setInputText('');

    try {
      const now = new Date().toISOString();
      const participants = [currentUser.uid, targetId].sort();
      const senderDisplayName = userProfile?.name || 'Student';
      const targetDisplayName = activeTargetUser.name || 'Campus Peer';

      // 1. Update/create top-level conversation
      await setDoc(doc(db, 'conversations', activeConversationId), {
        conversationId: activeConversationId,
        participants,
        participantNames: {
          [currentUser.uid]: senderDisplayName,
          [targetId]: targetDisplayName
        },
        lastMessage: messageText,
        lastSenderId: currentUser.uid,
        resourceId: activeResource?.resourceId || null,
        resourceTitle: activeResource?.title || null,
        updatedAt: now
      }, { merge: true });

      // 2. Add message document
      await addDoc(collection(db, 'messages'), {
        conversationId: activeConversationId,
        senderId: currentUser.uid,
        senderName: senderDisplayName,
        receiverId: targetId,
        message: messageText,
        sentAt: now,
        status: 'delivered'
      });

      // 3. Dispatch real-time notification to the receiver
      await addDoc(collection(db, 'notifications'), {
        userId: targetId,
        title: `New Message from ${senderDisplayName} 💬`,
        message: messageText.length > 80 ? messageText.slice(0, 77) + '...' : messageText,
        type: 'message',
        read: false,
        metadata: {
          conversationId: activeConversationId,
          senderId: currentUser.uid,
          senderName: senderDisplayName,
          resourceId: activeResource?.resourceId || null,
          resourceTitle: activeResource?.title || null
        },
        createdAt: now
      });
    } catch (err) {
      console.error('Failed to send message:', err);
    }
  };

  // Switch to chat from inbox item
  const handleSelectConversation = (conv: Conversation) => {
    if (!currentUser) return;
    const otherId = conv.participants.find(p => p !== currentUser.uid);
    if (!otherId) return;

    const otherName = conv.participantNames?.[otherId] || 'Campus Student';

    setActiveTargetUser({
      userId: otherId,
      name: otherName,
      role: 'student'
    });

    if (conv.resourceId && conv.resourceTitle) {
      setActiveResource({
        resourceId: conv.resourceId,
        title: conv.resourceTitle
      } as any);
    } else {
      setActiveResource(null);
    }

    setViewMode('chat');
  };

  // Helper relative time
  const formatTime = (iso?: string) => {
    if (!iso) return '';
    const date = new Date(iso);
    const now = new Date();
    const diffHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    if (diffHours < 24) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  if (!isOpen) return null;

  // Filter conversations in inbox
  const filteredConversations = conversations.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const matchesTitle = c.resourceTitle?.toLowerCase().includes(q);
    const matchesMessage = c.lastMessage?.toLowerCase().includes(q);
    const names = Object.values(c.participantNames || {}).join(' ').toLowerCase();
    const matchesName = names.includes(q);
    return matchesTitle || matchesMessage || matchesName;
  });

  return (
    <div className="modal-overlay">
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '560px',
        height: 'min(660px, 94vh)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 20px 48px rgba(0, 0, 0, 0.2)',
        border: '1px solid var(--border-light)'
      }}>
        {/* ================= INBOX VIEW ================= */}
        {viewMode === 'inbox' && (
          <>
            {/* Inbox Header */}
            <div style={{
              padding: '18px 20px',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFFFFF'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <MessageSquare size={20} />
                </div>
                <div>
                  <div style={{ fontSize: '17px', fontWeight: '800', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                    Campus Messages
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                    Direct peer-to-peer textbook & store chats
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

            {/* Inbox Search Bar */}
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border-light)', backgroundColor: '#F8FAFC' }}>
              <div style={{ position: 'relative' }}>
                <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search chats by peer name or book title..."
                  style={{
                    width: '100%',
                    padding: '8px 12px 8px 36px',
                    borderRadius: 'var(--radius-full)',
                    border: '1.5px solid var(--border-light)',
                    fontSize: '13px',
                    backgroundColor: '#FFFFFF'
                  }}
                />
              </div>
            </div>

            {/* Conversations List */}
            <div style={{ flexGrow: 1, overflowY: 'auto' }}>
              {inboxLoading ? (
                <div style={{ textAlign: 'center', padding: '48px 20px', color: 'var(--text-muted)', fontSize: '13px' }}>
                  Loading your campus chats...
                </div>
              ) : filteredConversations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 24px' }}>
                  <div style={{
                    width: '56px',
                    height: '56px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-muted)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: '14px'
                  }}>
                    <MessageSquare size={26} />
                  </div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: 'var(--text-primary)', marginBottom: '6px' }}>
                    {searchQuery ? 'No matching conversations' : 'No active chats yet'}
                  </h3>
                  <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '300px', margin: '0 auto 20px auto', lineHeight: 1.4 }}>
                    {searchQuery ? 'Try a different name or course title.' : 'Click "Message Seller" on any textbook or item to start arranging a campus pickup!'}
                  </p>
                  <button
                    onClick={onClose}
                    style={{
                      padding: '8px 18px',
                      borderRadius: 'var(--radius-full)',
                      backgroundColor: 'var(--primary)',
                      color: '#FFFFFF',
                      fontWeight: '700',
                      fontSize: '13px'
                    }}
                  >
                    Browse Market
                  </button>
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const otherId = conv.participants.find(p => p !== currentUser?.uid);
                  const otherName = conv.participantNames?.[otherId || ''] || 'Campus Peer';
                  const isUnread = conv.lastSenderId && conv.lastSenderId !== currentUser?.uid;

                  return (
                    <div
                      key={conv.conversationId}
                      onClick={() => handleSelectConversation(conv)}
                      style={{
                        padding: '14px 18px',
                        borderBottom: '1px solid var(--border-light)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        cursor: 'pointer',
                        transition: 'background 0.15s ease',
                        backgroundColor: '#FFFFFF'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F8FAFC')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                    >
                      {/* Avatar */}
                      <div style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: 'var(--radius-full)',
                        backgroundColor: 'var(--secondary-navy)',
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: '700',
                        fontSize: '16px',
                        flexShrink: 0
                      }}>
                        {otherName.charAt(0).toUpperCase()}
                      </div>

                      {/* Content */}
                      <div style={{ flexGrow: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '2px' }}>
                          <span style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {otherName}
                          </span>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                            {formatTime(conv.updatedAt)}
                          </span>
                        </div>

                        {conv.resourceTitle && (
                          <div style={{
                            fontSize: '11px',
                            fontWeight: '600',
                            color: 'var(--primary)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            marginBottom: '2px'
                          }}>
                            Re: {conv.resourceTitle}
                          </div>
                        )}

                        <div style={{
                          fontSize: '13px',
                          color: isUnread ? 'var(--text-primary)' : 'var(--text-secondary)',
                          fontWeight: isUnread ? '600' : '400',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis'
                        }}>
                          {conv.lastMessage || 'Started conversation'}
                        </div>
                      </div>

                      {/* Unread indicator */}
                      {isUnread && (
                        <div style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: 'var(--radius-full)',
                          backgroundColor: 'var(--primary)',
                          flexShrink: 0
                        }} />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* ================= CHAT CONVERSATION VIEW ================= */}
        {viewMode === 'chat' && activeTargetUser && (
          <>
            {/* Chat Header */}
            <div style={{
              padding: '14px 18px',
              borderBottom: '1px solid var(--border-light)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FFFFFF'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <button
                  onClick={() => setViewMode('inbox')}
                  title="Back to all conversations"
                  style={{
                    padding: '8px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <ArrowLeft size={16} />
                </button>

                <div style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: 'var(--radius-full)',
                  backgroundColor: activeTargetUser.role === 'store' ? 'var(--primary)' : 'var(--secondary-navy)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: '700',
                  fontSize: '15px'
                }}>
                  {activeTargetUser.name?.charAt(0).toUpperCase() || 'U'}
                </div>

                <div>
                  <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>{activeTargetUser.name || 'Campus Student'}</span>
                    {activeTargetUser.role === 'store' && <CheckCircle size={14} style={{ color: 'var(--primary)' }} />}
                  </div>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {activeTargetUser.department || activeTargetUser.campusLocation || 'Active on Campus'}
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
            {activeResource && (
              <div style={{
                backgroundColor: 'var(--primary-light)',
                padding: '10px 16px',
                borderBottom: '1px solid var(--border-light)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '12px'
              }}>
                <span style={{ fontWeight: '600', color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%' }}>
                  Regarding: <strong>{activeResource.title}</strong>
                </span>
                <span style={{ fontWeight: '700', color: 'var(--primary)', flexShrink: 0 }}>
                  {activeResource.price ? `₦${Number(activeResource.price).toLocaleString()}` : 'Book Swap / Free'}
                </span>
              </div>
            )}

            {/* Campus Safety Notice */}
            <div style={{
              backgroundColor: '#FFFBEB',
              borderBottom: '1px solid #FEF3C7',
              padding: '7px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '11px',
              color: '#92400E'
            }}>
              <ShieldAlert size={14} style={{ flexShrink: 0 }} />
              <span>Campus Safety: Meet in public hubs (Hezekiah Library, SUB Complex, or Cafeteria).</span>
            </div>

            {/* Messages Area */}
            <div style={{
              flexGrow: 1,
              overflowY: 'auto',
              padding: '18px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              backgroundColor: '#F8FAFC'
            }}>
              {chatLoading ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '40px' }}>
                  Loading real-time chat...
                </div>
              ) : messages.length === 0 ? (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px', marginTop: '40px' }}>
                  <Sparkles size={24} style={{ margin: '0 auto 8px auto', color: 'var(--primary)' }} />
                  <div>No messages yet in this conversation.</div>
                  <div style={{ fontSize: '11px', marginTop: '4px' }}>Say hello and agree on a campus meetup point!</div>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMine = msg.senderId === currentUser?.uid;
                  return (
                    <div
                      key={msg.id || i}
                      style={{
                        alignSelf: isMine ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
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
                        boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
                        border: isMine ? 'none' : '1px solid var(--border-light)',
                        wordBreak: 'break-word'
                      }}>
                        {msg.message}
                      </div>
                      <span style={{ fontSize: '10px', color: 'var(--text-muted)', marginTop: '3px' }}>
                        {msg.sentAt ? new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick response chips */}
            <div style={{
              padding: '6px 14px',
              backgroundColor: '#FFFFFF',
              borderTop: '1px solid var(--border-light)',
              display: 'flex',
              gap: '6px',
              overflowX: 'auto',
              whiteSpace: 'nowrap'
            }}>
              {[
                'Is this still available?',
                'Can we meet at the Library?',
                'Ready for pickup!',
                'What time works for you?'
              ].map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setInputText(chip)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-full)',
                    backgroundColor: '#F1F5F9',
                    color: 'var(--text-secondary)',
                    fontSize: '11px',
                    fontWeight: '600',
                    border: '1px solid var(--border-light)',
                    flexShrink: 0
                  }}
                >
                  {chip}
                </button>
              ))}
            </div>

            {/* Chat Input Form */}
            <form
              onSubmit={handleSendMessage}
              style={{
                padding: '12px 16px',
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
                  flexShrink: 0,
                  transition: 'all 0.15s ease'
                }}
              >
                <Send size={18} />
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
