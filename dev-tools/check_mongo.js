
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import dbConnect from './lib/mongodb.js';

async function checkMongoConnection() {
  try {
    console.log('MONGODB_URI from process.env:', process.env.MONGODB_URI ? '[DEFINED]' : '[UNDEFINED]');
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not defined in process.env.');
    }
    console.log('Attempting to connect to MongoDB...');
    await dbConnect();
    console.log('Successfully connected to MongoDB!');
    process.exit(0);
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error.message);
    console.error('Please ensure your MongoDB instance is running and MONGODB_URI in .env.local is correct.');
    process.exit(1);
  }
}

checkMongoConnection();
