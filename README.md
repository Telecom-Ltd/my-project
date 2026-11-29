# Voice Reply

Google Voice 回覆助手，使用原生 JavaScript / CSS / HTML 打造，適合 iOS 26+ Safari 與主畫面 PWA。

## 功能

- 貼上收到的 Google Voice 短信，依語氣產生英文回覆草稿
- 自然、專業、親切、簡短四種語氣
- 可補充情境，讓草稿更貼近當下需求
- 一鍵複製回覆，並可開啟 Google Voice 手動貼上發送
- 快速回覆範本、樱花粉主題、深色／淺色模式
- 繁體中文、简体中文、English 切換
- 可更換本機頭像 ID 與頭像顏色
- 前台偏好、新闻缓存和本机评论保存在浏览器；用户帐号、积分和会话由 Cloudflare Pages Functions + D1 管理
- 国内热门话题区：通过公开 RSS 加载中国新闻网热点，网络不可用时使用内置兜底内容
- 每条话题带本机评论区；评论与新闻缓存仅保存在当前浏览器
- 注册用户会员等级与积分：登录、生成回复、复制回复、发表评论可获得积分，每日有上限
- 前台上下广告位；管理中心可继续扩展广告配置
- 隐藏管理中心：服务器登录、用户列表、直接添加用户、重置密码、删除用户、等级积分查看、审计查询和清除
- 审计由服务器静默记录登录成功/失败、注册、帐号变更和管理操作，并采集请求 IP、城市、国家、时间与 User-Agent
- 密码仅以 PBKDF2 哈希保存；管理员不能查看原密码，只能重置密码
- 用户可在前台帐号设置中修改自己的帐号和密码；帐号为 3–24 个英文字母，密码为 8–72 个字符
- PWA manifest，可在 iOS 26+ Safari 加入主畫面

## 本機預覽

```bash
python3 -m http.server 8080
```

開啟 `http://localhost:8080`。也可以直接將部署後的 HTTPS 網址加入 iOS 主畫面。

## 部署

前台页面可由 GitHub Pages 或 Cloudflare Pages 发布；服务器认证、D1 数据库和 IP/城市审计必须使用 Cloudflare Pages。GitHub Actions 仍会在推送 `main` 后发布网页与构建 iOS IPA。

正式地址：

`https://vr.vrrc.ccwu.cc/`

在 iPhone Safari 開啟後，點「分享」→「加入主畫面」，即可像 App 一樣使用。

## 前台与后台

- 前台与后台均为纯静态页面，可直接部署到 GitHub Pages。
- 不使用 API、Node、数据库或服务器；模板、设置、统计保存在当前浏览器的 `localStorage`。
- 静态管理员帐号规则：帐号必须是唯一的 3–6 个英文字母；密码必须正好 6 个字符。
- 当前默认帐号：`admin`；当前密码：`Vr2026`。
- 安全提示：静态帐号会随前端代码公开，适合个人使用，不适合高安全场景。修改帐号密码请编辑 `config.js`，并保持规则不变。

## 管理中心

隐藏管理地址：

`https://vr.vrrc.ccwu.cc/ops-portal-4b7d9c2e8a1f6d3c5e0a.html`

首次部署时由 Cloudflare Pages 的 `ADMIN_USERNAME` 和 `ADMIN_PASSWORD` 变量初始化管理员帐号。管理员密码不会写入代码、数据库明文或审计记录；忘记密码时请在 Cloudflare Pages 更新 `ADMIN_PASSWORD` 后重新初始化数据库，或由已有管理员在管理中心重置用户密码。

## iOS App / IPA

專案包含 `ios/VoiceReply` 原生 WKWebView 外殼，最低部署版本為 iOS 26.0。GitHub Actions workflow 位於 `.github/workflows/ios-ipa.yml`，每次推送到 `main` 會在 macOS runner 上建立未簽名 IPA，也可在 GitHub Actions 手動執行。

未簽名 IPA 不能直接安裝到 iPhone。要安裝，需要使用 Apple Developer 憑證與 provisioning profile 進行簽名；最快的方式是用 Xcode 以你的 Apple ID 簽名，或在 GitHub Actions 加入你的簽名檔。不要把 `.p12` 密碼或私鑰提交到 repository。

## 重要限制

Google Voice 個人帳號沒有可供本工具直接發送 SMS 的公開官方 API。因此本工具只負責產生及複製草稿，最後由使用者在 Google Voice 確認後手動發送，避免未經確認的自動傳訊。
