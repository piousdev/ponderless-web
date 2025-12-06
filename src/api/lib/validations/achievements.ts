import { z } from "zod";
import { UUIDSchema } from "./auth";
import { ContentPaginationSchema } from "./content";

// ============================================================================
// Achievement Schemas
// ============================================================================

/**
 * Achievement category enum
 */
export const AchievementCategorySchema = z.enum([
	"streak",
	"completion",
	"score",
	"exploration",
	"milestone",
	"special",
]);

export type AchievementCategory = z.infer<typeof AchievementCategorySchema>;

/**
 * GET /achievements - Query parameters
 */
export const ListAchievementsQuerySchema = ContentPaginationSchema.extend({
	category: AchievementCategorySchema.optional(),
	includeSecret: z
		.string()
		.transform((v) => v === "true")
		.optional(),
});

export type ListAchievementsQueryInput = z.infer<typeof ListAchievementsQuerySchema>;

/**
 * GET /achievements/earned - Query parameters
 */
export const ListEarnedAchievementsQuerySchema = ContentPaginationSchema.extend({
	category: AchievementCategorySchema.optional(),
});

export type ListEarnedAchievementsQueryInput = z.infer<typeof ListEarnedAchievementsQuerySchema>;

/**
 * GET /achievements/in-progress - Query parameters
 */
export const ListInProgressAchievementsQuerySchema = ContentPaginationSchema.extend({
	category: AchievementCategorySchema.optional(),
});

export type ListInProgressAchievementsQueryInput = z.infer<
	typeof ListInProgressAchievementsQuerySchema
>;

/**
 * Achievement slug path parameter
 */
export const AchievementSlugParamSchema = z.object({
	slug: z.string().min(1).max(50),
});

export type AchievementSlugParamInput = z.infer<typeof AchievementSlugParamSchema>;

/**
 * Achievement ID path parameter
 */
export const AchievementIdParamSchema = z.object({
	id: UUIDSchema,
});

export type AchievementIdParamInput = z.infer<typeof AchievementIdParamSchema>;
