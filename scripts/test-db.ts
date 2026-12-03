
import { db } from '../prisma/db';

async function main() {
  try {
    const result = await db.runtime();;

    console.log('MongoDB connection successful!');
    console.log(result);
  } catch (error) {
    console.error('MongoDB connection failed:', error);
  }
}

main();
