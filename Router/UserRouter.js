import express from 'express'
import { imageUpload } from '../middlewares/multer.js'
import { login, logout, logoutFromAllDevices, me, signup, verifyEmail, verifyLoginCode } from '../Controllers/UserController.js'
import { authMiddleware } from '../middlewares/authMiddleware.js'

export const UserRouter = express.Router()

UserRouter.post('/signup', imageUpload, signup)
UserRouter.post('/verifyEmail', verifyEmail)
UserRouter.post('/login', login)
UserRouter.post('/verifyLoginCode', verifyLoginCode)
UserRouter.post('/logout', authMiddleware, logout)
UserRouter.post('/logoutFromAllDevices', authMiddleware, logoutFromAllDevices)
UserRouter.post('/me', authMiddleware, me)

