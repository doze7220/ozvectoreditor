# 行き先の表：`70_CompoundPathRenderer.md`
* 元の資料：`./_doc/arch/70_CompoundPathRenderer.md`
* 表が覆う行の範囲：1〜9行（全行。空行・区切り線なし。行き先の違う中身は分け、経緯は別の `消す:経緯` の行にした。分けた箇所は「場所」に原文の語句を添えた）
* 番号：`70-001` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| 70-001 | 1「**CompoundPathRenderer.js**」 | CompoundPathRenderer.js は、複合パス1つのCanvas描画（中の図形の輪郭を1つのパスにまとめ、一番下の図形のスタイルで `evenodd` の塗りと線を描く）だけを、引数だけから毎回描く、状態を持たないレンダラーとして提供する | 消す:ソース | `js/core/CompoundPathRenderer.js` 先頭の責務定義 | PROJECT_ARCHITECTURE.md:85 |  |
| 70-002 | 1「Phase 12-04で新設」 | CompoundPathRenderer.js を新設したPhase番号 | 消す:経緯 |  |  |  |
| 70-003 | 2「**公開**：`drawCompoundPath(ctx, compound)`のみ。」 | 公開は `drawCompoundPath(ctx, compound)` のみ | 消す:ソース | `js/core/CompoundPathRenderer.js` export の並び（コード） |  |  |
| 70-004 | 2「呼び出し元は`core/CanvasManager`の`render`」 | 呼び出し元は `core/CanvasManager` の `render`（複合パスの単位で、アウトライン表示でないとき）だけ | 消す:ソース | `js/core/CanvasManager.js` `render`（JSDoc：複合パスの単位はoutlineが偽なら `drawCompoundPath` で描く） |  |  |
| 70-005 | 3「**手順（命令の順）**：」 | `drawCompoundPath` の手順。`fillColor` が文字列（塗る）・`strokeColor` が文字列（線）のどちらも偽、または `compound.shapes` が空なら何も呼ばない。そうでなければ `beginPath` → 中の図形ごとに `appendOutline` → 塗るなら `fillStyle`・`fill('evenodd')` → 線なら `strokeStyle`・`lineWidth`・`stroke`。塗りは `isFillable()` を問わず `fillColor` が文字列なら塗る。線の太さは一番下の図形の太さ | 消す:ソース | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc・コード） | PROJECT_ARCHITECTURE.md:1084 |  |
| 70-006 | 4「**契約**：図形の`draw`は呼ばない」 | 図形の `draw` は呼ばず、共通メソッドの `appendOutline` だけを呼ぶ。図形・`compound` を書き換えない | 消す:ソース | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc） |  |  |
| 70-007 | 4「図形種別の分岐・固有のプロパティ名を持たない」 | 図形種別の分岐・固有のプロパティ名を持たない | 移す:JSDoc | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（ソースにまだ無い部分：図形種別の分岐・固有のプロパティ名を持たない） |  |  |
| 70-008 | 4「引数`compound`は`CompoundPathRules`の」 | 引数 `compound` は `CompoundPathRules` の `CompoundPath`（複合パスの描く単位でも同じ形）で、`shapes` と `style` だけを読む | 消す:ソース | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（JSDoc の `@param`・コード：`shapes` と `style` だけを分割代入） |  |  |
| 70-009 | 5「**書き出したJSとの一致**：命令の順は」 | 命令の順は、書き出したJSの `draw`（`io/CodeExporter` の `DRAW_SOURCE` の `drawCompoundPath`）と同じ | 消す:ソース | `js/core/CompoundPathRenderer.js` 先頭の責務定義（命令の順は書き出したJSと同じ）、`js/io/CodeExporter.js` `DRAW_SOURCE`（コード） |  |  |
| 70-010 | 5「（エディタで見えるものと」 | 命令の順を揃える理由は、エディタで見えるものと書き出したJSで描かれるものを一致させるため | 移す:JSDoc | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（ソースにまだ無い部分：書き出したJSと命令の順を揃える理由） |  |  |
| 70-011 | 5「一致は`test/io/CodeExporter.compound.test.js`が確かめる」 | 命令の順の一致は `test/io/CodeExporter.compound.test.js` が確かめる | 消す:ソース | `test/io/CodeExporter.compound.test.js` 先頭の責務定義 |  |  |
| 70-012 | 6「**読むもの・知らないこと**：importなし。」 | import なし | 消す:ソース | `js/core/CompoundPathRenderer.js`（コード：import が無い） |  |  |
| 70-013 | 6「複合パスの中身の集め方・一番下の図形」 | 複合パスの中身の集め方・一番下の図形・スタイルの読み替え（`CompoundPathRules`）、ホバーの強調（`CanvasManager` が図形ごとに `drawHover`）、アウトライン表示（`CanvasManager` が図形ごとの `drawOutline`）、状態・DOM・ビュー変換を知らない（変換は呼び出し側が `ctx` に設定済み） | 移す:JSDoc | `js/core/CompoundPathRenderer.js` `drawCompoundPath`（ソースにまだ無い部分：中身の集め方・スタイルの読み替え・ホバー・アウトライン表示・ビュー変換を知らない。状態を持たないは先頭にある） |  |  |
| 70-014 | 7「**使う側**：`core/CanvasManager`だけ」 | 使う側は `core/CanvasManager` だけ | 消す:ソース | `js/core/CanvasManager.js`（import・コード） |  |  |
| 70-015 | 8「**置き場所の理由**：`ThumbnailRenderer`と同じく、」 | `CanvasManager` から分けて置いた理由は、描き方を `node --test` で確かめられるようにするため（`core/` 内で処理が規則・レンダラーを import する向き） | 移す:先頭 | `js/core/CompoundPathRenderer.js` |  |  |
| 70-016 | 8「`CanvasManager`はテストを置かない方針のため」 | `CanvasManager` はテストを置かない方針（描画・配線にテストを置かない） | 消す:重なる | A3-3300 | PROJECT_ARCHITECTURE.md:938 |  |
| 70-017 | 8「実際の見た目（`evenodd`の穴・アンチエイリアス）は」 | 実際の見た目（`evenodd` の穴・アンチエイリアス）は `node --test` で確かめられず、テストプレイで確かめる範囲（確認の状況） | 消す:経緯 |  |  |  |
| 70-018 | 9「**テスト**：`test/core/CompoundPathRenderer.test.js`」 | `test/core/CompoundPathRenderer.test.js` が、偽の `ctx` で、命令の順・塗りなし・線なし・塗りも線も無い／`shapes` が空なら何も呼ばない・塗れない形が一番下でも `fillColor` が文字列なら塗る・図形1つ・`draw` を呼ばず図形を書き換えないことを確かめる | 消す:ソース | `test/core/CompoundPathRenderer.test.js` 先頭の責務定義 |  |  |
| 70-019 | 9「（6件。」 | テストの件数（6件）の記録 | 消す:経緯 |  |  |  |
