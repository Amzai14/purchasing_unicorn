import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { MongoClient } from "mongodb";

// Create MongoDB client promise for NextAuth adapter
const connectionString = process.env.MONGODB_URI || 
  process.env.MONGODB_URL || 
  process.env.MONGO_URI || 
  process.env.DATABASE_URL ||
  'mongodb://localhost:27017/achatnews-dev';

const client = new MongoClient(connectionString);

const clientPromise = client.connect();

export default clientPromise;
