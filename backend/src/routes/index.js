import { Router } from 'express'
import healthRoutes from './health.routes.js'
import authRoutes from './auth.routes.js'
import communicationRoutes from './communication.routes.js'
import notificationRoutes from './notification.routes.js'
import academicRoutes from './academic.routes.js'
import postRoutes from './post.routes.js'
import communityRoutes from './community.routes.js'
import aiRoutes from './ai.routes.js'
import learningRoutes from './learning.routes.js'
import adminRoutes from './admin.routes.js'
import facultyRoutes from './faculty.routes.js'

const apiRouter = Router()

// API Sub-routers
apiRouter.use('/health', healthRoutes)
apiRouter.use('/auth', authRoutes)
apiRouter.use('/admin', adminRoutes)
apiRouter.use('/faculty', facultyRoutes)
apiRouter.use('/communication', communicationRoutes)
apiRouter.use('/notifications', notificationRoutes)
apiRouter.use('/academic', academicRoutes)
apiRouter.use('/learning', learningRoutes)
apiRouter.use('/posts', postRoutes)
apiRouter.use('/communities', communityRoutes)
apiRouter.use('/ai', aiRoutes)

export default apiRouter
