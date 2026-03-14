import bcrypt from "bcryptjs";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { bearer } from "better-auth/plugins";

import { prisma } from "./prisma";

const authBaseURL = (process.env.BETTER_AUTH_URL || process.env.WEB_URL || "http://localhost:3200").trim();
const authSecret =
  process.env.BETTER_AUTH_SECRET?.trim() ||
  process.env.AUTH_SECRET?.trim() ||
  (process.env.NODE_ENV !== "production" ? "billow-local-dev-secret-change-me-2026" : undefined);

if (!authSecret) {
  throw new Error("BETTER_AUTH_SECRET is required in production");
}

export const auth = betterAuth({
  baseURL: authBaseURL,
  secret: authSecret,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  trustedOrigins: ["billow://", "exp://", "http://localhost:3200", "http://localhost:4000"],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    // 明确指定使用 bcrypt 进行密码哈希和验证
    password: {
      hash: async (password: string) => {
        return await bcrypt.hash(password, 10);
      },
      verify: async ({ password, hash }: { password: string; hash: string }) => {
        return await bcrypt.compare(password, hash);
      },
    },
  },
  user: {
    modelName: "authUser",
  },
  session: {
    modelName: "authSession",
  },
  account: {
    modelName: "authAccount",
    accountLinking: {
      enabled: false,
    },
  },
  verification: {
    modelName: "authVerification",
  },
  plugins: [nextCookies(), bearer()],
});
