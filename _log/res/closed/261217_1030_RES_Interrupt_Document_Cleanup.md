# RES: 作業計画・作業レポート (Interrupt) : 資料の片付け（`COWORK_STATUS.md` と `README.md`）
* 参照元REQ: `./_log/req/261217_1016_REQ_Interrupt_Document_Cleanup.md`

## 1. 作業目的
設計AIが毎回読む `_doc/COWORK_STATUS.md`（以下 STATUS。作業前 82,206字）を、今の事実と、まだ要る注意だけに減らす。消す・縮める行は、書き換える前の行のまま `_doc/COWORK_STATUS_CLOSED.md`（以下 CLOSED）へ移す。あわせて、実在しないフォルダを書いている `README.md` を今の形に直す。資料だけを直し、コード・コメント・テストは1文字も変えない（動作は変わらない）。

## 2. アーキテクチャ設計

### 要件1: 消す・縮める文は、元のまま CLOSED へ移す
*   **基準の版**：作業前の STATUS ＝ コミット `ab578b9a` の `_doc/COWORK_STATUS.md`（210行・82,206字）。以下の「元N行」はこの版の行番号。STATUS を書き換えた後も行番号がずれないよう、移す行は必ず `git show ab578b9a:_doc/COWORK_STATUS.md` から取る。
*   **元の行の行き先**（1〜4章の、空行・見出し・`---` を除く全行）：

| 元の行 | 中身 | 行き先 | タスク |
| --- | --- | --- | --- |
| 14〜52 | 1章の各 Phase・Interrupt の記録（39行） | CLOSED「1章から」 | 1 |
| 53・55 | フェイズの番号・サブフェイズの進み具合 | STATUS にそのまま残す | 1 |
| 54 | 開発資料（書き換える） | CLOSED「1章から」 | 1 |
| 60・62 | 2章の区分の説明・Bの見出しの行 | STATUS にそのまま残す | 2 |
| 63〜120（空行の100・108を除く） | 2章Bの56項目（残す6項目も縮めるので、元の行は移す） | CLOSED「2章Bから」 | 2 |
| 121 | Cの見出しの行 | STATUS にそのまま残す | 3 |
| 122〜175（142・170を除く） | 2章Cの52行（残す項も縮めるので、元の行は移す） | CLOSED「2章Cから」 | 3 |
| 142・170 | 確認用ページの要素の数・`.claude/` | STATUS にそのまま残す（並びの位置は変えてよい） | 3 |
| 180 | `README.md` のフォルダ構成 | CLOSED「3章から」 | 4 |
| 184 | 4章の頭の説明 | STATUS にそのまま残す（次の行に1行足す） | 4 |
| 186〜202 | Phase 1〜18 のクローズの記録（17行） | CLOSED「4章から」 | 4 |
| 203 | 直近の1件 | STATUS にそのまま残す | 4 |

*   **CLOSED に足す章の形**（ファイルの末尾。今の末尾は改行で終わっているので、空行を1つ置いて続ける）：

```text

### 資料の片付け（2026-12-17。REQ `261217_1016`・RES `261217_1030`）
移した時点の文。今の事実ではない。

#### 1章から
（元の行をそのまま。行頭の空白も保つ）

#### 2章Bから
（同じ）

#### 2章Cから
（同じ）

#### 3章から
（同じ）

#### 4章から
（同じ）
```

*   **移す手順**：スクリプト（Python）をリポジトリの外の一時フォルダに置いて、リポジトリのルートで実行する（リポジトリには残さない）。作業ツリーの CLOSED・`README.md` は CRLF、STATUS は LF なので、バイト列で読み書きして行末を保つ（`'rb'`・`'wb'`・`'ab'`。テキストモードの自動変換を使わない）。骨子：

```python
import subprocess
BASE = 'ab578b9a'
CLOSED = '_doc/COWORK_STATUS_CLOSED.md'
src = subprocess.run(['git', 'show', BASE + ':_doc/COWORK_STATUS.md'],
                     capture_output=True, check=True).stdout.decode('utf-8').split('\n')

def pick(numbers):      # 元の行番号（1始まり）→ 空行を除いた元の行
    return [src[n - 1] for n in numbers if src[n - 1].strip()]

def append(lines):      # CLOSED の末尾へ CRLF で足す
    with open(CLOSED, 'ab') as f:
        f.write(('\r\n'.join(lines) + '\r\n').encode('utf-8'))

HEAD = '### 資料の片付け（2026-12-17。REQ `261217_1016`・RES `261217_1030`）'
SECTIONS = {            # 区分の見出し → 移す元の行番号（この順に足す）
    '#### 1章から': [*range(14, 53), 54],
    '#### 2章Bから': range(63, 121),
    '#### 2章Cから': [n for n in range(122, 176) if n not in (142, 170)],
    '#### 3章から': [180],
    '#### 4章から': range(186, 203),
}

def chapter():          # CLOSED の新しい章の行（まだ無ければ空）
    lines = open(CLOSED, 'rb').read().decode('utf-8').split('\r\n')
    return lines[lines.index(HEAD):] if HEAD in lines else []

def move(title):        # 区分1つを足す。その見出しが既に在る・前の区分がまだ無いときは、何も足さずに止まる
    now = [l for l in chapter() if l.startswith('#### ')]
    if now != list(SECTIONS)[:list(SECTIONS).index(title)]:
        raise SystemExit(f'足さずに止める。今ある見出し: {now}')
    head = [] if now else ['', HEAD, '移した時点の文。今の事実ではない。']
    append(head + ['', title] + pick(SECTIONS[title]))

# タスク1: move('#### 1章から')   タスク2: move('#### 2章Bから')   タスク3: move('#### 2章Cから')
# タスク4: move('#### 3章から') の後に move('#### 4章から')
```

*   **二重に足さない**：足すのは区分ごとに1回だけ。`move` が止まったとき・下の照合が合わないときは、足し直さずに、CLOSED の新しい章の今の中身を見て原因を確かめる（前からある章には触らない）。
*   **照合の骨子**（タスク6で全部。各タスクの最後にも行う。「行き先の無い行」はそのタスクの元の行の範囲で、「区分の行の一致」はその時点で在る区分の全部で）：

```python
new = set(open('_doc/COWORK_STATUS.md', 'rb').read().decode('utf-8').split('\n'))
closed = set(open(CLOSED, 'rb').read().decode('utf-8').split('\r\n'))
missing = [n for n in range(14, 204)
           if src[n - 1].strip() and not src[n - 1].startswith('#') and src[n - 1] != '---'
           and src[n - 1] not in new and src[n - 1] not in closed]
print('行き先の無い行', missing)      # 空であること

# 区分の行の一致：在るかだけでは二重を見つけられないので、順番と数も比べる
lines = open(CLOSED, 'rb').read().decode('utf-8').split('\r\n')
titles = [l for l in chapter() if l.startswith('#### ')]
print('章の見出しの数', lines.count(HEAD))                                  # 1 であること
print('区分の見出し', titles, titles == list(SECTIONS)[:len(titles)])       # True。タスク6では5つとも在ること
for title in titles:
    body = chapter()[chapter().index(title) + 1:]
    end = next((i for i, l in enumerate(body) if l.startswith('#### ')), len(body))
    got = [l for l in body[:end] if l.strip()]
    print(title, len(got), got == pick(SECTIONS[title]))    # True。行数は順に 40・56・52・1・17
```

### 要件2: 1章を「今の形」と「完了の一覧」に作り替える
*   題名の行（元13行）は残す。章の中は `#### 今の形`・`#### 完了の一覧` の2つの小見出しと、残す3項（元53行・書き換えた「開発資料」・元55行）の順にする。
*   文の案と根拠は「4. 詳細作業内容」のタスク1の欄にある。根拠の行番号は計画時点（`ab578b9a`）のソースのもの。
*   1分野は3行まで（分野の名前の付いた行を1行目に数える）。Phase番号・経緯・REQ/RES番号は書かない。

### 要件3・4: 2章B・2章Cの仕分け
*   残す項目・移す項目は REQ の表のとおり。文の案と根拠は「4. 詳細作業内容」のタスク2・3の欄にある。
*   「移す理由」の確かめ：REQ の表の23項について、書いてある場所に同じ注意があることを計画時に確かめた（結果はタスク3の欄の表）。**移さずに残す必要のある項は無い。**

### 要件5: 3章・4章・5章・冒頭
*   5章（元207〜210行）は変えない。章の番号と題名・区分の記号 B・C は変えない。
*   CLOSED の冒頭は、8行目の参照先の1か所だけを直す。

### 要件6: `README.md` を今の形に直す
*   全文の案はタスク5の欄にある。「ライセンス & クレジット」の章は変えない。

### 関連フォルダと論理クラス
*   **対象フォルダ**: `./_doc/`（設計AI用の資料。このREQでは作業の対象）と、ルートの `README.md`
*   **関連する論理クラス**: なし（ソースは根拠として読むだけ）

### 参照する責務
*   STATUS：設計AIが毎セッション読む、現在の状況と懸念事項。リード設計AIはソースを読まずにこの資料で今のエディタを知る。
*   CLOSED：解決済み・決定済みの記録。通常のセッションでは読まない。追記型で、前からある章は変えない（例外は冒頭の1か所）。
*   `PROJECT_ARCHITECTURE.md`：入口の地図（層の地図・責務の持ち主・ソースの引き方）。`README.md` のフォルダの説明は、この1章の図に合わせる。
*   変えてよいのは STATUS・CLOSED・`README.md`・本RES の4つだけ。

### 開発資料（`PROJECT_ARCHITECTURE.md`）の更新予定
*   特になし（フォルダ・責務の持ち主は変わらない）

## 3. タスクリスト
*   **順番**：タスク1〜4は同じ2つのファイル（STATUS・CLOSED）を変えるので、並べて行わず、番号順に1つずつ行う（前のタスクが終わってから次を始める）。
*   [x] タスク1: 1章を「今の形」と「完了の一覧」に作り替える
    *   **監査** : あり（書いた文が実コードと合うか・無くなった機能の説明が残っていないかを見る）
    *   **対象ファイル** :
        *   `./_doc/COWORK_STATUS.md` : 更新（1章だけ）
        *   `./_doc/COWORK_STATUS_CLOSED.md` : 更新（末尾に章を足し、「1章から」を書く）
    *   **作業内容** :
        *   元14〜52行・54行を CLOSED の「1章から」へそのまま移す（要件1の手順）。
        *   STATUS の元14〜55行を、タスク1の欄の文の案に置き換える（元53・55行はそのまま）。
        *   案の各文を根拠の行で確かめる。合わない文は載せず、懸念事項に書く。`node --test` を実行し、件数を数えた値にする。
        *   元14〜55行の範囲で照合し、確かめた結果をタスク1の欄に書く。
        *   監査の指摘を直した：「ツールとキー」の文を「ペン（`1`）・曲線ツール（`2`）・フリーハンド（`P`だけ）」に直した（`js/core/ShapeFactory.js` 74・75。STATUS とタスク1の欄の文の案の両方）。
