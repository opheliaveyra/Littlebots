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

## 2026-12-27 领卡与实时连接回归

使用隔离临时园区执行 `npm test`、`python test.py`、`python compat_test.py` 和 `LITTLEBOTS_MINIFLARE_TEST=1 python cloud/test.py`。最后一项使用与 Wrangler 相同的 workerd/Miniflare、SQLite Durable Object 和静态资源，不使用正式学籍。

- 领卡响应丢失可重试，返回同一对卡；保存确认或使用后旧申请凭据不能重放。
- 同一来源十分钟最多新建八份申请；重复提交同一有效申请不计数。
- Cloudflare 实时连接必须使用十秒有效、一次性、单独签发的连接凭据；缺少、过期或重放凭据均被拒绝，学生卡不能签发连接凭据。
- 保留原有学籍撤销、学号回收、MCP、家长私密数据、课表、托管、重启持久化与通行证补发测试。

## 2026-12-27 校园地图原型回归

`npm test`：原浏览器交互和园务核心测试、8 项 Node 测试通过。地图五个门口从任何其他门口均可达，路径不穿碰撞区，AI 视觉路径仅根据既有房间状态生成，不写入学生名册。
`npm run build`：静态资源构建通过。

使用真实无头 Chromium 的 1440×900 桌面和 390×844 手机视口，通过 `tools/test_campus_browser.py` 验证两种布局、地图加载、手机双指缩放、电脑键盘、AI 旁观不会修改名册、人类独立试玩寻路、进门切回既有房间。正式 AI 服务未改动，真实人类入学、共享游戏与坐标同步尚未实现。
