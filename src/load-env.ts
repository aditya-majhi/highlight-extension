import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env file
const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });

// Validate that required environment variables are set
function validateEnvironment() {
  const requiredVars = ['GENAI_API_KEY'];
  const missingVars = requiredVars.filter(varName => !process.env[varName]);

  if (missingVars.length > 0) {
    console.error('❌ Missing required environment variables:', missingVars.join(', '));
    throw new Error(`Missing environment variables: ${missingVars.join(', ')}`);
  }
}

// Export validation function to be used in config
export { validateEnvironment };