*   [x] タスク2: 2章Bの仕分け
    *   **監査** : あり（残した項目が REQ の表の6つだけか・文が実コードと合うかを見る）
    *   **対象ファイル** :
        *   `./_doc/COWORK_STATUS.md` : 更新（2章の頭とBだけ）
        *   `./_doc/COWORK_STATUS_CLOSED.md` : 更新（「2章Bから」を足す）
    *   **作業内容** :
        *   元63〜120行の空でない56行を CLOSED の「2章Bから」へそのまま移す。
        *   STATUS の2章Bを、タスク2の欄の6項目に置き換える。区分の説明（元60行）の次に、案の1行を足す。
        *   元60〜120行の範囲で照合し、結果をタスク2の欄に書く。
*   [x] タスク3: 2章Cの仕分け
    *   **監査** : あり（残した項が REQ の表のとおりか・文が実コードと合うかを見る）
    *   **対象ファイル** :
        *   `./_doc/COWORK_STATUS.md` : 更新（2章Cだけ）
        *   `./_doc/COWORK_STATUS_CLOSED.md` : 更新（「2章Cから」を足す）
    *   **作業内容** :
        *   元122〜175行のうち142・170行を除く52行を CLOSED の「2章Cから」へそのまま移す。
        *   STATUS の2章Cを、タスク3の欄の文の案に置き換える（元142・170行はそのまま）。大きいファイルの行数は作業時に数え直す。
        *   元121〜175行の範囲で照合し、結果をタスク3の欄に書く。
*   [x] タスク4: 3〜5章と冒頭、CLOSED の冒頭の1か所
    *   **監査** : なし（文の案どおりに移す・足すだけ）
    *   **対象ファイル** :
        *   `./_doc/COWORK_STATUS.md` : 更新（冒頭・3章・4章。5章は変えない）
        *   `./_doc/COWORK_STATUS_CLOSED.md` : 更新（「3章から」「4章から」を足す。冒頭8行目の1か所を直す）
    *   **作業内容** :
        *   元180行を「3章から」、元186〜202行を「4章から」へそのまま移す。
        *   冒頭の決まり・3章・4章を、タスク4の欄の案のとおりにする。
        *   4章の字数の行は、STATUS への変更をすべて終えた後に数えて書く（その行を含めた字数にする）。
        *   元180〜203行の範囲で照合し、結果をタスク4の欄に書く。
*   [x] タスク5: `README.md` を今の形に直す
    *   **監査** : あり（書いたフォルダ・機能・起動の手順が実物と合うかを見る）
    *   **対象ファイル** :
        *   `./README.md` : 更新（「ライセンス & クレジット」の章は変えない。CRLF を保つ）
    *   **作業内容** :
        *   タスク5の欄の全文の案に書き換える。フォルダの実在を `git ls-files` で確かめ、結果をタスク5の欄に書く。
*   [x] タスク6: 最後の確かめ
    *   **監査** : なし（確かめだけ）
    *   **対象ファイル** :
        *   なし（本RESへの記録だけ。4章の字数が合わないときだけ `./_doc/COWORK_STATUS.md` のその行を直す）
    *   **作業内容** :
        *   要件1の照合（元14〜203行の全部。行き先の無い行が0件）。
        *   CLOSED の新しい章が1つだけで、5つの区分の行が、移す行の一覧（`SECTIONS`）と順番も数も完全に一致すること（40・56・52・1・17行。二重に足した行が無いこと）。
        *   CLOSED の前からある行が、冒頭8行目を除いて `ab578b9a` の版と同じであること（行末の違いを除き、先頭からの行を比べる）。
        *   変えたファイルが3つと本RESだけであること（`git diff --stat ab578b9a`・`git status --short`）。スクリプトがリポジトリに残っていないこと。
        *   3ファイルの行末が作業前と同じであること（`git ls-files --eol`。STATUS は `w/lf`、CLOSED・`README.md` は `w/crlf`。`mixed` でない）。
        *   作業後の STATUS の字数（4章に書いた値と同じか）、`node --test`（全件合格）、`node tools/check-rules.js`（違反0件）。
        *   発注者への確認の依頼に書く材料をそろえる：作業前後の字数、2章に残った項目の一覧、`README.md` の起動方法。

## 4. 詳細作業内容

### タスク1: 1章を「今の形」と「完了の一覧」に作り替える
*   **文の案**（題名の行の次から、章の終わりの `---` の前まで）：

