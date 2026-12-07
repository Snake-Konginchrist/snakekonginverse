# 贡献指南

欢迎通过 Issue 描述问题或建议，通过 Pull Request 提交改进。本项目同时用于作者的个人主页，通用功能改进应尽量与个人品牌内容解耦。

## 开始开发

按 [README](README.zh-CN.md) 配置专用开发数据库和 R2，然后阅读 [开发指南](DEVELOPMENT.md) 与 [架构说明](docs/ARCHITECTURE.md)。

提交问题时，请提供复现步骤、预期行为、实际行为和运行版本。配置示例中移除密码、密钥、管理员 token 和个人数据；疑似凭据泄露请通过作者 GitHub 资料页列出的联系方式沟通，不要在公开 Issue 粘贴凭据。

## 改动约定

- 一次 PR 聚焦一个问题，并说明行为变化与验证结果。
- 界面文案维护在 `messages/`，保持十种语言的消息键一致。
- CMS schema 改动需生成类型与后台导入映射，生成并审阅迁移，确保已有数据可升级。
- 公开内容查询必须保留访问控制；草稿和认证预览遵循现有权限边界。
- 使用 pnpm 官方命令维护依赖，提交 lockfile；保留 Payload、官方适配器和 GraphQL 的兼容性。
- 手写代码单文件不超过 300 行。生成类型、导入映射、数据库迁移与 lockfile 不人为拆分。
- 真实 `.env`、数据库备份、私钥和测试产物不提交到仓库。

## 验证

```bash
pnpm check
pnpm format:check
pnpm build
```

Pull Request 会在 GitHub Actions 中自动运行 `pnpm check` 与 `pnpm format:check`；`pnpm build` 及依赖数据库、R2 的验证仍需在本机完成。文档修改检查格式、路径与命令即可。前台交互改动补充桌面和手机验证；数据模型或权限改动应在专用数据库中验证迁移与访问边界。可用的浏览器与 CMS 集成命令见 [README](README.zh-CN.md#常用命令)。

如果修改 Payload 相关配置：

```bash
pnpm cms:types
pnpm cms:importmap
pnpm db:migration
```

迁移应审阅后提交，避免对已有数据执行未经验证的删除或类型转换。PR 描述中写清已执行的检查和仍未验证的部分。

## 许可证

向本项目提交贡献，即表示你有权提供该贡献，并同意贡献按项目的 [GPL-3.0-only](LICENSE) 许可证发布。
