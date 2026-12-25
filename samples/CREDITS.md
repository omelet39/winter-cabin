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