```markdown
#### 今の形
* **画面の構成**：上端の1行目がメニューバー（ファイル・編集・パス・表示）、2行目がオプションバー（出す欄は今のツールで変わる）。左にツールバー、右にキャンバスの一覧と図形の一覧のパネル（見出しでたたむ・境目を引いて高さを変える）、キャンバスの上と左に定規。
  * 下端のステータスバーは、左側にキャンバス名・カーソルの座標・選んでいる図形の大きさ・グリッドの間隔、右側に表示の切り替え・スナップ・表示倍率・全体を画面に収める・表示のリセット。
  * 浮いているウィンドウは`?dev`の確認用だけ。領域の寸法（上端の2行は合計64px、2つの一覧の1行は27px）と配色の値は`index.html`の`:root`にある。
* **ツールとキー**：選択（`V`）・頂点の選択（`A`）・キャンバス移動（`H`）・スポイト（`I`）・塗りつぶし（`F`）・グラデーション（`G`）・下絵（`U`）・ペン（`1`）・曲線ツール（`2`）・フリーハンド（`P`だけ）・弧（`3`）・矩形（`4`）・円（`5`）。`P`はペン → フリーハンド → 曲線ツールの順に切り替える。
  * どのツールでも、`Space`を押しながらのドラッグか中ボタンのドラッグで画面を動かし、ホイールで拡大縮小する。
  * キーの一覧は`js/core/KeyboardShortcuts.js`の`SHORTCUT_BINDINGS`、メニューの項目は`js/core/MenuItemRules.js`の`MENU_DEFINITIONS`。
* **選択と点の編集**：選択はクリックと範囲選択で選び、選んだ図形を引いて動かす（`Shift`で横・縦・斜め45°、`Alt`で複製）。`Shift`＋クリックで選択に足す・外す、`Shift`＋範囲選択で足す。`Ctrl`を押している間は、選択と頂点の選択が入れ替わる。右の図形の一覧の行だけは、`Ctrl`＋クリックで足す・外す、`Shift`＋クリックで続いた範囲を選ぶ。
  * 頂点の選択は、選んでいる図形の点を選んで動かす。選んでいる直線・四角・パスの区間を押すと点が入り（そのまま引くと動く）、パスの点のダブルクリックで角⇔なめらか、`Delete`・`Backspace`で点を消す。ヒゲの先を引くと曲がり方が変わる（なめらかな点は反対側も付いてくる。`Alt`で引いた側だけ）。
  * 線の分割・区間を消す・結合（`J`。線1本なら閉じる）・四角と円と弧と直線をパスに変換・重なり順の変更ができる。矢印キーは1px、`Shift`＋矢印キーは10px動かす。取り消し・やり直し、コピー・切り取り・貼り付け（同じ位置への貼り付けも）・複製、すべて選択・選択の反転は、「編集」メニューかキーで行う。
* **パスを描く**：ペンはクリックで角の点、押したまま引いてなめらかな点とヒゲを打つ。曲線ツールは打った点を通る曲線を引く。どちらも最後の点の再クリック・`Esc`・ツールの切り替えで終え、`Backspace`・`Delete`・`Ctrl`＋`Z`で最後の点を消す。フリーハンドは、引いた跡を離したときに少ない点の曲線のパスに置き換える（精度は0.5〜10px）。
  * どれも、始点で終えると閉じ、開いた線の端点から描き始めると描き足し、別の開いた線の端点で終えるとつながる。描き終えたパスは、選んだまま点を出す。
  * ペン・曲線ツール・矩形・円・弧で描くときと頂点を引くときは、ほかの図形の頂点にも吸い付く（結合はしない。円・弧は描き始めだけ）。吸い付きは`Ctrl`で止められる。
* **塗りと線**：塗りは単色・線形と円形のグラデーション（2色）。今の塗りは、グラデーション（種類と2色）も持つ。すべての図形に付けられ、開いた線は始点と終点を結んだ内側を塗る（新しく描いた開いた線は塗りなし、始点で閉じたときは直前の塗り）。色はカラーピッカーの小窓で選び、半透明にできる。スポイトは、クリックした図形の塗りと線を写す。
  * 塗りつぶしツールは、クリックで今の塗り、`Shift`で今の線を付け、`Alt`で塗り、`Shift`＋`Alt`で線を拾う（どれも選択は変えない）。グラデーションのツールは、図形の上から引くとその図形に置き、図形の無い所から引くと今の選択を引き直す。置いた後はハンドルで直せる。
  * 線は太さ（1〜100px）・位置（内側・中央・外側。閉じた図形だけ）・端（切り落とし・丸・四角。開いた線だけ）・角（とがった角・丸い角・面取り）を選べる。新しく描く閉じた図形の線の位置は、初めは内側。
* **変形と位置**：選択では、外枠の8つのハンドルで拡大縮小（`Shift`で比を保つ、`Alt`で中心を固定）、外枠の角の外側を引いて回転（`Shift`で15°刻み）。反転は横（`Shift`＋`H`）・縦（`Shift`＋`V`）。
  * オプションバーの数値の欄は、基準点（外枠の上の9か所）・位置・幅と高さ（比率を保つ鍵）・角度。整列は6種、分布は2種（外枠どうしのすき間をそろえる）。
  * スナップは座標を1pxかグリッド（10px）の倍数に丸める（ステータスバーで切り替え。初めはON・1px）。引いている間は`Ctrl`で止められる。
* **図形の一覧**：行のドラッグで並べ替え・フォルダへの出し入れ、名前のダブルクリックで名前の変更、行ごとの表示とロック（目の`Alt`＋クリックでその行だけ表示）、次に描く図形が入る場所（描き込む先）の指定。
  * フォルダは入れ子にでき、役割はふつう・複合パス・切り抜きのどれか1つ。複合パスは、中の図形を一番下の図形のスタイルの1つの形として塗る（重なりは穴になる）。切り抜きは、一番下の形の内側にだけ上の図形を出す。
  * 不透明度（0〜100%）は、選んでいる図形・フォルダを1枚にまとめて薄くする。複合パスのフォルダの中の図形・フォルダの値は効かない。
* **キャンバスの一覧**：開いているプロジェクトの中身（入れ子のフォルダとキャンバス。名前順）だけを出す。プロジェクトの切り替えと新規作成は一番上の行の▾の一覧から、キャンバスとフォルダの作成は下のボタンから。行のボタンで書き出しと削除、名前のダブルクリックで名前の変更、ドラッグで同じプロジェクトの中の移動。同じプロジェクトに同じ名前のキャンバスは置けない。
  * 書き出していない変更のあるキャンバスは、名前の頭に`*`が付き斜体になる。
  * ファイルはウィンドウのどこへ落としても受ける：JS・`.ozve.json`は開く（`Shift`で開いているキャンバスへインポート）、画像は下絵、フォルダは構成ごと（中の`.js`だけ）。
* **保存と書き出し**：編集はブラウザ内に自動で保存する（「ファイル」メニューの「保存データをすべて消去する」で全部消せる）。書き出しは、JS（1キャンバス）・PNG（幅と高さを1〜4096pxで指定）・zip（プロジェクトかフォルダの構成のまま、中はJS）。`.ozve.json`は読むだけで、書き出さない。
  * 書き出したJSは`draw(ctx)`を持つESモジュールで、作業データ`source`が入っているので、開くとフォルダ・名前・隠した図形まで全部戻る。
  * 形式と版の決まりは`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`の先頭とJSDoc、エンジンとの約束は`PROJECT_ARCHITECTURE.md`の「ソースの引き方」。
* **下絵と表示の切り替え**：下絵は1キャンバスに1枚、図形の後ろに出す画像。「ファイル」メニュー・ドロップ・下絵ツール中の`Ctrl`＋`V`で読み込み、下絵ツールで引いて動かし、角で拡大縮小し、欄で位置・倍率・不透明度を決める。ブラウザ内に覚え、作業データ・取り消し・書き出しには入らない。
  * 表示の切り替えは、アウトライン（`Z`）・背景の白と黒（`X`）・グリッド（`C`）・下絵（`B`）・選んでいる図形のほかを半透明（「表示」メニュー。初めはON）・左右のパネルを隠す（`Tab`）。ページを開き直すと初めの状態に戻る。
* **絵の差し替え**：`asset/sprite/`に決まった名前でスプライトJSを置くと、ボタン（20×20）・2つの一覧のアイコン（16×16）・カーソル（32×32）がその絵になる。名前と描き方は`ICONS.md`・`CURSORS.md`。置いてあるのは`tool-select.js`・`tool-vertex.js`の2本で、無いものは文字や既定の形で出る。
  * カーソルは、ツールとそこで押したら起きることの組（場面。`js/core/CursorSceneRules.js`）で決まり、マウスを動かさなくても判定し直す。
* **外のAIへの資料と検査コマンド**：このリポジトリを読めないAIが作業データを書くための資料が`guide/OZVE_GUIDE.md`、そのファイルの検査が`node tools/check-ozve.js <ファイル>`。
  * 開発の検査は、自動テスト`node --test`と、決まりの検査`node tools/check-rules.js`。書き出したJSを確かめるページは`sprite-check.html`。
* **版・数**：作業データは版9（`js/io/DocumentSerializer.js`）、書き出し形式は版8（`js/io/SpriteSerializer.js`）、図形クラスの共通メソッド契約は24（`js/core/ShapeFactory.js`の先頭）、自動テストは7021件（2026-12-17）。

#### 完了の一覧
詳細は`COWORK_STATUS_CLOSED.md`、REQ/RES/DIRは各`closed/`。
* Phase 1「ベクターエディタとしての最低限機能実装とパイプライン構築」（2026-08-12）：図形を描いて動かす最低限のエディタと、開発の流れを作った。
* Phase 2「UI・操作充実」（2026-11-01）：範囲選択・画面の移動と拡大縮小・キー操作などの基本の操作を整えた。
* Phase 3「編集基盤」（2026-11-07）：取り消し・複製と貼り付け・ブラウザ内の保存・ファイルの入出力を作った。
* Phase 4「薄い書き出し」（2026-11-09）：自動テストとスプライトJSの書き出しを入れ、エンジンで表示した。
* Phase 5「パスの基礎」（2026-11-10）：パスの図形と、線の結合・端点への吸い付きを作った。
* Phase 6「着色」（2026-11-12）：塗りと線の色・太さと、重なり順の変更を作った。
* Phase 7「UIの整え」（2026-11-14）：画面の骨組み・定規・表示の切り替え・スナップを作った。
* Phase 8「精度」（2026-11-18）：頂点の選択・矢印キーの微調整・位置の数値入力・整列と分布を作った。
* Phase 9「曲線のパス」（2026-11-22）：曲線を含むパスの作成と結合を作った。
* Phase 10「変形」（2026-11-23）：拡大縮小・回転・反転と、その数値入力を作った。
* Phase 11「図形の一覧」（2026-11-26）：図形の一覧・フォルダ・表示とロックを作った。
* Phase 12「パスの編集」（2026-11-28）：点の追加と削除・分割・頂点への吸い付き・複合パスを作った。
* Phase 13「UI調整」（2026-12-03）：メニューバー・オプションバー・左右のパネルの画面と配色を作った。
* Phase 14「開発資料の作り替え」（2026-12-03）：開発資料を入口の地図1本にし、細則をソースのコメントへ移した。
* Phase 15「塗りの表現」（2026-12-06）：カラーピッカー・半透明の色・線の位置と端と角・グラデーションを作った。
* Phase 16「重ね方」（2026-12-07）：図形とフォルダの不透明度・切り抜きを作った。
* Phase 17「曲線のハンドル」（2026-12-09）：曲線をヒゲの曲線にそろえ、ペン・曲線ツール・パスに変換を作った。
* Phase 18「フリーハンドの線」（2026-12-12）：フリーハンドのツールと精度の設定を作った。
* 前のPhaseの間に行ったInterrupt（2026-11-18〜12-08）：線を続けて引く・保存ファイルを1つに戻す・検査コマンド・PNG出力・下絵（2回）・書き方の資料。
* キャラクターエディタの前のInterrupt・1回目（2026-12-10〜12-11。9件）：座標でのスナップ・描くときの点の表示・選んでいる図形以外の半透明・キャンバスの一覧（プロジェクトとフォルダ・プロジェクト単位・行のボタン）・zip・ドロップでの読み込み・書き出していない変更の印。
* キャラクターエディタの前のInterrupt・2回目（2026-12-13〜12-17。13件）：点の編集の操作・開いた線の塗り・塗りつぶしツール・グラデーションを引いて置く・`Ctrl`での入れ替え・絵の差し替え・カーソル・一覧と上端の画面の見直し。

* **フェイズの番号**：（元53行をそのまま）
* **開発資料**：`PROJECT_ARCHITECTURE.md`の1本で、20,061字（2026-12-17）。記載基準はその冒頭、ソースのコメントの書き方は憲法3章。
* サブフェイズの進み具合は…（元55行をそのまま）
```

*   **根拠**（`ab578b9a` の行。タスクの実行時に開いて、文と合うかを確かめる）：

| 分野 | 根拠 |
| --- | --- |
| 画面の構成 | `index.html` 1861〜1866（上端の2行）・1999（左のツールバー）・2026〜2050（右の列・境目）・2056〜2082（ステータスバー）・2083（`?dev`）・25（64px）・39（27px）・30（定規）、`js/core/MenuItemRules.js` 107〜（4つのメニュー）、`js/core/OptionBarGroupRules.js` 51〜60（ツールごとの欄）、`js/core/SidePanelLayoutRules.js` 177（たたむ） |
| ツールとキー | `index.html` 2002〜2018（ボタンの `title`）、`js/core/ToolRules.js` 86（`P` の順）、`js/core/ShapeFactory.js` 72〜（数字キー）、`js/core/KeyboardShortcuts.js` 184〜、`js/core/InputTracker.js` 2068〜2071（中ボタン・`Space` でのパン）・2841（ホイール） |
| 選択と点の編集 | `js/core/SelectionRules.js` 50・58〜67（範囲選択の `Shift` は足すだけ）・136、`js/core/ModeSwapRules.js` 28、`js/core/ListSelectionRules.js` 15〜19（一覧の行）、`js/core/InputTracker.js` 471（`Alt` の複製）、`js/core/MoveDirectionRules.js` の JSDoc（`Shift` の向き）、`js/core/PressActionRules.js` 83〜91（点・ヒゲ・区間の押下）、`js/core/VertexEditRules.js` 27（点の削除）・48（ダブルクリック）、`js/shapes/AnchorConvertRules.js` の `canConvertAnchor`（切り替えはパスの点だけ）、`js/shapes/BezierHandle.js` 193〜196（反対側のヒゲ）、`js/shapes/PathSplitRules.js` 245・268、`js/edit/PathJoiner.js` 2〜3（閉じる・結合）、`js/shapes/PathConvertRules.js` 32、`js/core/KeyboardShortcuts.js` 132（1px・10px）、`js/core/MenuItemRules.js` 146〜159（「編集」メニューの取り消し〜選択の反転）と `js/core/KeyboardShortcuts.js` 203・214〜224（そのキー） |
| パスを描く | `js/shapes/DrawnLinePressRules.js` 17〜21（閉じる・終える・つながる）、`js/shapes/PathJoinRules.js` 788〜791（ペンだけがヒゲを出す）、`js/core/InputTracker.js` 1497〜1499（`Esc`）・1594（ツールの切り替え）・460（最後の点の削除）、`js/main.js` 203・220（`Ctrl`＋`Z`）、`js/shapes/CurveFitRules.js` 1〜4、`js/shapes/FreehandRules.js` 35（閉じる）、`js/core/FreehandToleranceRules.js`（0.5〜10）、`js/edit/EndpointSnapper.js` 2〜4（描き足し・結合・結果を選ぶ）、`js/shapes/VertexSnapRules.js` 96〜109（吸い付くだけのツールと点） |
| 塗りと線 | `index.html` 1886〜1888（塗りの種類）・1900（太さ）・1904〜（線の設定）、`js/shapes/FillGradient.js` 8〜16（2色・開いた線）、`js/core/VectorModel.js` 1617〜1625（新しく描く線の塗り）・62〜（初めの値。線の位置は内側）・33と71（今の塗りのグラデーションの種類と2色 `fillGradientTemplate`）、`js/edit/ShapeStyleEditor.js` 86〜87・538〜541（今の塗りのグラデーションを変える・塗りつぶしで付ける）・524（塗っても選択は変えない）、`js/edit/ColorRules.js` 10（半透明）、`js/edit/StyleEyedropper.js` 15〜19、`js/core/FillToolRules.js` 14〜21、`js/core/InputTracker.js` 518（塗りつぶしツールのクリックは、塗る・拾うのどれも選択を変えない）、`js/core/PressActionRules.js` 141〜154（グラデーション）、`js/shapes/StrokePosition.js` 38、`js/shapes/StrokeCapJoin.js` 17〜18・158 |
| 変形と位置 | `js/core/ScaleHandleRules.js` 67〜68、`js/core/RotationRules.js` 14〜20、`index.html` の `option-position-group`・`option-size-group`・`option-transform-group`・`option-align-group`（数値の欄・基準点・反転・整列と分布）、`js/core/ReferencePointRules.js` 13、`js/edit/ShapeAlignRules.js` 30・155〜156、`js/core/UnitSnapSettings.js` 23〜50、`js/core/UnitSnapRules.js` 152、`js/core/ModeSwapRules.js` 72 |
| 図形の一覧 | `js/wiring/ItemListRowDrag.js` 2、`js/palette/ItemListPanel.js` 98・755、`js/core/InsertTargetRules.js` の `resolveNextInsertTarget`、`js/core/FolderRoleRules.js` 23、`js/core/CompoundPathRenderer.js` 2、`js/core/ClipGroupRules.js` 14〜21、`js/core/ShapeOpacityRules.js` 2 と次の「不透明度の決まり」のコメント |
| キャンバスの一覧 | `js/edit/CanvasTreeRules.js` 300〜316（中身だけ・名前順）・414〜426（同じプロジェクトの中だけ）、`js/palette/CanvasPalette.js` 2・113・185、`index.html` 2042・`#canvas-list-add-canvas` の行・1252（斜体）、`js/edit/CanvasNameRules.js` 77〜89、`js/edit/UnexportedMarkRules.js` 2、`js/wiring/FileDropWiring.js` 9〜、`js/edit/CanvasDropRules.js` 153〜175 |
| 保存と書き出し | `js/edit/CanvasLibrary.js` 20〜24（自動保存）、`js/edit/SavedDataEraser.js` 23〜、`js/edit/CanvasFileOperations.js` 43（`.ozve.json` は出力しない）・354・413（行の書き出し・zip）、`js/edit/CanvasZipRules.js` 2・74、`js/core/PngExportRules.js` 10・16、`js/io/CodeExporter.js` 32・620（`source`・`draw`）、`js/io/SpriteSerializer.js` 30 |
| 下絵と表示の切り替え | `js/edit/UnderlayController.js` 48、`js/io/UnderlayStorage.js` 2〜11（キャンバスごとに1件）、`js/edit/UnderlayRules.js` 16・22、`js/core/UnderlayToolRules.js` 48、`js/wiring/UnderlayWiring.js` 13、`js/core/UnderlayDragRules.js` 2、`js/core/DisplayState.js` 8〜19・33〜63、`js/core/KeyboardShortcuts.js` 228〜234、`js/core/CanvasManager.js` 16 |
| 絵の差し替え | `asset/sprite/ICONS.md`・`CURSORS.md`、`js/core/SpriteIconRules.js` 10、`js/core/ListIconRules.js` 19、`js/core/CursorSpriteImageRules.js` 11、`js/core/CursorSceneRules.js` 19、`js/core/PointerRefreshScheduler.js` 2、`git ls-files asset/sprite` |
| 外のAIへの資料と検査コマンド | `guide/OZVE_GUIDE.md` 1〜4・24、`tools/check-ozve.js`・`tools/check-rules.js` の先頭、`sprite-check.html` 93 |
| 版・数 | `js/io/DocumentSerializer.js` 31、`js/io/SpriteSerializer.js` 36、`js/core/ShapeFactory.js` 12、`node --test`（計画時の実測 7021件、失敗0） |

