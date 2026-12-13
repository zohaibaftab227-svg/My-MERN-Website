const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const httpError = require('../utils/httpError');

const privateDir = path.join(__dirname, '..', 'private-kyc');
const documentFields = ['cnicFront', 'cnicBack', 'selfie'];
const mimeSignatures = {
  'image/jpeg': (buffer) => buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  'image/png': (buffer) => buffer.length > 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/webp': (buffer) => buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP',
};

const encryptionKey = () => {
  const value = process.env.KYC_ENCRYPTION_KEY || '';
  if (!/^[a-f0-9]{64}$/i.test(value)) throw httpError(503, 'KYC encryption is not configured on the server');
  return Buffer.from(value, 'hex');
};

const validateImage = (file) => {
  if (!file || !mimeSignatures[file.mimetype]?.(file.buffer)) {
    throw httpError(400, 'KYC documents must be valid JPEG, PNG or WebP images');
  }
};

const saveKycDocuments = async (files) => {
  const key = encryptionKey();
  for (const field of documentFields) {
    if (!files[field]?.[0]) throw httpError(400, 'CNIC front, CNIC back and selfie images are required');
    validateImage(files[field][0]);
  }

  await fs.promises.mkdir(privateDir, { recursive: true, mode: 0o700 });
  const saved = {};
  try {
    for (const field of documentFields) {
      const file = files[field][0];
      const iv = crypto.randomBytes(12);
      const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
      const encrypted = Buffer.concat([cipher.update(file.buffer), cipher.final()]);
      const fileId = crypto.randomBytes(24).toString('hex');
      await fs.promises.writeFile(
        path.join(privateDir, `${fileId}.kyc`),
        Buffer.concat([iv, cipher.getAuthTag(), encrypted]),
        { flag: 'wx', mode: 0o600 }
      );
      saved[field] = { fileId, mimeType: file.mimetype };
    }
    return saved;
  } catch (error) {
    await removeKycDocuments(saved);
    throw error;
  }
};

const removeKycDocuments = async (documents = {}) => {
  for (const field of documentFields) {
    const fileId = documents[field]?.fileId;
    if (!/^[a-f0-9]{48}$/.test(fileId || '')) continue;
    try {
      await fs.promises.unlink(path.join(privateDir, `${fileId}.kyc`));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
};

const readKycDocument = async (documents, field) => {
  if (!documentFields.includes(field)) throw httpError(404, 'KYC document not found');
  const document = documents?.[field];
  if (!document || !/^[a-f0-9]{48}$/.test(document.fileId || '') || !mimeSignatures[document.mimeType]) {
    throw httpError(404, 'KYC document not found');
  }
  const key = encryptionKey();
  const payload = await fs.promises.readFile(path.join(privateDir, `${document.fileId}.kyc`));
  if (payload.length < 29) throw httpError(500, 'Stored KYC document is invalid');
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return {
    buffer: Buffer.concat([decipher.update(payload.subarray(28)), decipher.final()]),
    mimeType: document.mimeType,
  };
};

module.exports = { saveKycDocuments, removeKycDocuments, readKycDocument };
