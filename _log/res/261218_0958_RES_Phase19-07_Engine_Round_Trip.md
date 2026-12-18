# RES: 作業計画・作業レポート (Phase 19-07) : OZ Engineとの往復
* 参照元REQ: `./_log/req/261217_1156_REQ_Phase19-07_Engine_Round_Trip.md`

## 1. 作業目的
キャラクターエディタで組んだ戦闘機（パーツ2枚以上）を、エディタの手順で書き出した一式のまま、ゲームの画面で `import` と `draw(ctx)` だけで、エディタの見た目どおりに1つのキャラクターとして扱えることを確かめる。自動テストで確かめられる範囲（描けること・エディタの描画との一致・外枠 `bounds` がエンジンの焼き付けの条件を満たし描く点を全部含むこと・外の変換をかけても位置関係が変わらないこと・パーツ1枚の差し替えで絵と `bounds` が変わること）は新しいテスト1本で確かめ、前の作業のテストで確かめている所は二重に書かない。エンジンへ渡す連絡票（キャラクターファイルの書き出し・名前の頭の印 `+`・版8の開いた線の塗り）と、発注者がエンジンの画面で確かめる手順を作業レポートに書く。エンジンのリポジトリは読むだけで変えない。キャラクターファイル・パーツのJSの形と描き方は、食い違いが見つからない限り変えない。

## 2. アーキテクチャ設計
テンプレートの「要件N」の見出しの代わりに、設計0〜設計5の見出しを立てる（本文・タスクが設計の番号で参照するため）。各見出しに、当たる REQ の要件（または作業手順）を添える。

### 設計0：エンジンの約束と書き出しの突き合わせの表（REQ 作業手順2の「最初に書くこと」。要件1〜4の土台）
エンジンの資料（`D:\ozlab\ozengine-web\oz\ENGINE_API.md`）の23章「スプライトJS」・25章「キャンバスキャッシュ」の約束を1行ずつ挙げ、キャラクターファイル（`+〈名前〉.js`。形の持ち主は `js/io/CharacterModuleExporter.js`）と、一式に入るパーツのJS（スプライトJS。`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`）が満たしているかと、どこで確かめるかを書く。「新テスト」はタスク1〜3で作る `test/edit/CharacterExporter.engine.test.js`（設計2）、「発注者」は設計5の手順の番号。

*   **行に挙げる約束の基準**：23章・25章の約束のうち、次のどちらかに当たるものを1つずつ行に挙げる。
    *   (a) 書き出したファイル（キャラクターファイル・パーツのJS）に求めること（置き場所・名前・`import`・既定の export・`draw` の描き方・`bounds`）。キャラクターファイルが満たすかを「満たす」「食い違い」「資料の不足」で書く。
    *   (b) エンジン・利用側が書き出したファイルをどう扱うか（読むキー・`options` に渡すもの・`draw` を呼ぶ回数と時期・渡す `ctx`・焼き付けた絵の位置・大きさ・切れ方・見え方・例外の伝わり方）。エンジンの側が守る約束は「エンジンの側の約束」と書き、キャラクターファイルの側で関わる点があれば添える。キャラクターファイルにも、確かめのシーンのコードにも当たらないものは「対象外」と書く。
    *   挙げないもの：焼き付けた後の画像の持ち方だけに関わる約束（戻り値が `draw`・`refresh`・`dispose` だけであること、`dispose`、手放した後のエラー、焼き付け用の Canvas を用意できないエラー、画像のメモリ）、継承したシーンの `super.init`・`super.destroy`、キャラクターファイルの絵に当たらない注意（文字の焼き付け・色違い）、`bounds` を持たない描く処理での範囲の書き方。

| # | 章 | エンジンの約束 | 満たしているか | どこで確かめるか |
|---|---|---|---|---|
| 1 | 23 | スプライトJSは `assets/sprites/` に置く、エディタが書き出すJSで、エンジンは中身を解析せず読み込みもしない（`Assets.load` の対象外） | 満たす。キャラクターファイルとパーツのJSを、一式のフォルダの中身のまま `assets/sprites/` に置く。エンジンの解析は要らない | 発注者1 |
| 2 | 23 | 利用側は `import` し、既定の export の `draw(ctx)` を呼ぶだけ | 満たす。キャラクターファイルの既定の export は `draw(ctx)` を持ち、パーツのJSを自分で `import` する | 新テスト（T2）・発注者1 |
| 3 | 23 | 書き出しの `bounds` はキャンバスキャッシュの範囲として読んでよい。それ以外のキー（`format`・`formatVersion`・`elements`・`source` など）は読まない | 満たす。キャラクターファイルの既定の export は `bounds` を持つ。ほかのキー（`format`・`formatVersion`・`parts`）は読まない約束を連絡票で伝える | 新テスト（T3）・連絡票 |
| 4 | 23 | `draw(ctx)` は `ctx` の状態を元に戻して終わる | 満たす。パーツごとに `save` → 変換 → パーツの `draw` → `restore`（例外のときも `restore`） | 既存 `test/io/CharacterModuleExporter.import.test.js`（「save と restore の数がそろう」「例外を投げても restore してから投げ直す」）＋新テスト（T2：実物のパーツのJSで、描いた後に行列・線の設定・重ねた数が元のまま） |
| 5 | 23 | スプライトは見た目だけを持つ（位置・HP・`update()` などは利用側） | 満たす。データは配置（パーツの並び）だけで、`update` などを持たない | 読み取りで確かめた（`CharacterModuleExporter` の `BODY_SOURCE`） |
| 6 | 23 | 座標の単位は px、基準点は原点 (0, 0)、y 軸は下向き。エディタの px はそのままゲームの px | 満たす。パーツの位置はキャラクターの原点を基準にした px、倍率1でエディタと同じ大きさ | 既存 import テスト（点の写り先が `toPartWorldPoint` と一致）＋新テスト（T2：エディタのパーツの描画 `drawCharacterParts` と同じ絵）・発注者1 |
| 7 | 23 | 配置（位置・回転・拡大縮小）は呼ぶ側が `ctx` の変換で行ってから `draw` を呼ぶ。`save`・`restore` で囲む | 満たす。`draw` は `ctx` の今の変換の上に描く | 新テスト（T4）・発注者2 |
| 8 | 23 | 回転の基準となる前方の向きはゲームごとに決める | 対象外（キャラクターエディタで、その向きにそろえて組む） | ― |
| 9 | 23 | 多数を毎フレーム描くときは焼き付けると軽い。不透明度を使ったスプライトは焼き付けて使う | 満たす（パーツのJSの `draw` は不透明度の画面外のキャンバスを描くたびに作る。キャラクターでも同じ）。焼き付けて使うことを連絡票で伝える | 発注者3・連絡票 |
| 10 | 23 | つなぎのスプライト（手で書く `export default { draw }`） | 対象外 | ― |
| 11 | 23 | 組み立て用のJSは名前の頭に `_` を付ける（例 `_hero.js`） | **食い違い**（エディタは頭に `+` を付ける。発注者の決定、2026-12-17。理由は GitHub Pages の標準の公開で頭が `_`・`#` のファイルが公開されないため）。エディタは直さず、エンジンの資料を直してもらう（設計1） | 連絡票 |
| 12 | 23 | 組み立て用のJSは同じ `assets/sprites/` のパーツを相対パス（`./body.js` など）で `import` してよい。エンジン（`oz`）・`js/`・`assets/sprites/` の外は `import` しない | 満たす。`import` は `./〈パーツのJSの名前〉`（`%`・`#` を符号化）だけ | 既存 `test/io/CharacterModuleExporter.test.js`（`import` の行）・既存 import テスト（空白・日本語・`#`・`%`・`'`・`+` を含む名前）＋新テスト（T1・T2：一式のフォルダの実ファイル） |
| 13 | 23 | 組み立て用のJSも既定の export で `draw(ctx)` を持つ | 満たす | 既存 import テスト（「既定の export はデータと bounds と draw を持つ」） |
| 14 | 23 | 組み立て用のJSは「エディタのアニメーションの機能で書き出す想定で、存在せず、エンジンにも専用の読み込みはない」 | **食い違い**（キャラクターエディタが書き出すようになった。エンジンに専用の読み込みが要らない点は同じ）。エンジンの資料を直してもらう（設計1） | 連絡票 |
| 15 | 23 | 時間の引数（`draw(ctx, t)` など）はそのときに決める | 満たす（`draw(ctx)` だけ） | ― |
| 16 | 23 | 形式の記載箇所は `js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` | **資料の不足**（キャラクターファイルの形式は `js/io/CharacterModuleExporter.js`）。エンジンの資料に足してもらう（設計1） | 連絡票 |
| 17 | 25 | `source` は関数か、`draw` が関数のオブジェクト | 満たす | 新テスト（T3：`typeof character.draw === 'function'`） |
| 18 | 25 | `options.bounds` は必須で、4つの有限の数、`maxX > minX`、`maxY > minY` | 満たす（描くパーツが1つ以上あり、パーツの絵の外枠に広さがあるとき）。描くパーツが無い（全部隠した・絵が無い・図形0個）と `bounds` は `null` で、`create` はエラーになる。スプライトJSの図形0個（`bounds` が `null`）と同じ扱いで、食い違いではない。連絡票で伝える | 新テスト（T3：エンジンの `validateCreateArgs` の `bounds` の条件の写しで確かめる）・既存 import テスト（「空のキャラクター・描くパーツが無いキャラクターは null」） |
| 19 | 25 | `options.scale` は任意で、既定は1、正の有限数 | 対象外（連絡票の例・設計5のシーンのコードは `scale` を渡さず、既定の1で焼き付ける） | ― |
| 20 | 25 | `bounds` は `source` の座標（拡大前の px）で、線の位置による広がり・とがった角（`miter`）の先・四角い線の端の角を含む | 満たす。パーツのJSの `bounds`（線・角の先・端を含む）の4隅を、パーツの変換で写した外枠の和（実際より大きくなることはあるが、小さくならない） | 新テスト（T3：描く点が全部収まる）・既存 import テスト（`transformPartBounds` の和と一致）・既存 `test/io/SpriteSerializer.strokeTips.test.js`（パーツの `bounds` に角の先・端が入る） |
| 21 | 25 | `bounds`・`scale` は `create` のときに決まり、後から変わらない | 満たす。キャラクターの `bounds` は読み込んだとき（モジュールの評価のとき）に1回求める。パーツのJSを差し替えたら、読み込み直す（ページの再読み込み）と新しい `bounds` になる | 新テスト（T5）・発注者4 |
| 22 | 25 | `options` のほかの項目は読まない | 対象外（キャラクターファイルは `options` を作らない。連絡票の例・設計5のシーンのコードは `{ bounds: fighter.bounds }` だけを渡す） | ― |
| 23 | 25 | `source` に渡す `ctx` は焼き付けの変換が設定済みで、`source` は変換を自分で設定しない | 満たす。キャラクターの `draw` は `translate`・`rotate`・`scale` を `save`・`restore` の中で掛けるだけ。パーツの不透明度の `drawImage` の間だけの `setTransform` は、`getTransform` で得た今の変換から画素の位置を求め `restore` で戻す（スプライトJSの約束の範囲。23章が焼き付けを勧めている描き方）。エンジンの側の約束として、`source` が `ctx` の状態を戻さずに終わっても、例外を投げても、その状態は次の焼き付けに持ち越されない（25章。`ENGINE_API.md:994`） | 新テスト（T4：外の変換の上で描いても同じ絵。不透明度の画面外のキャンバスを含む） |
| 24 | 25 | 焼き付けの `draw(ctx)` は「`save` → `scale(scale, scale)` → `source` を描く → `restore`」と同じ位置・大きさに描く。呼ぶ側は `scale` を掛けない | エンジンの側の約束（キャラクターファイルの側は、表の23の `ctx` の上に原点基準で描くだけ） | 発注者3 |
| 25 | 25 | 呼ぶ側は `translate`・`rotate`・`scale` を掛けてから焼き付けの `draw(ctx)` を呼べる | エンジンの側の約束（キャラクターに関わらない）。焼き付けの `draw` の `ctx` の状態の約束は、23章「使い方」の `draw(ctx)` と同じ（25章。`ENGINE_API.md:999`） | 発注者3 |
| 26 | 25 | 拡大・縮小・回転を掛けていないときは画像の1画素を画面の1画素に合わせて描き（位置は画素に丸める）、回転したときは画像の補間で描く | エンジンの側の約束（設計5の右の戦闘機（焼き付け）は移動だけを掛けて描く） | 発注者3 |
| 27 | 25 | `bounds` のすぐ外の余白（`BAKE_MARGIN` の2画素）より外は切れる | 満たす（描く点が `bounds` に収まる） | 新テスト（T3）・発注者3 |
| 28 | 25 | 自動の焼き直し（ウィンドウの大きさなどが変わると、次に描くときに描く処理がまた呼ばれる）と `refresh()`（その時点の描く処理を呼び直す） | エンジンの側の約束。キャラクターファイルの側で関わるのは2点：(1) `draw` は何度呼んでもよい（状態を持たず、呼ぶたびに配置の並びのとおりにパーツの `draw` を呼ぶだけで、`bounds` も読み込みのときの値のまま）ので満たす。(2) パーツのJSのファイルを差し替えても、読み込み済みのモジュールは変わらないので、そのまま描く絵も焼き付けも、ページを読み込み直して焼き付けを作り直すまで古い絵のまま（`refresh()`・自動の焼き直しでは新しい絵にならない）。連絡票で伝える | (1) 新テスト（T4：同じモジュールの `draw` を外の変換の有無で2回呼び、同じ命令になる）。(2) 発注者4（ページを読み込み直してから見る）・連絡票 |
| 29 | 25 | 作れる時期：`Engine.start` の後。シーンの `init` で作り、`destroy` で手放す。焼き付けは `create` の中ですぐ行われる（`Engine.start` の前の `create` はエラー） | エンジンの側の約束（キャラクターファイルは `import` のときに `bounds` を求めるだけで、焼き付けの時期に関わらない）。連絡票の例・設計5のシーンのコードは、これに従って `init` で作り `destroy` で `dispose` する | 発注者1（コンソールにエラーが出ていない）・発注者3 |
| 30 | 25 | 注意：`scale` と大きく違う倍率（呼ぶ側の `ctx.scale` など）で描くと、拡大ではぼやけ、縮小では細い線が淡くなる | 対象外（設計5の中央の戦闘機（大きさが変わる）は焼き付けずにそのまま描き、右の戦闘機（焼き付け）は倍率を掛けずに描くので、キャラクターファイルにも確かめのシーンのコードにも当たらない） | ― |
| 31 | 25 | 版5以前のスプライトJSは `bounds` がとがった角の先を含まない | 満たす（一式のパーツのJSは今の版8で書き出す） | ― |
| 32 | 25 | 時間で変わる絵は対象にしない | 満たす（キャラクターは時間で変わらない） | ― |
| 33 | 25 | `create` の引数の検証の順とエラーの文 | 満たす（`bounds` が `null` のとき以外は検証を通る） | 新テスト（T3） |
| 34 | 25 | 描く処理が投げた例外は、包み直さずそのまま伝わる（`create` の中なら焼き付けは返らない。`refresh()`・自動の焼き直しなら、その呼び出しから出て、次に描くときにもう一度焼き直される） | エンジンの側の約束。キャラクターファイルの `draw` は、パーツの `draw` が投げた例外を `restore` してから包まずに投げ直すので、パーツのJSの例外がそのまま伝わる | 既存 import テスト（「パーツの draw が例外を投げても restore してから投げ直す」） |

