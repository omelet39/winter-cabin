# 樂器取樣的出處

這個資料夾的樂器聲來自 **FluidR3 GM** 音色庫（Frank Wen），由 [gleitz/midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) 轉成 MP3，
以 [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/us/) 授權釋出。

更動：每種樂器只挑約每三個半音一個音，打包成一個 `.bin`（4 bytes 標頭長度 + JSON `[[音高, 位元組數], …]` + 依序相接的 MP3）；播放時再變調、裁掉前後的空白。

| 檔案 | 原樂器 |
|---|---|
| piano | acoustic_grand_piano |
| ep | electric_piano_1 |
| box | music_box |
| pad | string_ensemble_1 |
| bass | acoustic_bass |
| flute | flute |
| pluck | acoustic_guitar_nylon |
| harp | orchestral_harp |
| kalimba | kalimba |

# 環境錄音的出處

原始錄音取自 [Blanket](https://github.com/rafaelmardojai/blanket)（授權見它的 SOUNDS_LICENSING.md）。

| 檔案 | 原作者 | 授權 |
|---|---|---|
| rain.mp3 | [alex36917](https://freesound.org/people/alex36917/sounds/524605/)，Porrumentzio 編輯 | [CC BY](https://creativecommons.org/licenses/by/4.0/) |
| wind.mp3 | [felix.blume](https://freesound.org/people/felix.blume/sounds/217506/)，Porrumentzio 編輯 | CC0 |
| fire.mp3 | [ezwa](https://soundbible.com/1543-Fireplace.html) | 公有領域 |
| night.mp3 | [Lisa Redfern](https://soundbible.com/2083-Crickets-Chirping-At-Night.html) | 公有領域 |
| waves.mp3 | [Luftrum](https://freesound.org/people/Luftrum/sounds/48412/)，Porrumentzio 編輯 | [CC BY](https://creativecommons.org/licenses/by/4.0/) |

更動：剪取片段、頭尾交疊成循環、調整音色和音量、轉成 MP3；爐火另外壓低了背景雜訊；海浪另外壓低了大浪和高音。

`cicada.mp3`（蟬鳴）是自己用程式合成的，沒有使用別人的錄音。
