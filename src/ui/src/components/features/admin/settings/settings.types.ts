/**
 * Settings Types
 *
 * Type definitions for the Settings admin feature
 */

import type { User } from "../users";

// ============================================================================
// Core Types
// ============================================================================

export type SettingValueType = "string" | "number" | "boolean" | "json";

export interface Setting {
	readonly id: string;
	readonly key: string;
	readonly value: unknown;
	readonly valueType: SettingValueType;
	readonly description: string | null;
	readonly category: string;
	readonly isPublic: boolean;
	readonly createdAt: string;
	readonly updatedAt: string;
}

// ============================================================================
// API Response Types
// ============================================================================

export interface SettingsListResponse {
	readonly success: boolean;
	readonly data: readonly Setting[];
	readonly grouped: Record<string, readonly Setting[]>;
	readonly categories: readonly string[];
}

export interface SettingDetailResponse {
	readonly success: boolean;
	readonly data: Setting;
}

export interface SettingMutationResponse {
	readonly success: boolean;
	readonly data: Setting;
}

export interface BatchSettingsResponse {
	readonly success: boolean;
	readonly data: {
		readonly results: readonly { key: string; success: boolean; error?: string }[];
		readonly summary: {
			readonly total: number;
			readonly success: number;
			readonly failed: number;
		};
	};
}

// ============================================================================
// Mutation Types
// ============================================================================

export interface CreateSettingData {
	readonly key: string;
	readonly value: unknown;
	readonly valueType: SettingValueType;
	readonly description?: string;
	readonly category?: string;
	readonly isPublic?: boolean;
}

export interface UpdateSettingData {
	readonly value?: unknown;
	readonly description?: string;
}

export interface BatchSettingUpdate {
	readonly key: string;
	readonly value: unknown;
}

// ============================================================================
// Component Props Types
// ============================================================================

export interface SettingsContentProps {
	readonly user: User;
}

export interface SettingsListProps {
	readonly onSettingSelect?: (setting: Setting) => void;
}

export interface SettingEditDialogProps {
	readonly setting: Setting | null;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}

export interface SettingCreateDialogProps {
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly onSuccess?: () => void;
}
