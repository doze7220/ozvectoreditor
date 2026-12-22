# RES: 作業レポート Interrupt : アンカーのエンジンへの連絡票と確かめ
* 参照元REQ: `./_log/req/261222_1346_REQ_Interrupt_Engine_Character_Anchors.md`

## 1. 作業目的
エンジンの資料（`ENGINE_API.md` 23章）で、キャラクターファイルの `anchors` を利用側が読んでよいキーに足してもらう連絡票を作る。あわせて、エディタで置いたアンカーの位置と向きがエンジンの画面でも合っていることを、発注者が確かめる手順を作る。

## 2. 実装内容
* REQの【前提】と、`js/io/CharacterModuleExporter.js`・`js/core/CharacterAnchorRules.js`・`ENGINE_API.md` 23章・25章との間に、相違は見つからなかった。
* 作業レポートの末尾に「エンジンへの連絡票（そのまま貼れる）」と「発注者の確かめの手順」を置いた。
* ソース・テスト・開発資料・エンジンのリポジトリは変えていない。

## 3. 対象ファイル
* `./_log/res/261222_1355_RES_Interrupt_Engine_Character_Anchors.md` : 新規（この作業レポートだけ）

## 4. 詳細作業内容
* **作業内容**:
  * 連絡票：`anchors` の説明、データの例、値の意味、23章の文の案、使い方の例2通り、注意を書いた。データの例のキーと並びは `toModuleText` の JSDoc と `#toDataCharacterAnchor` に合わせた。値は説明用に選んだもの。
  * 確かめの手順：前準備、確かめ用のコード、確かめること、後片付けを書いた。
  * 確かめの結果
    * `node --test`：全件合格（8173件、失敗0件）。
    * `node tools/check-rules.js`：合格（違反0件、終了コード0）。
    * 確かめ用のコード `js/anchor-check.js`：一時フォルダで `node --check` を行い、構文の間違いは無かった。実行はしていない。

### 確かめた範囲
| 範囲 | 状態 |
|---|---|
| `anchors` の書き出しの形・値、読み込み直し | 自動テストで確かめてある（`test/io/CharacterModuleExporter.characterAnchors.test.js`・`test/io/CharacterModuleExporter.import.test.js`・`test/edit/CharacterExporter.test.js`） |
| エンジンの画面でのアンカーの位置と向き（動き・回り・大きさ、焼き付け、差し替えを含む） | まだ確かめていない。最初にゲームで使うときに、発注者が確かめる（2026-12-22 発注者の判断） |

## 5. 開発資料の更新予定
* **（関連責務）**： 該当なし

## 6. 懸念事項・要確認ポイント
* エンジンの画面でのアンカーの位置と向きは、まだ確かめていない。最初にゲームで使うときに、末尾の「発注者の確かめの手順」で確かめる。

