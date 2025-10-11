import mongoose from 'mongoose';

// remove underscores, hyphens, and spaces userName -> username
export function normalizeKey(key: string) {
  return key.toLowerCase().replace(/[_\-\s]/g, '');
}

export async function validateMongoUri(uri: string): Promise<boolean> {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    await mongoose.connection.close();

    return true;
  } catch (error) {
    return false;
  }
}