*   **完了の一覧の根拠**：元14〜47行の題名・完了日・要約。ただし元14・15行（Phase 1・2）には要約が無いので、この2行の一言は `_doc/COWORK_STATUS_CLOSED.md`（`ab578b9a` の行）の各章で確かめた。画面やキーの説明は写さない。
    *   Phase 1：21〜（線の作成・選択・再編集）・56〜（キャンバスの全体化とツールの切り替え）・87〜（図形のパレット）・122〜（曲線）・152〜（矩形）・176〜（円・弧）の各章。「開発の流れ」は、元14行の題名の「パイプライン構築」と、15〜の章（REQの作り方を決めた記録）・21〜の章の表（RESのテンプレートの改修）。
    *   Phase 2：209〜（操作モード）・234〜（画面の移動・拡大縮小・グリッド）・257〜（範囲選択・複数選択）・282〜（削除とキーボードショートカット）の各章。拡大縮小は画面の表示のもので、図形の拡大縮小は Phase 10。
*   **載せないと決めたもの**：REQ の「今と合わないと分かっている説明」の表の全部。同じ要領で見つけた次の1つも持ち込まない：元50行の「選択に足す・外すは`Shift`＋クリック・`Shift`＋範囲選択」（範囲選択の`Shift`は足すだけで外さない。`js/core/SelectionRules.js` 58〜67）。
*   **作業内容** :
    *   実施済み（2026-12-17）。
        *   元14〜52行・54行（40行）を CLOSED 末尾の新しい章「1章から」へ元のまま移した（バイト列で追記、CRLF）。
        *   STATUS の元14〜55行を文の案に置き換えた（元53・55行はそのまま、54行は書き換えた「開発資料」）。題名の行（元13行）は残した。LF のまま。
        *   根拠の確かめ：版（作業データ9・書き出し8・契約24）、`index.html`の64px・27px、`P`の順、ボタンの`title`、`asset/sprite/`の2本、範囲選択の`Shift`が足すだけ、を実コードで確認し、案と合った。`node --test`は7021件・失敗0（件数は案のとおり）。
        *   照合：元14〜55行の空でない行は、STATUS か CLOSED のどちらかに全て在る（行き先の無い行0件）。CLOSED の章の見出し1つ・「1章から」は40行。`node tools/check-rules.js`は違反0件。

### タスク2: 2章Bの仕分け
*   **区分の説明（元60行）の次に足す1行**：

```markdown
Bには、決めたとおりのふるまいは書かない。違和感の報告を受けたら、`COWORK_STATUS_CLOSED.md`を項目の言葉で検索して、決めたとおりのふるまいでないかを先に確かめる。
```

*   **2章Bの案**（元62行の次から）：

```markdown
  * 【Phase02-04】確認の記録が無い環境：macOSの`⌘`・`Option`、日本語入力の変換中のキー、Firefoxの`Ctrl`+`I`、トラックパッドのピンチでの拡大縮小とピンチ中のドラッグ。Windowsで複数の入力言語を入れていると、`Shift`＋`Alt`（塗りつぶしツールで線を拾う）が入力言語の切り替えになることがある（未対処）（RES `261031_2121` 5章・`261214_1658` 5章）。
  * 【Phase02-03・発注者判断で後回し】頂点のハンドルは、選んだ図形より手前の図形の上にも描かれる（全図形の後にまとめて描くため）。実際の作業で使って気になるかを発注者が判断する。
  * 【Interrupt「開いたパスの塗り」】**エンジンへの連絡票（書き出し形式の版8）が未送付・エンジンでの表示が未確認**（都合のよいときにエンジン側で行う）。文面は`_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md`の末尾に、そのまま貼れる形である（RES `261213_1540` 5章）。
  * 【Interrupt「マウスカーソルの整備（その1）」】カーソルをキャンバスに置いたまま`Tab`で左のツールバーを出し入れすると、次に動かすまで、カーソルの形・ホバーが44pxずれた位置で決まる（`js/core/CanvasCursorTracker.js`の控えがキャンバスの左上からの座標のため。押す・クリックの結果は変わらない）（RES `261215_1427` 5章）。
  * 【Interrupt「マウスカーソルの整備（その2）」】`js/wiring/CursorSpriteWiring.js`の警告の文は「カーソルの絵に使いません」で固定なので、1つの向きだけ描けないときや、作り直しに失敗して前の絵を使い続けるときは、実際と少し合わない。同じファイルを触るときに直す（RES `261215_2047` 5章）。
  * 【Interrupt「キャンバスの一覧の作成ボタンを入れ替える」】プロジェクトが20個台になると、スクロールしないプロジェクトの一覧の一番下の「プロジェクト新規作成」に届かなくなる（1項目32px）。
```

