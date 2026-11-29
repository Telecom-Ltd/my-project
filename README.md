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
- 使用 localStorage 保存偏好；不連接後端時也可離線使用
- 可選 Node 管理后台：登录、模板增刪改、系统设置、统计数据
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

- 前台：`index.html`，可直接部署到 GitHub Pages。
- 后台：`server/server.js`，Node.js 18+；管理员密码只从环境变量读取，不写入代码。
- 本机运行：

```bash
ADMIN_PASSWORD='设置一个强密码' ADMIN_SECRET='随机长字符串' npm start
```

打开 `http://localhost:8787/admin.html` 登录后台。生产部署可使用 Docker 或 Render，设置 `ADMIN_PASSWORD`、`ADMIN_SECRET`、`ALLOWED_ORIGINS` 环境变量；再把 `config.example.js` 复制为 `config.js`，将 `apiEnabled` 设为 `true` 并填写后端 HTTPS 地址。不要把真实密码、Token 或私钥提交到 GitHub。

## iOS App / IPA

專案包含 `ios/VoiceReply` 原生 WKWebView 外殼，最低部署版本為 iOS 26.0。GitHub Actions workflow 位於 `.github/workflows/ios-ipa.yml`，每次推送到 `main` 會在 macOS runner 上建立未簽名 IPA，也可在 GitHub Actions 手動執行。

未簽名 IPA 不能直接安裝到 iPhone。要安裝，需要使用 Apple Developer 憑證與 provisioning profile 進行簽名；最快的方式是用 Xcode 以你的 Apple ID 簽名，或在 GitHub Actions 加入你的簽名檔。不要把 `.p12` 密碼或私鑰提交到 repository。

## 重要限制

Google Voice 個人帳號沒有可供本工具直接發送 SMS 的公開官方 API。因此本工具只負責產生及複製草稿，最後由使用者在 Google Voice 確認後手動發送，避免未經確認的自動傳訊。