### 設計1：見つかった食い違いと直し方の案（REQ 作業手順2の「食い違いが見つかったとき」・要件4: 見つかった食い違いの直し）
*   **ソースの食い違いは、読んだ範囲では見つからなかった**。キャラクターファイル・パーツのJSの形と描き方は変えない（REQ の自己監査「食い違いが無いのに書き出しの形・描き方を変えない」）。
*   **エンジンの資料の食い違い（表の11・14・16）**：エディタの側は直さない（頭の印 `+` は発注者の決定、形式の持ち主はエディタのソース）。連絡票（設計4）で、エンジンの側に次を直してもらう：23章「組み立て用のJS」の `_` の決まりと例 `_hero.js` を `+`（例 `+hero.js`）へ、「エディタのアニメーションの機能で書き出す想定で、存在せず」をキャラクターエディタが書き出す旨へ、「形式の記載箇所」にキャラクターファイルの形式が `js/io/CharacterModuleExporter.js` にあることを足す。いずれもキャラクターファイルの形式の変更ではない（発注者の判断は要らない）。
*   **`bounds` が `null` になる場合（表の18）**：食い違いではない（スプライトJSの図形0個と同じ）。直さず、連絡票に書く。
*   **新テストで食い違いが見つかったとき**（要件4）：テストを合わせて書き換えず、ソースも直さずに作業を止め、どの確かめが・どの値で食い違ったかを4章と5章に書いて報告する（直し方はそのとき発注者・設計と決める。キャラクターファイルの形式・パーツのJSの形の変更になるなら、直す前に発注者の判断を求める）。

### 設計2：自動の確かめ（要件1: 自動で確かめる。`test/edit/CharacterExporter.engine.test.js` 新規）
置く所は `test/edit/`（確かめる手順の持ち主が `js/edit/CharacterExporter.js` のため。名前は `<対象>.<観点>.test.js`）。ソースは変えない（テストのためにソースを変えない）。

*   **使う物（すべて公開 API・相対パスの import）**：`node:test`・`node:assert/strict`・`node:fs`（`mkdtempSync`・`mkdirSync`・`writeFileSync`・`rmSync`）・`node:os`（`tmpdir`）・`node:path`（`join`）・`node:url`（`pathToFileURL`）、`js/edit/CharacterExporter.js`（`CharacterExporter`）・`js/edit/CanvasFileOperations.js`（`CanvasFileOperations` の `buildSpriteModule`）・`js/io/CharacterModuleExporter.js`・`js/io/DocumentFileIO.js`（`DocumentFileIO`・`toCanvasNameKey`）・`js/io/DocumentSerializer.js`・`js/io/CharacterSerializer.js`（`createPart`）・`js/io/SpriteSerializer.js`（`computeShapesBounds`・`computeShapesGeometryBounds`・`computeDrawUnitBounds`）・`js/core/CanvasArtRules.js`（`buildCanvasArt`）・`js/core/CharacterPartRenderer.js`（`drawCharacterParts`）・`js/shapes/` の `Rect`・`Path`・`Ellipse`。エンジンのファイルは import しない（`import-rules` の表は `test/ -> js/ node:` だけで、テストをエンジンのリポジトリに頼らせないため。エンジンの条件は写しで書き、写し元をコメントに書く）。
*   **一式の作り方（エディタの手順そのまま）**：
    *   キャンバス3つの図形・フォルダのアイテム（`{kind: 'shape', shape, name, visible: true, locked: false}`・`{kind: 'group', id, name, visible: true, locked: false, children, ...}`。図形の `id` は公開プロパティへ直接代入）を作る関数を置く。
        *   `wing`（翼。2回使い、片方を左右反転）：外側の線（`strokePosition: 'outside'`、太さ4）の四角（塗りあり）と、不透明度50（`opacity: 50`）のフォルダ（中に線のある四角と円を重ねる）。形はパーツの原点から左（x が負の向き）へ約40px 伸ばし、翼が左右の端を決めるようにする。差し替え（T5）のため、大きさの倍率を引数で受ける（倍率2で大きく直した絵）。
        *   `body`（胴体）：とがった角（既定の `miter`）の太い線（太さ8）の閉じた三角（先の角が細く、`1 / sin(角/2)` が `miterLimit` の10以下になる角。例：頂点 (0, -50)・(10, 20)・(-10, 20)）に、線形のグラデーション（`{type: 'linear', stops: [{offset: 0, color: …}, {offset: 1, color: …}], origin, unitX, unitY}`）の塗り。四角い端（`{strokeCap: 'square'}`）の開いた線（太さ6）も1本置く。
        *   `cockpit`（操縦席。回転と別々の倍率）：切り抜きのフォルダ（`clip: true`。一番下は塗りのある円、上に円からはみ出す線のある四角を2つ）と、塗りのある開いたパス（版8の開いた線の塗り）。
        *   線の位置の内側（`'inside'`）は入れない（理由は設計2の T3。5章にも書く）。
    *   記録 `{id: 'fighter-id', name: 'fighter', document: {parts}}`。パーツは `createPart` で作って値を上書きする（後ろほど手前）：`wing`（x: -14.3, y: 6.2）、`wing`（x: 14.3, y: 6.2, flipX: true）、`body`（x: 0.4, y: 0.7）、`cockpit`（x: 0.2, y: -12.6, rotation: 30, scaleX: 1.5, scaleY: 0.75）。位置は、写した外枠の角が整数ちょうどに乗らない値にする（不透明度の画面外のキャンバスの `floor`・`ceil` が、エディタと書き出しの変換の掛け方の違い（`transform` と `translate`→`rotate`→`scale`）の小数の誤差で割れないように）。
    *   `CanvasFileOperations` は `test/edit/CanvasFileOperations.exclusive.test.js` の作り方と同じ偽の依存（`fileIO: {}`・`canvasLibrary: {getState, onChange}`・`inserter: {}`・`model: {getItems: () => []}`・`prepareInsert`）で作り、その `buildSpriteModule` を `CharacterExporter` に渡す（`main.js` と同じつなぎ）。
    *   `CharacterExporter` の依存：`characterLibrary` は記録を返す偽物（`listDocuments`・`listProjectDocuments`）、`canvasLibrary` は `getState: () => ({canvases: [{id, name}, …]})` と、`readCanvasDocument(id)` が `DocumentSerializer.deserialize(DocumentSerializer.serialize(items))` を返す偽物（保存先から読んだ形と同じ）、`toCharacterModuleText: (params) => CharacterModuleExporter.toModuleText(params)`、`toNameKey: toCanvasNameKey`、`fileIO` は名前の口（`toSpriteModuleFileName`・`toCharacterModuleFileName`・`toZipFolderName`）を実物の `DocumentFileIO` へ渡し、`downloadZip(entries, name, date)` で項目を受け取って控える偽物（DOM を使わない）。
    *   `exportCharacterSet({characterId: 'fighter-id', openCanvas: {id: null, items: []}})` の後、控えた項目（`/` で終わるパスはフォルダ）を新しい一時フォルダへ書き出し（パスのとおりにフォルダを作る）、包みのフォルダの中の `+fighter.js` を `pathToFileURL` で動的 import する。一時フォルダは `t.after` で消す。モジュールの控えが残るので、別の中身を読むときは別の一時フォルダにする。
*   **記録する偽の `ctx`（テストファイルの中に書く）**：
    *   変換の行列（`save`・`restore` の積み重ね、`translate`・`rotate`・`scale`・`transform`・`setTransform`・`getTransform`）と、線・塗りの設定（初期値は Canvas と同じ：`lineWidth` 1・`lineCap` `'butt'`・`lineJoin` `'miter'`・`miterLimit` 10・`strokeStyle`・`fillStyle` `'#000000'`・`globalAlpha` 1・線の破線 `[]`。`save`・`restore` で戻す）を持つ。
    *   パスの命令（`beginPath`・`moveTo`・`lineTo`・`bezierCurveTo`・`quadraticCurveTo`・`ellipse`・`rect`・`closePath`）は、局所の座標とその時点の行列を部分パスごとに控える。
    *   描く命令（`stroke`・`fill(rule)`・`clip(rule)`・`drawImage`）ごとに、その時点の部分パスの控え・設定（`stroke` は線の色・太さ・端・角・`miterLimit`・破線、`fill` は塗りの値（グラデーションは作った引数と `addColorStop` の並びの記録）と規則）・行列を、描く命令の記録へ足す。`createLinearGradient`・`createRadialGradient` は引数と色の並びを記録する偽物を返す。
    *   `ctx.canvas` は `ownerDocument.createElement('canvas')` だけを持ち、幅・高さを持たない（不透明度の範囲を描き先の大きさで切らせないため）。作った要素の `getContext('2d')` は同じ作りの偽の `ctx`（自分の記録を持つ）を返す。`drawImage(要素, x, y)` のとき、要素の記録の行列の移動の成分に `(x, y)` を足して描き先の記録へ移し、続けて `drawImage` の記録（幅・高さ・x・y・`globalAlpha`）を足す（画面外のキャンバスに描いた点も、描き先の画素の座標で比べられる）。
    *   補助関数：描く命令の記録を、比べるための値（命令・設定・各命令の点（制御点を含む）と `ellipse` の標本の点を行列で写した座標）にする関数、線の外形の点を求める関数（T3）、塗りの点を求める関数（T3。曲線は標本の点で、制御点を含めない）。比べる値の関数はタスク1、線の外形の点・塗りの点の関数はタスク2で書く。
