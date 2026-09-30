const admin = require('firebase-admin');
const config = require('./index');
const fs = require('fs');
const path = require('path');

let db = null;
let auth = null;
let isMockDb = false;

// Attempt Firebase Admin initialization if credentials exist
try {
  let credential = null;

  if (config.firebase.serviceAccountPath && fs.existsSync(config.firebase.serviceAccountPath)) {
    credential = admin.credential.cert(require(path.resolve(config.firebase.serviceAccountPath)));
  } else if (config.firebase.clientEmail && config.firebase.privateKey && config.firebase.projectId) {
    credential = admin.credential.cert({
      projectId: config.firebase.projectId,
      clientEmail: config.firebase.clientEmail,
      privateKey: config.firebase.privateKey
    });
  }

  if (credential && !config.useLocalMockDb) {
    admin.initializeApp({
      credential,
      projectId: config.firebase.projectId
    });
    db = admin.firestore();
    auth = admin.auth();
    console.log('🔥 Connected to Live Firebase Cloud Firestore & Auth');
  } else {
    throw new Error('Using local in-memory fallback for local development');
  }
} catch (err) {
  isMockDb = true;
  console.log('⚡ Running with In-Memory Mock Database for rapid local development.');
  console.log('   (To use live Firebase, set credentials in server/.env)');

  // Local In-Memory Firestore-compatible store
  const memoryStore = {
    users: new Map([
      ['std_1', {
        userId: 'std_1',
        name: 'Solomon Adesina',
        email: 'adesina@oauife.edu.ng',
        role: 'student',
        department: 'Computer Science and Engineering',
        phone: '+2348012345678',
        matricNumber: 'CSC/2019/120',
        createdAt: new Date().toISOString()
      }],
      ['std_2', {
        userId: 'std_2',
        name: 'Chioma Okeke',
        email: 'chioma@oauife.edu.ng',
        role: 'student',
        department: 'Mathematics',
        phone: '+2348087654321',
        matricNumber: 'MTH/2020/045',
        createdAt: new Date().toISOString()
      }],
      ['store_1', {
        userId: 'store_1',
        name: 'Campus Bookstore SUB',
        email: 'subbookstore@oauife.edu.ng',
        role: 'store',
        storeId: 'str_1',
        phone: '+2348099887766',
        createdAt: new Date().toISOString()
      }],
      ['admin_1', {
        userId: 'admin_1',
        name: 'System Administrator',
        email: 'admin@oauife.edu.ng',
        role: 'administrator',
        phone: '+2348000000000',
        createdAt: new Date().toISOString()
      }]
    ]),
    stores: new Map([
      ['str_1', {
        storeId: 'str_1',
        userId: 'store_1',
        storeName: 'OAU SUB Central Academic Bookstore',
        description: 'Official campus vendor for brand new STEM textbooks, lab coats, and dissection kits.',
        campusLocation: 'Shop 14, Student Union Building (SUB Complex)',
        phone: '+2348099887766',
        verificationStatus: 'verified',
        rating: 4.8,
        createdAt: new Date().toISOString()
      }]
    ]),
    categories: new Map([
      ['cat_1', { categoryId: 'cat_1', categoryName: 'Textbooks', description: 'Core academic textbooks and syllabus references', createdAt: new Date().toISOString() }],
      ['cat_2', { categoryId: 'cat_2', categoryName: 'Past Questions & Solutions', description: 'Faculty and departmental past exam compilations', createdAt: new Date().toISOString() }],
      ['cat_3', { categoryId: 'cat_3', categoryName: 'Lecture Notes & Summaries', description: 'Handwritten and typed course summaries', createdAt: new Date().toISOString() }],
      ['cat_4', { categoryId: 'cat_4', categoryName: 'Laboratory & Medical Equipment', description: 'Lab coats, dissection kits, safety goggles, drafting boards', createdAt: new Date().toISOString() }],
      ['cat_5', { categoryId: 'cat_5', categoryName: 'Project Materials & Research', description: 'Final year project templates, research journals, reference manuals', createdAt: new Date().toISOString() }]
    ]),
    resources: new Map([
      ['res_1', {
        resourceId: 'res_1',
        userId: 'std_1',
        sellerType: 'student',
        categoryId: 'cat_1',
        categoryName: 'Textbooks',
        title: 'Engineering Mathematics (7th Edition) - K.A. Stroud',
        description: 'Used for MTH 201 & 202. Very clean condition, minimal pencil notes.',
        price: 4500,
        resourceType: 'sell',
        condition: 'Used - Good',
        stockQuantity: 1,
        status: 'approved',
        createdAt: new Date().toISOString()
      }],
      ['res_2', {
        resourceId: 'res_2',
        userId: 'std_2',
        sellerType: 'student',
        categoryId: 'cat_1',
        categoryName: 'Textbooks',
        title: 'Data Structures and Algorithms in C++ - Adam Drozdek',
        description: 'Looking to exchange for CSC 301 Operating Systems textbook.',
        price: 0,
        resourceType: 'exchange',
        exchangePreference: 'CSC 301 Operating Systems or MTH 301 Complex Analysis',
        condition: 'Used - Like New',
        stockQuantity: 1,
        status: 'approved',
        createdAt: new Date().toISOString()
      }],
      ['res_3', {
        resourceId: 'res_3',
        userId: 'store_1',
        storeId: 'str_1',
        sellerType: 'store',
        categoryId: 'cat_4',
        categoryName: 'Laboratory & Medical Equipment',
        title: 'Standard White Laboratory Coat (100% Cotton, Unisex)',
        description: 'Brand new, heavy-duty lab coat approved for Pre-med, Biochemistry, and Engineering labs.',
        price: 6000,
        resourceType: 'sell',
        condition: 'New',
        stockQuantity: 45,
        status: 'approved',
        campusPickupLocation: 'Shop 14, SUB Complex',
        createdAt: new Date().toISOString()
      }]
    ]),
    transactions: new Map(),
    conversations: new Map(),
    messages: new Map()
  };

  // Helper collection mock
  db = {
    _store: memoryStore,
    collection: (colName) => {
      if (!memoryStore[colName]) memoryStore[colName] = new Map();
      const map = memoryStore[colName];

      return {
        doc: (docId) => ({
          get: async () => ({
            exists: map.has(docId),
            id: docId,
            data: () => map.get(docId)
          }),
          set: async (data, opts = {}) => {
            const existing = map.get(docId) || {};
            const updated = opts.merge ? { ...existing, ...data } : data;
            map.set(docId, updated);
            return updated;
          },
          update: async (data) => {
            const existing = map.get(docId) || {};
            const updated = { ...existing, ...data, updatedAt: new Date().toISOString() };
            map.set(docId, updated);
            return updated;
          },
          delete: async () => {
            map.delete(docId);
            return true;
          }
        }),
        add: async (data) => {
          const autoId = 'doc_' + Math.random().toString(36).substr(2, 9);
          const fullData = { ...data, id: autoId, createdAt: data.createdAt || new Date().toISOString() };
          map.set(autoId, fullData);
          return { id: autoId, get: async () => ({ exists: true, data: () => fullData }) };
        },
        get: async () => {
          const docs = Array.from(map.entries()).map(([id, val]) => ({
            id,
            exists: true,
            data: () => val
          }));
          return { docs, empty: docs.length === 0, size: docs.length };
        }
      };
    }
  };

  auth = {
    verifyIdToken: async (token) => {
      // Mock verification for local testing
      if (token.startsWith('mock-token-')) {
        const uid = token.replace('mock-token-', '');
        const user = memoryStore.users.get(uid) || { userId: uid, role: 'student' };
        return { uid, email: user.email, role: user.role };
      }
      return { uid: 'std_1', email: 'adesina@oauife.edu.ng', role: 'student' };
    }
  };
}

module.exports = {
  admin,
  db,
  auth,
  isMockDb
};
