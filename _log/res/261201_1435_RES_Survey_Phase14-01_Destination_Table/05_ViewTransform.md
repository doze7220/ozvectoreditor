# 行き先の表：`05_ViewTransform.md`
* 元の資料：`./_doc/arch/05_ViewTransform.md`
* 表が覆う行の範囲：1〜4行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`05-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 05-001 | 1「**ViewTransform.js」 | ViewTransform.js はキャンバスのビュー変換状態（倍率 `scale`・オフセット `offsetX`/`offsetY`、`スクリーン = ワールド × 倍率 ＋ オフセット`）を保持する | 消す:ソース | `js/core/ViewTransform.js` 先頭の責務定義・`ViewTransform`（クラスの JSDoc） |  |  |
| 05-002 | 1「スクリーン⇔ワールドの変換式はここにのみ実装する」 | スクリーン⇔ワールドの変換式は `ViewTransform` にのみ実装し、ほかで書かない | 残す:2章 | `js/core/ViewTransform.js` `ViewTransform`（`screenToWorld`・`worldToScreen`） | PROJECT_ARCHITECTURE.md:782 |  |
| 05-003 | 2「**公開メソッド**：`getScale`」 | 公開メソッドは `getScale`・`getState`・`screenToWorld`・`worldToScreen`・`screenLengthToWorld`・`zoomAt`・`panBy`・`reset`・`setView`・`onChange`。静的定数 `MIN_SCALE`・`MAX_SCALE` | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform`（各メソッドの JSDoc・メソッド名と静的定数の値はコード） |  |  |
| 05-004 | 3「**契約**：`zoomAt`はクランプ時も」 | `zoomAt` はクランプ時もカーソル下のワールド点が不変 | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform.zoomAt`（JSDoc） |  |  |
| 05-005 | 3「`panBy`はスクリーン座標」 | `panBy` の移動量はスクリーン座標 | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform.panBy`（JSDoc） |  |  |
| 05-006 | 3「値が実際に変化した場合のみ`onChange`」 | 値が実際に変化した場合のみ `onChange` のリスナーへ通知する | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform.zoomAt`・`panBy`・`reset`・`setView`（JSDoc の「通知もしない」） |  |  |
| 05-007 | 3「`setView(scale, off」 | `setView(scale, offsetX, offsetY)` は倍率とオフセットを一括設定する（設定だけで変換式は持たない）。倍率は `MIN_SCALE`〜`MAX_SCALE` に収め、収めた後の値が今と同じなら通知せず、変われば通知1回、不正な値は `console.warn` して何もしない | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform.setView`（JSDoc） |  |  |
| 05-008 | 3「呼び出し元は`wiring/Disp」 | `setView` の呼び出し元は `wiring/DisplayWiring` の `#fitViewToShapes()`（全体を画面に収める。3章15.） | 消す:ソース | `js/wiring/DisplayWiring.js` `#fitViewToShapes`（コード・JSDoc） |  |  |
| 05-009 | 4「**知らないこと**：図形データ・DOM」 | ViewTransform は図形データ・DOM・`VectorModel`・`CanvasManager` を知らない | 消す:ソース | `js/core/ViewTransform.js` `ViewTransform`（クラスの JSDoc） |  |  |
