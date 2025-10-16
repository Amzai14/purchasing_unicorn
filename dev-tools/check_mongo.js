
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import dbConnect from '../lib/mongodb.js';

async function checkMongoConnection() {
  try {
    const mongoUri = process.env.MONGODB_URI || process.env.MONGODB_URL || process.env.MONGO_URI || process.env.DATABASE_URL;
    console.log('MongoDB URI from process.env:', mongoUri ? '[DEFINED]' : '[UNDEFINED]');
    console.log('Available env vars:', {
      MONGODB_URI: process.env.MONGODB_URI ? '[DEFINED]' : '[UNDEFINED]',
      MONGODB_URL: process.env.MONGODB_URL ? '[DEFINED]' : '[UNDEFINED]',
      MONGO_URI: process.env.MONGO_URI ? '[DEFINED]' : '[UNDEFINED]',
      DATABASE_URL: process.env.DATABASE_URL ? '[DEFINED]' : '[UNDEFINED]'
    });
    if (!mongoUri) {
      throw new Error('No MongoDB connection string found in environment variables (MONGODB_URI, MONGODB_URL, MONGO_URI, or DATABASE_URL).');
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
