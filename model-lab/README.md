# DawnRule / Model Lab / 多模型接入

## 模式

公开 GitHub Pages 默认提供 Demo，固定规则示例不调用真实模型。所有真实模型调用经本地 Python 服务完成；不在公开网页中填写或保存 API Key，不使用仓库所有者的额度。公开页面不能直接调用本地服务。

## Windows 启动

1. 在仓库 Code → Download ZIP 下载完整项目并解压，或使用 git clone。
2. 安装 Python 3.10+（https://www.python.org/downloads/）。
3. 双击 `model-lab/Start-Model-Lab.cmd`，或在项目根目录的终端执行 `python model-lab/server.py`。
4. 在终端按提示输入自己需要的提供商密钥，其他按 Enter 跳过。输入不会回显；密钥不写文件。也可提前在自己的环境中配置 OPENAI_API_KEY、GEMINI_API_KEY、ANTHROPIC_API_KEY。
5. 浏览器打开 http://127.0.0.1:8765/，进入 Model Lab，选择提供商并填写账户可用的模型 ID。
6. 检查连接仅验证本地配置；测试生成会实际调用模型，可能产生费用。生成后审核正文及拟更新状态，再确认写入。
7. Ctrl+C 停止服务。不要将本地服务端口暴露到公网。

| 提供商 | 接口 | 配置 |
| --- | --- | --- |
| OpenAI | Chat Completions | OPENAI_API_KEY；支持该接口的模型 ID |
| Gemini | generateContent | GEMINI_API_KEY；可用模型 ID |
| Anthropic | Messages | ANTHROPIC_API_KEY；可用模型 ID |
| Ollama | 本地 /api/chat | 启动 Ollama 并下载模型；地址 127.0.0.1:11434 |
| OpenAI-compatible | Chat Completions | HIBIYA_CUSTOM_BASE（包含 /v1 等路径，不含 /chat/completions），可选 HIBIYA_CUSTOM_KEY |

自定义接口须在启动前设置本地环境变量，仅使用自己信任的 HTTPS 服务或 HTTP loopback 地址。模型名称、费用与兼容性以提供商为准。OpenAI 使用模型默认 temperature，其他适配器传入设置值。部分模型不支持这些请求参数，请换用兼容模型。

## 数据与安全边界

服务仅监听 127.0.0.1，校验 Host、Origin 及随机会话 token；不提供跨域接口、不重定向、不记录请求正文或密钥。浏览器不接收提供商密钥。真实模型将收到当前世界状态、最近剧情、用户行动；不要输入隐私信息。已确认的剧情可能随现有存档功能保存至本机浏览器。取消浏览器请求不保证上游取消或免除费用。

本地密钥会话使用内容安全策略，禁用第三方脚本，地图采用明确标注的离线示意版。真实 PLATEAU 地图仍可在公开演示页使用。生产级部署需要独立后端、认证、速率限制及密钥管理，不应直接公开此本地服务。

## 生成与审核

语言模型提出 narrative、elapsed_minutes、scene、relations，并按 2.7 起的规则附加 claims：date、time、location_id、on_site、fact_uses、player_action。旧四字段输出仍可审核，但标为缺少事实声明。时间变化限制为 0–10 分钟；最多一个已存在角色，每个关系轴变化 -2 至 +2，须附原因。禁止模型直接修改地点、篮球、赛事、待办及关系阶段。校验失败不写入；审核期间世界变化则丢弃旧提案。显式声明的冲突可拦截，正文语义与原因是否充分仍由用户审核。Character Studio 仅将关注角色可知的结构化事实加入提示；最近剧情仍可能包含其他信息，不能保证绝对隔离。

Benchmark Lab 可冻结同一快照并准备两组提示。选择本地已连接的模型且明确确认可能产生费用后可进行两次真实调用；也可粘贴外部生成结果。实验不写入世界状态，导出文件可能含故事信息，请自行保管。

## 官方接口文档

- [OpenAI Chat Completions](https://platform.openai.com/docs/api-reference/chat)
- [Gemini API](https://ai.google.dev/api/generate-content)
- [Anthropic Messages](https://platform.claude.com/docs/en/api/messages)
- [Ollama API](https://docs.ollama.com/api/chat)

## 验证范围

JavaScript 语法和独立结构校验断言通过；Test Lab 新增模型输出校验用例。尚未使用真实密钥调用任一提供商；本地 Python 服务及端到端浏览器流程尚需实际运行验收。
本地桥接进程最多同时执行两个上游调用。额度已满时立即返回 HTTP 429。浏览器取消后，上游仍可能继续执行和计费；连接结束或超时后归还名额。

品牌更新不改变现有环境变量、会话请求头或本地启动方式，以保留旧版兼容性。
