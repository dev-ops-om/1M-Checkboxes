import express from 'express';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import ApiError from './common/utils/ApiError.js';
import {env} from'./common/config/env.js'
import checkboxRoutes from './modules/checkbox/checkbox.routes.js';
import { createRateLimiter } from './common/midlleware/rateLimit.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';

const apiLimiter = createRateLimiter({
  maxRequests: 120,
  windowSeconds: 60,
  prefix: 'http',
});

const app=express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '16kb' }));
app.use(cookieParser());
app.use(express.static(path.resolve('./public')));

app.get('/health',(req,res)=>{
    res.json({
        success:true,
        message:'1M Checkboxes server is healthy',
        uptime:process.uptime(),
    });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/checkboxes',checkboxRoutes);
// 404 handler
app.use((req, res, next) => {
  next(ApiError.notFound(`Route ${req.originalUrl} not found`));
});

app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    statusCode,
    message: err.message || 'Internal Server Error',
    ...(env.nodeEnv === 'development' && { stack: err.stack }),
  });
});
export default app;