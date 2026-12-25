// Saves an image uploaded from the admin panel and returns its URL.
// • With BLOB_READ_WRITE_TOKEN (Vercel Blob) the file goes to Vercel's storage.
// • Otherwise it is written to uploads/ and served by this server at /uploads/…
const path = require('path');
const crypto = require('crypto');
const { existsSync, mkdirSync, writeFileSync } = require('fs');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif', 'image/avif': '.avif' };

async function saveUpload(file) {
  if (!file) return null;
  const ext = EXT[file.mimetype];
  if (!ext) { const e = new Error('Please upload a JPG, PNG, WebP, GIF or AVIF image.'); e.status = 400; throw e; }
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = require('@vercel/blob');
    const blob = await put(`products/${name}`, file.buffer, { access: 'public', contentType: file.mimetype });
    return blob.url;
  }
  if (process.env.VERCEL) {
    const e = new Error('Image uploads need Vercel Blob storage. Connect a Blob store to this project in Vercel, then redeploy.');
    e.status = 503; throw e;
  }
  if (!existsSync(UPLOAD_DIR)) mkdirSync(UPLOAD_DIR);
  writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`; // relative: the site adds the backend's address
}

module.exports = { saveUpload, UPLOAD_DIR };
