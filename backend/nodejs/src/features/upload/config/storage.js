import { v2 as cloudinary } from 'cloudinary';

let _configured = false;

function ensureConfigured() {
  if (_configured) return;
  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    throw new Error('CLOUDINARY_CLOUD_NAME chưa được cấu hình trong .env');
  }
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  _configured = true;
}

/**
 * Upload buffer to Cloudinary.
 * @param {Buffer} buffer
        * @param {object} opts - folder, publicId, transformation, resourceType
 * @returns {Promise<{ url: string, thumbnail_url: string, public_id: string }>}
 */
export async function uploadBuffer(buffer, { folder = 'boilerplate/uploads', publicId, transformation = [], resourceType = 'image' } = {}) {
  ensureConfigured();

  const defaultTransformation = transformation.length > 0 ? transformation : [
    { quality: 'auto:best', fetch_format: 'auto' }
  ];

  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: publicId,
        resource_type: resourceType,
        transformation: defaultTransformation,
        overwrite: true,
      },
      (err, res) => (err ? reject(err) : resolve(res))
    );
    stream.end(buffer);
  });

  return {
    url: result.secure_url,
    thumbnail_url: cloudinary.url(result.public_id, {
      width: 400,
      height: 300,
      crop: 'fill',
      fetch_format: 'auto',
      quality: 'auto:best',
    }),
    public_id: result.public_id,
  };
}

/**
 * Delete asset on Cloudinary by public_id.
 */
export async function deleteAsset(publicId, resourceType = 'image') {
  ensureConfigured();
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
}

/**
 * Extract public_id from Cloudinary URL.
 */
export function publicIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const m = url.match(/\/image\/upload\/v\d+\/(.+?)(?:\.\w+)?$/);
  return m ? m[1] : null;
}

/**
 * Delete multiple images on Cloudinary from URL array.
 */
export async function deleteImageUrls(urls, resourceType = 'image') {
  const seen = new Set();
  for (const u of urls || []) {
    const publicId = publicIdFromUrl(u);
    if (!publicId || seen.has(publicId)) continue;
    seen.add(publicId);
    try {
      await deleteAsset(publicId, resourceType);
    } catch (err) {
      console.error(`[storage] delete ${publicId} failed:`, err.message);
    }
  }
}

export { cloudinary };