## エンジンへの連絡票（そのまま貼れる）
```text
【OZ Vector Editor → OZ Engine 連絡票】キャラクターファイルのアンカー（anchors）

■ 変わったこと
・OZ Vector Editor のキャラクターエディタが書き出すキャラクターファイル（+〈名前〉.js。資料23章「組み立て用のJS」）の
  既定の export に、anchors が増えました。
・アンカーは、キャラクターに付けた「名前付きの位置と向き」です。弾や噴射を出す所、武器の取り付け位置などに使います。

■ データの例（anchors の部分だけ）
  "anchors": {
    "vulcan_l": { "x": -34, "y": -4, "angle": -90, "parent": 0, "localX": -20, "localY": -10, "localAngle": -90 },
    "vulcan_r": { "x": 34, "y": -4, "angle": -90, "parent": 1, "localX": -20, "localY": -10, "localAngle": -90 },
    "burner":   { "x": 0, "y": 24, "angle": 90, "parent": 2, "localX": 0, "localY": 24, "localAngle": 90 }
  }
  キーはアンカーの名前です。コードからは fighter.anchors.vulcan_l のように読みます。

■ 値の意味（利用側が読むのは x・y・angle）
・x・y：キャラ全体の座標（px）。原点はキャラクターの原点(0, 0)で、y 軸は下向きです。
  親のパーツの位置・角度・倍率・反転を当てた後の値なので、利用側で親を計算する必要はありません。整数とは限りません。
・angle：キャラ全体の向き。単位は度で、画面で時計回りが正、0度は右（+x）向き、-180より大きく180以下です。
・parent・localX・localY・localAngle：エディタが開き直すための値です。ゲームは読みません。

■ お願い（資料23章「組み立て用のJS」の、読んでよいキーの行の直し）
今の行：
  * 利用側が読んでよいキーは、スプライトJSと同じく `draw(ctx)` と `bounds` だけである。ほかのキー（`format`・`formatVersion`・`parts` など）は読まない。
直した後の文の案（そのまま貼れます）：
  * 利用側が読んでよいキーは、`draw(ctx)`・`bounds` と、`anchors` の中の各アンカーの `x`・`y`・`angle` だけである。アンカーの `parent`・`localX`・`localY`・`localAngle` と、`format`・`formatVersion`・`parts` は読まない。スプライトJS（パーツ単体のJS）には `anchors` が無く、スプライトJSの約束は変わらない。
  * `anchors` はアンカー（名前付きの位置と向き）を名前で引くオブジェクトである。`x`・`y` はキャラの原点からの px、`angle` は度（画面で時計回りが正、0度は右向き）。

■ 使い方の例1：キャラを置いた ctx の変換の中で描く
  import fighter from 'assets/sprites/+fighter.js';

  // シーンの draw の中
  ctx.save();
  ctx.translate(this.x, this.y);
  ctx.rotate(this.angle);                        // ラジアン
  fighter.draw(ctx);
  const burner = fighter.anchors?.burner;
  if (burner) {
    ctx.save();
    ctx.translate(burner.x, burner.y);
    ctx.rotate(burner.angle * Math.PI / 180);    // 度 → ラジアン
    ctx.fillStyle = 'orange';
    ctx.fillRect(0, -3, 16, 6);                  // +x の向きがアンカーの向き
    ctx.restore();
  }
  ctx.restore();

■ 使い方の例2：弾を発射するとき、画面の上の位置と向きを式で求める
  // ship.x・ship.y＝キャラの位置、ship.rotation＝回転（ラジアン）、ship.scale＝倍率（縦横同じ、正の数）
  const a = fighter.anchors?.vulcan_l;
  if (a) {
    const cos = Math.cos(ship.rotation);
    const sin = Math.sin(ship.rotation);
    const x = ship.x + ship.scale * (cos * a.x - sin * a.y);
    const y = ship.y + ship.scale * (sin * a.x + cos * a.y);
    const direction = ship.rotation + a.angle * Math.PI / 180;   // ラジアン
    this.fire(x, y, Math.cos(direction) * speed, Math.sin(direction) * speed);
  }
  ※ キャラ全体に左右反転や、縦横で違う倍率を掛けるときは、この式はそのままでは使えません。

■ 注意
・無い名前を引くと undefined になります。
・アンカーの無いキャラクターの anchors は {} です。アンカーの機能より前に書き出したキャラクターファイルには anchors のキー自体がありません
  （エディタで開いて書き出し直すとキーが付きます）。
・名前はエディタで付けたものです。エディタで名前を変えると、ゲームのコードも直す必要があります。
・draw(ctx) はアンカーを描かず、bounds はアンカーを含みません。そのため、焼き付け（CanvasCache）の絵の外にアンカーがあることもあります。
・隠したパーツに付けたアンカーも入ります。

■ エンジン側のコードの変更
・不要の見込みです（資料の直しだけのお願いです）。
・キャラクターファイルの formatVersion は 1 のままです。

■ 確かめの状況
・書き出しの形と値は、エディタの自動テストで確かめています。
・エンジンの画面でのアンカーの位置と向きは、まだ確かめていません。最初にゲームで使うときに、発注者が確かめます。
```

## 発注者の確かめの手順
エンジンのリポジトリ（`D:\ozlab\ozengine-web`）へのファイルの追加は、確かめの間だけ行う。コミットしない。

### 前準備
1. ベクターエディタで、同じプロジェクトに次の3つのキャンバスを作る。
   * `accore`（胴体）：原点を中心にした、先が上を向く機体。
   * `acwing`（翼）：**左の翼**の形。銃身など、銃口の先が分かる絵を入れる。上下左右が同じにならない形にする。
   * `acnozzle`（噴射口）：噴射口の位置が分かる絵。
2. キャラクターエディタに切り替え、キャラクター `anchorcheck` を作る。右の「キャンバス」の一覧から絵の上へ引いて、パーツを置く。
   * `accore` を原点に置く。
   * `acwing` を胴体の左に置く。
   * `acwing` をもう1枚、胴体の右に置き、「横に反転」（`Shift+H`）する。
   * `acnozzle` を胴体の下の方に置き、角度（∠）を `30` くらい、W を `150`、H を `70` くらいにする。W と H の間の鍵のボタンが押し込まれていたら解除する。
3. アンカーを4つ置く。**1つ置くたびに、次の順で操作する。**
   1. 「選択」（`V`）にして、右の「パーツ」の一覧で親にするパーツの行をクリックする（`center` だけは、行をクリックせず、絵の何も無い所をクリックして選択を外す）。
   2. 「アンカー」（`A`）にして、置きたい所を1回クリックする。
   3. `V` に戻す（置いたアンカーが選ばれたままになり、上の欄に「全体」と「相対」が出る）。
   4. 「パーツ」の一覧で、そのアンカーの名前をダブルクリックして、下の表の名前に変える。
   5. 表のとおり「全体」の ∠ を入れる。

   | 名前 | 親（付けるパーツ） | 置く所 | 「全体」の ∠ の例 |
   |---|---|---|---|
   | `vulcan_l` | 左の翼 | 銃口の先 | `-90` |
   | `vulcan_r` | 右の翼（反転した方） | 銃口の先 | `-60` |
   | `burner` | 噴射口 | 噴射口の先 | `120` |
   | `center` | 無し（原点） | 原点。「全体」のXとYが `0` になること | `0`（そのまま） |

   前のアンカーが選ばれたまま次を置くと、同じ親に付くので、必ず手順の1から行う。
