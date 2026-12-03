import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database.ts';
import { env } from '../config/env.ts';
import { initializeSuperAdminFromEnv } from '../services/initService.ts';

async function run(): Promise<void> {
  if (!env.mongodbUri) {
    console.error(
      'Error: MONGODB_URI is required to initialize the Super Admin account.'
    );
    process.exit(1);
  }

  const connected = await connectDatabase();
  if (!connected) {
    console.error('Error: Could not connect to MongoDB.');
    process.exit(1);
  }

  try {
    const result = await initializeSuperAdminFromEnv(process.env);
    console.log(
      `Plans initialized: ${
        result.defaults.plansCreated.length > 0
          ? result.defaults.plansCreated.join(', ')
          : 'none (already present)'
      }`
    );
    console.log(
      `Platform settings initialized: ${result.defaults.settingsCreated ? 'yes' : 'no (already present)'}`
    );

    if (result.superAdmin.created) {
      console.log('Super Admin account created successfully.');
    } else {
      console.log(
        'Super Admin initialization skipped: matching account already exists (no data overwritten).'
      );
    }
  } finally {
    await disconnectDatabase();
  }
}

run().catch((error) => {
  console.error(
    'Super Admin initialization failed:',
    error instanceof Error ? error.message : 'Unknown error'
  );
  process.exit(1);
});
