# タスク15 の番号の一覧：edit CanvasFileOperations・CanvasLibrary

* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所
* RES略号：`02a`＝`./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`・`02b`＝`./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`・`02c`＝`./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`・`02d`＝`./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`・`03`＝`./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`
* 番号の数：18

| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |
| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |
| `14-1079` | 要件1 | 移す:JSDoc | 作業ファイルの出力は無い（出力は出力（JS）のみ） |  | 02c タスク2 L306 → `js/edit/CanvasFileOperations.js` `CanvasFileOperations`（作業データファイルの出力を持たないことをクラスの JSDoc に書いた） | js/edit/CanvasFileOperations.js |  |  |
| `A1-908` | 要件1 | 移す:JSDoc | 作業ファイル（.ozve.json）の出力は無い（開く・インポートは残る） |  | 02c タスク2 L307 → 書かなかった（理由：`14-1079` と同じ事実。`14-1079` に書いた（`js/edit/CanvasFileOperations.js` `CanvasFileOperations`）） | js/edit/CanvasFileOperations.js |  |  |
| `14-1088` | 要件1 | 移す:JSDoc | インポートは `place`・`asUnits` を使わず、インポートの後の選択は図形だけで、フォルダだけのファイルは何も入らない |  | 02c タスク2 L308 → `js/edit/CanvasFileOperations.js` `importFile` | js/edit/CanvasFileOperations.js |  |  |
| `A1-817` | 要件1 | 移す:JSDoc | 複数キャンバスの一括出力・PNG・SVG等の形式で出力しない |  | 02c タスク2 L309 → `js/edit/CanvasFileOperations.js` `exportSprite` | js/edit/CanvasFileOperations.js |  |  |
| `A3-1069` | 要件1 | 移す:JSDoc | 出力（JS）では形式を選ぶ小窓は出さない（存在しないもの） |  | 02c タスク2 L310 → `js/edit/CanvasFileOperations.js` `exportSprite` | js/edit/CanvasFileOperations.js |  |  |
| `14-1072` | 要件1 | 移す:JSDoc | 自動保存の確定と切り替え処理の順序保証が同じ private 状態を同期区間内で読み書きする密結合のため、1クラスにまとめている（分割すると順序保証が崩れやすい） |  | 02c タスク2 L292 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 1クラスにまとめている理由」を足した） | js/edit/CanvasLibrary.js |  |  |
| `14-1075` | 要件1 | 移す:JSDoc | 注意の見出し（中身は141行） |  | 02c タスク2 L293 → 書かなかった（理由：`14-1077` と同じ事実。見出しの行で中身は `14-1077`。`14-1077` に書いた（`js/edit/CanvasLibrary.js` `start`）） | js/edit/CanvasLibrary.js |  |  |
| `14-1077` | 要件1 | 移す:JSDoc | 起動時に一覧作成のため全記録を一度読み出す。キャンバス数・図形数が極端に多い場合は起動時間を確認する |  | 02c タスク2 L294 → `js/edit/CanvasLibrary.js` `start`（全記録を `getAllRecords` で一度読み出すことだけを書き、「起動時間を確認する」は書かなかった） | js/edit/CanvasLibrary.js |  |  |
| `A2-1008` | 要件1 | 移す:JSDoc | キャンバスは、名前を持つ1つの作品の単位。 |  | 02c タスク2 L295 → `js/edit/CanvasLibrary.js` `CanvasLibrary` | js/edit/CanvasLibrary.js |  |  |
| `A3-025` | 要件1 | 移す:JSDoc | 読み込み中は図形0個・クリップボード空・履歴空のため図形一式を変えない（結合・重なり順の変更は、図形0個・選択集合が空のため何もせず、専用の判定は無い） |  | 02c タスク2 L296 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 起動時の復元」の読み込み完了前の操作の扱い） | js/edit/CanvasLibrary.js |  |  |
| `A3-028` | 要件1 | 移す:JSDoc | 図形一式を変える操作を新しく足す場合は読み込み中の扱いが要る |  | 02c タスク2 L297 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落に「図形一式を変える操作を新しく足すときは読み込み中の扱いを決める」と書いた） | js/edit/CanvasLibrary.js |  |  |
| `A3-029` | 要件1 | 移す:JSDoc | オプションバーは読み込み中も操作でき、選択集合が空のため直前に使った値だけを変える（図形一式を変えない。専用の判定は無い） |  | 02c タスク2 L298 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落。タスク3の `A3-1629` はこの記述を重ねず1文で触れる） | js/edit/CanvasLibrary.js |  |  |
| `A3-030` | 要件1 | 移す:JSDoc | 表示の切り替え（Z・X・C・Tab・ステータスバーのボタン・⛶）は図形一式を変えないため読み込み中も働く（専用の判定は無い） |  | 02c タスク2 L299 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（同じ段落） | js/edit/CanvasLibrary.js |  |  |
| `A3-1021` | 要件1 | 移す:JSDoc | 変更を捨てて移るための確認の小窓は無い（存在しないもの） |  | 02c タスク2 L301 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（「■ 保存に失敗した変更の保持」に確認の小窓を持たないことを足した） | js/edit/CanvasLibrary.js |  |  |
| `A3-1026` | 要件1 | 移す:JSDoc | ファイルの中身はファイルに残る（「いいえ」で今のキャンバスのままでも失われない） |  | 02c タスク2 L302 → `js/edit/CanvasLibrary.js` `createCanvasFromShapes` | js/edit/CanvasLibrary.js |  |  |
| `A3-1031` | 要件1 | 移す:JSDoc | 中止しても最初の prepareSwitch() の副作用（選択モードへの切り替え・選択解除・作成途中の図形の破棄）は残る |  | 02c タスク2 L303 → `js/edit/CanvasLibrary.js` `CanvasLibrary`（切り替え処理の手順1） | js/edit/CanvasLibrary.js |  |  |
| `A3-1042` | 要件1 | 移す:JSDoc | 同じ間、openCanvasId は一覧に無い id を指す |  | 02c タスク2 L304 → `js/edit/CanvasLibrary.js` `CanvasLibraryState`（`openCanvasId`。`#deleteOpenCanvas` で、削除成功後は `#summaries` から除かれ `#openCanvasId` が旧 id のまま `#enterCanvas` まで残ることを確かめた） | js/edit/CanvasLibrary.js |  |  |
| `A3-1084` | 要件1 | 移す:JSDoc | 開く（ファイル）は読んだ collapsed のままキャンバスを作り（replaceAllShapes）、閉じたまま開く |  | 02c タスク2 L305 → `js/edit/CanvasLibrary.js` `createCanvasFromShapes` | js/edit/CanvasLibrary.js |  |  |
