import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Initialize dotenv before any other imports that might use env vars
dotenv.config();

import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import recordsRoutes from './routes/records.js';
import dashboardRoutes from './routes/dashboard.js';
import cookieParser from 'cookie-parser'; 
import { errorHandler } from './middleware/errorHandler.js';

export const app = express();
app.use(cors({ origin: process.env.CORS_CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser()); // used to parse cookies from the request headers


app.get('/', (_req: Request, res: Response) => {
  res.send('Hello World!');
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/records', recordsRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(errorHandler);
