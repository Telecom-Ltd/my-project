# Voice Reply

Google Voice 回覆助手，使用原生 JavaScript / CSS / HTML 打造，適合 iOS 26+ Safari 與主畫面 PWA。

## 功能

- 貼上收到的 Google Voice 短信，依語氣產生英文回覆草稿
- 自然、專業、親切、簡短四種語氣
- 可補充情境，讓草稿更貼近當下需求
- 一鍵複製回覆，並可開啟 Google Voice 手動貼上發送
- 快速回覆範本、深色／淺色主題
- 使用 localStorage 保存偏好與統計；不需要帳號、API key 或後端
- PWA manifest，可在 iOS 26+ Safari 加入主畫面

## 本機預覽

```bash
python3 -m http.server 8080
```

開啟 `http://localhost:8080`。也可以直接將部署後的 HTTPS 網址加入 iOS 主畫面。

## 部署

這是靜態網站，可部署到 GitHub Pages、Cloudflare Pages、Netlify 或任何靜態主機。

## iOS App / IPA

專案包含 `ios/VoiceReply` 原生 WKWebView 外殼，最低部署版本為 iOS 26.0。GitHub Actions workflow 位於 `.github/workflows/ios-ipa.yml`，每次推送到 `main` 會在 macOS runner 上建立未簽名 IPA，也可在 GitHub Actions 手動執行。

未簽名 IPA 不能直接安裝到 iPhone。要安裝，需要使用 Apple Developer 憑證與 provisioning profile 進行簽名；最快的方式是用 Xcode 以你的 Apple ID 簽名，或在 GitHub Actions 加入你的簽名檔。不要把 `.p12` 密碼或私鑰提交到 repository。

## 重要限制

Google Voice 個人帳號沒有可供本工具直接發送 SMS 的公開官方 API。因此本工具只負責產生及複製草稿，最後由使用者在 Google Voice 確認後手動發送，避免未經確認的自動傳訊。