*   **確かめること（`it` ごと）**：
    *   **T1（タスク1）**：一式の項目が、包みのフォルダ・`+fighter.js`・`wing.js`・`body.js`・`cockpit.js` だけであること（前提の確かめ。並び・包み方の規則は既存 `test/edit/CharacterExporter.test.js`・`test/edit/CanvasZipRules.test.js` が確かめているので、ここでは名前の集まりだけを見る）。
    *   **T2（タスク1）**：`import` と `draw(ctx)` だけで描け、エディタのパーツの描画と同じ絵になること。同じ記録の読み込み結果の `items` から `buildCanvasArt(items, SpriteSerializer.computeShapesBounds, SpriteSerializer.computeShapesGeometryBounds)` で絵の控えを作り、`drawCharacterParts(ctx, parts, {resolveArt, viewScale: 1, measureShapeBounds: (shape) => SpriteSerializer.computeShapesBounds([shape]), measureGroupBounds: (unit) => SpriteSerializer.computeDrawUnitBounds(unit), markColors})` で描いた記録と、キャラクターファイルの `draw` の記録を比べる（命令の数と順・設定は同じ、座標は誤差 1e-9 まで、`drawImage` の整数の値はそのまま）。`measureShapeBounds`・`measureGroupBounds` は `main.js` が渡す `shapeExtentReader` の口の中身と同じ関数。描いた後、偽の `ctx` の行列・設定・積み重ねが初めのままであること。
    *   **T3（タスク2）**：`bounds` がエンジンの焼き付けの範囲の条件（エンジンの `CanvasCache.js` の `validateCreateArgs` の写し：`null` でないオブジェクト、4つの値が有限の数、`maxX > minX`・`maxY > minY`）を満たし、既定の export の `draw` が関数であること。外の変換をかけずに描いた記録の、描く点が全部 `bounds` に収まること（誤差 1e-9）：
        *   塗り（`fill`）：部分パスの点（曲線は標本の点）。
        *   線（`stroke`）：局所の座標で線の外形の点を求めて行列で写す。区間の両端から法線の向きに ±太さ/2、角（命令の境目と、閉じた部分パスの始点）で `lineJoin` が `'miter'` なら、曲がる角 φ（入る向きと出る向きの接線の間）で `1 / cos(φ/2) <= miterLimit` のとき、角の外向き（入る向き − 出る向き の単位の向き）へ 太さ/2 ÷ cos(φ/2) の点、`'round'` なら半径 太さ/2 の円の標本、開いた部分パスの端で `lineCap` が `'square'` なら接線の外向きへ 太さ/2 進めた ±太さ/2、`'round'` なら円の標本。接線は曲線の区間の制御点（`bezierCurveTo` は始点側が制御点1 − 始点、終点側が終点 − 制御点2。重なるときは次の点）と `ellipse` の微分から求め、標本の弦から求めない（なめらかな境目にとがった先を作らないため）。曲線の標本の点の間では角を作らない。
        *   切り抜き（`clip`）のパスは描く点に入れない（外側の線の `clip` の大きな四角は描く点ではない）。切り抜きのフォルダの中の図形は、切り抜かれて見えない所も `bounds` に入る（`SpriteSerializer.serialize` の JSDoc）ので、そのまま確かめる。
        *   線の位置の内側の線は入れない：内側の線は2倍の太さで引いて形の内側だけ残す（`clip`）ので、上の外形の点は形の外へ出るが見えず、`bounds`（内側の線は広げない）を超えて、誤って落ちるため。
        *   確かめが空回りしないよう、とがった角の点と四角い端の点が1つ以上求まったことも確かめる。
    *   **T4（タスク3）**：`ctx` に外の変換（例：`translate(320.5, 180.25)`→`rotate(0.6)`→`scale(1.75, 0.6)`）をかけてから描いた記録と、外の変換をかけずに描いた記録を比べ、命令の数と順・設定が同じで、各点が外の変換で写した点と一致すること（誤差は座標の大きさに合わせて 1e-6）。`drawImage` の x・y・幅・高さは、外の変換で画素の範囲の丸めが変わるので比べず、画面外のキャンバスに描いた点（`drawImage` のときに描き先の記録へ (x, y) だけずらして移した点）で比べる。
    *   **T5（タスク3）**：パーツ1枚（`wing`）のJSだけを、倍率2で大きく直した絵を同じ `buildSpriteModule` で書き出したものに差し替える（別の一時フォルダに、同じ `+fighter.js`・`body.js`・`cockpit.js` のテキストと新しい `wing.js` を置く）。差し替えた後のキャラクターの絵が、直した絵の控えで描いたエディタの描画（T2 と同じ比べ方）と同じで、差し替える前の絵と違うこと。`bounds` が広がる（`minX` が小さく、`maxX` が大きくなる）こと、広がった `bounds` も T3 の条件と描く点の収まりを満たすこと。
*   **前の作業のテストで確かめている所（二重に書かない。作業レポートの5章にも表で書く）**：
    *   パーツのJSの `draw` がエディタの図形の描画と同じ命令になる（線の位置・端・角・塗り・グラデーション・開いた線の塗り・複合パス・不透明度・フォルダの不透明度・切り抜き）：`test/io/CodeExporter.test.js`・`CodeExporter.gradient.test.js`・`CodeExporter.compound.test.js`・`CodeExporter.opacity.test.js`・`CodeExporter.folderOpacity.test.js`・`CodeExporter.clip.test.js`。
    *   パーツのJSの `bounds` が線・とがった角の先・四角い端を含む：`test/io/SpriteSerializer.strokeTips.test.js` ほか `SpriteSerializer.*.test.js`。
    *   キャラクターファイルの描く順・変換の引数・`save`/`restore` の対・例外のときの `restore`・`this` を使わない・点の写り先と `CharacterPartRules.toPartWorldPoint` の一致・`bounds` と `transformPartBounds` の和の一致・パーツの `bounds` が読めないときの `spriteBounds`・`null` の場合・名前の符号化・隠した／絵が無いパーツ・同じキャンバスの2回使い・偽のパーツのJSを大きい絵に差し替えると `bounds` が広がる：`test/io/CharacterModuleExporter.import.test.js`。
    *   キャラクターファイルのテキストの形（先頭のコメント・`import` の行・データ）：`test/io/CharacterModuleExporter.test.js`・`CharacterModuleExporter.read.test.js`。
    *   一式の zip の中身の並び・包みのフォルダ・隠したパーツのキャンバスも入る・使わないキャンバスは入らない：`test/edit/CharacterExporter.test.js`・`test/edit/CanvasZipRules.test.js`。名前の頭の印 `+`・パーツのJSの名前から頭の `_`・`#`・`+` を除く：`test/io/DocumentFileIO.test.js`。
    *   エディタのパーツの描画が `computePartTransform` を当てて描く単位を描く：`test/core/CharacterPartRenderer.test.js`・`test/core/CharacterPartRules.test.js`。
    *   手で書いた組み立て用のJSがパーツのJSを import して描ける：`test/io/CodeExporter.assembly.test.js`（変えない。`CodeExporter.toModuleText` の JSDoc の例を確かめる物として残す）。

### 設計3：エディタの側で直す所（要件4: 見つかった食い違いの直し）
*   設計1のとおり、ソースの食い違いは見つかっていないので、ソースは変えない。新テストで食い違いが見つかったときは、設計1の「新テストで食い違いが見つかったとき」に従って止める。

### 設計4：エンジンへの連絡票の下書き（要件2: 連絡票。タスク4で確定して作業レポートの末尾に置く）
タスク4で、下の【ファイルの例】を実物の出力に置き換え（設計4の後の注記）、全体を見出し「エンジンへの連絡票（そのまま貼れる）」の `text` のコードブロックにする。

```text
【OZ Vector Editor → OZ Engine 連絡票】キャラクターファイル（組み立て用のJS）の書き出しと、名前の頭の印 +

■ 変わったこと
・OZ Vector Editor のキャラクターエディタが、組み立て用のJS（資料23章「組み立て用のJS」）を書き出すようになりました（以下「キャラクターファイル」）。
  パーツ（エディタのキャンバス1つ＝スプライトJS1つ）を、位置・角度・倍率・左右と上下の反転を付けて並べた、1つのキャラクターです。
・ファイル名は「+〈名前〉.js」です（例 +fighter.js）。同じフォルダのパーツのスプライトJSを相対パス（./wing.js など）で import します。
  エンジン（oz）・js/・assets/sprites/ の外のファイルは import しません。

【ファイルの例】（パーツ3つ。翼 wing を2回使い、片方を左右反転）
（タスク4で、CharacterModuleExporter.toModuleText の実物の出力をそのまま貼る）

■ 使い方
・スプライトJSと同じです。import して、既定の export の draw(ctx) を呼びます。配置は呼ぶ側が ctx の変換で行います。

  import { Scene, CanvasCache } from 'oz';
  import fighter from 'assets/sprites/+fighter.js';

  class PlayScene extends Scene {
    init() {
      // 焼き付け（CanvasCache）で使うとき。bounds をそのまま渡せます。
      this.fighterImage = CanvasCache.create(fighter, { bounds: fighter.bounds });
    }
    draw(ctx, layer) {
      if (layer !== 'main') return;
      // そのまま描く
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      fighter.draw(ctx);
      ctx.restore();
      // 焼き付けで描く
      ctx.save();
      ctx.translate(this.x2, this.y2);
      ctx.rotate(this.angle);
      this.fighterImage.draw(ctx);
      ctx.restore();
    }
    destroy() {
      this.fighterImage.dispose();
    }
  }

■ 名前の頭の印を「_」から「+」に改めます
・理由：GitHub Pages の標準の公開では、名前の頭が「_」（と「#」）のファイルが公開されません。公開されないと import が失敗し、ゲーム全体が止まります。
  公開の設定に頼らず、頭の印で見分けられるように「+」にしました。
・エディタは、パーツのスプライトJSの名前からは頭の「_」・「#」・「+」と空白を除いて書き出すので、パーツのJSとキャラクターファイルの名前はぶつかりません。
・お願い（資料23章「組み立て用のJS」）
  - 「名前の頭に _ を付けたJS（例 _hero.js）」の決まりと例を、「+」（例 +hero.js）に直してください。
  - 「エディタのアニメーションの機能で書き出す想定で、存在せず」を、「キャラクターエディタが書き出す」旨に直してください（エンジンに専用の読み込みが要らない点は変わりません）。
  - 「形式の記載箇所」に、キャラクターファイルの形式は OZ Vector Editor の js/io/CharacterModuleExporter.js にあることを足してください。

■ エンジン・利用側が使ってよいキー
・既定の export のうち、使ってよいのは draw(ctx) と bounds だけです。ほかのキー（format・formatVersion・parts）はエディタの読み込み用なので、読まないでください。
・draw(ctx) の約束はスプライトJSと同じです（原点(0, 0)基準、ctx の今の変換の上に描き、ctx の状態を戻して終わる）。
・bounds は、読み込んだとき（import したとき）に、各パーツのスプライトJSの bounds を、パーツの位置・角度・倍率・反転で写した外枠の和として求めます。
  そのため、パーツのJSを差し替えても bounds は古くなりません（読み込み直すと、新しい絵の外枠になります）。
  線の太さ・とがった角の先・四角い線の端を含み、CanvasCache の範囲としてそのまま渡せます。
・draw(ctx) は何度呼んでもよく、CanvasCache の自動の焼き直し・refresh() で呼ばれても同じ絵を描きます。
  ただし読み込み済みのパーツのJSは変わらないので、パーツのJSのファイルを差し替えたときは、ページを読み込み直して焼き付けを作り直すまで古い絵のままです（refresh() や自動の焼き直しでは新しい絵になりません）。
・描くパーツが1つも無い（全部隠した・絵が無い）ときは bounds が null です（スプライトJSの図形0個と同じ。CanvasCache.create に渡すとエラーになります）。

■ 置き方
・エディタの「出力（キャラクター一式・zip）」は、「YYMMDD_HHMM_〈名前〉」のフォルダを入れた zip を出します。
  フォルダの中身（+〈名前〉.js と、使っているパーツのJS）を、そのまま assets/sprites/ に置いてください（フォルダごとではなく、中身を置きます）。
・パーツのJSが1つでも欠けると、キャラクターファイルの import が失敗します。
・同じ名前のパーツのJSが前から assets/sprites/ にあると、置き換わります（例：パーツの名前が ship なら ship.js が置き換わります）。
・エディタの「出力（JS）」（キャラクターだけ）は +〈名前〉.js だけを出します。そのときはパーツのJSを別に置いてください。

■ 不透明度
・エディタの不透明度（図形・フォルダをまとめて薄くする設定）を使ったパーツを含むキャラクターは、焼き付けて（CanvasCache）使うのがよいです。
  パーツの draw が、描くたびに中で画面外のキャンバスを作るためです（資料23章のスプライトJSと同じ）。

■ エンジン側のコードの変更
・不要の見込みです。キャラクターファイルは既定の export で draw(ctx) と bounds を持ち、描くパーツがあれば CanvasCache.create(source, { bounds }) の条件
  （draw を持つオブジェクト、bounds は4つの有限の数で maxX > minX・maxY > minY）を満たします。
・エディタの自動テストで、エディタの手順で書き出した一式（パーツ3つ。同じパーツの2回使いと反転、回転と別々の倍率、とがった角の太い線・外側の線・
  半透明のフォルダ・切り抜き・グラデーション・塗りのある開いた線）を、import と draw(ctx) だけで、エディタと同じ絵に描けること、bounds が上の条件を満たし
  描く点を全部含むこと、ctx に位置・回転・拡大縮小をかけてもパーツの位置関係が変わらないこと、パーツのJSを1つ差し替えると絵と bounds が変わることを確かめました。
  エンジンの画面での確かめは、エディタの発注者が行います。

■ これから
・アニメーションのファイルの頭の印は「@」にする見込みです（まだ決まっていません）。


【OZ Vector Editor → OZ Engine 連絡票】開いた線の塗り（書き出し形式 版8）
（ここに `_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾の連絡票の本文を、元の文面のまま続ける）
```

*   **版8の連絡票について**：書き出し形式の今の版は8のまま（`js/io/SpriteSerializer.js` の `SPRITE_FORMAT_VERSION`）。版8の連絡票を書いた後の書き出しの変更は、パーツのJSの名前から頭の `+` も除くようになったこと（ファイル名の決まり。形式の変更ではない）と、`CodeExporter.toModuleText` の JSDoc の例の名前（`_hero.js` → `+hero.js`）だけで、版8の文面（「エンジンは既定の export の draw(ctx) と bounds だけを使い」「bounds の求め方は変わりません」「assets/sprites/ship.js などを書き出し直す必要はありません」）と食い違わない。名前の頭の `+` の扱いは1通目に書いた。よって版8の文面は元のまま入れる。タスク4で、`SPRITE_FORMAT_VERSION` が8のままであることと、`git log` で `js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` の版8の後の変更が上のとおりであることを確かめ直す（違っていたら文面を直し、4章に書く）。
*   **ファイルの例の作り方（タスク4）**：リポジトリのルートで `node --input-type=module -e "…"` を使い、`CharacterModuleExporter.toModuleText({ parts })` の出力を標準出力に出して、そのまま貼る（リポジトリのファイルは作らない・変えない）。`parts` は3つ：`{part: {name: null, visible: true, x: -14, y: 6, rotation: 0, scaleX: 1, scaleY: 1, flipX: false, flipY: false}, canvasName: 'wing', spriteFileName: 'wing.js', spriteBounds: {minX: -42, minY: -12, maxX: 2, maxY: 14}}`、同じで `x: 14, flipX: true`、`{part: {…, x: 0, y: 0}, canvasName: 'body', spriteFileName: 'body.js', spriteBounds: {minX: -14, minY: -76, maxX: 14, maxY: 24}}`（値は例であることを例の見出しに添える）。

### 設計5：発注者の確かめの手順の下書き（要件3: 発注者の確かめの手順。タスク4で確定して作業レポートの末尾に置く）
コードを読まなくても進められる形で書く。エンジンのリポジトリへのファイルの追加は、発注者が確かめの間だけ行う（実装の側は書き込まない）。

*   **前準備**
    1. ベクターエディタで、同じプロジェクトに次のキャンバスを作る（名前は、エンジンの `assets/sprites/` に前からある名前（例 `ship`）と同じにしない。同じだと置き換わる）。
        *   `body`（胴体）：先のとがった閉じた形を太い線（太さ8くらい。角は「とがった角」のまま）で描き、塗りをグラデーションにする。
        *   `wing`（翼）：線の位置を「外側」にした四角と、不透明度を50%にしたフォルダ（中に図形を2つ重ねる）。
        *   `cockpit`（操縦席）：切り抜きのフォルダ（一番下の円で、円からはみ出す縞の四角を切り抜く）。
        *   `openfill`（版8の確かめ用。パーツにしない）：塗りのある開いたパスと、塗りのある弧。
    2. キャラクターエディタで新しいキャラクター `fighter` を作り、パーツを置く：`wing` を2回（片方を左右反転）、`body`、`cockpit`（回転し、横と縦を別々の倍率にする）。
    3. キャラクターエディタのメニュー「出力（キャラクター一式・zip）」で zip を書き出して展開し、`YYMMDD_HHMM_fighter` フォルダの中身（`+fighter.js`・`wing.js`・`body.js`・`cockpit.js`）を、エンジンのリポジトリ（`D:\ozlab\ozengine-web`）の `assets/sprites/` にそのまま置く（フォルダは置かない）。
    4. ベクターエディタで `openfill` を開き、「出力（JS）」で書き出した `openfill.js` を `assets/sprites/` に置く。
    5. エンジンのリポジトリのルートに、確かめ用のファイルを2つ作る（確かめた後に消す。コミットしない）。
        *   `fighter-check.html`：`index.html` を写して、最後の `<script type="module" src="./js/main.js"></script>` の `./js/main.js` を `./js/fighter-check.js` に変える。
        *   `js/fighter-check.js`：下のコードをそのまま貼る。
    6. いつもエンジンを開く方法（静的サーバ）で `fighter-check.html` を開く。開発者ツールを開き、コンソールを見えるようにし、ネットワークの「キャッシュを無効にする」を入れておく（手順4で差し替えたJSを読み直させるため）。
*   **確かめること**（背景は黒）
    1. 左の戦闘機（そのまま描く）が、キャラクターエディタの見た目と同じ（パーツの位置・向き・反転・重なりの順・半透明・切り抜き・グラデーション・とがった先）。コンソールにエラーが出ていない。
    2. 中央の戦闘機（動き・回り・大きさが変わる）が、パーツがばらばらにならず、1つにまとまって動く。
    3. 右の戦闘機（焼き付け）が左と同じ見た目で、とがった先・外側の線・翼の端が切れていない（薄い枠は `bounds`。絵が枠の中に収まっている）。
    4. ベクターエディタで `wing` を開いて絵を大きく直し、「出力（JS）」で `wing.js` だけを書き出して `assets/sprites/wing.js` を置き換え、ページを読み込み直す。左・中央・右の戦闘機の翼が新しい絵になり、右（焼き付け）でも翼の端が切れていない（枠も広がっている）。
    5. 下の `openfill` が、ベクターエディタの見た目と同じ（開いたパスの始点と終点を結んだ内側が塗られ、結んだ辺に線が無い。弧は弓形に塗られる）。
*   **後片付け**：`fighter-check.html`・`js/fighter-check.js` と、置いたスプライトのJS（残さないなら）を消す。
*   **`js/fighter-check.js`（エンジンの側で書くシーンのコードの例）**：

```js
import { Engine, Scene, CanvasCache } from 'oz';
import fighter from 'assets/sprites/+fighter.js';
import openfill from 'assets/sprites/openfill.js';