*   **根拠**：変換中のキー `js/core/KeyboardShortcuts.js` 343、`Shift`＋`Alt` `js/core/FillToolRules.js` 21〜、ハンドルの描く順 `js/core/CanvasManager.js` 296・304、連絡票 `261213_1540` のRESの末尾「エンジンへの連絡票（そのまま貼れる）」、44px `index.html` 28 と `js/core/CanvasCursorTracker.js` の先頭とコンストラクタの JSDoc（スクリーン座標を控え、`mousemove` でだけ更新する）、警告の文 `js/wiring/CursorSpriteWiring.js` 88、プロジェクトの一覧にスクロールの指定が無いこと `index.html` 717〜727・1205。
*   **2章Cへ引き継ぐもの**（REQ 要件3）：【Phase16-01】(a)・【Phase16-02】(c)・【「選んでいる図形以外を半透明」】(a) → 性能の項。【「開いたパスの塗り」】(c)・【「塗りつぶしツール」】(e) → 掃除の候補の項。【「開いたパスの塗り」】(d)・【「アイコンを自前のスプライトにする」】(d) → テストを触るときの注意の項。どれもタスク3の案に入れてある。
*   **作業内容** :
    *   実施済み（2026-12-17）。
        *   元63〜120行の空でない56行を CLOSED 末尾の新しい章「2章Bから」へ元のまま移した（バイト列で追記、CRLF）。
        *   STATUS の2章Bを案の6項目に置き換え、元60行の次に案の1行を足した（LFのまま。元62行の見出しは残した）。
        *   照合：元60〜120行の空でない行（見出し・`---`を除く）は STATUS か CLOSED のどちらかに全て在る（行き先の無い行0件）。CLOSED の章の見出し1つ・「2章Bから」は56行で元の行と順番まで一致。`node tools/check-rules.js`は違反0件。
        *   根拠の確かめ（2026-12-17。残した6項目を1つずつ。すべて文と合った）：
            *   【Phase02-04】変換中のキー：`js/core/KeyboardShortcuts.js` 343〜の JSDoc の手順1が「IME変換中（`event.isComposing`）なら何もしない」。`Shift`＋`Alt`：`js/core/FillToolRules.js` 21〜の `resolveFillClickAction` が `Alt` で `pickStroke`（`Shift`あり）・`pickFill`。合う。（macOS・Firefox・入力言語の切り替えは環境の話で、コードでは確かめられない。元の文のまま）
            *   【Phase02-03】ハンドルの描く順：`js/core/CanvasManager.js` 296・304 の描く順の JSDoc が「(2)頂点のハンドル（全図形の描画後）」「全図形の描画後にまとめて描く」。合う。
            *   【開いたパスの塗り】連絡票：`_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾に「エンジンへの連絡票（そのまま貼れる）」の節があり、版8（7→8）の文面が在る。合う。（未送付・未確認の事実はコードでは確かめられない）
            *   【マウスカーソルの整備（その1）】44px：`index.html` 28 の `--left-toolbar-width: 44px`。`js/core/CanvasCursorTracker.js` の先頭・クラスの JSDoc が、スクリーン座標を控え、`mousemove` の時だけ更新すると書く。合う。（座標の原点が「キャンバスの左上から」かは、`getScreenPoint` が `InputTracker.getScreenCoordinate` であることまで見たが、その中身は開いていない）
            *   【マウスカーソルの整備（その2）】`js/wiring/CursorSpriteWiring.js` 88 の `console.warn` の文が「…カーソルの絵に使いません。」固定。合う。
            *   【キャンバスの一覧の作成ボタン】`index.html` 738 の `.menu-item` の `height: 32px`。`.canvas-project-menu`（1205〜）は `z-index` だけで、スクロールの指定が無い。715〜727 の `.menu-dropdown` にも `overflow` の指定が無い。合う。
        *   `node --test`：tests 7021・pass 7021・fail 0。

### タスク3: 2章Cの仕分け
*   **2章Cの案**（元121行の次から。行数は作業時に数え直す）：

```markdown
  * **大きいファイル**：`js/core/InputTracker.js` 4223行・`js/edit/CanvasLibrary.js` 2556行・`js/main.js` 1771行・`js/palette/CanvasPalette.js` 1516行（2026-12-17）。
    * `InputTracker`を分けるときは、入力状態（`InputState`）の所有者の設計を先に行う。状態に依らない操作は`InputTracker`に足さず、`main.js`の注入か別のファイルに置く。
    * `CanvasLibrary`は、切り替え・保存の順序を保証する手順を分けていない。
    * `main.js`の配線の切り出しは、機能の変更を伴わない単独の作業で行う（自動テストが無く、宣言・登録の順に制約がある）。
  * **モーフィング**：`Rect`・`Ellipse`・`Path`の`draw`の`t`引数は未使用。モーフィングのPhaseで対応する。
  * **性能**（図形・点・半透明が極端に多いときに重くなりうる所）：
    * 当たり判定と吸い付き：曲線の区間・複合パス・切り抜きの内側の判定、端点と頂点への吸い付きの照会、ヒゲの当たり（カーソルが動くたびに求め直す）。
    * 表示の同期：図形が変わる通知のたびの、オプションバー・ステータスバー（図形の一覧は1フレームに1回）。矢印キーの微調整の記録。カーソルが動くたびの定規の描き直し。
    * 描画：不透明度が100%未満の図形・フォルダ、半透明で出している選んでいない図形（描くたびに画面外のキャンバスを作る）。フリーハンドで引いている間の2回ずつの描き直し。
  * **弧の角度編集を入れるとき**：`Ellipse.intersectsRect`は角度が固定の前提なので、`draw`と同じ角度の正規化をする。角度は作業データに無い（`type`で決まる）ので、保存して版を上げ、`test/io/DocumentSerializer.roundtrip.test.js`に角度を変えた状態を足す。
  * **極端な座標**：定規の目盛り（`js/core/RulerTickRules.js`）とグリッドの線（`js/core/CanvasManager.js`）の計算は、座標が極端に大きい（1e20など）とループが止まらないおそれがある（表示倍率の下限・上限の内側の通常のパンでは起きない。未対処）。
  * **まとめの鍵**：続けた操作を取り消し1件にまとめる鍵（`HistoryManager.commitEdit`の引数）を使う操作を足すときは、鍵に「どの対象か」を必ず含める（含めないと、関係の無い操作が1件に畳まれる）。
  * **入力欄・小窓を足すとき**（キーを譲る規則は`js/core/FocusKeyYieldRules.js`のJSDoc）：
    * `select`はテキスト入力扱いされず、フォーカス中もショートカットが働き、`Tab`はパネルを隠す。
    * ボタンに`aria-pressed`を付けると、フォーカス中の`Space`はそのボタンを押す。付けなければパンになる。
  * **図形・フォルダの不透明度の上限100の写し**：`js/core/ItemAttributeRules.js`・`js/core/OpacityLayerRenderer.js`・`js/edit/OpacityFieldRules.js`・`js/io/SpriteSerializer.js`・`js/io/CodeExporter.js`（`DRAW_SOURCE`）の5か所。値・受理の範囲を変えるときは同時に直す。
  * **確認用ページの要素の数…**（元142行をそのまま）
  * **書き出したJSの共有**：既定のexportの`elements`はモジュール内のデータと共有するので、ゲーム側が中身を書き換えると`draw`の結果も変わる。
  * **ステータスバーに項目を足すとき**：1280px幅・名前「無題 1」・100%で、左側の表示の右端が約512px、右側のまとまりの左端が約983pxで、間に約470pxある（2026-12-17にブラウザで実測）。右側のまとまりは右寄せ。
  * **掃除の候補**（名前だけの一覧。該当ファイルを触るREQで、消すか直すかを決める）：
    * テストだけが使う：`VectorModel.getInsertTargetId()`、`js/edit/FillGradientRules.js`の`placeSampledFillGradient`。
    * 働いていない枝：`js/shapes/PathJoinRules.js`のツールの種類の表の`line`の列（どの行も偽）、全図形で真になった`isFillable()`の絞り込み（`js/edit/StylePanelRules.js`・`js/core/CompoundPathRules.js`）。
    * 写し・名前・コメント：種類で id を分ける式（`js/core/VectorModel.js`・`js/core/ItemAttributeRules.js`。`GroupTreeRules.itemIdOf`へ寄せる）、`DisplayState`の`floatWindows…`の名前、`FocusKeyYieldRules`の「これらのtypeのinput要素は無い」（名前のぶつかりの小窓にチェックボックスがある）。
  * **テストを触るときの注意**：題名に残る経緯の言い方（「今までの」「版3」「Phase n」「塗れない」など）は、そのファイルを触るREQで直す。`index.html`のCSSのコメントに`<button`と`data-sprite-icon="`を並べて書かない（`test/core/SpriteIconRules.list.test.js`が`<style>`の中を除かずに読むため）。
  * **確認項目の書き方（REQを書くとき）**：選択・移動・キーの実際のふるまいを実コードで確かめてから書く。数値の欄にフォーカスがある間は、ショートカットがすべて働かない。
  * **動作確認のやり方**：強制再読み込み（`Ctrl`+`F5`）を最初の手順に入れる（古いJSが残り、足した機能が動かないように見えることがある）。合成イベントで確かめるときは、スナップの丸めは表示倍率110%で見る（100%では座標がもともと整数になる）。ドラッグの`mousemove`には`buttons: 1`を付ける。
  * **資料の行末と字数の数え方**：ファイルごとに行末が違うので、書き換える前に`git ls-files --eol <ファイル>`で測って保つ。Git Bashの`wc -m`はバイト数を返すことがあるので、字数はPythonなどで数える。
  * **`.claude/` の下は…**（元170行をそのまま）
  * **検査コマンド`tools/check-rules.js`の見落とし**：先頭の責務定義のすぐ後の宣言・`;`で終わらないフィールドや文のすぐ後の宣言のJSDoc漏れと、存在しないファイルへのimportは見つからない。監査役も検査の対象の宣言のJSDocは見ないので、誰も見ない隙間になる。
