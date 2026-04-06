import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { authorizeRole } from "../middleware/rbac.js";
import { body, param, validationResult } from "express-validator";
import { ROLES } from "../utils/roles.js";

// Middleware to handle validation errors
const validate = (req: any, res: any, next: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

const router = Router();
const prisma = new PrismaClient();

// GET /user - Get user by query id
router.get('/user', requireAuth, async (req, res) => {
    try {
        const userId = req.query.userId as string;
        if (!userId) {
            return res.status(400).json({ message: "userId query parameter is required" });
        }
        const user = await prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, name: true, bio: true, createdAt: true, updatedAt: true, emailVerified: true }
        });
        return res.status(200).json(user);
    } catch (error) {
        console.error("Error fetching user:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// GET /me - Get current user's profile
router.get('/me', requireAuth, async (req, res) => {
    try {
        const { user } = req as any;
        const me = await prisma.user.findUnique({
            where: { id: user.userId },
            select: { 
                id: true, 
                email: true, 
                name: true, 
                bio: true, 
                emailVerified: true, 
                createdAt: true, 
                updatedAt: true, 
                lastLoginAt: true 
            }
        });
        if (!me) return res.status(404).json({ message: 'User not found' });
        return res.status(200).json(me);
    } catch (error) {
        console.error('Error fetching current user:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});

// PUT /me - Update current user's profile
router.put('/me', requireAuth, async (req, res) => {
    try {
        const { user } = req as any;
        const { name, bio } = req.body;
        
        const updatedUser = await prisma.user.update({
            where: { id: user.userId },
            data: { name, bio },
            select: { 
                id: true, 
                email: true, 
                name: true, 
                bio: true, 
                emailVerified: true, 
                createdAt: true, 
                updatedAt: true, 
                lastLoginAt: true 
            }
        });
        return res.status(200).json(updatedUser);
    } catch (error) {
        console.error('Error updating user profile:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
});

// ADMIN: GET /api/users - List all users
router.get('/', requireAuth, authorizeRole(['ADMIN']), async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: { id: true, email: true, name: true, role: true, status: true, createdAt: true, lastLoginAt: true }
        });
        return res.status(200).json(users);
    } catch (error) {
        console.error("Error fetching users:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// ADMIN: PUT /api/users/:id/role - Update user role
router.put('/:id/role', requireAuth, authorizeRole(['ADMIN']), [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('role').isIn([...ROLES.map(r => r.label)]).withMessage('Role must be VIEWER, ANALYST, or ADMIN'),
    validate
], async (req: any, res: any) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        const updatedUser = await prisma.user.update({
            where: { id },
            data: { role },
            select: { id: true, email: true, role: true }
        });

        return res.status(200).json(updatedUser);
    } catch (error) {
        console.error("Error updating user role:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

// ADMIN: PUT /api/users/:id/status - Update user status
router.put('/:id/status', requireAuth, authorizeRole(['ADMIN']), [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('status').isIn(['ACTIVE', 'INACTIVE']).withMessage('Status must be ACTIVE or INACTIVE'),
    validate
], async (req: any, res: any) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        const updatedUser = await prisma.user.update({
            where: { id },
            data: { status },
            select: { id: true, email: true, status: true }
        });

        return res.status(200).json(updatedUser);
    } catch (error) {
        console.error("Error updating user status:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
});

export default router;