class FighterCheckScene extends Scene {
  time = 0;

  init() {
    this.baked = CanvasCache.create(fighter, { bounds: fighter.bounds });
  }

  update(dt) {
    this.time += dt / 1000; // dt はミリ秒
  }

  draw(ctx, layer) {
    if (layer !== 'main') return;
    // 1. そのまま描く
    ctx.save();
    ctx.translate(320, 300);
    fighter.draw(ctx);
    ctx.restore();
    // 2. 位置・回転・拡大縮小をかけて描く
    const s = 1 + 0.5 * Math.sin(this.time * 2);
    ctx.save();
    ctx.translate(640 + Math.cos(this.time) * 120, 300);
    ctx.rotate(this.time);
    ctx.scale(s, s);
    fighter.draw(ctx);
    ctx.restore();
    // 3. 焼き付けで描く（薄い枠は bounds）
    const b = fighter.bounds;
    ctx.save();
    ctx.translate(960, 300);
    this.baked.draw(ctx);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    ctx.restore();
    // 5. 塗りのある開いた線（版8）
    ctx.save();
    ctx.translate(320, 560);
    openfill.draw(ctx);
    ctx.restore();
  }

  destroy() {
    this.baked.dispose();
  }
}

Engine.start({
  canvas: document.querySelector('canvas'),
  width: 1280,
  height: 720,
  layers: ['main'],
  scene: new FighterCheckScene(),
});
```

*   コードの根拠（エンジンの資料。読んだ範囲は5章）：`oz` から `Engine`・`Scene`・`CanvasCache` を import（1章）、`index.html` の import map の `assets/`（2章）、`Engine.start` の `canvas`・`width`・`height`・`layers`・`scene`（3章）、シーンの `init`・`update(dt)`（ミリ秒）・`draw(ctx, layer)`・`destroy`（5章）、`CanvasCache.create` は `init` で作り `destroy` で `dispose`（25章）、実行には静的サーバが要る（1章）。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./test/edit/` - 自動テスト（新しいテスト1本）。ソース（`js/`）は変えない。
*   **関連する論理クラス**（読むだけ）: `CharacterExporter`（一式の書き出しの手順）、`CanvasFileOperations`（`buildSpriteModule`）、`CharacterModuleExporter`（キャラクターファイルの形）、`CodeExporter`・`SpriteSerializer`（パーツのJSの形・外枠）、`DocumentFileIO`（ファイル名）、`DocumentSerializer`（保存先から読んだ形）、`CharacterSerializer`（`createPart`）、`CanvasArtRules`（`buildCanvasArt`）・`CharacterPartRenderer`（`drawCharacterParts`。エディタのパーツの描画）、エンジンの `CanvasCache`（`validateCreateArgs`・`computeBakeLayout`）。

### 参照する責務
*   **層の地図**：`test/` は自動テスト（`node --test` でのみ実行。`js/` を import し、`index.html`・`js/` からは参照しない）。中は `js/` の構成に合わせる。`import-rules` の表で `test/ -> js/ node:`。エンジンのリポジトリのファイルは import しない（表に無い）。
*   **責務の持ち主（2章から）**：
    *   キャラクターファイル（書き出し形式）の形（識別子・版・データのキー・JS の形・`import` の文字列の書き方）と取り出し・読み取り → `js/io/CharacterModuleExporter.js` だけ。
    *   パーツの値からパーツの変換を求める式 → `js/core/CharacterPartRules.js` の `computePartTransform`（書き出したキャラクターファイルの `draw`・外枠の式は `CharacterModuleExporter.js` に写し、一致テストで確かめる）。
    *   キャラクターの書き出しの手順（キャラクターだけ・一式・プロジェクトのzipへ入れる分の組み立て） → `js/edit/CharacterExporter.js` だけ。
    *   キャラクターファイルの名前の頭の印（`+`）と、キャンバスの JS の名前から除く先頭の文字 → `js/io/DocumentFileIO.js` の `CHARACTER_MODULE_FILE_PREFIX`・`toFileBaseName` だけ。
    *   キャラクター一式の zip のパス → `js/edit/CanvasZipRules.js` の `listCharacterSetZipEntries` だけ。
    *   線を含む外枠の求め方 → `js/io/SpriteSerializer.js` の `#computeBounds` だけ。
    *   まとめて薄くする描き方 → `js/core/OpacityLayerRenderer.js` の `drawWithOpacity` だけ（書き出したJSは `CodeExporter.js` の `DRAW_SOURCE` に写す）。切り抜いて描く描き方 → `js/core/DrawUnitRenderer.js` の `drawUnit` だけ。
    *   スプライトデータ形式の識別子とその版 → `js/io/SpriteSerializer.js` だけ。
*   **ファイルの責務（先頭の責務定義から）**：
    *   `js/edit/CharacterExporter.js`：キャラクターファイル・一式の zip を組み立ててダウンロードする手順と、プロジェクトのzipに入れるキャラクターファイルの組み立て。DOM に触れない。
    *   `js/io/CharacterModuleExporter.js`：キャラクターファイルの形式の定義とテキストの組み立て、テキストからの取り出し・読み取り。DOM に依存せず、何も import しない。
    *   `js/io/CodeExporter.js`：スプライトJSのテキストの形（組み立てと取り出し）。書き出したJSはゲームが `import` して `draw(ctx)` で描けるもの。
    *   `js/core/CharacterPartRenderer.js`：キャラクターエディタに置いたパーツを Canvas へ描く。状態を持たず、描く単位1つの描き方は `DrawUnitRenderer` に任せる。
*   **自動テストの決まり（3章「ソースの引き方」の自動テストの項から）**：先頭行に単一責務の JSDoc（3行以内）、補助関数にも JSDoc（`@param`・`@returns`）。`node:test`・`node:assert/strict` だけを使い、外部ライブラリ・DOM の模擬ライブラリを使わない（`node:fs`・`node:os`・`node:path`・`node:url` を使うテストは資料の例外の一覧に載せる。開発資料の更新予定）。対象は相対パスで import し、公開 API だけを通す。`globalThis`・`window` に代入しない。注入される依存は素のオブジェクトの偽物で置き換え、図形の `id` は公開プロパティへ直接代入する。`console.warn` の抑止は `t.mock.method(console, 'warn', () => {})`。テストのためにソースを変えない。補助関数は各テストファイルの中に書き、`test/` に共有の補助モジュールを置かない。
*   **エンジンとの約束（3章から）**：エンジン側の約束は開発資料で確かめず、約束として書く。書き出し形式の定義は `SpriteSerializer.js`・`CodeExporter.js`（キャラクターファイルは `CharacterModuleExporter.js`）が正。エンジン側の資料の更新は本アプリではしない（無い機能・やらないこと）。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   3章「ソースの引き方」の「自動テスト」の「書き方」の例外（`node:fs`・`node:os`・`node:path`・`node:url` も使うテスト）に、`test/edit/CharacterExporter.engine.test.js` を足す。今の文：「例外：`test/io/CodeExporter.assembly.test.js`・`test/io/CharacterModuleExporter.import.test.js` は `node:fs`・`node:os`・`node:path`・`node:url` も使う。」→「例外：`test/io/CodeExporter.assembly.test.js`・`test/io/CharacterModuleExporter.import.test.js`・`test/edit/CharacterExporter.engine.test.js` は `node:fs`・`node:os`・`node:path`・`node:url` も使う。」
*   `import-rules` の表は変えない（新テストの import は `test/ -> js/ node:` の中）。