```

*   **根拠**：
    *   大きいファイル：`wc -l`（4223・2556・1771・1516）、順序の保証 `js/edit/CanvasLibrary.js` 84〜、順の制約 `js/main.js` 601〜602。
    *   モーフィング：`js/shapes/Rect.js` 95・`Ellipse.js` 143・`Path.js` 323。
    *   性能：`js/shapes/Path.js` 50（100分割）・`js/core/CompoundPathRules.js` 347・`js/core/OpacityLayerRenderer.js` 35・`js/core/CanvasManager.js` 957・`js/main.js` 509（定規）・1067〜1189（同期）。そのほかは元125行（性能の項）と2章Bの引き継ぎ3件を縮めたもの。
    *   弧：`js/shapes/Ellipse.js` 81〜85・671〜。極端な座標：`js/core/RulerTickRules.js` 42・`js/core/CanvasManager.js` 1007・1012、「通常のパンでは起きない」は元162行。
    *   まとめの鍵：`js/core/HistoryManager.js` 148〜168・`js/core/NudgeTargetRules.js` 40〜46。
    *   入力欄：`js/core/FocusKeyYieldRules.js` 24〜90、`js/core/KeyboardShortcuts.js` 171〜174（`Tab`）。
    *   上限100：`ItemAttributeRules.js` 24・`OpacityLayerRenderer.js` 18・`OpacityFieldRules.js` 11・`SpriteSerializer.js` 443・`CodeExporter.js` 478。
    *   JSの共有：`js/io/CodeExporter.js` 620（`{ ...spriteData, draw }`）。ステータスバー：`index.html` 849〜・2056〜2082（幅の数字はREQの実測の値）。
    *   掃除の候補：`VectorModel.js` 566・1097、`FillGradientRules.js` 295、`PathJoinRules.js` 765・789〜791、`isFillable()` は `Line.js` 66・`Rect.js` 72・`Path.js` 194・`Ellipse.js` 119（どれも `return true`）、絞り込みは `js/edit/StylePanelRules.js` 274・507 と `js/core/CompoundPathRules.js` 375、`ItemAttributeRules.js` 173、`DisplayState.js` 63、`FocusKeyYieldRules.js` 47、`index.html` 2114。`GroupSelectionRules.js` は今 `itemIdOf` を使う（102行）ので、写しはREQのとおり2か所。
    *   テスト：`test/core/SpriteIconRules.list.test.js` 41（`<!-- -->` だけを除く）。数値の欄：`js/core/KeyboardShortcuts.js` 344・374。
    *   検査コマンド：`tools/check-rules.js` の `findJsdocTargets` の JSDoc（フィールドの見落とし）と元169行。実行時に、元169行のほかの見落とし2つ（責務定義のすぐ後の宣言・存在しないファイルへのimport）もそのソースで確かめる。
*   **移す理由の確かめ**（REQ 要件4の23項。どれも同じ注意が書いてある場所にある、または今と合わない）：

| 元の項（元の行） | 確かめた場所 |
| --- | --- |
| `hitTestHandle` の優先順位（122） | `js/shapes/Line.js` 130・`Rect.js` 203（先着1件） |
| `Ellipse.hitTest` の近似（126の前半） | `js/shapes/Ellipse.js` 476・505〜506・539 |
| Canvas・ウィンドウの動的生成（127） | `js/core/WindowManager.js` 1〜15・コンストラクタの JSDoc（後から足した要素を再検知しない） |
| 初期表示の暗黙の結合（128） | `index.html` 2001、`js/core/ToolRules.js` 5〜15 |
| 頂点のハンドルを集める2つの関数（129） | `js/core/VertexHandleRules.js` 105・137 |
| 選んだ点を束ねる手順の2つの写し（130） | `js/shapes/PathSplitRules.js` 48〜55 |
| `ShapeExtentReader` が2か所（132） | `js/main.js` 295〜298、`js/edit/ShapeExtentReader.js` のクラスの JSDoc |
| 整列・分布の仕様（134） | `js/edit/ShapeAlignRules.js` 41〜47・143〜158。隠れた・ロックした図形を含まないことは `js/edit/ShapeExtentReader.js` の `getSelectedBoundsPerShape` の JSDoc |
| アンカーの行き先をそのまま渡す（135） | `js/core/VertexDragRules.js` の `buildVertexDragUpdates` の JSDoc |
| 外枠の求め方の2つの範囲（137） | `js/edit/ShapeExtentReader.js` の `getSelectedGeometryBounds` の JSDoc、`PROJECT_ARCHITECTURE.md` 2章「線を含む外枠の求め方」 |
| 数値の欄の丸め（138） | `js/edit/PositionInputRules.js` 40〜41 |
| キー割り当ての手動同期（139） | `js/core/KeyboardShortcuts.js` 180〜181 |
| 自己交差したパスの切り抜き（143） | `js/core/ClipGroupRules.js` 19〜21 |
| `KeyboardShortcuts` の有効/無効（144） | 小窓が `document` の capture で自分でキーを止める（`js/palette/PngExportDialog.js` 29〜35 ほか） |
| 書き出しの描き方の手動同期・読み込みの目印（145・146・148・149） | `js/io/CodeExporter.js` 12〜26・38〜50・684〜686 |
| メニューの折り返し（152） | `js/palette/MenuBar.js` 77〜78 |
| 枠線を付けない・2行目の幅・アイコンは仮（154・156〜159） | `index.html` 589・623・1540〜1547、`asset/sprite/ICONS.md`（置けば替わる・今のアイコン） |
| `DisplayWiring` の生成位置（160・161） | `js/main.js` 601〜602 |
| フォルダの土台・描画要素からの組み立て（163・166） | `js/edit/SnapshotAdapter.js` 60〜61、`js/main.js` 1681〜1682、`js/io/SpriteSerializer.js` 311、`test/io/SpriteSerializer.visibility.test.js` の `idsOf` の JSDoc |
| 表示・ロックで残したもの（165） | `js/` に `finishPreview` は無く、`PROJECT_ARCHITECTURE.md` に「3章28.」も無い |
| Blob URL で読み込む手順の2つの写し（171） | `js/io/SpriteRasterizer.js` のクラスの JSDoc |
| `check-ozve.js` で見つからないもの（172） | `guide/OZVE_GUIDE.md` 8.3（969行〜） |
| 点を通る曲線の式の2つの写し（173） | `js/io/DocumentSerializer.js` 256（式は変えない） |

*   **1つの行を分けて扱うもの**：元126行は前半（当たり判定の近似）を移し、後半（`intersectsRect`）を弧の角度の項へ縮めて入れた。元147行は「書き出したJSの共有」、元151・153・164・175行は「掃除の候補」、元155行は「ステータスバー」、元161・168・174行は「大きいファイル」、元162行は「極端な座標」へ縮めて入れた。縮めた行も、元の行はすべて CLOSED へ移す。
*   **作業内容** :
    *   実施済み（2026-12-17）。
        *   元122〜175行のうち142・170行を除く52行を CLOSED 末尾の新しい章「2章Cから」へ元のまま移した（バイト列で追記、CRLF。章の見出し1つ・区分は 1章から・2章Bから・2章Cから の3つ）。
        *   STATUS の2章Cを案の29行（元121行の見出しの次から。元142・170行はそのまま）に置き換えた（LFのまま）。大きいファイルの行数を `wc -l` で数え直した：4223・2556・1771・1516（案のとおり）。
        *   照合：元14〜175行の空でない行（見出し・`---`を除く）は STATUS か CLOSED のどちらかに全て在る（行き先の無い行0件）。CLOSED の「2章Cから」は52行で、元の行と順番まで一致（1章から40・2章Bから56も一致）。`node --test`：tests 7021・pass 7021・fail 0。`node tools/check-rules.js`は違反0件。`git ls-files --eol`：STATUS は w/lf、CLOSED は w/crlf。
        *   根拠の確かめ（項ごとに開いた所と結果。合わない文は4件あり直した（掃除の候補の括弧の`ShapeStyleEditor.js`・性能の表示の同期の図形の一覧・極端な座標の「通常のパンでは起きない」の欠け・不透明度が図形・フォルダの話と分かる書き方）。ほかは文と合った。環境や実測の値でコードでは確かめられないものは「注」に書く）：
            *   大きいファイル：`wc -l`で4223・2556・1771・1516。`js/core/InputTracker.js` 735・748・757・767・782・800・1851 の JSDoc が「状態の所有者を分けるときも遷移のたびに消す対応を崩さない」で、`InputState`の所有者の設計を先に、は合う。状態に依らない操作の置き場は、同ファイル先頭の責務定義が公開する操作を「状態依存の操作」に限っていることと合う。`js/edit/CanvasLibrary.js` 84〜85 が「自動保存の確定と切り替え処理の順序保証が、同じprivate状態を同期区間内で読み書きする密結合のため。分けると順序保証が崩れやすい」で合う。`js/main.js` 601〜602 が「通知の呼ばれる順に効くため、この位置（6.の後・7.の前）を動かさないこと」で合う。`main.js`の自動テストが無いことは、`test/`に`main.js`を対象にしたファイルが無いことで確かめた（`test/edit/ShapeStyleEditor.test.js`・`VisibilityAndLock.flow.test.js`は文中に出るだけ）。宣言の順は`styleEyedropper` 272 が `new InputTracker` 307 より前で合う。
            *   モーフィング：`js/shapes/Rect.js` 95・`Ellipse.js` 143・`Path.js` 323 の `t` が「使わない引数」。合う。
            *   性能：`js/shapes/Path.js` 50 の `SMOOTH_SEGMENT_SAMPLE_COUNT = 100`。`js/core/CompoundPathRules.js` 347 の JSDoc が「中の図形すべての`isInsideOutline`（曲線は100分割の多角形）を毎回調べる」。`js/core/ClipGroupRules.js` 3 が`isInsideOutline`を読む（切り抜きの内側）。ヒゲの当たりは `js/core/InputTracker.js` 3225〜3233 の `#findBezierHandle` が呼ぶたびに `collectBezierHandles` で一覧を作り直し、カーソルの形の判定からも呼ばれる（1875・2043）。吸い付きの照会は `js/shapes/EndpointSnapRules.js` 68・148・194 と `js/shapes/VertexSnapRules.js` 38 が `toJSON()` を読む。表示の同期は `js/main.js` 1067・1126・1168・1189・1223・1260（`model.onChange`ごと）、`js/wiring/DisplayWiring.js` 75・149（ステータスバー）、`js/wiring/ItemListWiring.js` 46（一覧の同期。注：`model.onChange`を1フレームにまとめて行う。案の「通知のたびの」は、通知ごとに同期が予約されるという意味で合うが、実際の同期は1フレームに1回）。矢印キーの微調整の記録は `js/core/HistoryManager.js` 146・162・177・185（`capture`と`JSON.stringify`の比較）と `js/core/NudgeTargetRules.js` 40〜46（呼び出し元は`NudgeEditor`だけ）。定規は `js/main.js` 507〜509（`cursorTracker.onChange(renderRulers)`）。描画は `js/core/OpacityLayerRenderer.js` 35 が画面外のキャンバスを毎回作る、`js/core/CanvasManager.js` 957 が選んでいない図形を `DIM_UNSELECTED_OPACITY` で描く。フリーハンドの2回の描き直しは `js/core/InputTracker.js` 2652〜2659（`#showSnap`→`model.setSnapPoint`/`clearSnapPoint`→通知、`notifyFreehandTraceChange`→`js/main.js` 357 の `renderCurrentState()`）で合う。
            *   弧の角度編集：`js/shapes/Ellipse.js` 81〜85 が角度を `type` で固定（円は0・弧はπ、終了は2π）。`toJSON`・`fromJSON` の JSDoc（770〜779）が角度を保存せず`type`から求めると書く。`intersectsRect`（655〜676）は`draw`と同じパラメータ化で`startAngle`・`endAngle`をそのまま使う（角度の正規化はしない）ので、角度編集を入れるときに`draw`と同じ正規化をする、という案は合う。`test/io/DocumentSerializer.roundtrip.test.js`は在る。
            *   極端な座標：`js/core/RulerTickRules.js` 42 の `for (let i = Math.ceil(minValue / minorSpacing); i * minorSpacing <= maxValue; i++)` と、`js/core/CanvasManager.js` 1007・1012 の同じ形のループ。座標が極端に大きいと `i` が増えても `i * spacing` が変わらず止まらない形で、案と合う（「未対処」はコードに対処が無いことで確かめた）。
            *   まとめの鍵：`js/core/HistoryManager.js` 148〜168 の JSDoc が、鍵が同じなら直前のエントリへ畳むと書く。`js/core/NudgeTargetRules.js` 40〜46 が鍵に対象（種類・図形の並び・頂点の並び）を含めると書く。合う。
            *   入力欄・小窓：`js/core/FocusKeyYieldRules.js` 24〜90。`isTextInputElement`の JSDoc が「select要素を含むそれ以外は対象外」。`isSpaceYieldedElement`が`aria-pressed`を持つ`button`で真。`js/core/KeyboardShortcuts.js` 171〜174 が「テキスト入力扱いの欄・Spaceで操作する入力部品にフォーカスがある間は`Tab`がフォーカスの移動」「ボタン・フォーカスなしでは隠す/出す」。`select`は両方に当たらないので`Tab`はパネルを隠す。合う。
            *   不透明度の上限100：`js/core/ItemAttributeRules.js` 24（`OPACITY_FULL = 100`）、`js/core/OpacityLayerRenderer.js` 18、`js/edit/OpacityFieldRules.js` 11（`OPACITY_MAX = 100`）、`js/io/SpriteSerializer.js` 443、`js/io/CodeExporter.js` 478（`DRAW_SOURCE`の文字列の中の`value <= 100`）。5か所とも合う。
            *   確認用ページの要素の数（元142行をそのまま）：`js/check/SpriteCheckInspector.js` 87 が最上位の`spriteData.elements.length`を数える。合う。
            *   書き出したJSの共有：`js/io/CodeExporter.js` 620 が `export default { ...spriteData, draw };`（浅いコピーで`elements`を共有）。合う。
            *   ステータスバー：`index.html` 839 のコメントと 866 の `.status-bar-right` が、右側のまとまりだけ右寄せ（`margin-left: auto`）。2056〜2082 の左右の並び。合う。注：約512px・約983px・約470pxは、REQ 90行に書かれた2026-12-17のブラウザでの実測の値で、コードでは確かめられない（そのまま使った）。
            *   掃除の候補：`js/core/VectorModel.js` 566 の `getInsertTargetId()` は`js/`に呼び出し元が無く（JSDocにもそう書く）、`test/core/SelectionRules.test.js`・`VectorModel.groupSelection.test.js`・`VectorModel.insertTarget.test.js`が使う。`js/edit/FillGradientRules.js` 295 の `placeSampledFillGradient` は`js/`の他に使う所が無く、`test/edit/FillGradientRules*.test.js`が使う。`js/shapes/PathJoinRules.js` 765・789〜791 の `line: false` が3行とも偽（JSDocに「今はどの行も偽」）。`isFillable()`は `Line.js` 66・`Rect.js` 72・`Path.js` 194・`Ellipse.js` 119 が全て `return true`。絞り込みは `js/edit/StylePanelRules.js` 274・507、`js/core/CompoundPathRules.js` 375（注：`js/edit/ShapeStyleEditor.js`は386・653の JSDoc が「`isFillable()`が真の形」と書くだけでコードの呼び出しは無いので、案の括弧から外した）。種類で id を分ける式：`js/core/VectorModel.js` 1097、`js/core/ItemAttributeRules.js` 173 に在り、`js/core/GroupSelectionRules.js` 6・102 は`itemIdOf`（`js/core/GroupTreeRules.js` 15）を使う。`js/core/DisplayState.js` 63 の `#floatWindowsVisible`（2・8・15行の JSDoc も`floatWindows…`の名前）。`js/core/FocusKeyYieldRules.js` 47 の「現在、これらのtypeのinput要素は無い」と、`index.html` 2114 の `<input type="checkbox" id="canvas-conflict-apply-rest">` が食い違う。合う（案はこの食い違いを書いている）。
            *   テストを触るときの注意：`test/core/SpriteIconRules.list.test.js` 41 が `<!-- … -->` だけを除き、`<button\b[^>]*>` を探して`data-sprite-icon`を読む。`<style>`の中は除かないので、CSSのコメントに`<button`と`data-sprite-icon="`を並べると拾う。合う。
            *   確認項目の書き方：`js/core/KeyboardShortcuts.js` 343〜345・372〜376 の手順1・2（`isComposing`・`isTextInputElement`で何もしない）。数値の欄は`type="number"`でテキスト入力扱い（`FocusKeyYieldRules`の`TEXT_INPUT_TYPES`）。合う。
            *   動作確認のやり方：`js/core/DragTracker.js` 19・38〜40 が`mousemove`の`buttons`で解放を検知すると書く。合う。注：強制再読み込み（`Ctrl`+`F5`）・表示倍率100%で座標が整数になること・110%で見ることは、ブラウザでの操作の話で、コードでは確かめられない（元の文のまま、案のとおり）。
            *   資料の行末と字数の数え方：`git ls-files --eol`で STATUS が `w/lf`・CLOSED が `w/crlf` なのを実測した。合う。注：Git Bashの`wc -m`の件は環境の話で、コードでは確かめられない（元の文のまま）。
            *   `.claude/` の下は…（元170行をそのまま）：変更していない。
            *   検査コマンドの見落とし：`tools/check-rules.js` 443〜445 の JSDoc が「`;`の無いフィールドの次のメンバーは見落とす」。`checkJsdoc`（568〜578）は直前の字句が`/**`で始まるブロックコメントなら有りと数えるので、責務定義のすぐ後の宣言は見落とす。`checkImports`（848〜863）は、`ref.target`が相対パスで、向きの表に当たれば通し、ファイルの存在は調べない（`known`は表の列挙の古さの検査にだけ使う）ので、存在しないファイルへのimportは見落とす。`.claude/agents/oz-auditor.md` 37〜41 が、検査コマンドが見る宣言のJSDocは判定しないと書く。3つとも合う。
        *   移す理由の確かめ（23項）：計画時の確認のまま。今回は、移した項の確かめ先のうち残した案の文に関わるもの（`js/main.js` 601〜602、`js/shapes/Path.js`・`Ellipse.js`・`Rect.js`の`t`など）だけを上で開き直した。移す項そのものの再確認はこのタスクの範囲外とした。

