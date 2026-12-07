process.env.NODE_ENV ??= 'test';
process.env.MONGODB_URI ??= 'mongodb://127.0.0.1:27017/auth-e2e-placeholder';
process.env.JWT_SECRET ??= 'e2e-test-jwt-secret-at-least-32-chars';
process.env.JWT_EXPIRES_IN ??= '1h';
process.env.CORS_ORIGIN ??= 'http://localhost:5173';
