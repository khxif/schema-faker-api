import mongoose from 'mongoose';

export async function validateMongoUri(uri: string): Promise<boolean> {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 3000 });
    await mongoose.connection.close();

    return true;
  } catch (error) {
    return false;
  }
}
