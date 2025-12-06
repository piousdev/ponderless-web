import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
	MarkAllReadResponse,
	MarkReadResponse,
	NotificationsResponse,
	UnreadCountResponse,
} from "@/lib/api";
import { apiClient } from "@/lib/api";

/**
 * Query keys for notifications
 */
export const notificationsQueryKey = {
	all: ["notifications"] as const,
	list: (page?: number) => ["notifications", "list", { page }] as const,
	unreadCount: ["notifications", "unread-count"] as const,
} as const;

/**
 * Options for useNotifications hook
 */
export interface UseNotificationsOptions {
	readonly page?: number;
	readonly limit?: number;
	readonly unreadOnly?: boolean;
	readonly initialData?: NotificationsResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch notifications list
 *
 * @example
 * ```tsx
 * const { data, isLoading } = useNotifications({ limit: 10 });
 *
 * if (data) {
 *   return <NotificationList notifications={data.notifications} />;
 * }
 * ```
 */
export function useNotifications(options?: UseNotificationsOptions) {
	const { page = 1, limit = 20, unreadOnly, initialData, enabled } = options ?? {};

	return useQuery({
		queryKey: notificationsQueryKey.list(page),
		queryFn: () =>
			apiClient.get<NotificationsResponse>("/notifications", {
				params: { page, limit, unreadOnly },
			}),
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 5 * 60 * 1000, // 5 minutes
		initialData,
		enabled: enabled ?? true,
	});
}

/**
 * Options for useUnreadCount hook
 */
export interface UseUnreadCountOptions {
	readonly initialData?: UnreadCountResponse;
	readonly enabled?: boolean;
}

/**
 * Hook to fetch unread notification count
 *
 * @example
 * ```tsx
 * const { data } = useUnreadCount();
 *
 * return <NotificationBadge count={data?.count ?? 0} />;
 * ```
 */
export function useUnreadCount(options?: UseUnreadCountOptions) {
	return useQuery({
		queryKey: notificationsQueryKey.unreadCount,
		queryFn: () => apiClient.get<UnreadCountResponse>("/notifications/unread/count"),
		staleTime: 30 * 1000, // 30 seconds
		gcTime: 2 * 60 * 1000, // 2 minutes
		refetchInterval: 60 * 1000, // Poll every minute
		initialData: options?.initialData,
		enabled: options?.enabled ?? true,
	});
}

/**
 * Hook to mark a notification as read
 *
 * @example
 * ```tsx
 * const markRead = useMarkNotificationRead();
 *
 * const handleClick = (id: string) => {
 *   markRead.mutate(id);
 * };
 * ```
 */
export function useMarkNotificationRead() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: (notificationId: string) =>
			apiClient.post<MarkReadResponse>(`/notifications/${notificationId}/read`),
		onSuccess: () => {
			// Invalidate both the list and unread count
			queryClient.invalidateQueries({ queryKey: notificationsQueryKey.all });
		},
	});
}

/**
 * Hook to mark all notifications as read
 *
 * @example
 * ```tsx
 * const markAllRead = useMarkAllNotificationsRead();
 *
 * return (
 *   <Button onClick={() => markAllRead.mutate()}>
 *     Mark all as read
 *   </Button>
 * );
 * ```
 */
export function useMarkAllNotificationsRead() {
	const queryClient = useQueryClient();

	return useMutation({
		mutationFn: () => apiClient.post<MarkAllReadResponse>("/notifications/read-all"),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: notificationsQueryKey.all });
		},
	});
}
