# タスク19 の番号の一覧：io CanvasStorage〜DrawElementReader

* 列：番号／要件／表の行き先／表の要旨／相手（要件2：番号・相手の行き先・相手の要旨）／記録の書いた先（要件2は相手の記録。`RES略号 タスク L行 → 書いた先` をすべて。` ／ ` で区切る。番号が行頭に来ない記録・補足の記録は、書いた先の代わりに `（補足）` とその行の全文）／書いた先のファイル（タスク分けに使った、最初の記録の書いた先）／相違の印／表のほかの場所
* RES略号：`02a`＝`./_log/res/261201_2107_RES_Phase14-02a_Core_Comments.md`・`02b`＝`./_log/res/261201_2254_RES_Phase14-02b_Shapes_IO_Comments.md`・`02c`＝`./_log/res/261202_1013_RES_Phase14-02c_Edit_Comments.md`・`02d`＝`./_log/res/261202_1327_RES_Phase14-02d_UI_Test_Comments.md`・`03`＝`./_log/res/261202_1727_RES_Phase14-03_Doc_Rewrite.md`
* 番号の数：61

| 番号 | 要件 | 表の行き先 | 表の要旨 | 相手 | 記録の書いた先 | 書いた先のファイル | 相違 | ほかの場所 |
| ---- | ---- | ---------- | -------- | ---- | -------------- | ------------------ | ---- | ---------- |
| `15-127` | 要件1 | 移す:JSDoc | 他のタブが古い版で開いている場合の onversionchange は扱っていない（版を上げる際は自タブの接続を閉じる処理の追加を検討する）。 |  | 02b タスク4 L408 → `js/io/CanvasStorage.js` `STORAGE_CONFIG`（`onversionchange` が `js/` に無いことを Grep で確かめた） | js/io/CanvasStorage.js |  |  |
| `A2-1014` | 要件1 | 移す:JSDoc | 保存しないものの一覧のうち `CanvasRecord` の JSDoc に無い項目：選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・新しく描く図形のスタイル・表示の状態・スナップの設定・基準点・比率の鍵・その行だけの表示にする前の表示の記憶。 |  | 02b タスク4 L421 → `js/io/CanvasStorage.js` `CanvasRecord` | js/io/CanvasStorage.js |  |  |
| `A2-1018` | 要件1 | 移す:JSDoc | IndexedDB はオリジン単位のため、`file://`、ローカルサーバー経由、ポート番号が違う場合は別のキャンバス一覧になる。 |  | 02b タスク4 L422 → `js/io/CanvasStorage.js` `CanvasStorage`（クラスのJSDoc） | js/io/CanvasStorage.js |  |  |
| `A2-1019` | 要件1 | 移す:JSDoc | 複数タブで同時に開いた場合の整合は扱わない（後から書き込んだ側が残る）。 |  | 02b タスク4 L423 → `js/io/CanvasStorage.js` `CanvasStorage`（クラスのJSDoc） | js/io/CanvasStorage.js |  |  |
| `15-226` | 要件1 | 移す:JSDoc | toModuleText の宣言の行の形を変えるときは取り出しとテストも同時に直す。 |  | 02b タスク3 L379 → `CodeExporter.toModuleText` のJSDoc（宣言の行の形を変えるときは`extractSpriteDataText`とテストも直す） | js/io/CodeExporter.js |  |  |
| `15-249` | 要件1 | 移す:JSDoc | 利用者の入力（キャンバス名等）をコードとして埋め込まない（値は JSON の文字列としてのみ入る）。 |  | 02b タスク3 L380 → `toModuleText` のJSDoc（利用者の入力はJSONの文字列としてのみ入る） | js/io/CodeExporter.js |  |  |
| `15-312` | 要件1 | 移す:JSDoc | 図形の toDrawElement を変えたら draw・埋め込む描画処理・テストと揃える。 |  | 02b タスク3 L381 → `DRAW_SOURCE` のJSDoc（`toDrawElement`・`draw`・埋め込む描画処理のどれかを変えたら残りとテストを揃える） | js/io/CodeExporter.js |  |  |
| `A2-569` | 要件1 | 移す:JSDoc | 利用側は既定のimportで受け取り、位置・回転を`ctx`に設定してから`draw(ctx)`（焼き付けたときは焼き付けの`draw(ctx)`）を呼ぶ |  | 02b タスク3 L382 → `toModuleText` のJSDoc（利用側の使い方） | js/io/CodeExporter.js |  |  |
| `A2-621` | 要件1 | 移す:JSDoc | `draw(ctx)`の明示設定に塗りの分（`fillStyle`等）は足さない（塗る要素は描くたびに`fillStyle`を設定するため、ゲーム側の`ctx`の値に左右されない） |  | 02b タスク3 L383 → `DRAW_SOURCE` のJSDoc（塗りの分を明示設定に足さない・線の設定を明示する理由・明示しないもの） | js/io/CodeExporter.js |  |  |
| `A2-677` | 要件1 | 移す:JSDoc | 設定を明示する理由：エディタの図形の線が既定値で描かれているため、ゲーム側の`ctx`の値に左右されないようにする |  | 02b タスク3 L384 → `DRAW_SOURCE` のJSDoc（`A2-621` と同じ段落） | js/io/CodeExporter.js |  |  |
| `A2-678` | 要件1 | 移す:JSDoc | 明示しないもの：`globalAlpha`・`globalCompositeOperation`・影・`filter`・変換。ゲーム側が意図して使う合成・効果と配置であり、`ctx`の現在の変換の上に描く要件のため。配置は`ctx`の変換で行う |  | 02b タスク3 L385 → `DRAW_SOURCE` のJSDoc（`A2-621` と同じ段落） | js/io/CodeExporter.js |  |  |
| `A2-674` | 要件1 | 移す:JSDoc | 既定のexportのみにした理由：`import`する側が名前を付けるため衝突しない。`draw`は`this`を使わず`const { draw } = body`と取り出しても動く |  | 02b タスク3 L386 → `toModuleText` のJSDoc（既定のexportのみの理由・`this`を使わない・JSONを式として埋め込む） | js/io/CodeExporter.js |  |  |
| `A2-675` | 要件1 | 移す:JSDoc | スプライトデータはJSONのまま式として埋め込む（ES2019以降が前提）。キーは本アプリが組み立てる固定のもので、利用者の入力を含む値はJSONの文字列としてのみ埋め込まれコードとして解釈されない |  | 02b タスク3 L387 → `toModuleText` のJSDoc（`A2-674` と同じ段落） | js/io/CodeExporter.js |  |  |
| `A2-683` | 要件1 | 移す:JSDoc | 組み立て用JSの例のコードの1行目：ファイル名のコメント`// _hero.js` |  | 02b タスク3 L388 → `toModuleText` のJSDoc に使い方の例（`_hero.js`）を1つのコードブロックとして書いた。例は実コードの`export default { ...spriteData, draw }`の形と合う。 | js/io/CodeExporter.js |  |  |
| `A2-705` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L389 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-706` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L390 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-707` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L391 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-708` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L392 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-709` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L393 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-710` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L394 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-711` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L395 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-712` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L396 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-713` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L397 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-714` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L398 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-715` | 要件1 | 移す:JSDoc | 同上（490） |  | 02b タスク3 L399 → `toModuleText` のJSDoc（`A2-683` の使い方の例） | js/io/CodeExporter.js |  |  |
| `A2-1007` | 要件1 | 移す:JSDoc | 名前の頭の `_` はJSの往復で外れるが許容する（判断）。 |  | 02b タスク4 L420 → `js/io/DocumentFileIO.js` `DocumentFileIO.toSpriteModuleFileName` | js/io/DocumentFileIO.js |  |  |
| `03-126` | 要件1 | 移す:JSDoc | エディタ内のアイテムの `kind` は作業データに出ない（作業データの `type: 'group'` と `kind: 'group'` が別であることは JSDoc にある。`kind` が出ないことは無い） |  | 02b タスク2 L345 → `js/io/DocumentSerializer.js` `GROUP_TYPE` | js/io/DocumentSerializer.js |  |  |
| `15-009` | 要件1 | 移す:JSDoc | DocumentSerializer は DOM・図形種別の分岐・図形固有のプロパティ名を知らず、図形単位の変換は ShapeFactory・図形クラスへ委譲する（マイグレーション表を除く）。 |  | 02b タスク2 L346 → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc） | js/io/DocumentSerializer.js |  |  |
| `15-039` | 要件1 | 移す:JSDoc | 版4へ上げた理由：古いエディタは type: 'group' を未知の図形種別として読み飛ばし、フォルダの中の図形ごと失うため（版4の作業データを古いエディタで開くと全体が断られる）。 |  | 02b タスク2 L347 → `js/io/DocumentSerializer.js` `migrateVersion3To4` | js/io/DocumentSerializer.js |  |  |
| `15-053` | 要件1 | 移す:JSDoc | serialize 系は入力を検証せず、toJSON を持たない要素が混ざると例外になる。アイテムまたは図形インスタンスの配列のみを渡し、保存・復元の経路は必ず model.getItems()・result.items を渡す（素の図形を渡すと名前の無い図形として扱われ、名前・フォルダが失われる）。 |  | 02b タスク2 L348 → `js/io/DocumentSerializer.js` `DocumentSerializer.serialize` | js/io/DocumentSerializer.js |  |  |
| `15-078` | 要件1 | 移す:JSDoc | この try/catch は図形クラスの実装不具合による例外も吸収する。理由欄に検証メッセージ以外が出た場合はデータ不正ではなく実装不具合を疑う。 |  | 02b タスク2 L349 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize` | js/io/DocumentSerializer.js |  |  |
| `15-080` | 要件1 | 移す:JSDoc | マイグレーション関数は引数を書き換えない（旧版の入力は呼び出し元の作業データそのものが渡るため）。 |  | 02b タスク2 L350 → `js/io/DocumentSerializer.js` `MIGRATIONS` | js/io/DocumentSerializer.js |  |  |
| `15-083` | 要件1 | 移す:JSDoc | 履歴のスナップショットは凍結されている（現行版のためマイグレーションには渡らない）。 |  | 02b タスク2 L351 → `js/io/DocumentSerializer.js` `MIGRATIONS` | js/io/DocumentSerializer.js |  |  |
| `15-084` | 要件1 | 移す:JSDoc | 版を上げるときは test/io/ へマイグレーションのテストを追加する。 |  | 02b タスク2 L352 → `js/io/DocumentSerializer.js` `MIGRATIONS`（「版を追加する手順」の4.にテストを足す手順を足した） | js/io/DocumentSerializer.js |  |  |
| `15-093` | 要件1 | 移す:JSDoc | 組み立てた図形の id は undefined のままで、VectorModel が id を付ける。 |  | 02b タスク2 L353 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements` | js/io/DocumentSerializer.js |  |  |
| `15-104` | 要件1 | 移す:JSDoc | 版5へ上げた理由：古いエディタ（版4まで）が複合パスを未知のキーとして黙って普通のフォルダとして開くと見た目が変わるため（版を上げれば全体が断られる）。版5の作業データを古いエディタで開くと全体が断られる。 |  | 02b タスク2 L354 → `js/io/DocumentSerializer.js` `migrateVersion4To5` | js/io/DocumentSerializer.js |  |  |
| `16-1144` | 要件1 | 移す:JSDoc | 作業データ形式の版を上げるときはtest/io/へマイグレーションのテスト（旧版が現行版として読める・引数を書き換えない等）を足す |  | 02b タスク2 L355 → 書かなかった（理由：`15-084` と同じ事実。すでに書いてあった（`js/io/DocumentSerializer.js` `MIGRATIONS`）） | js/io/DocumentSerializer.js |  |  |
| `47-036` | 要件1 | 移す:JSDoc | 名前の無いファイルをインポートすると、ファイルの中の名前のまま入るため、キャンバスにある番号と重なる名前が付くことがある |  | 02b タスク2 L356 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserialize` | js/io/DocumentSerializer.js |  |  |
| `A1-1127` | 要件1 | 移す:JSDoc | フォルダの語彙（type: 'group'・compound）を知るのはDocumentSerializerだけ。 |  | 02b タスク2 L357 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements` | js/io/DocumentSerializer.js |  |  |
| `A2-503` | 要件1 | 移す:JSDoc | 作業データの要素に`kind`は出ない（図形は`type`で表す） |  | 02b タスク2 L358 → `js/io/DocumentSerializer.js` `DocumentData`（`03-126` の `GROUP_TYPE` にも同じ趣旨の1文。表の移し先どおり2か所） | js/io/DocumentSerializer.js |  |  |
| `A2-506` | 要件1 | 移す:JSDoc | 開いているときにキーを書かない理由：既存の作業データ・テストの形を変えないため |  | 02b タスク2 L359 → `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement` | js/io/DocumentSerializer.js |  |  |
| `A2-516` | 要件1 | 移す:JSDoc | 保存に含めないもの：選んでいるフォルダ・描き込む先・頂点の選択・吸い付きの表示・新しく描く図形のスタイル（直前に使った値）・表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）・スナップの設定（ON/OFF・単位）。（選択集合・ホバー・作成中の図形・選択矩形・ビュー変換はクラスのJSDocに既にある） |  | 02b タスク2 L360 → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc） | js/io/DocumentSerializer.js |  |  |
| `A2-519` | 要件1 | 移す:JSDoc | 図形クラスは`name`・`visible`・`locked`・フォルダを知らない（要素の組み立て・読み取りは`DocumentSerializer`） |  | 02b タスク2 L361 → `js/io/DocumentSerializer.js` `DocumentSerializer.#itemToElement` | js/io/DocumentSerializer.js |  |  |
| `A2-527` | 要件1 | 移す:JSDoc | 版2の円・弧は右端が横向き・上端が縦向きの形しか作れなかったため、そろえた後の描画・当たり・外枠・書き出しは版2の読み方と同じ（`points[3]`・`[4]`は版2・版3のどちらでも形に効かない） |  | 02b タスク2 L362 → `js/io/DocumentSerializer.js` `migrateVersion2To3` | js/io/DocumentSerializer.js |  |  |
| `A2-528` | 要件1 | 移す:JSDoc | 版を上げた理由：回した・上下に裏返した円・弧は古いエディタ（半径を右端・上端の座標から読む）で形が変わって読まれるため |  | 02b タスク2 L363 → `js/io/DocumentSerializer.js` `migrateVersion2To3` | js/io/DocumentSerializer.js |  |  |
| `A2-532` | 要件1 | 移す:JSDoc | 版を上げた理由：版4の作業データはフォルダの要素を含み、古いエディタが読むと未知の図形種別としてフォルダの中の図形ごと失うため（版を上げれば全体が断られる） |  | 02b タスク2 L364 → `js/io/DocumentSerializer.js` `migrateVersion3To4`（`15-039` と同じ文） | js/io/DocumentSerializer.js |  |  |
| `A2-551` | 要件1 | 移す:JSDoc | 版を上げた理由：上げないと`strokeColor: null`の図形が古いエディタで黙って捨てられるため |  | 02b タスク2 L365 → `js/io/DocumentSerializer.js` `migrateVersion1To2` | js/io/DocumentSerializer.js |  |  |
| `A2-552` | 要件1 | 移す:JSDoc | 版1の`strokeColor: null`は版1では不正だったが、移行は`strokeColor`に触れないため版2の規則で線なしとして読まれる（エディタが書き出した版1には現れない値。許容） |  | 02b タスク2 L366 → `js/io/DocumentSerializer.js` `migrateVersion1To2` | js/io/DocumentSerializer.js |  |  |
| `A2-560` | 要件1 | 移す:JSDoc | 作業データの内容にキャンバス名は含まれない |  | 02b タスク2 L367 → `js/io/DocumentSerializer.js` `DocumentSerializer`（クラスのJSDoc） | js/io/DocumentSerializer.js |  |  |
| `A2-659` | 要件1 | 移す:JSDoc | 図形の`id`は読み込みの時点では無く、`VectorModel`が付ける |  | 02b タスク2 L368 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements`（`15-093` と同じ文） | js/io/DocumentSerializer.js |  |  |
| `A2-663` | 要件1 | 移す:JSDoc | 組み立てた複合パスのフォルダは平らに1つの中に並び（内側のフォルダは戻らない）、隠していた図形は戻らない |  | 02b タスク2 L369 → `js/io/DocumentSerializer.js` `DocumentSerializer.deserializeShapeElements` | js/io/DocumentSerializer.js |  |  |
| `A2-555` | 要件1 | 保留 | ブラウザ内に保存された旧版の記録は開いただけでは書き換わらず、編集して自動保存されると新しい版になる |  | 02b タスク2 L370 → `js/io/DocumentSerializer.js` `MIGRATIONS` | js/io/DocumentSerializer.js |  | PROJECT_ARCHITECTURE.md:433 |
| `A2-557` | 要件2 | 保留 | ブラウザ内に保存された版4の記録は開いただけでは書き換わらず、編集して自動保存されると版5になる（432行と同じ一般則） | `A2-555`（保留）ブラウザ内に保存された旧版の記録は開いただけでは書き換わらず、編集して自動保存されると新しい版になる | 02b タスク2 L370 → `js/io/DocumentSerializer.js` `MIGRATIONS` | js/io/DocumentSerializer.js |  | PROJECT_ARCHITECTURE.md:432 |
| `15-278` | 要件1 | 移す:JSDoc | 円・弧は Ellipse の points の約束（輪郭 中心 + u·cos t − w·sin t）に合わせ、rotation と開始角から u・w を求め、points＝[中心, 中心 + u, 中心 + w, 開始角の点, 中心 + u] にする。 |  | 02b タスク4 L409 → `js/io/DrawElementReader.js` `convertEllipse` | js/io/DrawElementReader.js |  |  |
| `15-280` | 要件1 | 移す:JSDoc | 4分の1回転の整数倍でちょうどの値を使う理由：回していない円・約束の位置の弧が Ellipse の縦横に沿った枝に入り、描いたときと同じ点になるため。 |  | 02b タスク4 L410 → `js/io/DrawElementReader.js` `exactCosSin` | js/io/DrawElementReader.js |  |  |
| `A1-812` | 要件1 | 移す:JSDoc | sourceの無いJSのelementsから組み立てるときに、四角い閉じたパスを矩形に戻すこと・曲線の通る点や角・フォルダ・名前を推し量ること・半周でない弧や1周でない円を図形として表すことはしない（2章「エディタで開くときの規則」と同じ事実） |  | 02b タスク4 L414 → `js/io/DrawElementReader.js` `DrawElementReader.toShapeData` | js/io/DrawElementReader.js |  | PROJECT_ARCHITECTURE.md:463 |
| `A2-650` | 要件1 | 移す:JSDoc | 四角い閉じたパスも矩形には戻さず、4点・4区間の閉じたパスになる |  | 02b タスク4 L415 → `js/io/DrawElementReader.js` `convertPolyline` | js/io/DrawElementReader.js |  |  |
| `A2-652` | 要件1 | 移す:JSDoc | 曲線の通る点・角（`corners`）は推し量らず付けない |  | 02b タスク4 L416 → `js/io/DrawElementReader.js` `convertBezierPath` | js/io/DrawElementReader.js |  |  |
| `A2-653` | 要件1 | 移す:JSDoc | `quadratic`→`curve`（3点でなければ`Curve.fromJSON`が断り、読み飛ばす） |  | 02b タスク4 L417 → `js/io/DrawElementReader.js` `convertQuadratic`（`Curve.fromJSON` が `validateShapeData` の点の数 3 で断ることを確かめた） | js/io/DrawElementReader.js |  |  |
| `A2-655` | 要件1 | 移す:JSDoc | `Ellipse`の`points`の約束（`[0]`中心・`[1]`＝`u`・`[2]`＝`w`・`[3]`開始角・`[4]`終了角。輪郭`中心 + u·cos t − w·sin t`）に合わせ、描画要素の輪郭（`rotation`・開始角を含む）と同じ輪郭になる共役な半径を求める。4分の1回転の整数倍のときは`cos`・`sin`をちょうどの値にする |  | 02b タスク4 L418 → `js/io/DrawElementReader.js` `convertEllipse`（`15-278` と同じ JSDoc にまとめた） | js/io/DrawElementReader.js |  |  |
| `A2-661` | 要件1 | 移す:JSDoc | 組み立てた曲線のパスの区間はすべて曲がり方を持つ区間になるため、頂点を動かしてもなめらかにつなぎ直さない |  | 02b タスク4 L419 → `js/io/DrawElementReader.js` `convertBezierPath`（`A2-652` と同じ JSDoc） | js/io/DrawElementReader.js |  |  |