4. 4つのアンカーを1つずつ選び、「全体」の X・Y・∠ を書き留める（画面の見た目も、後で比べられるようにスクリーンショットを撮っておく）。
5. メニューの「出力（キャラクター一式・zip）」で書き出して展開し、`YYMMDD_HHMM_anchorcheck` フォルダの**中身**（`+anchorcheck.js`・`accore.js`・`acwing.js`・`acnozzle.js`）を、エンジンの `assets/sprites/` に置く（フォルダは置かない）。前からある `ship.js` は変わらない。
6. エンジンのリポジトリのルートに、確かめ用のファイルを2つ作る。
   * `anchor-check.html`：`index.html` を写して、最後の `<script type="module" src="./js/main.js"></script>` の `./js/main.js` を `./js/anchor-check.js` に変える。
   * `js/anchor-check.js`：下のコードをそのまま貼る。
7. いつもエンジンを開く方法（静的サーバ）で `anchor-check.html` を開く。開発者ツールを開き、コンソールを見えるようにし、ネットワークの「キャッシュを無効にする」を入れておく。

### 確かめ用のコード（`js/anchor-check.js`）
```js
import { Engine, Scene, CanvasCache } from 'oz';
import character from 'assets/sprites/+anchorcheck.js';

// 位置に印、向き（ラジアン）に線の矢印、そばに文字を出す
function drawMark(ctx, x, y, angle, label) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#ff00ff';
  ctx.fillStyle = '#ff00ff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(32, 0);
  ctx.moveTo(24, -5);
  ctx.lineTo(32, 0);
  ctx.lineTo(24, 5);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(label, 6, 6);
  ctx.restore();
}

// 使い方の例1：今の ctx の変換の中で印を描く
function drawLocalMarks(ctx) {
  for (const [name, a] of Object.entries(character.anchors)) {
    const label = `${name} ${a.x.toFixed(2)}, ${a.y.toFixed(2)}, ${a.angle.toFixed(2)}`;
    drawMark(ctx, a.x, a.y, a.angle * Math.PI / 180, label);
  }
}

class AnchorCheckScene extends Scene {
  time = 0;

  init() {
    this.baked = CanvasCache.create(character, { bounds: character.bounds });
  }

  update(dt) {
    this.time += dt / 1000; // dt はミリ秒
  }

  draw(ctx, layer) {
    if (layer !== 'main') return;

    // 左：動かさずに描く
    ctx.save();
    ctx.translate(220, 360);
    character.draw(ctx);
    drawLocalMarks(ctx);
    ctx.restore();

    // 中央：動き・回り・大きさが変わる。印は変換を戻した後に式で描く（使い方の例2）
    const x = 640 + Math.cos(this.time) * 80;
    const y = 360 + Math.sin(this.time) * 80;
    const rotation = this.time * 0.5;
    const scale = 1 + 0.4 * Math.sin(this.time * 1.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);
    character.draw(ctx);
    ctx.restore();
    const cos = Math.cos(rotation);
    const sin = Math.sin(rotation);
    for (const [name, a] of Object.entries(character.anchors)) {
      drawMark(
        ctx,
        x + scale * (cos * a.x - sin * a.y),
        y + scale * (sin * a.x + cos * a.y),
        rotation + a.angle * Math.PI / 180,
        name,
      );
    }

    // 右：焼き付けで描く
    ctx.save();
    ctx.translate(1040, 360);
    this.baked.draw(ctx);
    drawLocalMarks(ctx);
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
  scene: new AnchorCheckScene(),
});
```

### 確かめること
1. 左の印の位置と矢印の向きが、キャラクターエディタの画面と同じ（4つとも。反転した翼の `vulcan_r`、回転・倍率のあるパーツの `burner` も）。出ている数字（X・Y・角度の順）が、書き留めた「全体」の値と同じ（画面は小数2桁、エディタの欄は末尾の0を省くので、`-90.00` と `-90` は同じ）。
2. 中央で、動いて・回って・大きさが変わっても、印が絵の同じ所に付いたままで、矢印の向きも機体と一緒に回る。
3. 右でも、印が左と同じ所に出る。
4. エディタで片方の翼を動かして回し、その翼のアンカーの「全体」の値を書き留め直す。「出力（JS）」で `+anchorcheck.js` を書き出し直して `assets/sprites/` のファイルと差し替え（ブラウザが別の名前を付けたら `+anchorcheck.js` に直す）、ページを読み込み直すと、その翼のアンカーの印が新しい位置と向きに出る。
5. コンソールにエラーが出ていない。

食い違いがあったら、どのアンカーが・どう違ったかを知らせる（ソースは直さずに、作業レポートに書いて判断を待つ）。

### 後片付け
`anchor-check.html`・`js/anchor-check.js` と、`assets/sprites/` に置いた `+anchorcheck.js`・`accore.js`・`acwing.js`・`acnozzle.js` を消す。
