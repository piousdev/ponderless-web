/**
 * AI Templates Service
 *
 * API calls for AI templates management
 */

import { api, apiClient } from "@/lib/api";
import type {
	AITemplateDeleteConfirmationResponse,
	AITemplateDeleteResponse,
	AITemplateDetailResponse,
	AITemplateFilters,
	AITemplateMutationResponse,
	AITemplatesListResponse,
	CreateAITemplateData,
	PaginationParams,
	UpdateAITemplateData,
} from "../ai-templates.types";

const BASE_PATH = "/admin/ai-templates";

/**
 * Fetch list of AI templates with optional filters and pagination
 */
export async function fetchAITemplates(
	filters: AITemplateFilters = {},
	pagination: PaginationParams = {}
): Promise<AITemplatesListResponse> {
	const params: Record<string, string | number | boolean | undefined> = {
		page: pagination.page ?? 1,
		limit: pagination.limit ?? 50,
	};

	if (filters.exerciseType) {
		params.exerciseType = filters.exerciseType;
	}

	if (filters.includeInactive !== undefined) {
		params.includeInactive = filters.includeInactive;
	}

	return apiClient.get<AITemplatesListResponse>(BASE_PATH, { params });
}

/**
 * Fetch a single AI template by ID
 */
export async function fetchAITemplateById(templateId: string): Promise<AITemplateDetailResponse> {
	return apiClient.get<AITemplateDetailResponse>(`${BASE_PATH}/${templateId}`);
}

/**
 * Create a new AI template
 */
export async function createAITemplate(
	data: CreateAITemplateData
): Promise<AITemplateMutationResponse> {
	return apiClient.post<AITemplateMutationResponse>(BASE_PATH, data);
}

/**
 * Update an existing AI template
 */
export async function updateAITemplate(
	templateId: string,
	data: UpdateAITemplateData
): Promise<AITemplateMutationResponse> {
	return apiClient.patch<AITemplateMutationResponse>(`${BASE_PATH}/${templateId}`, data);
}

/**
 * Delete an AI template (step 1 - get confirmation token)
 */
export async function requestDeleteConfirmation(
	templateId: string
): Promise<AITemplateDeleteConfirmationResponse> {
	return apiClient.delete<AITemplateDeleteConfirmationResponse>(`${BASE_PATH}/${templateId}`);
}

/**
 * Delete an AI template (step 2 - confirm with token)
 */
export async function confirmDeleteAITemplate(
	templateId: string,
	confirmationToken: string
): Promise<AITemplateDeleteResponse> {
	return api<AITemplateDeleteResponse>(`${BASE_PATH}/${templateId}`, {
		method: "DELETE",
		body: { confirmationToken },
	});
}
