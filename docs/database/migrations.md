# 数据库迁移与种子指南

本文档说明如何在本地进行 Prisma 客户端生成、Schema 迁移、以及数据种子操作。

## 准备工作

1. 确保安装依赖：
   - Node.js / pnpm
   - PostgreSQL 数据库连接（通过 `DATABASE_URL` 提供）
2. 在 `apps/api` 环境变量或仓库根部设置：
   - `DATABASE_URL=postgres://user:password@host:port/dbname`

仓库根目录提供了便捷脚本（均基于 `infrastructure/db/prisma/schema.prisma`）：

## 常用命令

- 生成 Prisma 客户端（当 schema 变更或首次安装后执行）：

  ```powershell
  pnpm db:generate
  ```

- 创建并应用开发迁移（推荐本地迭代使用）：

  ```powershell
  pnpm db:migrate
  ```

- 直接将当前模型推送到数据库（不生成迁移，谨慎使用，适用于试验环境）：

  ```powershell
  pnpm db:push
  ```

- 执行种子脚本：

  ```powershell
  pnpm db:seed
  ```

种子脚本入口位于 `infrastructure/db/prisma/seed.ts`（由 `apps/api` 的 Prisma 配置引用）。

## 故障排查

- 运行时报错 `DATABASE_URL` 未配置：
  - 确认环境变量已在 `apps/api` 所在进程可见（PowerShell 可使用 `$env:DATABASE_URL = '...'` 临时设置）。
- 迁移失败或 schema 不一致：
  - 尝试 `pnpm db:push` 同步结构后再创建迁移；或清理本地数据库重新初始化。
- Prisma Client 类型未更新：
  - 重新执行 `pnpm db:generate`，并重启 TypeScript Server。
