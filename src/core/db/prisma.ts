import { PrismaClient } from "@prisma/client";
import {
  createTenantGuardedPrismaClient,
  type TenantGuardedPrismaClient,
} from "./tenant-guard-extension";

const globalForPrisma = globalThis as unknown as {
  prisma: TenantGuardedPrismaClient | undefined;
};

export const prisma: TenantGuardedPrismaClient =
  globalForPrisma.prisma ??
  createTenantGuardedPrismaClient(
    new PrismaClient({
      log:
        process.env.NODE_ENV === "development"
          ? ["warn", "error"]
          : ["error"],
    }),
  );

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export type DbTransactionClient = Parameters<
  Parameters<TenantGuardedPrismaClient["$transaction"]>[0]
>[0];
