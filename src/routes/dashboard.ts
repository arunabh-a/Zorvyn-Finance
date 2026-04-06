import { PrismaClient } from "@prisma/client";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { authorizeRole } from "../middleware/rbac.js";
import { query, validationResult } from "express-validator";
import { ROLES } from "../utils/roles.js";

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

// GET /api/dashboard/summary
// Access level: ADMIN, ANALYST, VIEWER
router.get(
    "/summary",
    requireAuth,
    authorizeRole([...ROLES.map(r => r.label)]), // all the roles
    [
        query("startDate").optional().isISO8601(),
        query("endDate").optional().isISO8601(),
        validate
    ],
    async (req: any, res: any) => {
        try {
            const { startDate, endDate } = req.query;
            
            const dateFilter: any = {};
            if (startDate || endDate) {
                dateFilter.date = {};
                if (startDate) dateFilter.date.gte = new Date(startDate as string);
                if (endDate) dateFilter.date.lte = new Date(endDate as string);
            }

            // Aggregate data
            const aggregations = await prisma.financialRecord.groupBy({
                by: ['type'],
                where: dateFilter,
                _sum: {
                    amount: true
                }
            });

            const categoryAggregations = await prisma.financialRecord.groupBy({
                by: ['category', 'type'],
                where: dateFilter,
                _sum: {
                    amount: true
                }
            });

            // Format amounts
            let totalIncome = 0;
            let totalExpences = 0;

            aggregations.forEach(agg => {
                if (agg.type === "INCOME") totalIncome = agg._sum.amount || 0;
                if (agg.type === "EXPENSE") totalExpences = agg._sum.amount || 0;
            });

            const netBalance = totalIncome - totalExpences;

            const categoryWiseTotals = categoryAggregations.map(c => ({
                category: c.category,
                type: c.type,
                totalAmount: c._sum.amount || 0
            }));

            // Get recent activity (last 5 records)
            const recentActivity = await prisma.financialRecord.findMany({
                where: dateFilter,
                orderBy: { date: 'desc' },
                take: 5
            });

            return res.status(200).json({
                totalIncome,
                totalExpenses: totalExpences,
                netBalance,
                categoryWiseTotals,
                recentActivity
            });
        } catch (error) {
            console.error("Error fetching dashboard summary:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
);

export default router;