## 3. タスクリスト
*   [x] タスク1: 往復のテストの土台と、一式の中身・描けること・エディタの描画との一致（T1・T2）
    *   **監査** : あり（新しいテストの仕組み。ファイルをまたぐ手順の通しの確かめ）
    *   **対象ファイル** :
        *   `./test/edit/CharacterExporter.engine.test.js` : 新規
        *   `./_log/res/261218_0958_RES_Phase19-07_Engine_Round_Trip.md` : 更新（4章の記入。開発資料に影響があれば2章「開発資料の更新予定」へ追記）
    *   **作業内容** :
        *   設計2のとおり、先頭の責務定義（3行以内。例：「責務: キャラクター一式の書き出し（`CharacterExporter.exportCharacterSet`）が出した一式を一時フォルダの実ファイルに置き、`import` と `draw(ctx)` だけで、エディタのパーツの描画と同じ絵を描けることを、記録する偽の `ctx` で検証する。」）と、一式の作り方（キャンバス3つのアイテム・記録・偽の依存・`exportCharacterSet`・一時フォルダへの書き出し・import）、記録する偽の `ctx`、比べる値の補助関数を書き、T1・T2 の `it` を書く。内側の線を入れない理由を一式の作り方のコメントに書く。`wing` のアイテムを作る関数は、タスク3の差し替えのため大きさの倍率を引数で受ける（このタスクでは倍率1だけを使う）。
        *   補助関数・定数のすべてに JSDoc（`@param`・`@returns`）を書き、記載漏れが無いことを確かめる。ソース（`js/`）は変えない。
        *   `node --test` の全件合格と `node tools/check-rules.js` の合格を確かめる。確かめが食い違ったときは、設計1の「新テストで食い違いが見つかったとき」に従って止める（テストを合わせて書き換えない）。
        *   4章に、作った確かめと、前の作業のテストで確かめている所（設計2の末尾の一覧）のうちこのタスクに関わる物を書く。開発資料への影響（設計の更新予定の行）を確かめ、ほかにあれば2章へ追記する（資料本体は直さない）。

*   [x] タスク2: 焼き付けの範囲（T3）と、線の外形・塗りの点を求める補助関数
    *   **監査** : あり（線の外形の点の新しい計算）
    *   **対象ファイル** :
        *   `./test/edit/CharacterExporter.engine.test.js` : 更新
        *   `./_log/res/261218_0958_RES_Phase19-07_Engine_Round_Trip.md` : 更新（4章の記入）
    *   **作業内容** :
        *   設計2の T3 のとおり、エンジンの条件の写しの関数（写し元：エンジンの `oz/src/CanvasCache.js` の `validateCreateArgs` の `bounds` の条件、をコメントに書く）と、線の外形の点を求める補助関数（とがった角・丸い角・四角い端と丸い端、ベジェと `ellipse` の接線、曲線の標本の点）・塗りの点を求める補助関数を、タスク1の偽の `ctx` の記録の上に書き、T3 の `it` を書く（とがった角の点と四角い端の点が1つ以上求まったことも確かめる）。先頭の責務定義を、外枠 `bounds` がエンジンの焼き付けの範囲の条件を満たし描く点を全部含むことの確かめを含むように直す（3行以内）。
        *   足した補助関数・定数に JSDoc（`@param`・`@returns`）を書き、記載漏れが無いことを確かめる。ソースは変えない。
        *   `node --test` の全件合格と `node tools/check-rules.js` の合格を確かめる。食い違ったときはタスク1と同じく止める。
        *   4章に記入する（前の作業のテストで確かめている所のうちこのタスクに関わる物を含む）。開発資料への影響を確かめる（資料本体は直さない）。

*   [x] タスク3: 外の変換と、パーツ1枚の差し替え（T4・T5）
    *   **監査** : あり（テストの仕組みの拡張）
    *   **対象ファイル** :
        *   `./test/edit/CharacterExporter.engine.test.js` : 更新
        *   `./_log/res/261218_0958_RES_Phase19-07_Engine_Round_Trip.md` : 更新（4章の記入）
    *   **作業内容** :
        *   設計2の T4・T5 の `it` を書く（タスク1・2の補助関数を使う。足りない補助関数は同じファイルに足す）。T5 の大きく直した絵は、タスク1の `wing` のアイテムを作る関数に倍率2を渡して作り、同じ `CanvasFileOperations` の `buildSpriteModule` で書き出す。先頭の責務定義を、外の変換・差し替えの確かめを含むように直す（3行以内）。
        *   足した補助関数に JSDoc を書き、記載漏れが無いことを確かめる。ソースは変えない。
        *   `node --test` の全件合格と `node tools/check-rules.js` の合格を確かめる。食い違ったときはタスク1と同じく止める。
        *   4章に記入する。開発資料への影響を確かめる（資料本体は直さない）。

*   [x] タスク4: 作業レポートの完成（確かめた範囲の表・エンジンへの連絡票・発注者の確かめの手順）と JSDoc の確かめ
    *   **監査** : あり（迷うもの：確かめた範囲の表でどの項目をどのテストが確かめるかを決め、要件2の成果物そのものでエンジンの約束についての主張を含む連絡票を確定させ、版8の後の変更を `git log` で確かめ直して文面を直し、発注者の手順とシーンのコードをタスク1〜3の結果に合わせて直し、JSDoc の漏れがあれば `.js` を直す）
    *   **対象ファイル** :
        *   `./_log/res/261218_0958_RES_Phase19-07_Engine_Round_Trip.md` : 更新
        *   タスク1〜3で作った `./test/edit/CharacterExporter.engine.test.js`（直すのは JSDoc の漏れがあったときだけ）
    *   **作業内容** :
        *   タスク1〜3で作った関数・定数の JSDoc の漏れと先頭の責務定義が中身に合っているかを確かめる（`node tools/check-rules.js` の `jsdoc`・`header`）。`.js` を直したときは `node --test` の全件合格と `node tools/check-rules.js` の合格を確かめる。
        *   5章に「確かめた範囲」の表を書く：要件1の各項目（REQ の要件1の5つと、設計0の表の「新テスト」「既存」の行）ごとに、確かめたテスト（新テストの `it` の名前・既存のテストのファイル）と、発注者の確かめが要る範囲（設計0の表の「発注者」の行と、設計5の確かめ1〜5）を分けて書く。実装の側で「エンジンの画面で確かめた」と書かない。
        *   作業レポートの末尾（5章の後ろ）に、見出し「エンジンへの連絡票（そのまま貼れる）」で設計4の下書きを確定して置く：【ファイルの例】を設計4の「ファイルの例の作り方」の実物の出力に置き換え、版8の連絡票の本文（`./_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾の「エンジンへの連絡票（そのまま貼れる）」のコードブロックの中身）を元の文面のまま続ける。設計4の「版8の連絡票について」の確かめ直しを行い、結果を4章に書く。タスク1〜3の結果（確かめた内容）と連絡票の「エディタの自動テストで…確かめました」の文が合っているかを確かめる。
        *   その後ろに、見出し「発注者の確かめの手順」で設計5の手順とシーンのコードを確定して置く（タスク1〜3の結果に合わせて直す所があれば直す）。
        *   4章のタスク1〜4の欄がそろっているかを確かめ、5章の懸念事項を整える。開発資料に影響が出る変更が2章「開発資料の更新予定」にそろっているかを確かめる（資料本体は直さない）。

*   [x] タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
    *   **監査** : なし（資料の反映）
    *   **対象ファイル** :
        *   `./PROJECT_ARCHITECTURE.md` : 更新
        *   `./_log/res/261218_0958_RES_Phase19-07_Engine_Round_Trip.md` : 更新（4章の記入）
    *   **作業内容** :
        *   2章「開発資料の更新予定」（各タスクで足した分を含む）を、資料冒頭の記載基準に従って反映する（層の地図・責務の持ち主・ソースの引き方だけ。ファイルの責務・決まり・手順・Phase の番号・経緯は書かない）。`import-rules` の表は変えない。

## 4. 詳細作業内容
※ 「3. タスクリスト」と同数の見出しを立て、タスク実行時にそれぞれ記入する。

### タスク1: 往復のテストの土台と、一式の中身・描けること・エディタの描画との一致（T1・T2）
*   **作業内容** :
    *   `./test/edit/CharacterExporter.engine.test.js` を新規作成（先頭の責務定義は3行以内）。ソース（`js/`）は変えていない。
    *   土台：一式の作り方（翼 `buildWingItems(scale)`・胴体 `buildBodyItems`・操縦席 `buildCockpitItems`・記録 `buildFighterRecord`・キャンバス3つ `buildFighterCanvases(wingScale)`）、`exportFighterSet(wingScale)`（`main.js` と同じつなぎの `CanvasFileOperations.buildSpriteModule`・`CharacterExporter` に偽の依存を渡し、`exportCharacterSet` で zip の項目を受け取る）、`writeEntries`（項目を新しい一時フォルダへ書き出し、`t.after` で消す）、`importFighter`（包みのフォルダの `+fighter.js` を動的 import）、`drawWithEditor`（`buildCanvasArt` と `drawCharacterParts`。`measureShapeBounds`・`measureGroupBounds` は `main.js` と同じ関数）。内側の線を入れない理由は `buildWingItems` の JSDoc に書いた。`wing` は倍率を引数で受ける（このタスクは倍率1だけを使う。タスク3の T5 で2を使う）。
    *   記録する偽の `ctx`（`createRecordingContext`）：変換の行列・設定（`save`・`restore` で戻す）・パスの命令（局所の座標と行列）・描く命令（`stroke`・`fill(rule)`・`clip(rule)`・`drawImage`）の記録、グラデーションの記録、幅・高さを持たない `ctx.canvas`（作った要素の `getContext` は同じ作りの偽の `ctx` を返し、`drawImage` で移動の成分に `(x, y)` を足して描き先の記録へ移す）。比べるための値の補助関数：`toComparable`（命令・設定・点を行列で写した座標。`ellipse` は `sampleEllipse` の標本の点）・`assertComparableEqual`（誤差 1e-9。`drawImage` の `image` の整数は誤差なし）。
    *   T1：一式の項目が、包みのフォルダ（`YYMMDD_HHMM_fighter/`）・`+fighter.js`・`body.js`・`cockpit.js`・`wing.js` だけで、フォルダだけ中身が `null`。
    *   T2：`import` と `draw(ctx)` だけで描き、同じ記録の読み込み結果から作ったエディタの描画（`drawCharacterParts`）と、命令の数と順・設定・点が一致（`drawImage` の画素の値は誤差なしで一致）。空回りしないよう、不透明度の `drawImage`・`clip`・グラデーションの `fill`・とがった角の太い線・四角い端の線が記録にあることも確かめる。描いた後の行列・設定・`save` の積み重ねが、初めが既定の状態でも既定でない状態（移動・設定を変え `save` を1つ積んだ状態）でも元のままであること。
    *   `node --test` は全件合格（7877件）、`node tools/check-rules.js` は合格（違反 0 件）。確かめの食い違いは起きなかった。
    *   前の作業のテストで確かめている所のうち、このタスクに関わる物：一式の並び・包み方（`CharacterExporter.test.js`・`CanvasZipRules.test.js`）、パーツのJSの描き方がエディタの図形の描画と同じ（`CodeExporter.*.test.js`）、キャラクターファイルの描く順・変換の引数・`save`/`restore` の対（`CharacterModuleExporter.import.test.js`）。これらは二重に書いていない（T2 は実物の一式をつないだ通しの一致だけを見る）。
    *   開発資料への影響：2章「開発資料の更新予定」の1行（3章「自動テスト」の書き方の例外に新テストを足す）のとおり。ほかに追記はなし。

### タスク2: 焼き付けの範囲（T3）と、線の外形・塗りの点を求める補助関数
*   **作業内容** :
    *   `./test/edit/CharacterExporter.engine.test.js` を更新（ソース `js/` は変えていない）。先頭の責務定義を、外枠 `bounds` がエンジンの焼き付けの範囲の条件を満たし描く点を全部含むことの確かめを含む形（3行）に直した。
    *   足した補助関数（すべて JSDoc あり）：`normalizeDirection`・`pickDirection`（接線の向き。長さ0なら次の候補）、`createBezierSegment`（接線は微分から。標本 `CURVE_SAMPLES`=16）・`createLineSegment`・`createEllipseSegment`（接線は角度の微分。標本は `sampleEllipse` と同じ）、`splitSubpaths`（命令の平らな並びを `moveTo`・`rect`・`ellipse`（現在の点が無いとき）・`closePath` で部分パスに分ける。2次ベジェは3次に直す）、`readPathMatrix`、`collectFillPoints`（塗りの点。曲線は標本の点で制御点を含めない）、`sampleCircle`（`CIRCLE_SAMPLES`=16）、`collectStrokeOutline`（線の外形の点：標本ごとに法線の向きへ ±太さ/2、角は `miter`（`1/cos(φ/2) <= miterLimit` のとき外向きへ 太さ/2 ÷ cos(φ/2)）・`round`（円の標本）、開いた部分パスの端は `square`（接線の外向きへ 太さ/2 進めた ±太さ/2）・`round`）、`assertEngineBakeBounds`（エンジンの `CanvasCache.js` の `validateCreateArgs` の `bounds` の条件の写し。写し元をコメントに書いた）、`assertDrawnPointsInBounds`（塗り・線の点が全部 `bounds` に収まるか（誤差 1e-9）。`clip` のパスは見ない。とがった角の点・四角い端の点の数を返す）。
    *   T3：`bounds` がエンジンの条件を満たし、既定の export の `draw` が関数で、外の変換なしで描いた記録の描く点が全部 `bounds` に収まる。とがった角の点・四角い端の点が1つ以上求まったことも確かめる。
    *   食い違いは起きなかった。確かめが空回りしないことは、`bounds` の `maxX` を 0.5 縮めて一時的に T3 が落ちることで確かめた（その後元に戻した）。
    *   `node --test` は全件合格（7878件）、`node tools/check-rules.js` は合格（違反 0 件）。
    *   前の作業のテストで確かめている所のうちこのタスクに関わる物：パーツのJSの `bounds` が線・とがった角の先・四角い端を含む（`SpriteSerializer.strokeTips.test.js` ほか）、キャラクターの `bounds` がパーツの `bounds` の変換の和と一致・`null` の場合（`CharacterModuleExporter.import.test.js`）。二重に書いていない（T3 は実物の一式の通しで、描く点が `bounds` に収まることだけを見る）。
    *   開発資料への影響：なし（2章「開発資料の更新予定」への追記なし）。

### タスク3: 外の変換と、パーツ1枚の差し替え（T4・T5）
*   **作業内容** :
    *   `./test/edit/CharacterExporter.engine.test.js` を更新（ソース `js/` は変えていない）。先頭の責務定義を、外の変換・差し替えの確かめを含む形（3行）に直した。
    *   足した補助関数（JSDoc あり）：`mapComparablePaint`・`mapComparableByMatrix`（比べるための値の点・グラデーションの点を外の変換の行列で写す。`drawImage` は `image` を外す）、`stripDrawImage`（`drawImage` の `image` を外す）。`assertComparableEqual` に誤差の引数 `tolerance`（既定 `TOLERANCE`）を足した（T4 は 1e-6）。
    *   T4：外の変換（`translate(320.5, 180.25)`→`rotate(0.6)`→`scale(1.75, 0.6)`）をかけて描いた記録が、かけずに描いた記録を外の変換で写した値と、命令の数と順・設定・点で一致（誤差 1e-6）。`drawImage` の `image`（x・y・幅・高さ）は比べず、画面外のキャンバスに描いた点は、`drawImage` のときに `translateRecord(record, x, y)` がそのキャンバスの記録を (x, y) だけずらして描き先の記録へ移しており、この移し替えのあとで点が外の変換を通した画面の座標と同じになるので、T4 で全点を一括して写す期待値と比べられる。
    *   T5：`exportFighterSet(2)` で大きく直した絵を書き出し、元の一式の項目のうち `wing.js` の中身だけ差し替えて別の一時フォルダに置き、`import`。差し替えた後の絵が、倍率2の絵の控えで描いたエディタの描画と一致し、差し替える前の絵と違う。`bounds` の `minX` が小さく・`maxX` が大きくなり、広がった `bounds` もエンジンの条件と描く点の収まり（とがった角の点・四角い端の点が1つ以上求まることを含む）を満たす。
    *   食い違いは起きなかった。`node --test` は全件合格（7880件）、`node tools/check-rules.js` は合格（違反 0 件）。
    *   前の作業のテストで確かめている所のうちこのタスクに関わる物：偽のパーツのJSを大きい絵に差し替えると `bounds` が広がる（`CharacterModuleExporter.import.test.js`）。T5 は実物の一式をつないだ通しで、二重ではなく通しの確かめとして書いた。
    *   開発資料への影響：なし（2章「開発資料の更新予定」への追記なし）。

### タスク4: 作業レポートの完成（確かめた範囲の表・エンジンへの連絡票・発注者の確かめの手順）と JSDoc の確かめ
*   **作業内容** :
    *   JSDoc・責務定義の確かめ：`node tools/check-rules.js`（`jsdoc`・`header`）は違反 0 件。先頭の責務定義（3行）は、一式の中身・描けること・エディタの描画との一致・`bounds` の条件と点の収まり・外の変換・差し替えの確かめと合っている。`.js` は直していない（テストファイルは変更なし）。`node --test` は全件合格（7880件）。
    *   5章に「確かめた範囲」の表を置いた（要件1の5項目と設計0の表の「新テスト」「既存」「発注者」の行を、確かめたテストと、発注者の確かめが要る範囲に分けた。実装の側で「エンジンの画面で確かめた」とは書いていない）。
    *   5章の後ろに、見出し「エンジンへの連絡票（そのまま貼れる）」で設計4の下書きを確定して置いた。【ファイルの例】は、設計4の作り方どおり `CharacterModuleExporter.toModuleText` の実物の出力（パーツ3つ。ファイルは作っていない）に置き換えた。版8の連絡票は `_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾のコードブロックの中身を元の文面のまま続けた。
    *   版8の連絡票の確かめ直し：`SPRITE_FORMAT_VERSION` は 8 のまま（`js/io/SpriteSerializer.js:36`）。版8の最後の作業（`29519829` TASK9）から今（HEAD）までの `js/io/SpriteSerializer.js`・`js/io/CodeExporter.js` の差分は、`CodeExporter.js` の JSDoc の例の名前（`_hero.js` → `+hero.js`。Phase19-05 の `5d4da4c2`）の1行だけで、`SpriteSerializer.js` に変更は無い。版8の文面（既定の export の `draw(ctx)` と `bounds` だけを使う・`bounds` の求め方は変わらない・書き出し直しは要らない）と食い違わないので、元の文面のまま入れた。
    *   連絡票の「エディタの自動テストで…確かめました」の文は、タスク1〜3の結果（T1〜T5）と合っている（描けること=T2、`bounds` の条件と点の収まり=T3、外の変換=T4、パーツ1枚の差し替え=T5）。
    *   発注者の確かめの手順とシーンのコードを、設計5のまま確定して置いた（タスク1〜3の結果で直す所は無かった）。
    *   前回の監査の軽微な指摘への対応：(1) 設計0の表の23に「`source` が `ctx` の状態を戻さずに終わっても、例外を投げても、その状態は次の焼き付けに持ち越されない（`ENGINE_API.md:994`）」、25に「焼き付けの `draw` の `ctx` の状態の約束は23章「使い方」の `draw(ctx)` と同じ（`:999`）」を、エンジンの側の約束として足した。(2) 表の30を「対象外」にそろえた。(3) タスク3の欄と5章の、画面外のキャンバスの点の説明を、`drawImage` のときに `translateRecord(record, x, y)` が記録を (x, y) だけずらして描き先の記録へ移す、という実装どおりの言い方に直した（設計2の T4 の行も同じ）。
    *   4章のタスク1〜4の欄はそろっている。開発資料への影響：2章「開発資料の更新予定」は1行（3章「自動テスト」の書き方の例外）のみで、そろっている。追記なし。

