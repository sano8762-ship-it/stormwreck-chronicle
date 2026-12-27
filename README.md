# 《風暴殘骸島》團錄

維恩・卡爾德用第一人稱寫的團錄網站，外觀是一本燒過的法師筆記，放在木桌上。純靜態網站，一章是一頁，翻頁閱讀。不用建置，`site/` 整個資料夾放上去就能看。

## 加一章

1. 打開 `site/content/chronicle.md`，在最後面照同樣格式寫：

   ```
   ## 第三團（2026-12-27）

   同行：（可以不寫）

   ### 章名

   第一段。

   第二段。
   ```

2. 存檔、推上去就好。新的一章就是新的一頁，章節編號、目錄、手機選單、章數、魔法陣和頁碼都會自己出來。

## 加圖

插圖放進 `site/images/`（建議橫式 3:2、webp），在 `site/content/site.json` 的 `plates` 寫章名、檔案和圖說，圖會貼在那一頁的章名下面：

```
"plates": {
  "上島": ["images/ch01.webp", "圖說，印在圖下面", "給看不到圖的人聽的描述"]
}
```

章裡同時有手繪小圖時，小圖會自己往後移到內文中間。`frontispiece` 是翻開封面後的扉頁（直式 2:3），格式一樣；拿掉就沒有扉頁。圖翻到附近幾頁才會載入，按了會放大。

要放在章裡別的位置，就在內文寫一行 `![圖說](images/ch01.webp)`。

## 頁邊的手繪小圖

`site.json` 的 `sketches` 用章名對應 `site/images/sketch/` 裡的小圖和一行字。新章節沒有填也沒關係，會只有魔法陣。

## 其他

- 最後一頁是蠟封，要先看提醒才能打開：`site/content/secrets.md`。`# 區域名稱` 下面一段是提醒，每個 `## 標題` 是一篇。提醒只擋得住一般讀者，會看原始碼的人讀得到。每次翻走或重新整理都會再封起來。刪掉這個檔案，蠟封頁就不會出現。
- 人物：`site/content/characters.json`。`party` 是隊伍成員，`people` 是故事人物。有肖像就加 `"image": "images/檔名.webp"`，沒有的會顯示魔法陣。
- 封面和音樂：`site/content/site.json`。`cover` 填圖檔路徑就會換掉現在的筆記本封面（直式 9:13），按了一樣會翻開；`bgm` 填 mp3 路徑，右下角才會出現播放器（現在是《還剩一根蠟燭》，`site/audio/last-candle.mp3`）。`bgmLoopStart`、`bgmLoopEnd` 是循環的起訖秒數。
- 內文第一次提到的人名會畫墨線，按了打開那個人的資料。不想畫的人在 `characters.json` 加 `"mark": false`。
- 翻頁：頁面兩旁的箭頭（手機在上方）、鍵盤左右鍵、手機左右滑。動畫在 `site/book.js`，讀者的裝置設定減少動態效果時會直接換頁。
- 檢查：`node tools/check.mjs site`（在專案資料夾，需要 jsdom）。
- 顏色和字體：`site/style.css` 最上面。
- 本機預覽：`npx serve site` 或任何靜態伺服器。直接雙擊 `index.html` 讀不到內文。
- 發布：推到 `main`，GitHub Actions 會放上 GitHub Pages（倉庫設定的 Pages 來源要選 GitHub Actions）。
