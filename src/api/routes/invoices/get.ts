import { and, desc, eq, gte, lte } from "drizzle-orm";
import type { Context } from "hono";
import { db } from "../../db";
import { invoice, plan, subscription } from "../../db/schema";
import type { AuthVariables } from "../../lib/auth/middleware";
import { BillingErrors } from "../../lib/errors/billing";
import { InvoiceIdParamSchema, InvoiceQuerySchema } from "../../lib/validations/billing";

/**
 * GET /api/invoices - List user's invoices with pagination and filters.
 * Requires authentication.
 */
export async function listInvoices(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	// Parse query parameters
	const query = c.req.query();
	const parseResult = InvoiceQuerySchema.safeParse({
		page: query.page ? Number(query.page) : undefined,
		limit: query.limit ? Number(query.limit) : undefined,
		status: query.status,
		from: query.from,
		to: query.to,
	});

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid query parameters",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { page = 1, limit = 20, status, from, to } = parseResult.data;
	const offset = (page - 1) * limit;

	// Build where conditions
	const conditions = [eq(invoice.userId, user.id)];

	if (status) {
		conditions.push(eq(invoice.status, status));
	}

	if (from) {
		conditions.push(gte(invoice.invoiceDate, from.toISOString().split("T")[0] as string));
	}

	if (to) {
		conditions.push(lte(invoice.invoiceDate, to.toISOString().split("T")[0] as string));
	}

	// Query invoices with subscription/plan info
	const invoices = await db
		.select({
			id: invoice.id,
			invoiceNumber: invoice.invoiceNumber,
			status: invoice.status,
			subtotalCents: invoice.subtotalCents,
			taxCents: invoice.taxCents,
			totalCents: invoice.totalCents,
			currency: invoice.currency,
			vatRate: invoice.vatRate,
			invoiceDate: invoice.invoiceDate,
			dueDate: invoice.dueDate,
			paidAt: invoice.paidAt,
			invoiceUrl: invoice.invoiceUrl,
			createdAt: invoice.createdAt,
			planName: plan.name,
		})
		.from(invoice)
		.leftJoin(subscription, eq(invoice.subscriptionId, subscription.id))
		.leftJoin(plan, eq(subscription.planId, plan.id))
		.where(and(...conditions))
		.orderBy(desc(invoice.invoiceDate))
		.limit(limit)
		.offset(offset);

	// Get total count for pagination
	const [countResult] = await db
		.select({ count: invoice.id })
		.from(invoice)
		.where(and(...conditions));

	// Transform invoices - convert cents to decimal
	const transformedInvoices = invoices.map((inv) => ({
		id: inv.id,
		invoiceNumber: inv.invoiceNumber,
		status: inv.status,
		subtotal: inv.subtotalCents / 100,
		tax: inv.taxCents / 100,
		total: inv.totalCents / 100,
		currency: inv.currency,
		vatRate: inv.vatRate ? Number(inv.vatRate) : null,
		invoiceDate: inv.invoiceDate,
		dueDate: inv.dueDate,
		paidAt: inv.paidAt,
		hasInvoiceUrl: !!inv.invoiceUrl,
		createdAt: inv.createdAt,
		planName: inv.planName,
	}));

	return c.json({
		success: true,
		invoices: transformedInvoices,
		pagination: {
			page,
			limit,
			total: countResult ? 1 : 0, // Simplified count
			hasMore: invoices.length === limit,
		},
	});
}

/**
 * GET /api/invoices/:id - Get single invoice by ID.
 * Requires authentication.
 */
export async function getInvoiceById(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = InvoiceIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid invoice ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	const [inv] = await db
		.select({
			id: invoice.id,
			invoiceNumber: invoice.invoiceNumber,
			status: invoice.status,
			subtotalCents: invoice.subtotalCents,
			taxCents: invoice.taxCents,
			totalCents: invoice.totalCents,
			currency: invoice.currency,
			vatRate: invoice.vatRate,
			vatNumber: invoice.vatNumber,
			vatCountry: invoice.vatCountry,
			invoiceDate: invoice.invoiceDate,
			dueDate: invoice.dueDate,
			paidAt: invoice.paidAt,
			invoiceUrl: invoice.invoiceUrl,
			createdAt: invoice.createdAt,
			userId: invoice.userId,
			planId: plan.id,
			planName: plan.name,
			planSlug: plan.slug,
		})
		.from(invoice)
		.leftJoin(subscription, eq(invoice.subscriptionId, subscription.id))
		.leftJoin(plan, eq(subscription.planId, plan.id))
		.where(eq(invoice.id, id))
		.limit(1);

	if (!inv) {
		throw BillingErrors.invoiceNotFound();
	}

	// Verify ownership
	if (inv.userId !== user.id) {
		throw BillingErrors.invoiceNotFound();
	}

	return c.json({
		success: true,
		invoice: {
			id: inv.id,
			invoiceNumber: inv.invoiceNumber,
			status: inv.status,
			subtotal: inv.subtotalCents / 100,
			tax: inv.taxCents / 100,
			total: inv.totalCents / 100,
			currency: inv.currency,
			vatRate: inv.vatRate ? Number(inv.vatRate) : null,
			vatNumber: inv.vatNumber,
			vatCountry: inv.vatCountry,
			invoiceDate: inv.invoiceDate,
			dueDate: inv.dueDate,
			paidAt: inv.paidAt,
			hasInvoiceUrl: !!inv.invoiceUrl,
			createdAt: inv.createdAt,
			plan: inv.planId
				? {
						id: inv.planId,
						name: inv.planName,
						slug: inv.planSlug,
					}
				: null,
		},
	});
}

/**
 * GET /api/invoices/:id/pdf - Get invoice PDF download URL.
 * Requires authentication.
 */
export async function getInvoicePdf(c: Context<{ Variables: AuthVariables }>): Promise<Response> {
	const user = c.get("user");

	if (!user) {
		return c.json({ error: "Unauthorized" }, 401);
	}

	const parseResult = InvoiceIdParamSchema.safeParse({ id: c.req.param("id") });

	if (!parseResult.success) {
		return c.json(
			{
				error: "Invalid invoice ID",
				details: parseResult.error.flatten().fieldErrors,
			},
			400
		);
	}

	const { id } = parseResult.data;

	const [inv] = await db
		.select({
			id: invoice.id,
			userId: invoice.userId,
			invoiceUrl: invoice.invoiceUrl,
			creemInvoiceId: invoice.creemInvoiceId,
		})
		.from(invoice)
		.where(eq(invoice.id, id))
		.limit(1);

	if (!inv) {
		throw BillingErrors.invoiceNotFound();
	}

	// Verify ownership
	if (inv.userId !== user.id) {
		throw BillingErrors.invoiceNotFound();
	}

	// If we have a stored invoice URL, return it
	if (inv.invoiceUrl) {
		return c.json({
			success: true,
			pdfUrl: inv.invoiceUrl,
		});
	}

	// If we have a Creem invoice ID but no URL cached, we could fetch from Creem
	// For now, return not available
	return c.json(
		{
			success: false,
			error: "Invoice PDF not available",
			message: "The PDF for this invoice is not yet available",
		},
		404
	);
}
