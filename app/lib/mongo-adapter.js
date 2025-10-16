import { MongoDBAdapter } from "@auth/mongodb-adapter";
import { MongoClient } from "mongodb";

// Create MongoDB client promise for NextAuth adapter
const client = new MongoClient(
  process.env.MONGODB_URI || 
  process.env.MONGODB_URL || 
  process.env.MONGO_URI || 
  process.env.DATABASE_URL
);

const clientPromise = client.connect();

export default clientPromise;
