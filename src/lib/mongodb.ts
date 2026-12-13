import { MongoClient, type Db } from "mongodb";

type MongoConnection = {
  client: MongoClient;
  db: Db;
};

declare global {
  // Reuse the client across hot reloads and serverless invocations.
  var __mailsyMongo: MongoConnection | undefined;
}

export function isMongoConfigured() {
  return Boolean(process.env.MONGODB_URI);
}

export function getMongo(): MongoConnection {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add your MongoDB Atlas connection string to .env.local (or the Vercel project).",
    );
  }

  if (!globalThis.__mailsyMongo) {
    const client = new MongoClient(uri, {
      appName: "mailsy",
      maxPoolSize: 10,
    });
    globalThis.__mailsyMongo = {
      client,
      db: client.db(process.env.MONGODB_DB || undefined),
    };
  }

  return globalThis.__mailsyMongo;
}
