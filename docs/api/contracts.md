# API 契约与生成说明

Billow 使用集中式的契约包来维护 API 规范与共享类型：`packages/contracts`。

## 目录结构

- `packages/contracts/generated/openapi.yaml`：生成或同步后的 OpenAPI 契约文件
- `packages/contracts/src/schemas.ts`：以 Zod/ts 为主的共享模式定义
- `packages/contracts/scripts/generate-openapi.ts`：契约生成/更新脚本

## 常用命令

- 在根目录执行契约生成：

  ```powershell
  pnpm contracts:generate
  ```

- 构建契约包：

  ```powershell
  pnpm contracts:build
  ```

## 与客户端/服务端的关系

- 前端（`apps/web`）与 SDK（`packages/client`）可消费 `@billow/contracts` 暴露的类型/Schema。
- 后端（`apps/api`）在实现 API 时需与 OpenAPI 契约保持一致，测试中有契约校验。

## 变更流程建议

1. 在 `packages/contracts` 中更新 schema 或 OpenAPI 源。
2. 运行 `pnpm contracts:generate` 同步产物。
3. 确保 `apps/api` 与前端/客户端消费方同步类型与接口实现。
4. 跑通测试（包含契约测试与集成测试）。
