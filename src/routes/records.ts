import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { authorizeRole } from "../middleware/rbac.js";
import { body, query, param, validationResult } from "express-validator";

const router = Router();
const prisma = new PrismaClient();

// Middleware to handle validation errors
const validate = (req: any, res: any, next: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
    }
    next();
};

// POST /api/records - Create a new financial record
router.post(
    "/",
    requireAuth,
    authorizeRole(["ADMIN"]),
    [
        body("amount").isFloat({ gt: 0 }).withMessage("Amount must be a positive number"),
        body("type").isIn(["INCOME", "EXPENSE"]).withMessage("Type must be INCOME or EXPENSE"),
        body("category").notEmpty().withMessage("Category is required"),
        body("date").isISO8601().withMessage("Date must be a valid ISO8601 date"),
        body("notes").optional().isString(),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const { amount, type, category, date, notes } = req.body;
            const record = await prisma.financialRecord.create({
                data: {
                    amount,
                    type,
                    category,
                    date: new Date(date),
                    notes,
                    userId: req.user.userId
                }
            });
            return res.status(201).json(record);
        } catch (error) {
            console.error("Error creating record:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

// GET /api/records - Fetch records with filters
router.get(
    "/",
    requireAuth,
    authorizeRole(["ADMIN", "ANALYST"]),
    [
        query("type").optional().isIn(["INCOME", "EXPENSE"]),
        query("category").optional().isString(),
        query("startDate").optional().isISO8601(),
        query("endDate").optional().isISO8601(),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const { type, category, startDate, endDate } = req.query;

            const where: any = {};
            if (type) where.type = type;
            if (category) where.category = category;
            
            if (startDate || endDate) {
                where.date = {};
                if (startDate) where.date.gte = new Date(startDate as string);
                if (endDate) where.date.lte = new Date(endDate as string);
            }

            const records = await prisma.financialRecord.findMany({
                where,
                orderBy: { date: 'desc' }
            });
            return res.status(200).json(records);
        } catch (error) {
            console.error("Error fetching records:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

// GET /api/records/:id - Fetch a specific record
router.get(
    "/:id",
    requireAuth,
    authorizeRole(["ADMIN", "ANALYST"]),
    [
        param("id").isUUID().withMessage("Invalid record ID"),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const record = await prisma.financialRecord.findUnique({
                where: { id: req.params.id }
            });

            if (!record) {
                return res.status(404).json({ message: "Record not found" });
            }

            return res.status(200).json(record);
        } catch (error) {
            console.error("Error fetching record:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

// PUT /api/records/:id - Update a specific record
router.put(
    "/:id",
    requireAuth,
    authorizeRole(["ADMIN"]),
    [
        param("id").isUUID().withMessage("Invalid record ID"),
        body("amount").optional().isFloat({ gt: 0 }),
        body("type").optional().isIn(["INCOME", "EXPENSE"]),
        body("category").optional().notEmpty(),
        body("date").optional().isISO8601(),
        body("notes").optional().isString(),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const { amount, type, category, date, notes } = req.body;
            
            // Allow partial updates
            const dataToUpdate: any = {};
            if (amount !== undefined) dataToUpdate.amount = amount;
            if (type !== undefined) dataToUpdate.type = type;
            if (category !== undefined) dataToUpdate.category = category;
            if (date !== undefined) dataToUpdate.date = new Date(date);
            if (notes !== undefined) dataToUpdate.notes = notes;

            const existingRecord = await prisma.financialRecord.findUnique({
                where: { id: req.params.id }
            });

            if (!existingRecord) {
                return res.status(404).json({ message: "Record not found" });
            }

            const record = await prisma.financialRecord.update({
                where: { id: req.params.id },
                data: dataToUpdate
            });

            return res.status(200).json(record);
        } catch (error) {
            console.error("Error updating record:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

// DELETE /api/records/:id - Delete a specific record
router.delete(
    "/:id",
    requireAuth,
    authorizeRole(["ADMIN"]),
    [
        param("id").isUUID().withMessage("Invalid record ID"),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const existingRecord = await prisma.financialRecord.findUnique({
                where: { id: req.params.id }
            });

            if (!existingRecord) {
                return res.status(404).json({ message: "Record not found" });
            }

            await prisma.financialRecord.delete({
                where: { id: req.params.id }
            });

            return res.status(200).json({ message: "Record deleted successfully" });
        } catch (error) {
            console.error("Error deleting record:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

export default router;
