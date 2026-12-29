# 小木屋

像素風的掛機讀書／工作／休息網頁：角色在小木屋裡烤火，可以和房間裡的物品互動，附番茄鐘、備忘錄、合成音樂與環境音，以及內嵌的 YouTube 播放器。

純靜態網站，不需要建置。本機預覽（要用 http 開，YouTube 才能播）：

```bash
python3 -m http.server 8000
```

- `scene.js`：像素場景與角色
- `themes.js`：季節與節日主題，照日期自動切換。季節的兩版每週一輪流，節日的兩版每天輪流；網址加 `?theme=` 可以手動預覽
- 電腦版 Chrome／Edge 的「小視窗」：把場景搬進置頂視窗（Document Picture-in-Picture），程式在 `app.js`
- `story.js`：貓咪的小禮物和每天一封的信
- `audio.js`：即時演奏的音樂與合成音效。手機上會把曲子算成音檔再播，切到別的 App 時才不會停（番茄鐘設定裡可以關）
- `tube.js`：YouTube IFrame API 播放器
- 改了任何 `.js` 或 `.css`，要把 `index.html` 裡的 `?v=` 一起換新，不然有人會拿到新網頁配舊程式而整頁壞掉
- `app.js`：互動、番茄鐘、備忘錄、歌單捷徑

- `cloud.js`、`firestore.rules`、`vendor/`：Google 登入與雲端同步（Firebase）

資料存在使用者自己的瀏覽器裡；用 Google 登入的人，會另外同步一份到自己的雲端空間。

Firebase JS SDK：Google LLC，Apache License 2.0。

字型：俐方體11號（Cubic 11），SIL Open Font License 1.1，見 `OFL.txt`。

樂器取樣：FluidR3 GM（Frank Wen），CC BY 3.0，見 `samples/CREDITS.md`。環境錄音：alex36917（雨，CC BY）、felix.blume（風，CC0）、Luftrum（海浪，CC BY）、ezwa（爐火）、Lisa Redfern（蟲鳴），出處同上。
