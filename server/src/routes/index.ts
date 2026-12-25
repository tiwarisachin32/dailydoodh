import { Router } from 'express';
import { getHealth, getReadiness } from '../controllers/healthController.ts';
import { asyncHandler } from '../utils/asyncHandler.ts';
import { adminRouter } from './adminRoutes.ts';
import { authRouter } from './authRoutes.ts';
import { customerRouter } from './customerRoutes.ts';
import { employeeRouter } from './employeeRoutes.ts';
import { internalRouter } from './internalRoutes.ts';
import { shopRouter } from './shopRoutes.ts';

export const apiRouter = Router();

apiRouter.get('/health', asyncHandler(getHealth));
apiRouter.get('/ready', asyncHandler(getReadiness));
apiRouter.use('/auth', authRouter);
apiRouter.use('/admin', adminRouter);
apiRouter.use('/shop', shopRouter);
apiRouter.use('/employee', employeeRouter);
apiRouter.use('/customer', customerRouter);
apiRouter.use('/internal', internalRouter);
