# 行き先の表：`11_WindowManager.md`
* 元の資料：`./_doc/arch/11_WindowManager.md`
* 表が覆う行の範囲：1〜5行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`11-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 11-001 | 1「WindowManager.js」 | WindowManager.js は .float-window 要素のドラッグ移動・アクティブ最前面化・イベント遮断を一元管理する DOM 操作専任のクラス | 消す:ソース | `js/core/WindowManager.js` 先頭の責務定義 |  |  |
| 11-002 | 1「Phase 13-01から」 | Phase 13-01 から管理対象が ?dev の確認用ウィンドウだけになったという記録 | 消す:経緯 |  |  |  |
| 11-003 | 1「`?dev`の確認用ウィンドウ`#window-dev-panel`だけ」 | 今の管理対象の .float-window 要素は ?dev の確認用ウィンドウ #window-dev-panel だけ | 移す:先頭 | `js/core/WindowManager.js` |  |  |
| 11-004 | 2「公開メソッド」 | 公開メソッドはなし（コンストラクタのみ） | 消す:ソース | `js/core/WindowManager.js` `WindowManager`（コード） |  |  |
| 11-005 | 3「**検知**」 | 検知はコンストラクタ実行時点で DOM に存在する要素のみ。後から追加される要素の再検知は未対応 | 消す:ソース | `js/core/WindowManager.js` `WindowManager` のコンストラクタのJSDoc（「動的に後から追加される…再検知は行わない」） |  |  |
| 11-006 | 3「`hidden`で静的に置いたウィンドウ」 | hidden で静的に置いたウィンドウ（#window-dev-panel。?dev のとき main.js が表示する）も起動時に配線され、ドラッグ移動は表示中に位置を取得するので、表示に切り替えた後も働く | 移す:JSDoc | `js/core/WindowManager.js` `WindowManager` のコンストラクタ（hidden のウィンドウも配線され表示後も働くことを足す） |  |  |
| 11-007 | 3「Phase 13-01で、ツールパレット」 | ツールパレット・キャンバスパレットのフロートウィンドウをなくした（Phase 13-01）・コードは変えていないという記録 | 消す:経緯 |  |  |  |
| 11-008 | 4「**管理対象外**」 | 上端の2行・ステータスバー・定規・左のツールバー・右のパネルの列は .float-window ではないので管理対象外（ドラッグ移動・最前面化・イベント遮断をしない）。重なりは z-index で決まり、フロートウィンドウ（10以上）はそれらの上へ動かせる | 移す:先頭 | `js/core/WindowManager.js` |  |  |
| 11-009 | 4「（`#left-toolbar`。Phase 13-01）」 | 左のツールバー・右のパネルの列・各パネルを足したPhase番号（Phase 11-02・13-01） | 消す:経緯 |  |  |  |
| 11-010 | 5「**知らないこと**」 | WindowManager は図形データ・選択状態（VectorModel）・操作モード（InputTracker）を知らず、開閉に関与しない（開閉するウィンドウは無い。×は DevPanel が配線する） | 消す:ソース | `js/core/WindowManager.js` 先頭の責務定義（「VectorModel/InputTrackerが持つ状態には一切関与しない」） |  |  |
| 11-011 | 5「Phase 13-01で`PaletteLauncher`をなくした」 | PaletteLauncher をなくしたPhase番号 | 消す:経緯 |  |  |  |