### タスク5: 開発資料（`PROJECT_ARCHITECTURE.md`）への反映
*   **作業内容** :
    *   2章「開発資料の更新予定」の1行を `PROJECT_ARCHITECTURE.md` の3章「ソースの引き方」の「自動テスト」の「書き方」の例外へ反映した（`node:fs`・`node:os`・`node:path`・`node:url` も使うテストの一覧に `test/edit/CharacterExporter.engine.test.js` を足した）。`import-rules` の表は変えていない。ほかの更新予定は無い。Phase の番号・経緯は書いていない。

*   通しの監査の軽微な指摘2点（describe の名前・4章タスク4の欄の記述）を直した。

### テストプレイ
*   2026-12-18、発注者がエンジンの画面で「発注者の確かめの手順」のテストプレイを行い、OKの回答（テストプレイ後の修正なし）。

## 5. 懸念事項・要確認ポイント
*   **前提の確かめ**：REQ の【前提】の「前の作業でできている前提のもの」は、ソースで確かめたとおりだった（一式は `YYMMDD_HHMM_〈名前〉` のフォルダの直下に `+〈名前〉.js` とパーツのJS（`CanvasZipRules.listCharacterSetZipEntries`・`CharacterExporter.exportCharacterSet`）。キャラクターファイルは同じフォルダのパーツのJSを `import` し、既定の export に `format`・`formatVersion`（1）・`bounds`・`parts`・`draw` を持ち、`bounds` は読み込んだときにパーツの `bounds` から求める（`CharacterModuleExporter` の `BODY_SOURCE`））。書き出し形式の版は8のまま。
*   **【関係する範囲】の外で読んだもの（範囲と理由）**：
    *   `js/edit/CharacterExporter.js`・`js/edit/CharacterExportRules.js`・`test/edit/CharacterExporter.test.js`：書き出しの手順の持ち主（REQ の「キャラクターファイルの形式の持ち主と書き出しの手順」に当たる）。
    *   `js/edit/CanvasFileOperations.js` の `buildSpriteModule` の JSDoc と中身・クラスの JSDoc の該当の節、`test/edit/CanvasFileOperations.exclusive.test.js` の偽の依存の作り方：一式のパーツのJSの組み立ての1か所で、新テストで同じ物を使うため。
    *   `js/edit/CanvasZipRules.js` の `classifyStoredCanvas`、`js/io/DocumentSerializer.js` の `serialize`・`deserialize` の JSDoc：偽の `readCanvasDocument` が返す形を決めるため。
    *   `js/io/DocumentFileIO.js` の名前の関数と `CHARACTER_MODULE_FILE_PREFIX` の JSDoc：一式のファイル名と、頭の印 `+` の理由（連絡票）。
    *   `js/core/CharacterPartRenderer.js`・`test/core/CharacterPartRenderer.test.js`・`js/core/CanvasArtRules.js` の `buildCanvasArt` の引数・`js/edit/ShapeExtentReader.js` の `getShapeBounds`・`getDrawUnitBounds`・`getShapesBounds`・`getShapesGeometryBounds`・`js/main.js` の `CharacterExporter` の生成（1758〜1773行）・`measureShapeBounds`・`measureGroupBounds` を渡す行：新テストでエディタのパーツの描画と比べるため（同じ関数を渡すため）。
    *   `js/core/OpacityLayerRenderer.js` の画面外のキャンバスの作り方と範囲の切り方の行、`js/io/CodeExporter.js` の `DRAW_SOURCE` の不透明度の部分：偽の `ctx` の `canvas` の作り方を決めるため。
    *   `js/core/CharacterPartValueRules.js`：倍率の下限（`bounds` が広さを持つかの確かめ）。
    *   `test/io/SpriteSerializer.strokeTips.test.js`・`test/io/CodeExporter.clip.test.js`・`test/io/SpriteRoundTrip.clip.test.js`・`test/io/CodeExporter.gradient.test.js`（図形・フォルダのアイテム・グラデーションの値の作り方）、`js/io/SpriteSerializer.js` の版の JSDoc と `serialize` の `bounds` の JSDoc（切り抜きの中の図形も `bounds` に入ること）：新テストの一式の作り方と、描く点の確かめが正しく働くかを決めるため。
    *   エンジン（読むだけ）：`oz/ENGINE_API.md` の1〜5章（シーンのコードの例と確かめの手順のため：`oz` から使える物・`index.html` の import map・`Engine.start`・シーンのメソッド・静的サーバが要ること）、エンジンのリポジトリの `index.html`・`js/main.js`（確かめ用のページの作り方を書くため）、`oz/SETUP.md` の静的サーバの記述を検索した行。
*   **エンジンの条件の写し**：テストはエンジンの `CanvasCache.js` を import できない（`import-rules` の表に無く、テストをエンジンのリポジトリに頼らせないため）。`validateCreateArgs` の `bounds` の条件を写して確かめる。エンジンの条件が変わったら、写しは古くなる（エンジンの資料の25章の表が正）。
*   **内側の線を新テストの一式に入れないこと**：描く点の確かめは `clip` で切られた所を見分けないため、内側の線（2倍の太さで引いて形の内側だけ残す）を入れると、見えない外形の点が `bounds` を超えて誤って落ちる。内側の線の `bounds`（広げない）は既存 `SpriteSerializer` のテストが確かめている。
*   **偽の `ctx` の画面外のキャンバスの丸め**：エディタ（`transform` で6つの値を当てる）と書き出し（`translate`→`rotate`→`scale`）で行列の小数の末尾が違うことがあり、写した外枠の角が整数ちょうどの近くにあると、`floor`・`ceil` が割れて `drawImage` の値が1違うことがある。パーツの位置を整数に乗らない値にして避ける。それでも T2 で `drawImage` の値だけが1違うときは、ソースの食い違いではないので、タスクの中で位置の値を変えて避け、4章に書く（比べ方は緩めない）。
*   **`CodeExporter.assembly.test.js` を変えないこと**：手で書いた組み立て用のJS（`CodeExporter.toModuleText` の JSDoc の例）を確かめるテストで、キャラクターエディタの書き出しとは別の物として残す（新テストと重ならない）。
*   **目視の確かめ**：エンジンの画面での見た目（設計5の確かめ1〜5）は自動テストで確かめられず、発注者が行う。
*   **（タスク1）偽の `ctx` の記録の作り**：パスの命令は部分パスに分けず、命令ごとに `{name, args(局所), matrix}` の平らな並びで控えている（`stroke`・`fill`・`clip` の記録の `path`）。タスク2の線の外形の点は、この並びから `moveTo`（`rect`・`ellipse` の始まり）で部分パスに分けて求める。記録には行列そのもの（`matrix`）も残してあり、比べるための値（`toComparable`）には入れていない（エディタの `transform` と書き出しの `translate`→`rotate`→`scale` で末尾の小数が違っても、写した点で比べるため）。タスク3の外の変換の確かめは、`toComparable` が写した点・設定を比べるので、そのまま使えるが、線の太さは局所の値のまま（外の拡大で変わらない）なので、設定の比べは同じ値のままでよい。
*   **（タスク1）T2 の位置の値**：設計2の位置（-14.3, 6.2 ほか）のまま、`drawImage` の画素の値は誤差なしで一致した（値を変えていない）。
*   **（タスク2）グラデーションの塗りの行列**：グラデーションの `fill` は、パスを作った後に `save`→`transform` で行列を変えてから `fill` するので、`fill` の記録の行列とパスの命令の行列が違う。点は「パスの命令の行列（`readPathMatrix`。全命令が同じ行列であることも確かめる）」で写す。`stroke` は線の太さを局所の座標で求めるため、記録の行列とパスの行列が同じことを確かめる（違えば止まる）。今の一式では同じだった。
*   **（タスク2）線の外形の点の限界**：破線は見ない（外形は破線の無い線を覆う）。`ellipse` の向きは `sampleEllipse` と同じく始まりの角から終わりの角（`counterclockwise` は見ない）。書き出しが `ellipse` の向きを逆にする形に変わったら、接線の向き（`createEllipseSegment` の `sign`）の見直しが要る。内側の線は一式に入れていない（設計2のとおり）。タスク3の T4・T5 は `collectStrokeOutline` を使わなくてよい（T5 の広がった `bounds` の収まりの確かめで `assertDrawnPointsInBounds` を使う）。
*   **（タスク3）外の変換の確かめ（T4）**：`drawImage` の `image`（x・y・幅・高さ）は比べず、画面外のキャンバスに描いた点（`drawImage` のときに `translateRecord` が (x, y) だけずらして描き先の記録へ移したもの。移し替えのあと、点は外の変換を通した画面の座標と同じになる）を、全点を一括して写す期待値と比べる。外の変換の拡大で線の太さは変わらない（局所の値のまま）ので、設定は同じ値で比べている。外の変換を変えるときは、画面外のキャンバスの `floor`・`ceil` の丸めが割れないか（位置の小数）を見る。
*   **（タスク3）差し替え（T5）**：差し替えるのは `wing.js` のテキストだけで、`+fighter.js` のテキストは元のまま（絵と `bounds` はキャラクターファイルが実行時にパーツのJSから読むため）。`wing` の倍率2の絵は `buildWingItems(2)`（座標だけ2倍。線の太さは同じ）。

