import sharp from "sharp";
import { logger } from "../logger";

/**
 * Image optimization configuration
 */
export interface ImageOptimizeOptions {
	/** Target width in pixels */
	readonly width?: number;
	/** Target height in pixels */
	readonly height?: number;
	/** WebP quality (1-100, default: 80) */
	readonly quality?: number;
	/** Resize fit mode */
	readonly fit?: "cover" | "contain" | "fill" | "inside" | "outside";
}

/**
 * Result of image optimization
 */
export interface OptimizedImage {
	readonly buffer: Buffer;
	readonly format: "webp";
	readonly width: number;
	readonly height: number;
	readonly size: number;
}

/**
 * Default avatar optimization settings
 */
const AVATAR_DEFAULTS: Required<ImageOptimizeOptions> = {
	width: 400,
	height: 400,
	quality: 80,
	fit: "cover",
} as const;

/**
 * Optimizes an image for avatar use.
 * - Resizes to target dimensions
 * - Converts to WebP format
 * - Compresses with specified quality
 *
 * @param input - Image buffer to optimize
 * @param options - Optimization options
 * @returns Optimized image buffer and metadata
 */
export async function optimizeAvatar(
	input: Buffer,
	options: ImageOptimizeOptions = {}
): Promise<OptimizedImage> {
	const opts = { ...AVATAR_DEFAULTS, ...options };

	const pipeline = sharp(input)
		.resize(opts.width, opts.height, {
			fit: opts.fit,
			position: "entropy", // Smart crop focusing on important parts
			withoutEnlargement: true, // Don't upscale small images
		})
		.webp({
			quality: opts.quality,
			effort: 4, // Balance between speed and compression
		});

	const outputBuffer = await pipeline.toBuffer();
	const metadata = await sharp(outputBuffer).metadata();

	logger.debug(
		{
			originalSize: input.length,
			optimizedSize: outputBuffer.length,
			reduction: `${Math.round((1 - outputBuffer.length / input.length) * 100)}%`,
			dimensions: `${metadata.width}x${metadata.height}`,
		},
		"Image optimized"
	);

	return {
		buffer: outputBuffer,
		format: "webp",
		width: metadata.width ?? opts.width,
		height: metadata.height ?? opts.height,
		size: outputBuffer.length,
	};
}

/**
 * Validates that a buffer contains a valid image
 *
 * @param input - Buffer to validate
 * @returns True if valid image, false otherwise
 */
export async function isValidImage(input: Buffer): Promise<boolean> {
	try {
		const metadata = await sharp(input).metadata();
		return Boolean(metadata.width && metadata.height);
	} catch {
		return false;
	}
}

/**
 * Gets image metadata without processing
 *
 * @param input - Image buffer
 * @returns Image metadata or null if invalid
 */
export async function getImageMetadata(input: Buffer): Promise<{
	readonly width: number;
	readonly height: number;
	readonly format: string;
} | null> {
	try {
		const metadata = await sharp(input).metadata();
		if (!metadata.width || !metadata.height || !metadata.format) {
			return null;
		}
		return {
			width: metadata.width,
			height: metadata.height,
			format: metadata.format,
		};
	} catch {
		return null;
	}
}
