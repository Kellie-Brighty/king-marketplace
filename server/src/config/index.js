require('dotenv').config();

module.exports = {
  port: process.env.PORT || 5001,
  nodeEnv: process.env.NODE_ENV || 'development',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  useLocalMockDb: process.env.USE_LOCAL_MOCK_DB === 'true',
  paystack: {
    secretKey: process.env.PAYSTACK_SECRET_KEY || 'sk_test_de6679814387af556ff458639c2ec0e463fcc5c6',
    publicKey: process.env.PAYSTACK_PUBLIC_KEY || 'pk_test_1d4a9bcab936d49da8850b218be4b2fdfec9cb3b'
  },
  firebase: {
    serviceAccountPath: process.env.FIREBASE_SERVICE_ACCOUNT_PATH,
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: process.env.FIREBASE_PRIVATE_KEY
      ? process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n')
      : undefined
  }
};
