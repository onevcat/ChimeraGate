# ChimeraGate

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-18+-green.svg)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)


![](https://github.com/user-attachments/assets/9ceb9a0c-07a2-45e0-b4a0-1360c27aad3b)

**OpenAI API 兼容的 Claude Agent SDK 网关**

[English](README.md)

> [!WARNING]
> ⚠️ **免责声明**
>
> 本项目仅供**个人使用**。它旨在帮助开发者通过 OpenAI 兼容接口将 Claude 模型集成到本地开发工作流中。
>
> - **禁止**使用本项目向第三方提供服务或用于商业目的
> - **禁止**通过本网关转售或分发 Claude 模型的访问权限
> - 用户有责任遵守 [Anthropic 服务条款](https://www.anthropic.com/legal/commercial-terms)及所有适用的法律法规
>
> 作者不对本软件的任何滥用行为承担责任。

ChimeraGate 是一个轻量级本地 HTTP 服务器，提供完整的 OpenAI API 兼容性，同时在内部将所有请求路由到 Claude Agent SDK。它可以作为 OpenAI API 的直接替代品——只需更改 `baseURL`，即可以 API 的方式无缝使用 Claude 订阅计划中的模型。

## 特性

- **完全兼容 OpenAI API** - 兼容任何支持 OpenAI Chat Completions API 的客户端
- **多模型支持** - 通过熟悉的模型标识符访问 Claude Sonnet、Opus 和 Haiku 模型
- **流式与非流式响应** - 支持两种响应模式，包括 Server-Sent Events (SSE)
- **Bearer Token 认证** - 可配置 API 密钥的安全访问
- **自动格式转换** - OpenAI 和 Claude 消息格式之间的双向转换
- **调试日志** - 完善的日志系统，便于开发和问题排查
- **轻量高效** - 基于 Hono 框架（约 15KB），开销极小

## 快速开始

### 前置要求

- Node.js 18+
- npm 或 yarn
- Claude 订阅（Pro 或者 Max，用于 Claude Agent SDK）

### 安装

```bash
# 克隆仓库
git clone https://github.com/yourusername/ChimeraGate.git
cd ChimeraGate

# 安装依赖
npm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件进行配置

# 构建项目
npm run build

# 启动服务器
npm start
```

### 开发模式

```bash
npm run dev
```

服务器将以热重载模式启动：

```
╔═══════════════════════════════════════════════════════════╗
║                      CHIMERA GATE                         ║
║        OpenAI API Compatible Gateway for Claude           ║
╠═══════════════════════════════════════════════════════════╣
║  Server: http://localhost:3721                            ║
║  Debug:  ON                                               ║
╠═══════════════════════════════════════════════════════════╣
║  Endpoints:                                               ║
║    GET  /v1/models           - List available models      ║
║    POST /v1/chat/completions - Chat completion API        ║
║    POST /v1/completions      - Legacy completion API      ║
╚═══════════════════════════════════════════════════════════╝
```

## 配置说明

在项目根目录创建 `.env` 文件：

```bash
# 服务器端口（默认：3000）
CHIMERA_PORT=3721

# API 认证密钥（默认：chimera-key-123）
CHIMERA_API_KEY=your-secure-api-key

# 请求未指定模型时的默认模型（默认：claude-sonnet-4-5）
CHIMERA_DEFAULT_MODEL=claude-sonnet-4-5

# 启用调试日志（默认：false）
CHIMERA_DEBUG=true
```

## API 参考

### 接口列表

| 方法 | 路径 | 描述 |
|------|------|------|
| `GET` | `/health` | 健康检查 |
| `GET` | `/` | 服务信息 |
| `GET` | `/v1/models` | 获取可用模型列表 |
| `POST` | `/v1/chat/completions` | 聊天补全（主要接口） |
| `POST` | `/v1/completions` | 传统补全接口 |

### 支持的模型

| 模型 ID | Claude 模型 |
|---------|-------------|
| `claude-sonnet-4-5` | Claude Sonnet 4.5（默认） |
| `claude-opus-4-5` | Claude Opus 4.5 |
| `claude-haiku-4-5` | Claude Haiku 4.5 |

### 聊天补全请求

```bash
POST /v1/chat/completions
Authorization: Bearer <API_KEY>
Content-Type: application/json
```

**请求体：**

```json
{
  "model": "claude-opus-4-5",
  "messages": [
    {"role": "system", "content": "你是一个有帮助的助手。"},
    {"role": "user", "content": "法国的首都是哪里？"}
  ],
  "temperature": 0.7,
  "max_tokens": 2000,
  "stream": false
}
```

**支持的参数：**

| 参数 | 类型 | 描述 |
|------|------|------|
| `model` | string | 模型 ID（可选，未指定时使用默认模型） |
| `messages` | array | 消息对象数组（必填） |
| `temperature` | number | 采样温度 0.0-2.0（可选） |
| `max_tokens` | number | 最大响应长度（可选） |
| `stream` | boolean | 启用 SSE 流式响应（可选） |

**响应：**

```json
{
  "id": "chatcmpl-abc123...",
  "object": "chat.completion",
  "created": 1702310400,
  "model": "claude-opus-4-5",
  "choices": [{
    "index": 0,
    "message": {
      "role": "assistant",
      "content": "法国的首都是巴黎。"
    },
    "finish_reason": "stop"
  }],
  "usage": {
    "prompt_tokens": 24,
    "completion_tokens": 10,
    "total_tokens": 34
  }
}
```

## 使用示例

### cURL

```bash
# 获取模型列表
curl -X GET http://localhost:3721/v1/models \
  -H "Authorization: Bearer chimera-key-123"

# 聊天补全
curl -X POST http://localhost:3721/v1/chat/completions \
  -H "Authorization: Bearer chimera-key-123" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "claude-opus-4-5",
    "messages": [{"role": "user", "content": "你好！"}],
    "max_tokens": 100
  }'

# 流式响应
curl -X POST http://localhost:3721/v1/chat/completions \
  -H "Authorization: Bearer chimera-key-123" \
  -H "Content-Type: application/json" \
  -d '{
    "model": "claude-sonnet-4-5",
    "messages": [{"role": "user", "content": "给我讲个故事"}],
    "stream": true
  }'
```

### Python（OpenAI SDK）

```python
from openai import OpenAI

client = OpenAI(
    base_url="http://localhost:3721/v1",
    api_key="chimera-key-123"
)

# 非流式
response = client.chat.completions.create(
    model="claude-opus-4-5",
    messages=[
        {"role": "system", "content": "你是一个有帮助的助手。"},
        {"role": "user", "content": "1+1等于几？"}
    ],
    max_tokens=500
)
print(response.choices[0].message.content)

# 流式
stream = client.chat.completions.create(
    model="claude-sonnet-4-5",
    messages=[{"role": "user", "content": "写一首诗"}],
    stream=True
)
for chunk in stream:
    if chunk.choices[0].delta.content:
        print(chunk.choices[0].delta.content, end="")
```

### Node.js（OpenAI SDK）

```typescript
import OpenAI from 'openai';

const client = new OpenAI({
  baseURL: 'http://localhost:3721/v1',
  apiKey: 'chimera-key-123',
});

const response = await client.chat.completions.create({
  model: 'claude-opus-4-5',
  messages: [{ role: 'user', content: '你好！' }],
});

console.log(response.choices[0].message.content);
```

## 架构设计

```
┌─────────────────────────────────────────────────────────────┐
│                      客户端应用程序                          │
│                （任何 OpenAI 兼容的客户端）                   │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP 请求（OpenAI 格式）
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                      ChimeraGate                            │
│  ┌───────────────────────────────────────────────────────┐  │
│  │                   Hono 服务器                         │  │
│  ├───────────────────────────────────────────────────────┤  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐   │  │
│  │  │    认证     │  │    路由     │  │   格式转换   │   │  │
│  │  │   中间件    │──│   /v1/*     │──│ OpenAI↔Claude│   │  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘   │  │
│  │                          │                            │  │
│  │                          ▼                            │  │
│  │              ┌─────────────────────┐                  │  │
│  │              │  Claude Agent SDK   │                  │  │
│  │              │       服务层        │                  │  │
│  │              └─────────────────────┘                  │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────┬───────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│                    Claude Agent SDK                         │
│                    (Anthropic API)                          │
└─────────────────────────────────────────────────────────────┘
```

## 项目结构

```
ChimeraGate/
├── src/
│   ├── index.ts              # 应用入口
│   ├── config.ts             # 配置与模型映射
│   ├── types/
│   │   └── openai.ts         # OpenAI 兼容的类型定义
│   ├── middleware/
│   │   └── auth.ts           # Bearer Token 认证
│   ├── routes/
│   │   ├── models.ts         # GET /v1/models
│   │   ├── chat.ts           # POST /v1/chat/completions
│   │   └── completions.ts    # POST /v1/completions
│   ├── services/
│   │   └── claudeAgent.ts    # Claude Agent SDK 封装
│   └── converters/
│       └── index.ts          # 格式转换工具
├── package.json
├── tsconfig.json
├── .env
└── .gitignore
```

## 错误处理

所有错误均遵循 OpenAI 的错误响应格式：

```json
{
  "error": {
    "message": "Invalid API key",
    "type": "authentication_error",
    "param": null,
    "code": "invalid_api_key"
  }
}
```

| 错误类型 | 描述 |
|----------|------|
| `authentication_error` | API 密钥无效或缺失 |
| `invalid_request_error` | 请求格式错误、缺少必填字段、无效的模型 |
| `api_error` | 服务器内部错误 |

## 技术栈

- **运行时**: Node.js（ES 模块）
- **框架**: [Hono](https://hono.dev/) - 轻量、快速的 Web 框架
- **语言**: TypeScript 5.7
- **Claude SDK**: [@anthropic-ai/claude-code](https://www.npmjs.com/package/@anthropic-ai/claude-code)

## 路线图

- [ ] 函数调用 / Tool Use 支持
- [ ] Vision API 支持（图像输入）
- [ ] 对话历史持久化
- [ ] 速率限制和监控指标
- [ ] 响应缓存层
- [ ] Docker 部署支持

## 贡献指南

欢迎贡献！请随时提交 Pull Request。

1. Fork 本仓库
2. 创建特性分支（`git checkout -b feature/amazing-feature`）
3. 提交更改（`git commit -m 'Add some amazing feature'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 发起 Pull Request

## 许可证

本项目源代码采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

**注意：** 本项目依赖 `@anthropic-ai/claude-code`，该软件为 Anthropic PBC 的专有软件。使用 Claude Code 需遵守 [Anthropic 商业服务条款](https://www.anthropic.com/legal/commercial-terms)。

## 致谢

- [Anthropic](https://www.anthropic.com/) - Claude 和 Agent SDK
- [Hono](https://hono.dev/) - 出色的 Web 框架
- OpenAI 社区 - API 规范

---

**ChimeraGate** - 连接 OpenAI 兼容性与 Claude 强大能力的桥梁。
