export type UserRole = 'student' | 'store' | 'administrator';

export interface UserProfile {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  department?: string;
  matricNumber?: string;
  storeId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  categoryId: string;
  categoryName: string;
  description?: string;
  createdAt?: string;
}

export type ResourceType = 'sell' | 'exchange' | 'share';
export type ResourceCondition = 'New' | 'Used - Like New' | 'Used - Good' | 'Used - Fair';
export type ResourceStatus = 'approved' | 'pending' | 'sold' | 'rejected';

export interface Resource {
  resourceId: string;
  userId: string;
  sellerType: 'student' | 'store';
  storeId?: string;
  categoryId: string;
  categoryName: string;
  title: string;
  description: string;
  price: number;
  resourceType: ResourceType;
  exchangePreference?: string;
  condition?: ResourceCondition;
  stockQuantity?: number;
  status: ResourceStatus;
  campusPickupLocation?: string;
  imageUrl?: string;
  createdAt: string;
  seller?: {
    name?: string;
    department?: string;
    phone?: string;
    role?: string;
  };
  store?: Store;
}

export interface Store {
  storeId: string;
  userId?: string;
  storeName: string;
  description?: string;
  campusLocation: string;
  phone?: string;
  whatsapp?: string;
  logoUrl?: string;
  verificationStatus: 'verified' | 'pending' | 'rejected';
  rating?: number;
  reviewCount?: number;
  createdAt?: string;
}

export type TransactionType = 'purchase' | 'exchange' | 'store_pickup';
export type TransactionStatus = 'pending_pickup' | 'in_progress' | 'ready_for_pickup' | 'completed' | 'cancelled' | 'pending_payment';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'waived';
export type PaymentMethod = 'paystack' | 'cash_handshake' | 'free_swap';

export interface Transaction {
  transactionId: string;
  buyerId: string;
  buyerName?: string;
  sellerId: string;
  storeId?: string;
  resourceId: string;
  resourceTitle: string;
  sellerType: 'student' | 'store';
  quantity: number;
  amount: number;
  transactionType: TransactionType;
  notes?: string;
  status: TransactionStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paystackReference?: string;
  paidAt?: string;
  channel?: string;
  transactionDate: string;
}

export interface ChatMessage {
  id?: string;
  messageId?: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  receiverId: string;
  message: string;
  sentAt: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface Conversation {
  conversationId: string;
  participants: string[];
  participantNames?: Record<string, string>;
  lastMessage?: string;
  lastSenderId?: string;
  resourceId?: string;
  resourceTitle?: string;
  updatedAt?: string;
}

export interface Notification {
  id?: string;
  notificationId?: string;
  userId: string;
  title: string;
  message: string;
  type: 'order' | 'message' | 'system' | 'listing';
  read: boolean;
  link?: string;
  metadata?: {
    transactionId?: string;
    resourceId?: string;
    resourceTitle?: string;
    conversationId?: string;
    senderId?: string;
    senderName?: string;
    status?: string;
    code?: string;
  };
  createdAt: string;
}