### タスク4: 3〜5章と冒頭、CLOSED の冒頭の1か所
*   **冒頭の「このファイルについて」の案**（元7〜9行は残し、9行目の次に足す）：

```markdown
* 書き方の決まり：
  * 完了の記録は1件3行まで。詳細はCLOSEDに書く。
  * 「テストプレイ済み」の項目は、まだ判断・対応が要るものと、次に近くを触るときに知らないと壊すものだけを2章に書く。決めたとおりのふるまいはCLOSEDに書く。
  * ふるまいを変えたら、1章の「今の形」と、前からある説明を同じ作業で直す。
  * ソースのコメントに書いてある注意は、ここに書かない。
  * 4章に残すのは直近の1件だけ。
```

*   **3章の案**：題名の次を `* 現在なし` の1行にする（次の `---` の前に空行を1つ入れる）。
*   **4章の案**：元184行はそのまま残し、次の行に説明を1行足す。元203行はそのまま残し、その次に字数の行を足す（N は作業後に数えた値。数え方は改行を含む文字数で、作業前の82,206字と同じ）。

```markdown
残すのは直近の1件だけ。前の記録はCLOSEDにある。

* **キャラクターエディタの前のInterrupt（2回目）（2026-12-17）**：…（元203行をそのまま）
* 資料の片付け（2026-12-17）の後の字数：`COWORK_STATUS.md` N字・`PROJECT_MILESTONE.md` 12,800字・`PROJECT_ARCHITECTURE.md` 20,061字。次のクローズで比べる。
```

*   **CLOSED の冒頭8行目**：文の終わりの「現在の事実は`PROJECT_ARCHITECTURE.md`・`_doc/arch/`と実コードを正とする。」を「現在の事実は`PROJECT_ARCHITECTURE.md`と実コード（ファイル先頭の責務定義・JSDoc）を正とする。」にする。CLOSED の中のほかの `_doc/arch/` は、前からある章の記録なので変えない。
*   **作業内容** :
    *   実施済み（2026-12-17）。
        *   元180行を CLOSED「3章から」（1行）、元186〜202行を「4章から」（17行）へ元のまま移した（バイト列で追記、CRLF）。CLOSED の新しい章は1つで、区分は5つ。
        *   CLOSED 冒頭8行目の参照先を案のとおりに直した（ほかの `_doc/arch/` は変えていない）。
        *   STATUS：冒頭に「書き方の決まり」を足し、3章を `* 現在なし` にし、4章は元184行・説明1行・元203行・字数の行にした（LFのまま。5章は変えていない）。
        *   4章の字数の行は 12,594字（STATUS 全体を改行を含めて数えた値。書いた値と実際の字数が一致することを確かめた）。
        *   照合：元14〜203行の行き先の無い行0件。CLOSED の章の見出し1つ、区分は順に 1章から・2章Bから・2章Cから・3章から・4章から。3章から1行・4章から17行とも元の行と順番まで一致。`node --test`：tests 7021・pass 7021・fail 0。`node tools/check-rules.js`は違反0件。`git ls-files --eol`：STATUS w/lf、CLOSED w/crlf。

### タスク5: `README.md` を今の形に直す
*   **全文の案**（「ライセンス & クレジット」の章は今のまま。見出しの絵文字も今のまま）：

````markdown
# OZ Vector Editor

HTML5 Canvas と Vanilla JS（ES Modules）で動く、ゲーム用のベクターグラフィックを描いて、JavaScript のコードとして書き出すエディタです。
描いた絵は、ゲームから `import` して `draw(ctx)` で描けます。

---

## 🚀 特徴
- **ビルド不要**: フレームワーク・ビルドツール・外部ライブラリを使わず、HTML と標準の ES Modules だけで動きます。
- **描く・直す**: ペン・フリーハンド・曲線ツール・弧・矩形・円で描き、点とヒゲ（曲がり方を決めるハンドル）を編集できます。塗りとグラデーション、線の位置・端・角、拡大縮小・回転・整列・スナップがあります。
- **重ねる**: 図形の一覧で、フォルダ・複合パス・切り抜き・不透明度・表示とロックを扱えます。
- **まとめる**: プロジェクトとフォルダでキャンバスを整理し、ブラウザの中に自動で保存します。
- **書き出す**: JS（`draw(ctx)` を持つモジュール。エディタで開くと編集できる状態に戻る）・PNG・プロジェクトごとの zip で書き出せます。
- **将来の目標**: 同じ点の数の2つの形の間を補間するモーフィング（Lerp）は、まだありません。

---

## 🛠️ プロジェクト構造 (Directory Layout)

```text
.
├── index.html          # エディタ本体（スタイルもこの中にある）
├── sprite-check.html   # 書き出した JS を確かめるページ
├── js/
│   ├── main.js         # エディタ本体の入口
│   ├── core/           # 入力・描画・状態と、その規則
│   ├── shapes/         # 図形のデータ・描画・当たり判定
│   ├── palette/        # 画面の部品
│   ├── wiring/         # 画面の部品と処理をつなぐ配線
│   ├── edit/           # 編集の操作とキャンバスの管理
│   ├── io/             # 保存・読み込み・書き出し
│   └── check/          # sprite-check.html の処理
├── asset/              # ブラウザのタブのアイコンと、ボタン・一覧・カーソルの絵
├── test/               # 自動テスト
├── tools/              # 開発用の検査のスクリプト
├── guide/              # 外の AI が作業データを書くための資料
├── _doc/               # 発注者・設計 AI 用の資料
└── _log/               # 作業指示書（req/）と、計画書・作業レポート（res/）
```

フォルダごとの責務と、ファイルの間の決まりは `PROJECT_ARCHITECTURE.md` を見てください。

---

## ⚖️ AI駆動開発の進め方
このエディタは、発注者（人）の指示のもとで、AI が設計・実装・監査を分担して作っています。

1. **REQ（作業指示書）**: 実装する要件を `_log/req/` に書きます。
2. **RES（作業計画書・作業レポート）**: 実装 AI が計画とタスクの一覧を `_log/res/` に書きます。
3. **タスクごとの実装**: 1タスクずつ実装し、テストと検査で確かめて、結果を RES に書きます。
4. **テストプレイ**: 発注者が画面で動きを確かめて、完了にします。

守る決まりは `PROJECT_CONSTITUTION.md`、進め方の詳しい説明は `_doc/PROJECT_README.md` にあります。

---

## ⚡ 起動方法
`js/` は ES Modules なので、`index.html` をダブルクリックして（`file://` で）開くと、ブラウザが読み込みません。ローカルサーバーで開きます。ビルドは要りません。

