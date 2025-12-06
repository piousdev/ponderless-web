/**
 * Admin Dashboard API Service
 *
 * API calls for fetching dashboard data.
 */

import { apiClient } from "@/lib/api";
import type { DashboardActivity, DashboardAlerts, DashboardStats } from "../dashboard.types";

/**
 * Fetch dashboard stats from the API
 */
export async function fetchDashboardStats(): Promise<DashboardStats> {
	return apiClient.get<DashboardStats>("/admin/dashboard/stats");
}

/**
 * Fetch recent activity from the API
 */
export async function fetchDashboardActivity(page = 1, limit = 20): Promise<DashboardActivity> {
	return apiClient.get<DashboardActivity>("/admin/dashboard/activity", {
		params: { page, limit },
	});
}

/**
 * Fetch system alerts from the API
 */
export async function fetchDashboardAlerts(): Promise<DashboardAlerts> {
	return apiClient.get<DashboardAlerts>("/admin/dashboard/alerts");
}
