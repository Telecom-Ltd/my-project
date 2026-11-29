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
- 使用 localStorage 保存偏好、模板、统计；不需要后端或 API
- 国内热门话题区：通过公开 RSS 加载中国新闻网热点，网络不可用时使用内置兜底内容
- 每条话题带本机评论区；评论与新闻缓存仅保存在当前浏览器
- 注册用户会员等级与积分：登录、生成回复、复制回复、发表评论可获得积分，每日有上限
- 前台上下广告位，后台可配置标题、文案和链接
- 静态管理后台：登录、中文回复模板增删改、系统设置、统计数据、注册帐号删除、广告位管理、操作审计
- 用户可在前台帐号设置中修改自己的帐号和密码；帐号必须是 3–6 个英文字母且不可重复，密码为 6 个字符
- PWA manifest，可在 iOS 26+ Safari 加入主畫面

## 本機預覽

```bash
python3 -m http.server 8080
```

開啟 `http://localhost:8080`。也可以直接將部署後的 HTTPS 網址加入 iOS 主畫面。

## 部署

這是靜態網站，可部署到 GitHub Pages、Cloudflare Pages、Netlify 或任何靜態主機。GitHub Actions 已設定自動部署：推送到 `main` 後，網址是：

`https://telecom-ltd.github.io/my-project/`

在 iPhone Safari 開啟後，點「分享」→「加入主畫面」，即可像 App 一樣使用。

## 前台与后台

- 前台与后台均为纯静态页面，可直接部署到 GitHub Pages。
- 不使用 API、Node、数据库或服务器；模板、设置、统计保存在当前浏览器的 `localStorage`。
- 静态管理员帐号规则：帐号必须是唯一的 3–6 个英文字母；密码必须正好 6 个字符。
- 当前默认帐号：`admin`；当前密码：`Vr2026`。
- 安全提示：静态帐号会随前端代码公开，适合个人使用，不适合高安全场景。修改帐号密码请编辑 `config.js`，并保持规则不变。

后台地址：`https://telecom-ltd.github.io/my-project/admin.html`

## iOS App / IPA

專案包含 `ios/VoiceReply` 原生 WKWebView 外殼，最低部署版本為 iOS 26.0。GitHub Actions workflow 位於 `.github/workflows/ios-ipa.yml`，每次推送到 `main` 會在 macOS runner 上建立未簽名 IPA，也可在 GitHub Actions 手動執行。

未簽名 IPA 不能直接安裝到 iPhone。要安裝，需要使用 Apple Developer 憑證與 provisioning profile 進行簽名；最快的方式是用 Xcode 以你的 Apple ID 簽名，或在 GitHub Actions 加入你的簽名檔。不要把 `.p12` 密碼或私鑰提交到 repository。

## 重要限制

Google Voice 個人帳號沒有可供本工具直接發送 SMS 的公開官方 API。因此本工具只負責產生及複製草稿，最後由使用者在 Google Voice 確認後手動發送，避免未經確認的自動傳訊。
