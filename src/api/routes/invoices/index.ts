import { Hono } from "hono";
import { requireAuth } from "../../lib/auth/middleware";
import { getInvoiceById, getInvoicePdf, listInvoices } from "./get";

const invoicesRoutes = new Hono();

// All invoice endpoints require authentication
invoicesRoutes.use("/*", requireAuth);

// GET /api/invoices - List user's invoices
invoicesRoutes.get("/", listInvoices);

// GET /api/invoices/:id - Get single invoice
invoicesRoutes.get("/:id", getInvoiceById);

// GET /api/invoices/:id/pdf - Get invoice PDF URL
invoicesRoutes.get("/:id/pdf", getInvoicePdf);

export { invoicesRoutes };