1. このリポジトリをクローン、またはダウンロードします。
2. リポジトリのフォルダで `python -m http.server` を実行し、ブラウザで `http://localhost:8000/` を開きます。VS Code の拡張機能 Live Server で `index.html` を開いても動きます。

開発用のコマンド（Node.js が要ります。リポジトリのフォルダで実行）:
- `node --test` — 自動テスト
- `node tools/check-rules.js` — コードの決まりの検査

---

（ここから「## 📝 ライセンス & クレジット」の章。今のまま）
````

*   **根拠**：フォルダは `PROJECT_ARCHITECTURE.md` 1章の図と `git ls-files` の最上位（`css/`・`js/models/`・`js/views/`・`js/utils/` は無い）。ES モジュールの読み込み `index.html` 2161。機能はタスク1の根拠と同じ。モーフィングが無いこと `js/shapes/Rect.js` 95（`t` は使わない引数）。進め方 `_doc/PROJECT_README.md` 1章・4章。コマンドは憲法1章。
*   **作業内容** :
    *   実施済み（2026-12-17）。`README.md` を案の全文どおりに書き換えた（「ライセンス & クレジット」の章は今のまま。CRLF のまま。72行すべて CRLF で、LF だけの行は無い。`git ls-files --eol`：w/crlf）。
    *   フォルダの実在：`git ls-files` の最上位は `asset`・`guide`・`index.html`・`js`・`sprite-check.html`・`test`・`tools`・`_doc`・`_log` ほか（`css/`・`js/models/`・`js/views/`・`js/utils/` は無い）。`js/` の下は `check`・`core`・`edit`・`io`・`palette`・`shapes`・`wiring` と `main.js`。`asset/` は `icon/`（4つのPNG）と `sprite/`（`ICONS.md`・`CURSORS.md`・スプライトJS）。`guide/OZVE_GUIDE.md`、`_log/` は `dir/`・`req/`・`res/`。`PROJECT_ARCHITECTURE.md` 1章の図と一致。
    *   文ごとの照合（すべて合った。合わない文・確かめられない文は無し）：
        *   ES Modules 読み込み：`index.html` 2161 `<script type="module" src="js/main.js">`。スタイルが `index.html` 内：`<style>` 内に CSS 変数・規則がある。
        *   ツール：`js/core/ShapeFactory.js` 73〜78 にペン・フリーハンド・曲線・弧・矩形・円。点とヒゲ：`js/shapes/BezierHandle.js`・`js/core/VertexHandleRules.js` ほか。塗り・グラデーション：`FillGradient.js`・`FillGradientRules.js`。線の位置・端・角：`StrokePosition.js`・`StrokeCapJoin.js`。回転：`index.html` 1959 `option-angle`。整列：`index.html` 1976〜1982。スナップ：`index.html` 2072〜2074 `unit-snap-*`。拡大縮小：`js/core/ScaleHandleRules.js`。
        *   重ねる：`index.html` 2053 のフォルダ・複合パス（`item-list-compound`）・切り抜き（`item-list-clip`）・不透明度（`shape-opacity-*`）。表示とロック：`ItemStateEditor.js`・`ItemStateRules.js`。
        *   まとめる：`index.html` 2040〜2047 のプロジェクト・フォルダ・キャンバス追加。ブラウザの中の自動保存：`js/main.js` 790〜791・965、`js/io/CanvasStorage.js` 2（IndexedDB）。
        *   書き出す：`js/io/CodeExporter.js` 1〜5（`draw(ctx)` を持つ ES モジュール）、`extractSpriteDataText`（エディタで開くと戻る。`FileContentReader.js` が使う）、PNG：`index.html` 2098 `png-export-dialog`・`SpriteRasterizer.js`、zip：`index.html` 2040 `canvas-project-export`（`title="zipで書き出す"`）・`js/io/ZipArchive.js`・`js/edit/CanvasZipExporter.js`。
        *   モーフィングが無いこと：`js/shapes/Rect.js` 95 `t` は使わない引数。Lerp を行うファイルは `js/` に無い。
        *   進め方：`_doc/PROJECT_README.md` 4章の図（REQ・RES・タスク単位・テストプレイ）と `PROJECT_CONSTITUTION.md` 4章。`_log/req/`・`_log/res/` は実在。
        *   起動：`.vscode/settings.json` に `liveServer.settings.port`（Live Server の設定がある）。`python --version` は 3.13.15 で `python -m http.server` の標準の使い方。コマンド：憲法1章の検証・検査コマンド。
    *   確かめられていない点：「`file://` で開くとブラウザが読み込まない」はブラウザでは試していない（`index.html` が ES Modules を読むことまでをコードで確かめた。懸念事項の憲法との言い方の違いの項と同じ）。ブラウザで `http://localhost:8000/` を開く操作も、実行していない。
    *   `node --test`：tests 7021・pass 7021・fail 0。

### タスク6: 最後の確かめ
*   **発注者への確認の依頼に書くこと**（テストプレイの代わり）：新しい STATUS と `README.md` に目を通してもらう。作業前後の字数（前は82,206字）、2章に残った項目の一覧（B 6項目・C 18項）、`README.md` の起動方法。
*   **作業内容** :
    *   要件1の照合（元14〜203行）：行き先の無い行は0件。
    *   CLOSED の新しい章は1つ（見出し数1）。区分は「1章から」「2章Bから」「2章Cから」「3章から」「4章から」の5つで、`SECTIONS` と順番も一致。行数は 40・56・52・1・17 で、すべて一致（True）。
    *   CLOSED の前からある926行は、冒頭8行目を除き `ab578b9a` の版と同じ（差のある行は8行目のみ）。
    *   `git diff --stat ab578b9a` の変更は README.md・COWORK_STATUS.md・COWORK_STATUS_CLOSED.md と本RESの4つだけ。`git status --short` は空（スクリプトはリポジトリに無い）。
    *   `git ls-files --eol`：STATUS は `w/lf`、CLOSED・`README.md` は `w/crlf`（`mixed` なし）。
    *   作業後の STATUS は12,594字（4章の行の値と同じ。直さず）。`node --test`：tests 7021・pass 7021・fail 0。`node tools/check-rules.js`：違反 0 件（終了コード0）。
    *   発注者への確認の材料：字数は前82,206字 → 後12,594字。2章に残った項目は B 6項目・C 18項（C：大きいファイル・モーフィング・性能・弧の角度編集・極端な座標・まとめの鍵・入力欄／小窓・図形／フォルダの不透明度・確認用ページの要素の数・書き出したJSの共有・ステータスバーの項目・掃除の候補・テストを触るときの注意・確認項目の書き方・動作確認のやり方・資料の行末と字数の数え方・`.claude/`・検査コマンド）。`README.md` の起動方法：`js/` は ES Modules なので `file://` では動かず、リポジトリのフォルダで `python -m http.server` を実行して `http://localhost:8000/` を開く（VS Code の Live Server でも可）。開発用に `node --test`・`node tools/check-rules.js`。

## 5. 懸念事項・要確認ポイント
*   **関係する範囲の外で読んだもの**：`tools/check-ozve.js`・`tools/check-rules.js`、`test/core/SpriteIconRules.list.test.js`・`test/io/SpriteSerializer.visibility.test.js` の一部とテストの題名の検索（「検査コマンド」「テストを触るときの注意」と移す理由を確かめるため）、`_log/res/closed/261213_1540_RES_Interrupt_Open_Path_Fill.md` の末尾（連絡票の場所を確かめるため）、`sprite-check.html`・`.vscode/`（README の説明を確かめるため）。
*   **REQの中の食い違い（【「開いたパスの塗り」】(d) の引き継ぎ先）**：REQ 72行は (c)(d) をまとめて「掃除の候補の項」へ引き継ぐとするが、(d) はテストの題名に残る古い言い方のことで、REQ 92行の表は同じ中身（「塗れない」）を「テストを触るときの注意」の項に置いている。本計画は92行の表に合わせ、(d) を「テストを触るときの注意」の項に入れる（「掃除の候補」の項には重ねて書かない）。
*   **憲法との言い方の違い**：憲法3章に「ローカルHTMLをブラウザで直接ダブルクリックして動くシンプルさを維持すること」とあるが、`index.html` は `js/main.js` を ES Modules として読むので、`file://` では動かない。`README.md` はREQのとおりローカルサーバーで開く手順に直す。憲法は今回の対象外なので変えない。
*   **元161行の「起動時の同期の呼び出し位置」**：「`syncZoomDisplay()`の後・`syncDeleteButtonState()`の前」を動かさないとあるが、`syncDeleteButtonState` は今の `js/main.js` に無い（今と合わない）。生成位置のほうの注意は `js/main.js` 601〜602行のコメントにある。元の行は CLOSED へ移し、STATUS には「宣言・登録の順に制約がある」だけを残す。
*   **4章に残す直近の1件（元203行）は918字**で、新しく足す「完了の記録は1件3行まで」に比べて長いが、REQのとおり元の文のまま残す（次のクローズでCLOSEDへ移る）。
*   **ステータスバーの幅の数字**（約512px・約983px・約470px）は、REQに書かれた実測の値をそのまま使う。実装側ではブラウザで測っていない。
*   **大きさ**：案の文から見て、作業後の STATUS は目安の4万字を大きく下回る見込み。REQのとおり、目安に届かせるために足すことはしない。
*   **タスク3で確かめて気づいた点（直した）**：(1) `js/edit/ShapeStyleEditor.js` には`isFillable()`のコード上の呼び出しが無く、JSDoc（386・653）が書くだけだったので、掃除の候補の括弧から外し2ファイルにした。(2) 性能の項の「図形の一覧」は1フレームに1回の同期（`ItemListWiring.js` 46）なので、そう分かるように直した。(3) 「極端な座標」に元162行の「通常のパンでは起きない」を戻し、「不透明度の上限100の写し」は図形・フォルダの不透明度と分かるようにした（下絵の不透明度は`js/edit/UnderlayRules.js`で別）。(4) ステータスバーの約512px・約983px・約470px、動作確認のやり方（強制再読み込み・表示倍率）、`wc -m` の件は、コードでは確かめられない環境・実測の話で、元の文・REQの値のまま載せた。
*   **1章「フェイズの番号」の行の例が古い**：元53行をREQのとおりそのまま残したが、未着手のPhaseの名前の例に、完了済みの「パスの基礎・着色・精度・パスの編集」が挙がっている。次に STATUS を書き換えるときに直す。
*   **発注者の確認**：新しい STATUS と `README.md` に目を通してもらい、OK（2026-12-17）。`file://` で開けないことと、ローカルサーバーで開いたときの画面は、ブラウザでは確かめていない（サーバーが `index.html`・`js/main.js`・`sprite-check.html` を返すことだけを確かめた）。
