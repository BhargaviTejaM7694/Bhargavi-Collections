import sharp from "sharp";

const MAX_DIMENSION = 1080;

export async function compressImage(
  buffer: Buffer,
  contentType: string
): Promise<{ buffer: Buffer; contentType: string }> {
  let pipeline = sharp(buffer).rotate(); // auto-rotate based on EXIF

  const metadata = await sharp(buffer).metadata();
  const width = metadata.width || 0;
  const height = metadata.height || 0;

  if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
    pipeline = pipeline.resize(MAX_DIMENSION, MAX_DIMENSION, {
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  if (contentType === "image/png") {
    return {
      buffer: await pipeline.png({ quality: 80 }).toBuffer(),
      contentType: "image/png",
    };
  }

  if (contentType === "image/webp") {
    return {
      buffer: await pipeline.webp({ quality: 80 }).toBuffer(),
      contentType: "image/webp",
    };
  }

  // Default to JPEG for everything else
  return {
    buffer: await pipeline.jpeg({ quality: 80 }).toBuffer(),
    contentType: "image/jpeg",
  };
}
