# 数据库模型与表结构说明

本文档基于 `infrastructure/db/prisma/schema.prisma` 生成，概述数据库的实体、字段、关系与索引映射，帮助开发与测试对齐数据层语义。

注：实际数据库使用 PostgreSQL，Prisma 模型名通过 `@@map`/`@map` 与物理表/列名映射。

## 概览

- 认证域：用户、会话、第三方账号、验证码/校验值
  - AuthUser ⇄ AuthSession（一对多）
  - AuthUser ⇄ AuthAccount（一对多）
- 订阅域：Subscription（核心）
  - AuthUser ⇄ Subscription（一对多）

## 枚举

### SubscriptionCategory
- work（工作）
- ops（运维）
- finance（金融）
- growth（增长）
- media（媒体）
- ai（AI/ML）
- personal（个人）
- custom（自定义）
- other（其他）

### RenewalType
- monthly（月付）
- quarterly（季付）
- semiannual（半年付）
- annual（年付）
- custom（自定义）

## 表与字段

### AuthUser → 表名：auth_users

主键
- id: String, cuid()

业务字段
- name: String? 可空
- email: String 唯一
- emailVerified: Boolean 默认 false
- image: String? 可空

系统字段
- createdAt: DateTime 默认 now()
- updatedAt: DateTime 自动更新时间

关系
- sessions: AuthSession[]
- accounts: AuthAccount[]
- subscriptions: Subscription[]

索引与约束
- email 唯一索引

---

### AuthSession → 表名：auth_sessions

主键
- id: String, cuid()

业务字段
- expiresAt: DateTime
- token: String 唯一
- ipAddress: String? 可空
- userAgent: String? 可空
- userId: String 外键 → AuthUser.id（级联删除）

系统字段
- createdAt: DateTime 默认 now()
- updatedAt: DateTime 自动更新时间

关系
- user: AuthUser

索引与约束
- token 唯一索引

---

### AuthAccount → 表名：auth_accounts

主键
- id: String, cuid()

业务字段
- accountId: String 第三方账号 ID
- providerId: String 提供方 ID
- userId: String 外键 → AuthUser.id（级联删除）
- accessToken: String? 可空
- refreshToken: String? 可空
- idToken: String? 可空
- accessTokenExpiresAt: DateTime? 可空
- refreshTokenExpiresAt: DateTime? 可空
- scope: String? 可空
- password: String? 可空（本地账号可用）

系统字段
- createdAt: DateTime 默认 now()
- updatedAt: DateTime 自动更新时间

关系
- user: AuthUser

索引与约束
- 复合唯一：providerId + accountId

---

### AuthVerification → 表名：auth_verifications

主键
- id: String, cuid()

业务字段
- identifier: String
- value: String
- expiresAt: DateTime

系统字段
- createdAt: DateTime 默认 now()
- updatedAt: DateTime 自动更新时间

---

### Subscription → 表名：subscriptions

主键
- id: String, uuid()

业务字段
- userId: String 列名 user_id 外键 → AuthUser.id（级联删除）
- name: String 订阅名称
- category: SubscriptionCategory 分类
- icon: String? 图标标识
- amount: Float 金额
- currency: String(3) 默认 CNY
- renewalType: RenewalType 列名 renewal_type 续费类型
- nextRenewalAt: DateTime? 列名 next_renewal_at 下次续费日期
- essential: Boolean 默认 false 是否必需
- autoRenewal: Boolean 默认 false 列名 auto_renewal 是否自动续费
- isPaid: Boolean 默认 false 列名 is_paid 当前周期是否已续费
- status: String 默认 active 状态
- reminderLeadTimeDays: Int? 列名 reminder_lead_time_days 提前提醒天数

系统字段
- createdAt: DateTime 默认 now() 列名 created_at
- updatedAt: DateTime 自动更新时间 列名 updated_at

关系
- user: AuthUser

索引与约束
- 唯一：userId + name（同一用户下名称唯一）
- 普通索引：userId
- 普通索引：nextRenewalAt

## 命名映射约定

- 表名通过 `@@map` 映射到 snake_case：如 `AuthUser` → `auth_users`
- 个别列通过 `@map` 映射到 snake_case：如 `userId` → `user_id`

## 变更注意事项

- 修改 Prisma 模型后需重新生成客户端并执行迁移：
  - 生成客户端：`pnpm db:generate`
  - 本地迁移：`pnpm db:migrate`
  - 或直接推送 schema（非生产）：`pnpm db:push`
- 变更字段的语义需同步更新本文件，以及前后端使用到的类型与校验（Zod/OpenAPI）。
