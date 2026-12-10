import express from 'express';
import cookieParser from 'cookie-parser';
import ApiError from './common/utils/ApiError.js';
import authRoutes from './module/auth/auth.routes.js';
import clientRoutes from './module/client/client.routes.js';
import oidcRoutes from './module/oidc/oidc.routes.js';
import * as oidcController from './module/oidc/oidc.controller.js';

const app = express();

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));
app.use(cookieParser());
app.use(express.static('public')); 

app.get('/health', (req, res) => {
  res.json({ success: true, message: 'OIDC Provider healthy', uptime: process.uptime() });
});

// Universal OIDC Discovery Endpoints
app.get('/.well-known/openid-configuration', oidcController.discovery);
app.get('/.well-known/jwks.json', oidcController.jwks);

// Module Routes
app.use('/api/auth', authRoutes);
app.use('/api/client', clientRoutes);
app.use('/oidc', oidcRoutes);

// 404 Handler
app.use((req, res, next) => {
  next(ApiError.notFound(`Route ${req.originalUrl} not found`));
});

// Global Error Handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

export default app;