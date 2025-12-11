
# 📌 **Chimera Gate 后端开发任务**

你的任务是开发一个名为 **「Chimera Gate」** 的轻量级本地后端服务。  
这个服务的核心目标是：**提供一套完全兼容 OpenAI API 的接口，但内部实际调用 Claude Agent SDK 来执行所有请求。**

换句话说：  
任何本来需要连接 OpenAI API 的软件，只要把 baseURL 换成 `http://localhost:端口/v1`，就能无缝使用已订阅的 Claude Code 及其模型。

---

# 🎯 **一、主要目标**

1. 使用 **Hono** 框架开发 TypeScript 后端。
2. 暴露若干 **OpenAI API 兼容端点**（格式与行为必须匹配 OpenAI）。
3. 将所有请求转换为 Claude Agent SDK 的格式，并返回兼容 OpenAI 的响应。
4. 内置简单 API Key 校验（当前可写死）。
5. 项目名为 **Chimera Gate**。

---

# 🎯 二、功能要求

## **A. 实现完整的 OpenAI 兼容 API**

### **1. `GET /v1/models`**
- 返回写死的 Claude 模型列表，例如：
  - `claude-sonnet-4-5`
  - `claude-opus-4-5`
  - `claude-haiku-4-5`
- 返回格式必须符合 OpenAI 的结构，例如：

```json
{
  "object": "list",
  "data": [
    { "id": "claude-opus-4-5", "object": "model" }
  ]
}
```

---

### **2. `POST /v1/chat/completions`**
模拟 OpenAI 的 ChatCompletion API。

- 支持请求中的字段：
  - `model`
  - `messages`（OpenAI 的格式：system/user/assistant）
  - `temperature`
  - `max_tokens`
  - `stream`（流式可选）
- 必须将：
  - system message 转换为 Claude 的 system prompt
  - 其他消息转换为 Claude 支持的格式
- 调用 Claude Agent SDK 处理请求
- 将 Claude 返回的内容重新封装为 OpenAI 的标准格式，例如：

```json
{
  "id": "chatcmpl-xxxx",
  "object": "chat.completion",
  "model": "claude-opus-4-5",
  "choices": [
    {
      "index": 0,
      "message": { "role": "assistant", "content": "..." },
      "finish_reason": "stop"
    }
  ]
}
```

---

### **3. `POST /v1/completions`**（可选）
- 兼容 OpenAI 的传统 completion 模式。
- 将 `prompt` 转换成一条 user message。
- 内部仍然调用 Claude Agent SDK 来生成响应。

---

## **B. 内部架构要求**

### **1. 创建“格式映射层”**
你需要实现双向转换工具：

- **OpenAI → Claude**  
  将输入格式转换为 Claude Agent SDK 所需的调用格式。

- **Claude → OpenAI**  
  将 Claude 的输出转换为标准 OpenAI ChatCompletion 响应格式。

这是整个项目的核心。

---

### **2. Claude Agent SDK 调用层**

- 封装成独立模块，例如 `claudeAgent.ts`
- 必须支持：
  - system prompt
  - 多轮 messages
  - model 选择
  - temperature / max_tokens
- SDK 返回格式不必严格保留，可简化为适合 OpenAI 格式的结构

参考 API：https://platform.claude.com/docs/en/agent-sdk/

---

### **3. API Key 校验中间件**

- 使用 OpenAI 风格的认证头：
  ```
  Authorization: Bearer chimera-key-123
  ```
- Key 可以写死在配置中
- 未授权则返回 401

---

### **4. 配置模块**

提供简单配置：

- 默认模型
- API Key
- 是否输出调试日志

---

# 🎯 三、行为要求

## ✔ 输出格式必须与 OpenAI 保持兼容

客户端应当 **完全无法察觉** 这是一个 Claude 代理。  
包括：

- 字段名一致  
- 数据结构一致  
- choices 数组结构一致  
- usage 字段一致（如可实现）  

任何调用 OpenAI Chat API 的工具都必须“无需修改代码即可使用”。

---

## ✔ 不需要实现的功能

- 不需要数据库  
- 不需要用户系统  
- 不需要 GUI  
- 不需要持久化历史  
- 流式输出可暂时留空  
- 不需要复杂配置管理  

只专注于 **OpenAI 兼容 API → Claude 转换器**。

---

# 🎯 四、最终交付结果

一个精简而清晰的 TypeScript 项目，具备：

- 基于 Hono 的 HTTP 服务  
- 完整的 OpenAI 兼容 API 实现  
- 内部通过 Claude Agent SDK 完成实际推理  
- 一个可本地运行的智能 API 代理  
- 可作为未来 GUI 的基础

所有与 OpenAI API 接口兼容的软件都可以直接使用该服务，无需修改自己的代码。
