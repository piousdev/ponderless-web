/**
 * Session information from API
 */
export interface ApiSession {
	readonly id: string;
	readonly ipAddress: string | null;
	readonly userAgent: string | null;
	readonly createdAt: string;
	readonly expiresAt: string;
	readonly isCurrent: boolean;
}

/**
 * Parsed session with device info
 */
export interface Session {
	readonly id: string;
	readonly deviceName: string;
	readonly browser: string;
	readonly os: string;
	readonly location: string;
	readonly ipAddress: string;
	readonly lastActive: Date;
	readonly isCurrent: boolean;
}

/**
 * Sessions API response
 */
export interface SessionsResponse {
	readonly sessions: readonly ApiSession[];
	readonly total: number;
}

/**
 * Sessions list props
 */
export interface SessionsListProps {
	/** Callback when a session is revoked */
	readonly onSessionRevoked?: (sessionId: string) => void;
	/** Callback when all other sessions are revoked */
	readonly onAllSessionsRevoked?: () => void;
}

/**
 * Session item props
 */
export interface SessionItemProps {
	/** Session data */
	readonly session: Session;
	/** Whether revoke action is loading */
	readonly isRevoking: boolean;
	/** Callback to revoke this session */
	readonly onRevoke: () => void;
}
