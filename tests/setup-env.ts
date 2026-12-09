import "dotenv/config";

if (process.env.NODE_ENV === "production") {
  throw new Error("Integration tests cannot run with NODE_ENV=production");
}

if (!process.env.TEST_DATABASE_URL) {
  throw new Error("Set TEST_DATABASE_URL to a dedicated PostgreSQL test database before running integration tests");
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
