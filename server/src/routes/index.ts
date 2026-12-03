import { Router } from 'express';
import { getHealth } from '../controllers/healthController.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { adminRouter } from './adminRoutes.ts';
import { authRouter } from './authRoutes.ts';
import { employeeRouter } from './employeeRoutes.ts';
import { shopRouter } from './shopRoutes.ts';

export const apiRouter = Router();

apiRouter.get('/health', asyncHandler(getHealth));
apiRouter.use('/auth', authRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/shop', shopRouter);
apiRouter.use('/employee', employeeRouter);
