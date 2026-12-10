# 漫游食光部署指南

## 推荐方案

### 快速内测：Railway / Render / Zeabur

项目已经包含 `Dockerfile`、`railway.json` 和 `render.yaml`，可以直接按 Docker 服务部署。

适合快速上线演示、小范围用户测试，以及不想维护 Linux 服务器的场景。

### 中国大陆正式运营：腾讯云 / 阿里云

建议使用香港或新加坡节点先上线；若使用中国大陆节点则需要完成 ICP 备案。正式长期运营还需要关注生成式 AI 和内容安全相关合规要求。

## 必需环境变量

```env
NODE_ENV=production
HOST=0.0.0.0
OPENAI_API_KEY=你的 DeepSeek Key
OPENAI_MODEL=deepseek-flash
OPENAI_BASE_URL=https://api.deepseek.com
```

不要在代码仓库中提交真实 `.env`。

## 方案一：Railway

1. 将项目推送到 GitHub。
2. 在 Railway 新建 Project，选择 Deploy from GitHub Repo。
3. Railway 会自动识别 `Dockerfile` 或 `railway.json`。
4. 在 Variables 中添加 `OPENAI_API_KEY`、`OPENAI_MODEL=deepseek-flash`、`OPENAI_BASE_URL=https://api.deepseek.com`、`NODE_ENV=production`、`HOST=0.0.0.0`。
5. 部署完成后打开 `/api/health`，确认 `aiConfigured` 为 `true`。
6. 在 Settings 的 Networking 中生成公网域名。
7. 绑定自定义域名，并按 Railway 提示配置 DNS。

## 方案二：Render

1. 推送 GitHub 仓库。
2. 在 Render 选择 New Blueprint。
3. 连接仓库，Render 会读取 `render.yaml`。
4. 在控制台为 `OPENAI_API_KEY` 填入 Secret。
5. 部署后检查 Health Check：`/api/health`。
6. 添加 Custom Domain 并配置 DNS。

## 方案三：腾讯云 / 阿里云 Linux 服务器

### 1. 准备服务器

- 2 核 2GB 起步
- Ubuntu 22.04 / 24.04
- 开放 80、443 端口
- 安全组只开放必要端口

### 2. 安装 Docker

```bash
curl -fsSL https://get.docker.com | sh
sudo systemctl enable --now docker
```

### 3. 拉取代码并配置

```bash
git clone <你的仓库地址>
cd manman-shiguang
cp .env.example .env
nano .env
```

填入真实 Key，并设置 `NODE_ENV=production`、`HOST=0.0.0.0`。

### 4. 构建和启动

```bash
docker build -t manman-shiguang .
docker run -d \
  --name manman-shiguang \
  --restart unless-stopped \
  --env-file .env \
  -p 127.0.0.1:8787:8787 \
  manman-shiguang
```

### 5. 配置 Caddy 和 HTTPS

安装 Caddy 后，将 `deploy/Caddyfile` 复制到 `/etc/caddy/Caddyfile`，把域名改成你的域名：

```caddyfile
your-domain.com {
    reverse_proxy 127.0.0.1:8787
    encode zstd gzip
}
```

然后执行 `sudo systemctl reload caddy`。Caddy 会自动申请和续期 HTTPS 证书。

## 域名与 DNS

- 阿里云、腾讯云或 Cloudflare 均可购买域名。
- 使用服务器方案时，添加 A 记录指向服务器公网 IP。
- 使用 Railway 或 Render 时，按其提示添加 CNAME。
- 启用 HTTPS 后再对外开放。

## 上线前检查

- [ ] `/api/health` 返回 `aiConfigured: true`
- [ ] AI 问答可流式返回
- [ ] 天气和路线接口正常
- [ ] 行程卡可生成、保存和分享
- [ ] 景区官网链接可打开
- [ ] 390px 手机宽度无横向溢出
- [ ] 敏感信息请求被安全拦截
- [ ] `.env` 未提交到 Git
- [ ] 已设置 AI 费用预算和告警
- [ ] 已准备隐私政策、用户协议和 AI 免责声明
- [ ] 已确认域名备案与生成式 AI 合规要求

## 当前限制

- 收藏、行程和聊天记录使用浏览器 localStorage，不跨设备同步。
- 没有用户登录和服务端数据库。
- 地图路线为道路时间估算，不含实时拥堵。
- 景区官网和预约链接需要定期人工校验。
- 公开运营前建议增加用户鉴权、服务端限流、日志、监控和数据库。

## 建议的正式上线架构

```text
用户浏览器
   │
Cloudflare / CDN
   │
Nginx 或 Caddy（HTTPS）
   │
Node.js / Express
   ├── DeepSeek API
   ├── Open-Meteo 天气
   ├── OSRM 路线
   └── PostgreSQL（后续用户、收藏、行程和对话）
```

## 后续最值得补的能力

1. 用户登录与 PostgreSQL 云端同步。
2. 高德 Web 服务 Key，接入实时路况和景点 POI。
3. 景区预约状态、营业时间与票务信息校验。
4. 管理后台维护景点、预约链接和城市数据。
5. AI 调用配额、费用统计、日志和异常告警。
