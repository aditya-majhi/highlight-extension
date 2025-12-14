import { validateEnvironment } from './load-env';

// Secure configuration management
export const CONFIG = {
  GENAI_API_KEY: process.env.GENAI_API_KEY || '',
  // Add other configuration parameters as needed
};

// Validate configuration on startup
export function validateConfig() {
  try {
    validateEnvironment();
  } catch (error) {
    console.error('❌ Configuration Validation Failed:', error);
    throw error;
  }
}