*   **（タスク4）懸念・目視の確かめ**：
    *   エンジンの画面での確かめ（下の「発注者の確かめの手順」の1〜5）は、実装の側では行っていない。発注者が行う。特に、不透明度の画面外のキャンバス・焼き付けの端の切れ方・`+` の名前の `import`（URL の符号化）は、実際のブラウザでの確かめを推奨する。
    *   版8の連絡票は元の文面のまま続けたので、「エンジン側のコードの変更」の節が連絡票の中に2つある（1通目はキャラクターファイル、2通目は版8）。エンジンの側で別々の連絡として読めるように、見出しの `【…連絡票】` の行で分けてある。
    *   連絡票の【ファイルの例】は、パーツ3つ・値は例の出力そのまま。キャラクターファイルの形（`CharacterModuleExporter.js` の `BODY_SOURCE` など）を変えたときは、連絡票の例も取り直す（設計4の「ファイルの例の作り方」のコマンド）。
    *   新テストの `translateRecord` による記録の移し替えは、画面外のキャンバスの `drawImage` の x・y が整数のときの移動だけを前提にしている。位置・外の変換を変えるときは、`floor`・`ceil` が割れない値かを見る。

### 確かめた範囲（要件1。実装の側の自動テストで確かめた範囲と、発注者の確かめが要る範囲）
新テスト＝`test/edit/CharacterExporter.engine.test.js`。`it` の名前は先頭の記号（T1〜T5）で示す。

| 確かめること | 自動テスト（新テスト） | 前の作業のテスト（二重に書かない） | 発注者の確かめが要る範囲 |
|---|---|---|---|
| REQ要件1-1：一式を `import` と `draw(ctx)` だけで描ける（設計0の表 2・6・12） | T1（一式の項目）・T2（`import` と `draw(ctx)` だけで描け、エディタのパーツの描画と同じ絵になり、描いた後に ctx の状態が元のまま） | `test/io/CharacterModuleExporter.import.test.js`（点の写り先・名前の符号化・既定の export）・`test/io/CharacterModuleExporter.test.js`・`CharacterModuleExporter.read.test.js`・`test/edit/CharacterExporter.test.js`・`test/edit/CanvasZipRules.test.js`・`test/io/CodeExporter.*.test.js` | 発注者1（エンジンの画面で、エディタと同じ見た目・コンソールにエラーが無い）・確かめ1 |
| REQ要件1-2：`bounds` が `CanvasCache.create` の条件を満たし、描く点が全部収まる（表 17・18・20・27・33） | T3（条件の写しと、塗り・線の点の収まり。とがった角・四角い端の点が求まることを含む） | `test/io/SpriteSerializer.strokeTips.test.js` ほか `SpriteSerializer.*.test.js`・`CharacterModuleExporter.import.test.js`（`transformPartBounds` の和・`null` の場合） | 確かめ3（焼き付けで端が切れない） |
| REQ要件1-3：`ctx` に位置・回転・拡大縮小をかけても位置関係が変わらない（表 7・23・28(1)） | T4（外の変換をかけて描いた記録が、かけずに描いた記録を外の変換で写した値と一致。不透明度の画面外のキャンバスを含む） | `CharacterModuleExporter.import.test.js`（`save`/`restore` の対・例外のときの `restore`） | 確かめ2（まとまって動く） |
| REQ要件1-4：パーツ1枚のJSの差し替えで、絵と `bounds` が変わる（表 21） | T5（差し替え前と違う絵・エディタの描画と一致・`bounds` が広がり、描く点が収まる） | `CharacterModuleExporter.import.test.js`（偽のパーツのJSを大きい絵に差し替えると `bounds` が広がる） | 確かめ4（ページを読み込み直してから見る。表 28(2)） |
| REQ要件1-5：前の作業のテストで確かめている所を、二重に書かず挙げる | ― | 設計2の末尾の一覧のとおり（上の列に挙げた。パーツのJSの描き方=`CodeExporter.*.test.js`、`bounds` の角の先・端=`SpriteSerializer.strokeTips.test.js` ほか、名前の頭の印=`test/io/DocumentFileIO.test.js`、エディタのパーツの描画=`test/core/CharacterPartRenderer.test.js`・`CharacterPartRules.test.js`、手で書いた組み立て用のJS=`CodeExporter.assembly.test.js`） | ― |
| 設計0の表 4（`draw` が `ctx` の状態を戻す） | T2 | `CharacterModuleExporter.import.test.js`（「save と restore の数がそろう」「例外を投げても restore してから投げ直す」） | ― |
| 設計0の表 1・5・9・11・14・16・28(2)・29（置き場所・資料の食い違い・不透明度・作る時期） | ― | ― | 連絡票で伝える（表 3・9・11・14・16・18・28）。発注者1・3 |
| 設計0の表 24・25・26（焼き付けの位置・大きさ・補間） | ― | ― | エンジンの側の約束。発注者3 |
| 版8（開いた線の塗り）の見た目 | ― | 版8の作業のテスト（`CodeExporter.test.js` ほか。`_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md`） | 確かめ5 |

*   実装の側の自動テストで確かめたのは上の範囲だけで、エンジンの画面（実際の `CanvasCache`・ブラウザの描画・`assets/sprites/` の置き方）での確かめは発注者が行う。

