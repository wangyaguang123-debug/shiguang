# 漫游食光

输入一座城市，浏览当地推荐美食与景点，并按天数、节奏和兴趣一键生成旅行攻略。内置 AI 旅行搭子，可结合当前城市上下文进行多轮问答。

## 功能

- 24 个热门城市：北京、上海、广州、深圳、成都、重庆、西安、杭州、南京、苏州、武汉、长沙、厦门、青岛、大连、昆明、大理、丽江、桂林、三亚、哈尔滨、洛阳、张家界、拉萨
- 城市搜索、别名与省份匹配
- 美食/景点分类筛选
- 1-3 天、不同节奏与兴趣的行程生成
- 复制、打印与重新生成攻略
- AI 首屏主入口、流式问答与当前城市上下文
- Open-Meteo 实时天气与未来 5 天预报
- AI 可结合实时天气回答穿衣、雨天备选等问题
- 响应式桌面与手机布局
- 无外部图片依赖，城市视觉使用本地 CSS/SVG 插画

## 启动

```bash
npm install
npm run dev
```

网站默认运行在 Vite 提供的地址；AI 代理运行在 `http://127.0.0.1:8787`。

## 配置 AI（必需）

1. 复制 `.env.example` 为 `.env`。
2. 填入服务端 API Key：

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=deepseek-flash
OPENAI_BASE_URL=https://api.deepseek.com
PORT=8787
```

3. 重新执行 `npm run dev`。
4. 打开右下角“AI 旅行搭子”，状态显示“AI 已连接”后即可提问。

说明：

- API Key 只在 Node.js 服务端读取，不会进入浏览器 bundle。
- 当前使用 DeepSeek V4.1 Flash，模型 ID 为 `deepseek-flash`。`OPENAI_BASE_URL` 也可以切换到其他兼容 OpenAI Chat Completions 协议的服务。
- 未配置 Key 时，网站其他功能仍可正常使用，AI 面板会显示配置提示。
- 浏览器中不要把真实 Key 填进前端代码或聊天输入框。

## 构建与生产运行

```bash
npm run build
npm start
```

生产服务会从 `dist/` 托管静态站点，并在同一端口提供 `/api/chat` 与 `/api/health`。

## 测试

```bash
npm test
```

当前测试覆盖城市搜索、分类筛选、攻略生成、AI 上下文压缩和快捷问题。

## API

### `GET /api/health`

返回服务状态与 AI 是否已配置。

### `POST /api/chat`

请求示例：

```json
{
  "messages": [
    { "role": "user", "content": "第一次去成都怎么玩？" }
  ],
  "cityContext": {
    "city": { "name": "成都" }
  }
}
```

响应为 `text/plain` 流式内容。

## 数据说明

首版使用精选示例数据，票价、营业时间、预约规则可能变化，出发前请以官方信息为准。





## 天气数据

实时天气由 Open-Meteo 提供，无需 API Key。服务端通过 `/api/weather` 代理请求并缓存 10 分钟，避免频繁调用。AI 问答会自动携带当前城市天气摘要。

## 全城市 AI 与行程卡

- AI 不再受当前浏览城市限制，可以直接询问任意城市、跨城市交通和天气。
- 天气和路线会根据问题中的目标城市动态调用工具。
- AI 可生成结构化行程卡，支持编辑、保存、复制、打印和分享链接。
- 行程卡支持多城市联游，并在地图上展示城市间路线。
- `我的旅行` 支持收藏城市、查看、重新打开和删除已保存行程。
- 对话记录、收藏与行程保存在浏览器 localStorage。

## API 扩展

- `GET /api/geocode?name=上海`：城市地理编码。
- `GET /api/route?origin=上海&destination=杭州`：道路距离、时长与路线几何。
- `POST /api/plan`：根据自然语言生成结构化行程卡。
- `GET /api/weather` 与 `/api/chat` 保留原有能力。

## 实时信息边界

- 天气来自 Open-Meteo，实时更新并缓存 10 分钟。
- 路线距离和驾车时长来自 OSRM，不含实时拥堵。
- 真正实时路况、景点营业状态、排队与票务状态仍需高德/百度或官方数据 API。
- 当前地图底图使用高德瓦片，并保留来源标识。

## 上线部署

完整部署步骤见 [DEPLOYMENT.md](./DEPLOYMENT.md)，项目已包含 Dockerfile、Railway 和 Render 配置。

## 新版 AI Studio 布局

- 首页以大型居中 AI 对话工作台为主入口，桌面端宽度约 1060px。
- AI 支持任意城市、实时天气、交通路线、官方预约和联游行程。
- 城市目录扩展至 24 个热门旅游目的地，每个城市均包含美食、景点、天气坐标、预约入口和攻略生成能力。
- 新增懒加载行程卡，降低首屏主包体积。
