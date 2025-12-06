import { AwsClient } from "aws4fetch";
import { logger } from "../logger";

/**
 * Cloudflare R2 Storage Service
 *
 * Uses aws4fetch for S3-compatible API requests.
 * Lightweight and works in edge/Bun runtimes.
 *
 * @see https://developers.cloudflare.com/r2/
 * @see https://github.com/mhart/aws4fetch
 */

interface R2Config {
	readonly accountId: string;
	readonly accessKeyId: string;
	readonly secretAccessKey: string;
	readonly bucketName: string;
	readonly publicUrl: string;
}

interface UploadResult {
	readonly success: boolean;
	readonly url?: string;
	readonly key?: string;
	readonly error?: string;
}

interface UploadOptions {
	readonly contentType?: string;
	readonly folder?: string;
}

/**
 * Get R2 configuration from environment variables.
 * Returns null if R2 is not configured.
 */
function getR2Config(): R2Config | null {
	const accountId = process.env.R2_ACCOUNT_ID;
	const accessKeyId = process.env.R2_ACCESS_KEY_ID;
	const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
	const bucketName = process.env.R2_BUCKET_NAME;
	const publicUrl = process.env.R2_PUBLIC_URL;

	if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
		return null;
	}

	return {
		accountId,
		accessKeyId,
		secretAccessKey,
		bucketName,
		publicUrl,
	};
}

/**
 * Check if R2 storage is configured and available.
 */
export function isR2Configured(): boolean {
	return getR2Config() !== null;
}

/**
 * Create an AWS client for R2.
 */
function createR2Client(config: R2Config): AwsClient {
	return new AwsClient({
		accessKeyId: config.accessKeyId,
		secretAccessKey: config.secretAccessKey,
		service: "s3",
		region: "auto",
	});
}

/**
 * Generate a unique filename with timestamp and random suffix.
 */
function generateUniqueFilename(originalName: string, folder?: string): string {
	const timestamp = Date.now();
	const randomSuffix = Math.random().toString(36).substring(2, 8);
	const extension = originalName.split(".").pop() || "jpg";
	const filename = `${timestamp}-${randomSuffix}.${extension}`;

	return folder ? `${folder}/${filename}` : filename;
}

/**
 * Get content type from URL or default to image/jpeg.
 */
function getContentTypeFromUrl(url: string): string {
	const extension = url.split(".").pop()?.split("?")[0]?.toLowerCase();

	const mimeTypes: Record<string, string> = {
		jpg: "image/jpeg",
		jpeg: "image/jpeg",
		png: "image/png",
		gif: "image/gif",
		webp: "image/webp",
		svg: "image/svg+xml",
	};

	return mimeTypes[extension || ""] || "image/jpeg";
}

/**
 * Upload a file buffer to R2.
 */
export async function uploadToR2(
	buffer: Buffer | Uint8Array,
	filename: string,
	options: UploadOptions = {}
): Promise<UploadResult> {
	const config = getR2Config();

	if (!config) {
		logger.warn("R2 storage not configured, skipping upload");
		return { success: false, error: "R2 storage not configured" };
	}

	const client = createR2Client(config);
	const key = generateUniqueFilename(filename, options.folder);
	const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucketName}/${key}`;

	logger.debug({ endpoint, bucket: config.bucketName, key }, "Attempting R2 upload");

	try {
		const contentType = options.contentType || "application/octet-stream";
		// Convert to ArrayBuffer for fetch compatibility
		const arrayBuffer: ArrayBuffer =
			buffer instanceof ArrayBuffer
				? buffer
				: (buffer.buffer.slice(
						buffer.byteOffset,
						buffer.byteOffset + buffer.byteLength
					) as ArrayBuffer);
		const blob = new Blob([arrayBuffer], { type: contentType });

		const response = await client.fetch(endpoint, {
			method: "PUT",
			body: blob,
			headers: {
				"Content-Type": contentType,
				"Content-Length": buffer.length.toString(),
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			logger.error({ status: response.status, error: errorText }, "R2 upload failed");
			return { success: false, error: `Upload failed: ${response.status}` };
		}

		const publicUrl = `${config.publicUrl}/${key}`;
		logger.info({ key, url: publicUrl }, "File uploaded to R2");

		return { success: true, url: publicUrl, key };
	} catch (error) {
		const message = error instanceof Error ? error.message : "Unknown error";
		logger.error({ error: message, endpoint }, "R2 upload error");
		return { success: false, error: message };
	}
}

/**
 * Upload an image from a URL to R2.
 * Useful for storing OAuth profile images.
 */
export async function uploadImageFromUrl(
	sourceUrl: string,
	options: UploadOptions = {}
): Promise<UploadResult> {
	const config = getR2Config();

	if (!config) {
		logger.warn("R2 storage not configured, returning original URL");
		return { success: false, error: "R2 storage not configured" };
	}

	try {
		// Fetch the image from the source URL
		const response = await fetch(sourceUrl);

		if (!response.ok) {
			logger.error({ status: response.status, url: sourceUrl }, "Failed to fetch image from URL");
			return { success: false, error: `Failed to fetch image: ${response.status}` };
		}

		const contentType = response.headers.get("content-type") || getContentTypeFromUrl(sourceUrl);
		const buffer = Buffer.from(await response.arrayBuffer());

		// Determine file extension from content type
		const extension = contentType.split("/")[1]?.split(";")[0] || "jpg";
		const filename = `avatar.${extension}`;

		return uploadToR2(buffer, filename, {
			...options,
			contentType,
			folder: options.folder || "avatars",
		});
	} catch (error) {
		const message = error instanceof Error ? error.message : "Unknown error";
		logger.error({ error: message, url: sourceUrl }, "Failed to upload image from URL");
		return { success: false, error: message };
	}
}

/**
 * Delete a file from R2 by key.
 */
export async function deleteFromR2(key: string): Promise<boolean> {
	const config = getR2Config();

	if (!config) {
		logger.warn("R2 storage not configured, skipping delete");
		return false;
	}

	const client = createR2Client(config);
	const endpoint = `https://${config.accountId}.r2.cloudflarestorage.com/${config.bucketName}/${key}`;

	try {
		const response = await client.fetch(endpoint, {
			method: "DELETE",
		});

		if (!response.ok && response.status !== 404) {
			logger.error({ status: response.status, key }, "R2 delete failed");
			return false;
		}

		logger.info({ key }, "File deleted from R2");
		return true;
	} catch (error) {
		const message = error instanceof Error ? error.message : "Unknown error";
		logger.error({ error: message, key }, "R2 delete error");
		return false;
	}
}

/**
 * Extract the R2 key from a public URL.
 */
export function getKeyFromUrl(url: string): string | null {
	const config = getR2Config();

	if (!config || !url.startsWith(config.publicUrl)) {
		return null;
	}

	return url.replace(`${config.publicUrl}/`, "");
}