## エンジンへの連絡票（そのまま貼れる）
```text
【OZ Vector Editor → OZ Engine 連絡票】キャラクターファイル（組み立て用のJS）の書き出しと、名前の頭の印 +

■ 変わったこと
・OZ Vector Editor のキャラクターエディタが、組み立て用のJS（資料23章「組み立て用のJS」）を書き出すようになりました（以下「キャラクターファイル」）。
  パーツ（エディタのキャンバス1つ＝スプライトJS1つ）を、位置・角度・倍率・左右と上下の反転を付けて並べた、1つのキャラクターです。
・ファイル名は「+〈名前〉.js」です（例 +fighter.js）。同じフォルダのパーツのスプライトJSを相対パス（./wing.js など）で import します。
  エンジン（oz）・js/・assets/sprites/ の外のファイルは import しません。

【ファイルの例】（パーツ3つ。翼 wing を2回使い、片方を左右反転）
/**
 * OZ Vector Editor が出力したキャラクター（ESモジュール）。
 * 同じフォルダに、下の import の行のパーツのJS（本アプリが出力したスプライトのJS）が要る（無いと import が失敗する）。
 * 既定のexportは、キャラクターのデータ（format・formatVersion・parts）と、読み込んだときに求める外枠 bounds と、
 * それを描く draw(ctx) を持つ1つのオブジェクト。座標の単位はpx、基準点は原点(0, 0)、y軸は下向き。
 * parts はパーツの並び（後ろほど手前）。rotation は度（画面で時計回りが正）、scaleX・scaleY は比（1が100%）。
 */
import sprite0 from "./wing.js";
import sprite1 from "./body.js";

const characterData = {"format":"oz-vector-editor-character-module","formatVersion":1,"parts":[{"name":null,"canvasName":"wing","visible":true,"x":-14,"y":6,"rotation":0,"scaleX":1,"scaleY":1,"flipX":false,"flipY":false,"sprite":0,"spriteBounds":{"minX":-42,"minY":-12,"maxX":2,"maxY":14}},{"name":null,"canvasName":"wing","visible":true,"x":14,"y":6,"rotation":0,"scaleX":1,"scaleY":1,"flipX":true,"flipY":false,"sprite":0,"spriteBounds":{"minX":-42,"minY":-12,"maxX":2,"maxY":14}},{"name":null,"canvasName":"body","visible":true,"x":0,"y":0,"rotation":0,"scaleX":1,"scaleY":1,"flipX":false,"flipY":false,"sprite":1,"spriteBounds":{"minX":-14,"minY":-76,"maxX":14,"maxY":24}}]};

/** パーツを描くスプライト（parts の sprite が指す番号の順。import の順と同じ）。 */
const SPRITES = [sprite0, sprite1];

/**
 * 外枠の値が読めるとき（4つの有限の数で min <= max）だけ、新しいオブジェクトで返す。読めなければ null。
 * @param {*} value - 外枠の値
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null}
 */
function readBounds(value) {
    if (value === null || typeof value !== 'object') {
        return null;
    }
    const { minX, minY, maxX, maxY } = value;
    if (!Number.isFinite(minX) || !Number.isFinite(minY) || !Number.isFinite(maxX) || !Number.isFinite(maxY)) {
        return null;
    }
    if (minX > maxX || minY > maxY) {
        return null;
    }
    return { minX, minY, maxX, maxY };
}

/**
 * パーツを描くスプライトを返す。表示しない・sprite が整数でない・draw を持たないパーツは null。
 * @param {Object} part - parts の要素
 * @returns {Object|null}
 */
function resolveSprite(part) {
    if (part.visible !== true || !Number.isInteger(part.sprite)) {
        return null;
    }
    const sprite = SPRITES[part.sprite];
    return sprite && typeof sprite.draw === 'function' ? sprite : null;
}

/**
 * 描くパーツの外枠の和を求める（読み込んだときに1回）。パーツごとに、スプライトの bounds（読めなければ書き出したときの spriteBounds）の
 * 4つの角を、draw と同じ変換（位置・角度・反転と倍率）で写して足す。スプライトの bounds が null（図形0個）のパーツは足さない。
 * @returns {{minX: number, minY: number, maxX: number, maxY: number}|null} 足す外枠が1つも無ければ null
 */
function computeBounds() {
    let result = null;
    for (const part of characterData.parts) {
        const sprite = resolveSprite(part);
        if (sprite === null || sprite.bounds === null) {
            continue;
        }
        let local = readBounds(sprite.bounds);
        if (local === null) {
            local = readBounds(part.spriteBounds);
        }
        if (local === null) {
            continue;
        }
        const angle = part.rotation * Math.PI / 180;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const gx = part.scaleX * (part.flipX ? -1 : 1);
        const gy = part.scaleY * (part.flipY ? -1 : 1);
        for (const [qx, qy] of [[local.minX, local.minY], [local.maxX, local.minY], [local.maxX, local.maxY], [local.minX, local.maxY]]) {
            const x = part.x + cos * gx * qx - sin * gy * qy;
            const y = part.y + sin * gx * qx + cos * gy * qy;
            if (result === null) {
                result = { minX: x, minY: y, maxX: x, maxY: y };
            } else {
                result = { minX: Math.min(result.minX, x), minY: Math.min(result.minY, y), maxX: Math.max(result.maxX, x), maxY: Math.max(result.maxY, y) };
            }
        }
    }
    return result;
}

/**
 * キャラクターを ctx へ描く。ctx の現在の変換の上に、原点(0, 0)を基準に、奥（parts の前）から手前へ描く。
 * パーツごとに save → translate(x, y) → rotate(rotation·π/180) → scale(反転で符号を変えた倍率) → スプライトの draw → restore。
 * 呼び出し前後で ctx の状態は変わらない（パーツの draw が例外を投げたときも restore してから投げ直す）。
 * @param {CanvasRenderingContext2D} ctx - 描画先の2Dコンテキスト
 */
function draw(ctx) {
    for (const part of characterData.parts) {
        const sprite = resolveSprite(part);
        if (sprite === null) {
            continue;
        }
        ctx.save();
        try {
            ctx.translate(part.x, part.y);
            ctx.rotate(part.rotation * Math.PI / 180);
            ctx.scale(part.scaleX * (part.flipX ? -1 : 1), part.scaleY * (part.flipY ? -1 : 1));
            sprite.draw(ctx);
        } finally {
            ctx.restore();
        }
    }
}

export default { ...characterData, bounds: computeBounds(), draw };

■ 使い方
・スプライトJSと同じです。import して、既定の export の draw(ctx) を呼びます。配置は呼ぶ側が ctx の変換で行います。

  import { Scene, CanvasCache } from 'oz';
  import fighter from 'assets/sprites/+fighter.js';

  class PlayScene extends Scene {
    init() {
      // 焼き付け（CanvasCache）で使うとき。bounds をそのまま渡せます。
      this.fighterImage = CanvasCache.create(fighter, { bounds: fighter.bounds });
    }
    draw(ctx, layer) {
      if (layer !== 'main') return;
      // そのまま描く
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.rotate(this.angle);
      fighter.draw(ctx);
      ctx.restore();
      // 焼き付けで描く
      ctx.save();
      ctx.translate(this.x2, this.y2);
      ctx.rotate(this.angle);
      this.fighterImage.draw(ctx);
      ctx.restore();
    }
    destroy() {
      this.fighterImage.dispose();
    }
  }

■ 名前の頭の印を「_」から「+」に改めます
・理由：GitHub Pages の標準の公開では、名前の頭が「_」（と「#」）のファイルが公開されません。公開されないと import が失敗し、ゲーム全体が止まります。
  公開の設定に頼らず、頭の印で見分けられるように「+」にしました。
・エディタは、パーツのスプライトJSの名前からは頭の「_」・「#」・「+」と空白を除いて書き出すので、パーツのJSとキャラクターファイルの名前はぶつかりません。
・お願い（資料23章「組み立て用のJS」）
  - 「名前の頭に _ を付けたJS（例 _hero.js）」の決まりと例を、「+」（例 +hero.js）に直してください。
  - 「エディタのアニメーションの機能で書き出す想定で、存在せず」を、「キャラクターエディタが書き出す」旨に直してください（エンジンに専用の読み込みが要らない点は変わりません）。
  - 「形式の記載箇所」に、キャラクターファイルの形式は OZ Vector Editor の js/io/CharacterModuleExporter.js にあることを足してください。

■ エンジン・利用側が使ってよいキー
・既定の export のうち、使ってよいのは draw(ctx) と bounds だけです。ほかのキー（format・formatVersion・parts）はエディタの読み込み用なので、読まないでください。
・draw(ctx) の約束はスプライトJSと同じです（原点(0, 0)基準、ctx の今の変換の上に描き、ctx の状態を戻して終わる）。
・bounds は、読み込んだとき（import したとき）に、各パーツのスプライトJSの bounds を、パーツの位置・角度・倍率・反転で写した外枠の和として求めます。
  そのため、パーツのJSを差し替えても bounds は古くなりません（読み込み直すと、新しい絵の外枠になります）。
  線の太さ・とがった角の先・四角い線の端を含み、CanvasCache の範囲としてそのまま渡せます。
・draw(ctx) は何度呼んでもよく、CanvasCache の自動の焼き直し・refresh() で呼ばれても同じ絵を描きます。
  ただし読み込み済みのパーツのJSは変わらないので、パーツのJSのファイルを差し替えたときは、ページを読み込み直して焼き付けを作り直すまで古い絵のままです（refresh() や自動の焼き直しでは新しい絵になりません）。
・描くパーツが1つも無い（全部隠した・絵が無い）ときは bounds が null です（スプライトJSの図形0個と同じ。CanvasCache.create に渡すとエラーになります）。

■ 置き方
・エディタの「出力（キャラクター一式・zip）」は、「YYMMDD_HHMM_〈名前〉」のフォルダを入れた zip を出します。
  フォルダの中身（+〈名前〉.js と、使っているパーツのJS）を、そのまま assets/sprites/ に置いてください（フォルダごとではなく、中身を置きます）。
・パーツのJSが1つでも欠けると、キャラクターファイルの import が失敗します。
・同じ名前のパーツのJSが前から assets/sprites/ にあると、置き換わります（例：パーツの名前が ship なら ship.js が置き換わります）。
・エディタの「出力（JS）」（キャラクターだけ）は +〈名前〉.js だけを出します。そのときはパーツのJSを別に置いてください。

■ 不透明度
・エディタの不透明度（図形・フォルダをまとめて薄くする設定）を使ったパーツを含むキャラクターは、焼き付けて（CanvasCache）使うのがよいです。
  パーツの draw が、描くたびに中で画面外のキャンバスを作るためです（資料23章のスプライトJSと同じ）。

■ エンジン側のコードの変更
・不要の見込みです。キャラクターファイルは既定の export で draw(ctx) と bounds を持ち、描くパーツがあれば CanvasCache.create(source, { bounds }) の条件
  （draw を持つオブジェクト、bounds は4つの有限の数で maxX > minX・maxY > minY）を満たします。
・エディタの自動テストで、エディタの手順で書き出した一式（パーツ3つ。同じパーツの2回使いと反転、回転と別々の倍率、とがった角の太い線・外側の線・
  半透明のフォルダ・切り抜き・グラデーション・塗りのある開いた線）を、import と draw(ctx) だけで、エディタと同じ絵に描けること、bounds が上の条件を満たし
  描く点を全部含むこと、ctx に位置・回転・拡大縮小をかけてもパーツの位置関係が変わらないこと、パーツのJSを1つ差し替えると絵と bounds が変わることを確かめました。
  エンジンの画面での確かめは、エディタの発注者が行います。

■ これから
・アニメーションのファイルの頭の印は「@」にする見込みです（まだ決まっていません）。


【OZ Vector Editor → OZ Engine 連絡票】開いた線の塗り（書き出し形式 版8）

■ 変わったこと
・エディタで、閉じていない線（開いたパス・弧・直線）にも塗りを付けられるようになりました。
  塗りは、線の始点と終点を直線で結んだ形の内側にかかります（弧は弓形）。結んだ辺には線を描きません（線は描いた区間だけ）。
・書き出したスプライトJS（formatVersion 8）の draw(ctx) は、開いた要素（closed が true でない polyline・bezierPath・ellipse）も、
  fillColor が文字列なら塗ります（今までは閉じた要素だけを塗っていました）。
・切り抜きのフォルダ（clip 要素）の一番下に、塗りのある開いた線を使えるようになりました（outlines に開いた輪郭が入ることがあります。clip('evenodd') で始点と終点を結んだ形になります）。
・書き出し形式の版（formatVersion）を 7 → 8 に上げました。

■ エンジン側のコードの変更
・不要の見込みです。エンジンは既定の export の draw(ctx) と bounds だけを使い、draw は各JSに埋め込まれているためです。
・formatVersion を見て分岐している所があれば、8 も受け付けるようにしてください（エディタの約束では、エンジンは format・formatVersion を読みません）。
・bounds の求め方は変わりません（塗りは線の外枠の中に収まります）。

■ 今までに書き出したJS
・見た目は変わりません（各JSが自分の draw を持ち、開いた要素の fillColor は null です）。assets/sprites/ship.js などを書き出し直す必要はありません。

■ 確かめ方
1. エディタで、塗りのある開いたパスと弧を含む絵を書き出し、エンジンで draw(ctx) を呼んで、エディタのキャンバスと同じに見えること
   （始点と終点を結んだ内側が塗られ、結んだ辺に線が無いこと。弧は弓形に塗られること）。
2. 今ある assets/sprites/ship.js の見た目が前と変わらないこと。
```

## 発注者の確かめの手順
コードを読まなくても進められる形で書く。エンジンのリポジトリへのファイルの追加は、発注者が確かめの間だけ行う（実装の側は書き込まない）。

*   **前準備**
    1. ベクターエディタで、同じプロジェクトに次のキャンバスを作る（名前は、エンジンの `assets/sprites/` に前からある名前（例 `ship`）と同じにしない。同じだと置き換わる）。
        *   `body`（胴体）：先のとがった閉じた形を太い線（太さ8くらい。角は「とがった角」のまま）で描き、塗りをグラデーションにする。
        *   `wing`（翼）：線の位置を「外側」にした四角と、不透明度を50%にしたフォルダ（中に図形を2つ重ねる）。
        *   `cockpit`（操縦席）：切り抜きのフォルダ（一番下の円で、円からはみ出す縞の四角を切り抜く）。
        *   `openfill`（版8の確かめ用。パーツにしない）：塗りのある開いたパスと、塗りのある弧。
    2. キャラクターエディタで新しいキャラクター `fighter` を作り、パーツを置く：`wing` を2回（片方を左右反転）、`body`、`cockpit`（回転し、横と縦を別々の倍率にする）。
    3. キャラクターエディタのメニュー「出力（キャラクター一式・zip）」で zip を書き出して展開し、`YYMMDD_HHMM_fighter` フォルダの中身（`+fighter.js`・`wing.js`・`body.js`・`cockpit.js`）を、エンジンのリポジトリ（`D:\ozlab\ozengine-web`）の `assets/sprites/` にそのまま置く（フォルダは置かない）。
    4. ベクターエディタで `openfill` を開き、「出力（JS）」で書き出した `openfill.js` を `assets/sprites/` に置く。
    5. エンジンのリポジトリのルートに、確かめ用のファイルを2つ作る（確かめた後に消す。コミットしない）。
        *   `fighter-check.html`：`index.html` を写して、最後の `<script type="module" src="./js/main.js"></script>` の `./js/main.js` を `./js/fighter-check.js` に変える。
        *   `js/fighter-check.js`：下のコードをそのまま貼る。
    6. いつもエンジンを開く方法（静的サーバ）で `fighter-check.html` を開く。開発者ツールを開き、コンソールを見えるようにし、ネットワークの「キャッシュを無効にする」を入れておく（手順4で差し替えたJSを読み直させるため）。
*   **確かめること**（背景は黒）
    1. 左の戦闘機（そのまま描く）が、キャラクターエディタの見た目と同じ（パーツの位置・向き・反転・重なりの順・半透明・切り抜き・グラデーション・とがった先）。コンソールにエラーが出ていない。
    2. 中央の戦闘機（動き・回り・大きさが変わる）が、パーツがばらばらにならず、1つにまとまって動く。
    3. 右の戦闘機（焼き付け）が左と同じ見た目で、とがった先・外側の線・翼の端が切れていない（薄い枠は `bounds`。絵が枠の中に収まっている）。
    4. ベクターエディタで `wing` を開いて絵を大きく直し、「出力（JS）」で `wing.js` だけを書き出して `assets/sprites/wing.js` を置き換え、ページを読み込み直す。左・中央・右の戦闘機の翼が新しい絵になり、右（焼き付け）でも翼の端が切れていない（枠も広がっている）。
    5. 下の `openfill` が、ベクターエディタの見た目と同じ（開いたパスの始点と終点を結んだ内側が塗られ、結んだ辺に線が無い。弧は弓形に塗られる）。
*   **後片付け**：`fighter-check.html`・`js/fighter-check.js` と、置いたスプライトのJS（残さないなら）を消す。
*   **`js/fighter-check.js`（エンジンの側で書くシーンのコードの例）**：

```js
import { Engine, Scene, CanvasCache } from 'oz';
import fighter from 'assets/sprites/+fighter.js';
import openfill from 'assets/sprites/openfill.js';

class FighterCheckScene extends Scene {
  time = 0;

  init() {
    this.baked = CanvasCache.create(fighter, { bounds: fighter.bounds });
  }

  update(dt) {
    this.time += dt / 1000; // dt はミリ秒
  }

  draw(ctx, layer) {
    if (layer !== 'main') return;
    // 1. そのまま描く
    ctx.save();
    ctx.translate(320, 300);
    fighter.draw(ctx);
    ctx.restore();
    // 2. 位置・回転・拡大縮小をかけて描く
    const s = 1 + 0.5 * Math.sin(this.time * 2);
    ctx.save();
    ctx.translate(640 + Math.cos(this.time) * 120, 300);
    ctx.rotate(this.time);
    ctx.scale(s, s);
    fighter.draw(ctx);
    ctx.restore();
    // 3. 焼き付けで描く（薄い枠は bounds）
    const b = fighter.bounds;
    ctx.save();
    ctx.translate(960, 300);
    this.baked.draw(ctx);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    ctx.restore();
    // 5. 塗りのある開いた線（版8）
    ctx.save();
    ctx.translate(320, 560);
    openfill.draw(ctx);
    ctx.restore();
  }

  destroy() {
    this.baked.dispose();
  }
}

Engine.start({
  canvas: document.querySelector('canvas'),
  width: 1280,
  height: 720,
  layers: ['main'],
  scene: new FighterCheckScene(),
});
```

*   コードの根拠（エンジンの資料。読んだ範囲は上の「【関係する範囲】の外で読んだもの」）：`oz` から `Engine`・`Scene`・`CanvasCache` を import（1章）、`index.html` の import map の `assets/`（2章）、`Engine.start` の `canvas`・`width`・`height`・`layers`・`scene`（3章）、シーンの `init`・`update(dt)`（ミリ秒）・`draw(ctx, layer)`・`destroy`（5章）、`CanvasCache.create` は `init` で作り `destroy` で `dispose`（25章）、実行には静的サーバが要る（1章）。

