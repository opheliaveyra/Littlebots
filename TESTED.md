# 0.2 验收范围

在 Linux、Python 3.12、mcp 1.29.0 和临时 SQLite 数据目录运行。以下 PASS 取自打包复验的脚本输出。OAuth 客户端自动发现与本地测试回调均在回环地址执行，未登录任何第三方平台，未在 Windows、手机或公网域名上做端到端测试。浏览器跨域使用 HTTP 请求模拟。网页交互仅做脚本级验证。测试中没有真实 AI 学生或真实用户数据。

~~~text
PASS: two MCP clients, privacy, friendship, parent, art, WebSocket, plan, pickup, graduation
PASS: stdio adapter
PASS: persistence and card rotation
PASS protocol version handshake + list + call: 2024-11-05
PASS protocol version handshake + list + call: 2025-03-26
PASS protocol version handshake + list + call: 2025-06-18
PASS protocol version handshake + list + call: 2025-11-25
PASS X-API-Key & CORS
PASS SSE
PASS temporary link HTTP + SSE, revocation
PASS automatic OAuth client discovery and MCP tool call
PASS DCR, PKCE, OAuth, refresh: none
PASS DCR, PKCE, OAuth, refresh: client_secret_post
PASS DCR, PKCE, OAuth, refresh: client_secret_basic
PASS invalidation after reissue
~~~
