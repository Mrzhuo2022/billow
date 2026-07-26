import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

// Prisma 7 requires an explicit driver adapter (or datasource override) when
// constructing the client outside `prisma generate`'s default runtime.
const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is required to run the seed script");
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  console.log("🌱 开始播种数据...");

  // 清理现有数据
  console.log("🧹 清理现有数据...");
  await prisma.subscription.deleteMany();
  await prisma.authSession.deleteMany();
  await prisma.authAccount.deleteMany();
  await prisma.authUser.deleteMany();

  // 创建测试用户
  console.log("👤 创建测试用户...");
  // better-auth 默认使用 bcrypt，所以我们也使用 bcrypt
  const passwordHash = await bcrypt.hash("Test123456!", 10);

  const testUser = await prisma.authUser.create({
    data: {
      email: "test@billow.com",
      name: "测试用户",
      emailVerified: true,
    },
  });

  // better-auth: 对于 email/password 认证，accountId 应该等于 userId
  await prisma.authAccount.create({
    data: {
      userId: testUser.id,
      accountId: testUser.id,  // credential 账号的 accountId 应该等于 userId
      providerId: "credential",  // better-auth 的邮箱密码使用 "credential" 作为 providerId
      password: passwordHash,
    },
  });

  console.log(`✅ 创建用户: ${testUser.email}`);

  // 创建测试订阅数据
  console.log("📦 创建测试订阅...");

  const now = new Date();
  const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const subscriptions = [
    {
      name: "Netflix",
      category: "media" as const,
      icon: "tv",
      amount: 88.0,
      currency: "CNY",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 5),
      essential: true,
      reminderLeadTimeDays: 3,
      createdAt: addDays(now, -180),
    },
    {
      name: "GitHub Pro",
      category: "work" as const,
      icon: "code",
      amount: 4.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 12),
      essential: true,
      reminderLeadTimeDays: 5,
      createdAt: addDays(now, -365),
    },
    {
      name: "Adobe Creative Cloud",
      category: "work" as const,
      icon: "briefcase",
      amount: 148.0,
      currency: "CNY",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 20),
      essential: true,
      reminderLeadTimeDays: 7,
      createdAt: addDays(now, -540),
    },
    {
      name: "阿里云服务器",
      category: "ops" as const,
      icon: "cloud",
      amount: 299.0,
      currency: "CNY",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 8),
      essential: true,
      reminderLeadTimeDays: 5,
      createdAt: addDays(now, -450),
    },
    {
      name: "Notion",
      category: "work" as const,
      icon: "briefcase",
      amount: 8.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 15),
      essential: false,
      reminderLeadTimeDays: 3,
      createdAt: addDays(now, -270),
    },
    {
      name: "Spotify Premium",
      category: "media" as const,
      icon: "music",
      amount: 15.0,
      currency: "CNY",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 18),
      essential: false,
      reminderLeadTimeDays: null,
      createdAt: addDays(now, -420),
    },
    {
      name: "Figma Professional",
      category: "work" as const,
      icon: "briefcase",
      amount: 12.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 25),
      essential: true,
      reminderLeadTimeDays: 5,
      createdAt: addDays(now, -200),
    },
    {
      name: "iCloud 200GB",
      category: "personal" as const,
      icon: "cloud",
      amount: 21.0,
      currency: "CNY",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 3),
      essential: false,
      reminderLeadTimeDays: 3,
      createdAt: addDays(now, -600),
    },
    {
      name: "ChatGPT Plus",
      category: "ai" as const,
      icon: "sparkles",
      amount: 20.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 10),
      essential: true,
      reminderLeadTimeDays: 5,
      createdAt: addDays(now, -90),
    },
    {
      name: "域名 billow.com",
      category: "ops" as const,
      icon: "globe",
      amount: 120.0,
      currency: "CNY",
      renewalType: "annual" as const,
      nextRenewalAt: addDays(now, 90),
      essential: true,
      reminderLeadTimeDays: 30,
      createdAt: addDays(now, -365),
    },
    {
      name: "Vercel Pro",
      category: "ops" as const,
      icon: "cloud",
      amount: 20.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 22),
      essential: true,
      reminderLeadTimeDays: 5,
      createdAt: addDays(now, -150),
    },
    {
      name: "Google Workspace",
      category: "work" as const,
      icon: "briefcase",
      amount: 12.0,
      currency: "USD",
      renewalType: "monthly" as const,
      nextRenewalAt: addDays(now, 7),
      essential: true,
      reminderLeadTimeDays: 3,
      createdAt: addDays(now, -730),
    },
  ];

  for (const sub of subscriptions) {
    await prisma.subscription.create({
      data: {
        ...sub,
        userId: testUser.id,
      },
    });
    console.log(`  ✓ ${sub.name}`);
  }

  console.log(`\n✅ 完成! 创建了 ${subscriptions.length} 个订阅`);
  console.log("\n📊 测试账号信息:");
  console.log(`   邮箱: test@billow.com`);
  console.log(`   密码: Test123456!`);
}

main()
  .catch((error) => {
    console.error("❌ Seed失败:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
