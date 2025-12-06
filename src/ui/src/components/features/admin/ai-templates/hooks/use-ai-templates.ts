/**
 * AI Templates Hooks
 *
 * React Query hooks for AI templates management
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	AITemplateDetailResponse,
	AITemplateFilters,
	AITemplatesListResponse,
	CreateAITemplateData,
	PaginationParams,
	UpdateAITemplateData,
} from "../ai-templates.types";
import {
	confirmDeleteAITemplate,
	createAITemplate,
	fetchAITemplateById,
	fetchAITemplates,
	requestDeleteConfirmation,
	updateAITemplate,
} from "../services";

// ============================================================================
// Query Keys
// ============================================================================

export const aiTemplateQueryKeys = {
	all: ["admin", "ai-templates"] as const,
	list: (filters: AITemplateFilters, page: number) =>
		["admin", "ai-templates", "list", filters, page] as const,
	detail: (id: string) => ["admin", "ai-templates", "detail", id] as const,
} as const;

// ============================================================================
// Query Hooks
// ============================================================================

/**
 * Hook to fetch list of AI templates
 */
export function useAITemplates(
	filters: AITemplateFilters = {},
	pagination: PaginationParams = {},
	options?: { enabled?: boolean }
) {
	return useQuery<AITemplatesListResponse>({
		queryKey: aiTemplateQueryKeys.list(filters, pagination.page ?? 1),
		queryFn: () => fetchAITemplates(filters, pagination),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to fetch a single AI template by ID
 */
export function useAITemplate(templateId: string, options?: { enabled?: boolean }) {
	return useQuery<AITemplateDetailResponse>({
		queryKey: aiTemplateQueryKeys.detail(templateId),
		queryFn: () => fetchAITemplateById(templateId),
		staleTime: 30 * 1000,
		gcTime: 5 * 60 * 1000,
		enabled: (options?.enabled ?? true) && !!templateId,
	});
}

// ============================================================================
// Mutation Hooks
// ============================================================================

/**
 * Hook to create a new AI template
 */
export function useCreateAITemplate() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (data: CreateAITemplateData) => createAITemplate(data),
		onSuccess: () => {
			// Invalidate list queries to refresh the data
			queryClient.invalidateQueries({ queryKey: aiTemplateQueryKeys.all });
		},
	});
}

/**
 * Hook to update an existing AI template
 */
export function useUpdateAITemplate() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({ templateId, data }: { templateId: string; data: UpdateAITemplateData }) =>
			updateAITemplate(templateId, data),
		onSuccess: (_response, { templateId }) => {
			// Invalidate both detail and list queries
			queryClient.invalidateQueries({ queryKey: aiTemplateQueryKeys.detail(templateId) });
			queryClient.invalidateQueries({ queryKey: aiTemplateQueryKeys.all });
		},
	});
}

/**
 * Hook to request delete confirmation (step 1)
 */
export function useRequestDeleteConfirmation() {
	return useMutation({
		mutationFn: (templateId: string) => requestDeleteConfirmation(templateId),
	});
}

/**
 * Hook to confirm and execute delete (step 2)
 */
export function useDeleteAITemplate() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: ({
			templateId,
			confirmationToken,
		}: {
			templateId: string;
			confirmationToken: string;
		}) => confirmDeleteAITemplate(templateId, confirmationToken),
		onSuccess: () => {
			// Invalidate all template queries
			queryClient.invalidateQueries({ queryKey: aiTemplateQueryKeys.all });
		},
	});
}
