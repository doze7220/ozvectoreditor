# PROJECT_ARCHITECTURE.md 940〜985行の行き先の表（タスク15）

* 元の資料：`./PROJECT_ARCHITECTURE.md`
* 表が覆う行の範囲：940〜985行（970行は空行）
* 番号は `A3-3501` から

| 番号 | 場所 | 要旨 | 行き先 | 移し先・相手 | ほかの場所 | 相違 |
| ---- | ---- | ---- | ------ | ------------ | ---------- | ---- |
| A3-3501 | 940「23. **点の滑らかさ（角）」 | 見出し：角の切り替えの流れに出てくる部品の連なり（OptionBarCornerGroup ⇄ main.js → PathCornerEditor → 規則・VertexTargetRules・VectorModel・HistoryManager、InputTracker・VectorModel の購読） | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（コード：importの並びと依存の制約） | PROJECT_ARCHITECTURE.md:956「24. **区間の直線⇔曲線の切り替え」 |  |
| A3-3502 | 940「（Phase 09-02a）」 | 角の点を足したPhaseの記述 | 消す:経緯 |  |  |  |
| A3-3503 | 940「曲線の連なりの途中の点を、」 | 曲線の連なりの途中の点を、なめらかにつなぐか角を立てるかを点ごとに選べる。頂点の選択（A）で点を選び、オプションバーの「角」のチェックボックスで切り替える。データは2章pathのcorners | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc：角の点 corners）・`js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（ids `#option-corner-group`・`#option-corner-toggle`） | 13_palette.md:59 |  |
| A3-3504 | 940「ツールバーのオプションバーの右端の」 | 「角」のまとまりはオプションバーの右端にある | 消す:ソース | `index.html`（コード：`#option-corner-group` の並び。実際は `#option-split-group` が後ろに続く） |  | 相違 |
| A3-3505 | 941「**用語**：**角の点**」 | 用語の定義（角の点・なめらかな点・角を操作できる点・直線の角の点・角の考えがない点とその値 CORNER・SMOOTH・LINE_CORNER・NONE） | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（JSDoc） | 12_shapes.md:34 |  |
| A3-3506 | 941「曲がり方を持つ区間に接する点は」 | 曲がり方を持つ区間に接する点は「角」のチェックがチェックありの見た目で押せない | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerToggleView`（JSDoc：LINE_CORNER が1件以上あればチェックあり・操作できる点が0件なら押せない） | PROJECT_ARCHITECTURE.md:946 |  |
| A3-3507 | 941「弧の結合でできた頂上の点」 | 弧の結合でできた頂上の点・パスの途中になった弧の端の点も直線の角の点（LINE_CORNER）になる | 移す:JSDoc | `js/shapes/PathCornerRules.js` `CornerState`（LINE_CORNER に弧の結合でできた頂上の点・パスの途中の弧の端の点が当たることを足す） |  |  |
| A3-3508 | 942「角の切り替えと曲がり方を持つ区間」 | 角の切り替えは区間（曲がり方を持つ区間の引っ張る点を含む）を元のまま新しいパスへ渡すため、ほかの点の角を切り替えても曲がり方を持つ区間の形・引っ張る点は変わらない | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle`（JSDoc：新しいパスは区間（曲がり方を持つ区間の引っ張る点を含む）を元のままにする） |  |  |
| A3-3509 | 943「**流れ（表示）**：`model」 | 表示の流れ：model.onChange → syncOptionBarCornerGroup()（起動時にも1回呼ぶ）→ PathCornerEditor.getView()（resolveCornerToggleView）→ OptionBarCornerGroup.render | 消す:ソース | `js/main.js` `syncOptionBarCornerGroup`（JSDoc） | PROJECT_ARCHITECTURE.md:957 |  |
| A3-3510 | 943「選択・頂点の選択・頂点の移動・取り消し／やり直し」 | 選択・頂点の選択・頂点の移動・取り消し／やり直し・キャンバスの切り替え・モードの切り替えの追従は既存の model.onChange で行い、専用の再描画経路は無い | 移す:JSDoc | `js/main.js` `syncOptionBarCornerGroup`（追従する操作の一覧と専用の再描画経路が無いことを足す） | PROJECT_ARCHITECTURE.md:543「機能専用の再描画・同期処理を足さない」 |  |
| A3-3511 | 944「**流れ（入力）**：チェックボックスの」 | 入力の流れ：チェックボックスの change → OptionBarCornerGroup が onCornerToggle() → main.js の performCornerToggle()（ドラッグ中は不受理で false、それ以外は toggle の戻り値を返すだけ） | 消す:ソース | `js/main.js` `performCornerToggle`（JSDoc） |  |  |
| A3-3512 | 944「①対象を集める（`core/Ver」 | 対象を集める：collectVertexTargets(getMode(), …)。resolveNudgeTarget が 'vertices' のときだけ。getVertexIndexForHandle が null の組・図形が無い組は飛ばす | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc） |  |  |
| A3-3513 | 944「Phase 12-02で`#collect」 | Phase 12-02 で #collectTargets の手順をここへ括った | 消す:経緯 |  |  |  |
| A3-3514 | 944「②`planCornerToggle`が」 | planCornerToggle が空なら false（記録先・モデルに触れない）、そうでなければ beginEdit → 変わる図形ごとの replaceShape（keepId: true・select: false）→ commitEdit | 消す:ソース | `js/edit/PathCornerEditor.js` `toggle`（JSDoc） |  |  |
| A3-3515 | 945「**モジュールの分担**：規則＝」 | 規則は shapes/PathCornerRules（CornerState の値・resolveCornerState＝判定の唯一の箇所・resolveCornerToggleView＝見た目の唯一の箇所・planCornerToggle＝結果の唯一の箇所。type・id・toJSON() だけを読み corners は readCornerFlags 経由） | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerState`（JSDoc「判定の唯一の箇所」。`resolveCornerToggleView`・`planCornerToggle` も同様。readCornerFlags は import（コード）） | 12_shapes.md:34 |  |
| A3-3516 | 945「第3の種類の規則。図形の」 | PathCornerRules を「第3の種類の規則」と分類する記述 | 保留 | shapes/ の規則の種類分け（第1・第2・第3の種類）の定義はソースに無く、1章 shapes/ の責務（379行）に当たるか判断できない | PROJECT_ARCHITECTURE.md:379「第3の種類」・PROJECT_ARCHITECTURE.md:959「第3の種類の規則」 |  |
| A3-3517 | 945「手順＝`edit/PathCorner」 | 手順は edit/PathCornerEditor（操作モードを知らない。getMode は VertexTargetRules（→NudgeTargetRules）へ渡すだけ） | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc 依存の制約：操作モードの値は解釈せず getMode の戻り値を規則へ渡すだけ） | 14_edit.md:93 |  |
| A3-3518 | 945「DOM＝`palette/OptionBar」 | DOM は palette/OptionBarCornerGroup | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（先頭の責務定義「DOM操作専任」） | 13_palette.md:59 |  |
| A3-3519 | 945「配線＝`main.js`の`// 7」 | 配線は main.js の `// 7.12.`（生成・注入・同期とドラッグ中の受理判定のみ） | 消す:ソース | `js/main.js` `// 7.12.` のコメント（生成・注入・同期とドラッグ中の受理判定のみを行う） |  |  |
| A3-3520 | 946「**チェックの見た目の規則**」 | チェックの見た目の規則：操作できる点が0件なら押せない（直線の角の点があればチェック入りの見た目）、すべて角ならチェックあり、すべてなめらかならチェックなし、混ざれば「−」 | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerToggleView`（JSDoc） |  |  |
| A3-3521 | 946「**押したときの結果**」 | 押したときの結果：チェックありなら操作できる点をすべてなめらか、そうでなければすべて角にする。直線の角の点・角の考えがない点は変えない | 消す:ソース | `js/shapes/PathCornerRules.js` `planCornerToggle`（JSDoc） |  |  |
| A3-3522 | 947「**発注者の決定**：(1) 操作は」 | 操作は頂点の選択で選んだ点＋オプションバーの「角」のチェックボックス | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（先頭の責務定義：頂点の選択で選んでいる点を対象にする） |  |  |
| A3-3523 | 947「(2) 直線の区間と曲線の区間のつなぎ目は常に角」 | 直線の区間と曲線の区間のつなぎ目は常に角で、なめらかにする方法は作らない | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（LINE_CORNER：実際に角が立っていて操作できない） |  |  |
| A3-3524 | 947「(3) 結合・描き足し・閉じるでつながって」 | 結合・描き足し・閉じるでつながってできた点はなめらかな点 | 消す:ソース | `js/shapes/PathJoinRules.js` `chainOf`（JSDoc「つながってできた点はなめらかな点」の唯一の箇所） |  |  |
| A3-3525 | 947「(4) チェックボックスは常に置く」 | チェックボックスは常に置く（押せないときは disabled） | 消す:ソース | `index.html`（コード：`#option-corner-toggle`） |  |  |
| A3-3526 | 947「現場設計の決定**：押せないときの見た目」 | 押せないときの見た目はチェックの見た目の規則に従う | 消す:ソース | `js/shapes/PathCornerRules.js` `resolveCornerToggleView`（JSDoc） | PROJECT_ARCHITECTURE.md:946 |  |
| A3-3527 | 947「切り替えても選択は変えない」 | 切り替えても選択は変えない | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc：keepId: true・select: false なので選択・重なり順・スタイル・頂点の位置は変わらない） | PROJECT_ARCHITECTURE.md:950 |  |
| A3-3528 | 947「ドラッグ中は受理しない・結果が変わらない」 | ドラッグ中は受理しない・結果が変わらない操作は記録しない | 消す:ソース | `js/main.js` `performCornerToggle`（JSDoc：ドラッグ中は不受理）・`js/edit/PathCornerEditor.js` `toggle`（変わる図形が無ければ記録先に触れない） | PROJECT_ARCHITECTURE.md:948 |  |
| A3-3529 | 947「キーは割り当てない。」 | 角の切り替えにキーは割り当てない | 消す:ソース | `js/main.js` `// 7.12.` のコメント（キーボードショートカットは割り当てない） | PROJECT_ARCHITECTURE.md:953「角の切り替えのキー」 |  |
| A3-3530 | 947「データの持ち方（頂点と同じ並びの」 | データの持ち方は頂点と同じ並びの corners（理由は2章 path） | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc：corners は頂点と同じ並びの真偽値の配列） |  |  |
| A3-3531 | 948「**ドラッグ中は受理しない**」 | performCornerToggle が inputTracker.isDragging() を見て false を返す。ドラッグが開いている編集操作と beginEdit／commitEdit の対を崩さないため | 消す:ソース | `js/main.js` `performCornerToggle`（JSDoc） |  |  |
| A3-3532 | 949「変更通知は図形の数だけ・取り消しは1件」 | 変わる図形が k 個なら通知は k 回、beginEdit／commitEdit で1回だけ挟むため取り消しは1件 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc） |  |  |
| A3-3533 | 949「に複数置き換えのメソッドを足さず」 | VectorModel に複数置き換えのメソッドを足さず replaceShape を図形ごとに呼ぶため、通知は k 回で1回ずつ正しい状態になり表示は崩れない | 移す:JSDoc | `js/edit/PathCornerEditor.js` `PathCornerEditor`（replaceShape を図形ごとに呼ぶので通知が k 回になっても表示は崩れない理由を足す） |  |  |
| A3-3534 | 950「**選択は変わらない**」 | keepId: true で id のまま置き換わり select: false は選択集合を作り直さないため、重なり順・スタイル・頂点の位置も変わらない | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc：置き換えは keepId: true・select: false なので選択・重なり順・スタイル・頂点の位置は変わらない） |  |  |
| A3-3535 | 950「頂点の数が変わらずハンドル名」 | 頂点の数が変わらずハンドル名が有効なままなので、切り替えても頂点の選択が保たれる | 移す:JSDoc | `js/edit/PathCornerEditor.js` `toggle`（頂点の数が変わらないのでハンドル名が有効なまま頂点の選択が保たれることを足す） |  |  |
| A3-3536 | 950「取り消し／やり直しの後は頂点の選択が外れ」 | 取り消し／やり直しの後は頂点の選択が外れ（図形の選択だけが戻る）、チェックボックスは押せない見た目に戻る | 移す:JSDoc | `js/core/VectorModel.js` `replaceAllShapes`（JSDoc(5)に頂点の選択をクリアするとある。取り消し／やり直しの後は図形の選択だけが戻り、角のチェックボックスが押せない見た目に戻ることを足す） | PROJECT_ARCHITECTURE.md:963「取り消し／やり直しの後は頂点の選択が外れる」 |  |
| A3-3537 | 951「の後に`blur`する理由**」 | change の後に blur する理由（FocusKeyYieldRules が checkbox にフォーカスがある間 Space を譲りショートカットを止めるため）と、受理されなかったときに最後に表示した内容を当て直すこと | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（クラスJSDoc「■ `change`のあとの処理」） | 33_FocusKeyYieldRules.md:3 |  |
| A3-3538 | 951「ts`のコードは変えない）」 | FocusKeyYieldRules・KeyboardShortcuts のコードは変えない | 消す:経緯 |  |  |  |
| A3-3539 | 951「`Tab`でフォーカスして`Space`」 | Tab でフォーカスして Space で切り替えた場合も切り替え後に外れ、外れた後の Tab は左右のパネルを隠す/出すだけでチェックボックスへは戻らない（許容） | 移す:JSDoc | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（Tab で入って Space で切り替えた場合のふるまいを足す） |  |  |
| A3-3540 | 952「作業データの往復・取り消し／やり直し」 | 作業データの往復・取り消し／やり直し・コピー＆ペースト・複製・キャンバスの切り替えで corners が保たれる | 移す:JSDoc | `js/shapes/Path.js` `Path`（corners がこれらの操作で保たれることを足す） |  |  |
| A3-3541 | 952「書き出しの`bezierPath`の」 | 書き出しの bezierPath の cubic の制御点は toDrawElement が #segmentControls の結果を入れるため角の点が反映される | 移す:JSDoc | `js/shapes/Path.js` `toDrawElement`（cubic の制御点に角の点が反映されることを足す） |  |  |
| A3-3542 | 953「角の点のキャンバス上の見分け表示・方向線」 | 角の点のキャンバス上の見分け表示・方向線はやらない | 保留 | 「〜しない」の記述だが、担うはずのファイル・関数が決められない（1章「存在しないもの」375行の同種の列挙との扱いをそろえる） | PROJECT_ARCHITECTURE.md:375「角の切り替えのキー」 |  |
| A3-3543 | 953「角の切り替えのキー、」 | 角の切り替えのキーはやらない | 消す:ソース | `js/main.js` `// 7.12.` のコメント（キーボードショートカットは割り当てない） | PROJECT_ARCHITECTURE.md:375「角の切り替えのキー」・PROJECT_ARCHITECTURE.md:955「角の切り替えのキー」 |  |
| A3-3544 | 953「直線と曲線のつなぎ目をなめらかに」 | 直線と曲線のつなぎ目をなめらかにすることはやらない | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（LINE_CORNER：実際に角が立っていて操作できない） | PROJECT_ARCHITECTURE.md:947「(2) 直線の区間と曲線の区間のつなぎ目は常に角」 |  |
| A3-3545 | 954「**確認の状況**：`OptionBar」 | OptionBarCornerGroup（DOM）・main.js の `// 7.12.`・index.html の見た目と1280px幅での収まり・「−」の見た目・blur のふるまいは node --test で確かめられず、テストプレイで確かめる範囲 | 保留 | テストの有無・範囲の記述。テストのファイルの先頭に移すか消すかを設計側が決める（自動テストで確かめられない範囲の記述でソースに置き場が無い） | PROJECT_ARCHITECTURE.md:969「確認の状況」 |  |
| A3-3546 | 954「（見積もり約1261px）」 | 1280px幅での収まりの見積もり約1261px | 消す:経緯 |  |  |  |
| A3-3547 | 954「規則・手順・形の決め方の式」 | 規則・手順・形の決め方の式・Path・結合・保存・書き出しは自動テストで確かめている（16_test.md） | 保留 | 自動テストの範囲を述べる記述。該当するテストのファイル（`test/shapes/PathCornerRules.test.js` ほか）の先頭の責務に当たるか、消すかを設計側が決める | 16_test.md:151 |  |
| A3-3548 | 955「区間の切り替えとの関係（24.）」 | 「曲線に」で切り替えた区間の両端の点のうち、切り替えの後に角を操作できる点（CORNER・SMOOTH）になった点は角の点になり、足した点はなめらかな点 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc） | PROJECT_ARCHITECTURE.md:961「**「曲線に」の結果**」 |  |
| A3-3549 | 955「区間の切り替えの直後もチェックボックスが追従する」 | 区間の切り替えの直後もチェックボックスが追従する（syncOptionBarCornerGroup が同じ model.onChange の経路で表示を当て直す） | 消す:ソース | `js/main.js` `syncOptionBarCornerGroup`（JSDoc：render と renderSegmentSwitch を model.onChange で当てる） | PROJECT_ARCHITECTURE.md:957 |  |
| A3-3550 | 955「は区間の切り替えも受け持つ」 | PathCornerEditor・OptionBarCornerGroup は区間の切り替えも受け持つ | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（先頭の責務定義）・`js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（先頭の責務定義） |  |  |
| A3-3551 | 955「1章「存在しないもの」の「角の切り替えのキー」」 | 1章「存在しないもの」の「角の切り替えのキー」は区間の切り替えにも及ぶ | 消す:ソース | `js/main.js` `// 7.12.` のコメント（区間の切り替えも同じまとまりに載せ、キーは割り当てない） | PROJECT_ARCHITECTURE.md:375「角の切り替えのキー」・PROJECT_ARCHITECTURE.md:953「角の切り替えのキー」 |  |
| A3-3552 | 956「24. **区間の直線⇔曲線の切り替え」 | 見出し：区間の切り替えの流れに出てくる部品の連なり（OptionBarCornerGroup ⇄ main.js → PathCornerEditor → PathSegmentKindRules・VertexTargetRules・VectorModel・HistoryManager、InputTracker・VectorModel の購読） | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（コード：importの並びと依存の制約） | PROJECT_ARCHITECTURE.md:940「23. **点の滑らかさ（角）」 |  |
| A3-3553 | 956「（Phase 09-02b）」 | 区間の切り替えを足したPhaseの記述 | 消す:経緯 |  |  |  |
| A3-3554 | 956「引いた後に、パスの区間・単独の直線」 | 引いた後に、パスの区間・単独の直線・今の曲線を直線と曲線の間で切り替える。頂点の選択（A）で区間の両端の点を選び、「角」のまとまりの「直線に」「曲線に」のボタンで行う | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（クラスJSDoc：ids `#option-segment-to-line`・`#option-segment-to-curve`）・`js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch` |  |  |
| A3-3555 | 956「用語：**切り替える区間**」 | 切り替える区間＝両端の点がどちらも頂点の選択で選ばれている区間（閉じたパスの終点→始点・単独の直線・今の曲線の始点と終点を含み、開いたパスの始点と終点は区間にならない） | 消す:ソース | `js/shapes/PathVertexRules.js` `selectedSegmentIndexesOf`（JSDoc） | PROJECT_ARCHITECTURE.md:959「**切り替える区間の判定**」 |  |
| A3-3556 | 956「**足した点**＝「曲線に」」 | 足した点＝「曲線に」でまっすぐな区間の中点に足す点 | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc） | PROJECT_ARCHITECTURE.md:961「**「曲線に」の結果**」 |  |
| A3-3557 | 957「**流れ（表示）**：`model」 | 表示の流れ：model.onChange → syncOptionBarCornerGroup() → PathCornerEditor.getSegmentSwitchAvailability()（resolveSegmentSwitchAvailability）→ OptionBarCornerGroup.renderSegmentSwitch(availability)。押せる・押せないの状態は持たず、そのつど図形と点の選択から求める | 消す:ソース | `js/main.js` `syncOptionBarCornerGroup`（JSDoc）・`js/edit/PathCornerEditor.js` `getSegmentSwitchAvailability`（JSDoc：純粋な照会） | PROJECT_ARCHITECTURE.md:943「**流れ（表示）**」 |  |
| A3-3558 | 958「**流れ（入力）**：ボタンの`cl」 | 入力の流れ：ボタンの click → OptionBarCornerGroup が onSegmentToLine()／onSegmentToCurve() → main.js の performSegmentKindSwitch(applySwitch)（ドラッグ中は不受理で false、それ以外は switchSegmentsToLine／switchSegmentsToCurve の戻り値を返すだけ） | 消す:ソース | `js/main.js` `performSegmentKindSwitch`（JSDoc） |  |  |
| A3-3559 | 958「①対象を集める（23.と同じ`col」 | 対象を集める：23.と同じ collectVertexTargets（core/VertexTargetRules） | 消す:ソース | `js/core/VertexTargetRules.js` `collectVertexTargets`（JSDoc） | PROJECT_ARCHITECTURE.md:944「①対象を集める（」 |  |
| A3-3560 | 958「Phase 12-02で`#collect」 | Phase 12-02 で #collectTargets の写しをここへ括った | 消す:経緯 |  |  |  |
| A3-3561 | 958「が空なら`false`（記録先」 | planSegmentKindSwitch が空なら false（記録先・モデルに触れない）、置き換える前に元の点の番号から新しい点の番号への対応（vertexIndexMap）で選んでいた点の付け替え先を求め、beginEdit → 図形ごとの replaceShape → setSelectedVertices → commitEdit（鍵なし） | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc「区間の切り替えの手順（`#switchSegments`）」） |  |  |
| A3-3562 | 958「ハンドル名の形式・図形種別を`edit/`」 | ハンドル名の形式・図形種別を edit/・main.js に書かない | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc 依存の制約：図形種別の分岐・ハンドル名の形式を持たない） |  |  |
| A3-3563 | 959「**モジュールの分担**：規則＝」 | 規則は shapes/PathSegmentKindRules（SegmentKindSwitch・resolveSegmentSwitchAvailability＝押せるかの唯一の入口・planSegmentKindSwitch＝押したときの結果の唯一の入口） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（JSDoc「結果の唯一の入口」。`resolveSegmentSwitchAvailability`・`SegmentKindSwitch` も同様） | 12_shapes.md:39 |  |
| A3-3564 | 959「第3の種類の規則。`PathCor」 | PathSegmentKindRules を「第3の種類の規則」と分類する記述 | 保留 | shapes/ の規則の種類分けの定義がソースに無く、1章 shapes/ の責務（379行）に当たるか判断できない | PROJECT_ARCHITECTURE.md:379「第3の種類」・PROJECT_ARCHITECTURE.md:945「第3の種類の規則」 |  |
| A3-3565 | 959「SwitchTarget`は同じ形」 | PathCornerRules の CornerTarget と SegmentSwitchTarget は同じ形で、どちらも collectVertexTargets の結果を受ける。この関係は互いの JSDoc に書かれている | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `SegmentSwitchTarget`（typedef JSDoc） |  |  |
| A3-3566 | 959「形の決め方の式は`ShapeGeo」 | 形の決め方の式は ShapeGeometry、角の状態の判定は resolveCornerState、corners の読み方は readCornerFlags、「直線は直線の区間1つ」は PathJoinRules.segmentKindsOf に任せ、写さない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc：判定は resolveCornerState に任せる。readCornerFlags・segmentKindsOf・segmentSpecsOf は import（コード）） | 12_shapes.md:41 |  |
| A3-3567 | 959「**切り替える区間の判定**（今の曲線の」 | 切り替える区間の判定（今の曲線の 0 と 2・区間を持つ線の i と (i + 1) % n が選ばれている区間）は PathVertexRules.selectedSegmentIndexesOf の呼び出し | 消す:ソース | `js/shapes/PathVertexRules.js` `selectedSegmentIndexesOf`（JSDoc「選んでいる区間の判定の唯一の箇所」） | PROJECT_ARCHITECTURE.md:956「用語：**切り替える区間**」 |  |
| A3-3568 | 959「呼び出しにした（Phase 12-02」 | 呼び出しにした（Phase 12-02）という変更の記述 | 消す:経緯 |  |  |  |
| A3-3569 | 959「結果は変わらない。矩形」 | （変更の前後で）結果は変わらない | 消す:経緯 |  |  |  |
| A3-3570 | 959「矩形・円・弧を対象外にする」 | 矩形・円・弧を対象外にする dataOf はここに残る | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `collectSwitchEntries`（JSDoc：区間の切り替えの対象（パス・直線・今の曲線）の絞り込みはここで行う） |  |  |
| A3-3571 | 959「手順＝`edit/PathCorner」 | 手順は edit/PathCornerEditor | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（先頭の責務定義） | 14_edit.md:93 |  |
| A3-3572 | 959「DOM＝`palette/OptionBar」 | DOM は palette/OptionBarCornerGroup（コールバック3つ。要素が1つでも欠ければ console.warn して配線しない） | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（constructor JSDoc） | 13_palette.md:62 |  |
| A3-3573 | 959「は規則側との二重定義」 | typedef SegmentSwitchAvailability は規則側（PathSegmentKindRules）との二重定義 | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `SegmentSwitchAvailability`（typedef JSDoc：二重定義） | 13_palette.md:66 |  |
| A3-3574 | 959「配線＝`main.js`の`// 7」 | 配線は main.js の `// 7.12.` | 消す:ソース | `js/main.js` `// 7.12.` のコメント（区間の直線⇔曲線の切り替えも同じまとまりに載せる） |  |  |
| A3-3575 | 960「**変わる区間と押せるか**」 | 「曲線に」は直線の区間、「直線に」は直線の区間でない区間（曲線の区間・曲がり方を持つ区間）が変わる区間。今の曲線は「直線に」だけで「曲線に」は何もしない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes`（JSDoc「変わる区間の決め方の唯一の箇所」） |  |  |
| A3-3576 | 960「＝Phase 09-03aの発注者の決定」 | 今の曲線の「曲線に」は何もしないのは Phase 09-03a の発注者の決定 | 消す:経緯 |  |  |  |
| A3-3577 | 960「今の曲線をパスにするには結合する」 | 今の曲線をパスにするには結合する | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `planSegmentKindSwitch`（今の曲線の「曲線に」は何もしないので、パスにするには結合することを足す） |  |  |
| A3-3578 | 960「曲がり方を持つ区間は「曲線に」では変わらず」 | 曲がり方を持つ区間は「曲線に」では変わらず、隣の直線の区間を「曲線に」しても曲がり方を持つ区間の形・引っ張る点は変わらない（区間の指定を引っ張る点ごと運ぶ） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc：曲がり方を持つ区間は引っ張る点ごと残る。区間の指定は segmentSpecsOf で読む） |  |  |
| A3-3579 | 960「変わる区間が1つ以上ある図形が1つでもあれば」 | 変わる区間が1つ以上ある図形が1つでもあればボタンが押せる。既に目的の種類の区間・単独の直線の「直線に」・開いた線の始点と終点だけ・矩形・円は変わらず履歴も増えない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `resolveSegmentSwitchAvailability`（JSDoc）・`planSegmentKindSwitch`（JSDoc：何も変えない場合は空配列） |  |  |
| A3-3580 | 961「**「曲線に」の結果**：足した」 | 足した点は区間の中点で始点の直後に入る（閉じたパスの終点→始点の区間に足した点は末尾。始点は番号0のまま）。足した点はなめらかな点。両端の点のうち切り替えの後に角を操作できる点になった点は角の点にする（判定は resolveCornerState） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc） |  |  |
| A3-3581 | 961「**角を操作できる点にならない両端の点」 | 角を操作できる点にならない両端の点（片側がまだ直線の区間の点・開いたパスの端の点・単独の直線の端の点）の角の情報は元の値のまま | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc：それ以外は元の値のまま） |  |  |
| A3-3582 | 961「（理由：形に効かない値であること」 | 元の値のままにする理由：形に効かない値であること、端の点を true にすると角の点が1つも無いのに corners のキーが出るパスができ「角の点＝両側とも曲線の区間の点」の約束とずれること、後でもう一方の区間を「曲線に」すればそのときに角の点になること | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（角の情報を元の値のままにする理由を足す） |  |  |
| A3-3583 | 961「単独の直線は点を3つ持つ開いたパスになる」 | 単独の直線は点を3つ持つ開いたパスになる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc：単独の直線は点3つの開いたパスになる） |  |  |
| A3-3584 | 961「**形が変わらない理由**」 | 形が変わらない理由：中点に足した点でできる2つの曲線の区間の制御点が区間の1/3・2/3の位置に乗る。A は角の点または直線との境目・端のため Q0 = 2A − M、足した点 M はなめらかな点で Q3 = B（式の性質） | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（制御点が 1/3・2/3 に乗る式 Q0 = 2A − M・Q3 = B を足す） |  |  |
| A3-3585 | 961「隣の区間も変わらない（」 | 隣の区間も変わらない（A の反対側が曲線の区間でも、A が角の点のため Q3 は元と同じ） | 移す:JSDoc | `js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（隣の区間の形が変わらない理由を足す。JSDocには「隣の曲線の区間の形を変えないため」までしか無い） |  |  |
| A3-3586 | 962「**「直線に」の結果**：パス」 | 「直線に」でパスは区間の種類だけが変わる（曲がり方を持つ区間は直線の区間になり引っ張る点は捨てる。点は増減せず corners も元のまま） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildStraightenedPath`（JSDoc） |  |  |
| A3-3587 | 962「今の曲線は始点と終点を結ぶ直線」 | 今の曲線は始点と終点を結ぶ直線（Line）になり、制御点は捨てる | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildLineFromCurve`（JSDoc） |  |  |
| A3-3588 | 962「（対応先の無い点。選択から外れる）」 | 今の曲線の制御点は対応先の無い点で、選択から外れる | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc：今の曲線を直線にしたときの制御点の選択は外れる） |  |  |
| A3-3589 | 963「**選択の付け替えと通知の回数・順**」 | 切り替えの前後で選んでいた点は選ばれたまま（足した点は選ばれない）。replaceShape を k 回・setSelectedVertices を0か1回呼ぶため通知は k 回＋0か1回で、途中の通知の時点では頂点の選択のハンドル名が新しい図形に合わないことがあるが同期の処理は例外・誤表示を起こさない。取り消し1件 | 消す:ソース | `js/edit/PathCornerEditor.js` `PathCornerEditor`（クラスJSDoc「区間の切り替えの手順」） |  |  |
| A3-3590 | 963「画面での見え方はテストプレイで」 | 途中の通知での画面の見え方はテストプレイで確かめる範囲 | 保留 | テストプレイで確かめる範囲を述べる記述。テストのファイルの先頭に移すか消すかを設計側が決める | PROJECT_ARCHITECTURE.md:969「確認の状況」 |  |
| A3-3591 | 963「取り消し／やり直しの後は頂点の選択が」 | 取り消し／やり直しの後は頂点の選択が外れる（23.と同じ既存のふるまい） | 消す:重なる | A3-3536 | PROJECT_ARCHITECTURE.md:950「取り消し／やり直しの後は頂点の選択が外れ」 |  |
| A3-3592 | 964「**ドラッグ中は受理しない**」 | performSegmentKindSwitch が inputTracker.isDragging() を見て false を返す | 消す:ソース | `js/main.js` `performSegmentKindSwitch`（JSDoc） | PROJECT_ARCHITECTURE.md:948「**ドラッグ中は受理しない**」 |  |
| A3-3593 | 965「**ボタンを`blur`しない理由**」 | ボタンに aria-pressed を付けないため FocusKeyYieldRules は Space を譲らず（パンできる）、Ctrl なしのショートカットも止めない。整列のボタンと同じ扱いで blur しない | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（クラスJSDoc「■ 区間の切り替えのボタン」） | 33_FocusKeyYieldRules.md:3 |  |
| A3-3594 | 965「Phase 11-03でなくした）」 | 重なり順のボタンは Phase 11-03 でなくした | 消す:経緯 |  |  |  |
| A3-3595 | 965「`Enter`を押すと押せるときだけ」 | Enter を押すと押せるときだけもう一度切り替わるのは既存のボタンと同じふるまいで不具合ではない（23. のチェックボックスは Space を譲るため blur が要る点が違う） | 移す:JSDoc | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（Enter でもう一度切り替わるのは不具合でないことを足す） |  |  |
| A3-3596 | 966「**保存・書き出し・結合**：切り替えた」 | 切り替えた図形は segments と corners で表し、図形データのキーは増えない | 消す:ソース | `js/shapes/Path.js` `Path`（クラスJSDoc：segments と corners で図形データを表す） |  |  |
| A3-3597 | 966「作業データの版は当時の2、書き出しの版は」 | 作業データの版は当時の2、書き出しの版は当時の3のまま | 消す:経緯 |  |  |  |
| A3-3598 | 966「今はどちらも4）」 | 作業データの版・書き出しの版は今はどちらも4 | 消す:ソース | `js/io/DocumentSerializer.js` `CURRENT_DOCUMENT_VERSION`・`js/io/SpriteSerializer.js` `SPRITE_FORMAT_VERSION`（コード：どちらも5） |  | 相違 |
| A3-3599 | 966「切り替えた図形（単独の直線から変わったパス」 | 切り替えた図形（単独の直線から変わったパス・今の曲線から変わった直線を含む）も結合（11.）・描き足し（12.）の対象 | 消す:ソース | `js/shapes/PathJoinRules.js` `isJoinableLine`（JSDoc：直線・開いたパス・今の曲線・弧が結合の対象） |  |  |
| A3-3600 | 967「**発注者の決定**：操作は頂点の選択」 | 操作は頂点の選択で選んだ点＋「角」のまとまりの2つのボタン、ボタンは「角」のまとまりの中、「曲線に」で両端の点が角の点になる | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `OptionBarCornerGroup`（クラスJSDoc）・`js/shapes/PathSegmentKindRules.js` `buildCurvedPath`（JSDoc） | PROJECT_ARCHITECTURE.md:961「**「曲線に」の結果**」 |  |
| A3-3601 | 967「現場設計の決定**：区間の切り替えのキーは」 | 区間の切り替えのキーは割り当てない | 消す:ソース | `js/main.js` `// 7.12.` のコメント（キーボードショートカットは割り当てない） | PROJECT_ARCHITECTURE.md:955「角の切り替えのキー」 |  |
| A3-3602 | 967「ボタンの記号（╱・∿）は仮」 | ボタンの記号（╱・∿）は仮 | 保留 | 「仮」は将来の変更を匂わせる暫定の注記で、経緯か今の決まりか判断できない（記号そのものは index.html のコード） |  |  |
| A3-3603 | 967「押せないときは`disabled`」 | 押せないときは disabled にする | 消す:ソース | `js/palette/OptionBarCornerGroup.js` `renderSegmentSwitch`（コード：`disabled` を当てる） |  |  |
| A3-3604 | 967「**守る約束**：切り替えを使わない限り」 | 切り替えを使わない限り作業データ・描画・当たり判定・書き出しの結果は変わらない（この作業で守る約束） | 消す:経緯 |  |  |  |
| A3-3605 | 967「直線の区間と曲線の区間のつなぎ目は常に角」 | 直線の区間と曲線の区間のつなぎ目は常に角 | 消す:ソース | `js/shapes/PathCornerRules.js` `CornerState`（LINE_CORNER） | PROJECT_ARCHITECTURE.md:947「(2) 直線の区間と曲線の区間のつなぎ目は常に角」 |  |
| A3-3606 | 967「共通メソッド契約（当時18メソッド。」 | 共通メソッド契約（当時18メソッド。Phase 10-01で第19メソッド createTransformed が加わった。Interrupt 261123_1213 で drawHandles を消して18メソッド）を増やさない | 消す:経緯 |  |  |  |
| A3-3607 | 968「区間のハイライト表示、」 | 区間のハイライト表示はやらない | 保留 | 「〜しない」の記述だが、担うはずのファイル・関数が決められない |  |  |
| A3-3608 | 968「区間の切り替えのキー、」 | 区間の切り替えのキーはやらない | 消す:ソース | `js/main.js` `// 7.12.` のコメント（キーボードショートカットは割り当てない） | PROJECT_ARCHITECTURE.md:955「角の切り替えのキー」 |  |
| A3-3609 | 968「「曲線に」「直線に」で点の数を変えること」 | 「曲線に」「直線に」で点の数を変えることはやらない | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `buildStraightenedPath`（JSDoc：点は足さない・消さない） | PROJECT_ARCHITECTURE.md:962「**「直線に」の結果**」 | 相違 |
| A3-3610 | 968「Phase 12-01で別の操作として入った」 | 点の追加・削除は Phase 12-01 で別の操作として入った（29.） | 消す:経緯 |  |  |  |
| A3-3611 | 968「今の曲線の「曲線に」」 | 今の曲線の「曲線に」はやらない（何もしない） | 消す:ソース | `js/shapes/PathSegmentKindRules.js` `changedSegmentIndexes`（JSDoc：今の曲線の「曲線に」は空） | PROJECT_ARCHITECTURE.md:960「**変わる区間と押せるか**」 |  |
| A3-3612 | 968「Phase 09-03aの発注者の決定で」 | 今の曲線の「曲線に」を何もしないのは Phase 09-03a の発注者の決定で今までどおり | 消す:経緯 |  |  |  |
| A3-3613 | 969「**確認の状況**：規則・手順・保存」 | 規則・手順・保存・書き出しは自動テストで確かめている（16_test.md） | 保留 | 自動テストの範囲を述べる記述。該当するテストのファイル（`test/shapes/PathSegmentKindRules.test.js` ほか）の先頭の責務に当たるか、消すかを設計側が決める | 16_test.md:160 |  |
| A3-3614 | 969「ボタン・`main.js`の`// 7」 | OptionBarCornerGroup のボタン・main.js の `// 7.12.` の追加分・index.html の見た目と1280px幅での収まり・ボタンの後のキーは node --test で確かめられず、テストプレイで確かめる範囲 | 保留 | テストの有無・範囲の記述。テストのファイルの先頭に移すか消すかを設計側が決める（自動テストで確かめられない範囲の記述でソースに置き場が無い） | PROJECT_ARCHITECTURE.md:954「**確認の状況**」 |  |
| A3-3615 | 969「（見積もり約1261px）」 | 1280px幅での収まりの見積もり約1261px | 消す:経緯 |  |  |  |
| A3-3616 | 971「25. **外枠のハンドルでの拡大縮小」 | 見出し：外枠のハンドルでの拡大縮小に出てくる部品の連なり（ScaleHandleRules ⇄ InputTracker・CursorShapeRules・PressActionRules・KeyboardShortcuts・DragTracker・CanvasManager・VectorModel・main.js → ShapeExtentReader → SpriteSerializer、各図形の createTransformed） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（コード：importの並びとクラスJSDoc） | 42_ScaleHandleRules.md:8 |  |
| A3-3617 | 971「（Phase 10-01）」 | 外枠のハンドルでの拡大縮小を足したPhaseの記述 | 消す:経緯 |  |  |  |
| A3-3618 | 971「選択（`V`）で図形を1つ以上選んでいる」 | 選択（V）で図形を1つ以上選んでいるとき、選んだ図形全体の線を含めない外枠（画面の縦横に沿った矩形）と、角のハンドル4つ・辺のハンドル4つ（外枠のハンドル）を出す | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（JSDoc）・`js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（JSDoc：線を含まない外枠） | PROJECT_ARCHITECTURE.md:975「**外枠の求め方**」 |  |
| A3-3619 | 971「ハンドルを引いて選択全体を拡大縮小する」 | ハンドルを引いて選択全体を拡大縮小する。角は縦横、辺はその向きだけ。Shift で比率を保ち、Alt で外枠の中心を動かさない。反対側を越えると裏返る。スナップがONなら引いている辺・角が刻みの目に乗る（Ctrl の間は丸めない） | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc） | PROJECT_ARCHITECTURE.md:976「**倍率の計算**」 |  |
| A3-3620 | 971「離すと確定して取り消し1件、」 | 離すと確定して取り消し1件、Esc で引き始めの形に戻る | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc：離すと確定して取り消し1件、Esc の中断では控えのインスタンスへ戻して記録しない） | PROJECT_ARCHITECTURE.md:977「**`Esc`・確定・中断**」 |  |
| A3-3621 | 971「対象は直線・パス（曲線の区間」 | 対象は直線・パス・矩形・円・弧・今の曲線のすべてで、円・弧は縦横別の倍率で楕円（楕円の弧）になる。結果は図形の座標そのものに入り、図形の種別・id・重なり順・線の太さ・色は変わらない | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`（JSDoc：種別・id・線の太さ・色はそのまま。`Path`・`Line`・`Curve`・`Rect` の createTransformed も同様） | 12_shapes.md:81 |  |
| A3-3622 | 972「**流れ（表示）**：`render」 | 表示の流れ：renderCurrentState が collectScaleFrame(…) の結果（resolveDisplayedScaleFrame を通した値）を canvasManager.render の scaleFrame へ渡す | 消す:ソース | `js/main.js` `renderCurrentState`（JSDoc） |  |  |
| A3-3623 | 972「（Phase 10-02から`re」 | Phase 10-02 から resolveDisplayedScaleFrame を通した値になった | 消す:経緯 |  |  |  |
| A3-3624 | 972「が受け取った位置を描くだけ」 | CanvasManager が受け取った位置を描くだけ（非公開の #drawScaleFrame。頂点のハンドルの後・作成中の図形の前。外枠は画面上1pxの青い線、ハンドルは選ばれていない頂点のハンドルと同じ見た目） | 消す:ソース | `js/core/CanvasManager.js` `#drawScaleFrame`（JSDoc・定数 `SCALE_FRAME_LINE_WIDTH`・`SCALE_FRAME_STROKE_COLOR`（コード）） |  |  |
| A3-3625 | 972「再描画は既存の`model.on」 | 再描画は既存の model.onChange・viewTransform.onChange の経路のみで、専用の再描画・同期の経路は無い | 消す:重なる | A3-002 | PROJECT_ARCHITECTURE.md:543「機能専用の再描画・同期処理を足さない」 |  |
| A3-3626 | 972「専用の再描画・同期の経路は足していない」 | 専用の再描画・同期の経路は足していない | 消す:経緯 |  |  |  |
| A3-3627 | 972「外枠とハンドルの位置は毎回図形から求め」 | 外枠とハンドルの位置は毎回図形から求め、状態として持たない | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（先頭の責務定義：状態を持たない関数。外枠の値は getSelectedGeometryBounds から毎回求める） |  |  |
| A3-3628 | 972「アウトライン表示（`Z`）・黒の背景」 | アウトライン表示（Z）・黒の背景（X）でも外枠とハンドルを描く | 消す:ソース | `js/core/CanvasManager.js` `render`（コード：scaleFrame の描画は outline・darkBackground に左右されない） |  |  |
| A3-3629 | 973「**流れ（入力）**：ホバー＝」 | 入力の流れ：ホバー（#findScaleHandle → カーソル形状 CursorShapeRules (3b)）・押下（resolvePressAction の scaleSelection → #beginScaleSelection → #scaleDrag を控えて SCALING_SELECTION）・追従（#applyScaleUpdate：computeBoundsScale → toScaleTransform → createTransformed → replaceShapesKeepingIds で1回で差し替え）・離す（commitEdit で1件）・クリック（外枠のハンドルの上なら何もしない） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc・`#beginScaleSelection`・`#applyScaleUpdate` の JSDoc。ほかに `js/core/CursorShapeRules.js` `resolveCursorShape`・`js/core/PressActionRules.js` `resolvePressAction`） | 06_InputTracker.md:29 |  |
| A3-3630 | 974「**モジュールの分担**：規則＝`core/Scale」 | 規則は core/ScaleHandleRules（外枠とハンドルの出し方・位置・当たり・カーソルの向きの表・倍率と動かない点・スナップの当て方・変換の組み立て。状態なし） | 消す:ソース | `js/core/ScaleHandleRules.js` `ScaleHandleRules.js`（先頭の責務定義） | 42_ScaleHandleRules.md:1 |  |
| A3-3631 | 974「入力の状態＝`InputState.SC」 | 入力の状態は InputState.SCALING_SELECTION（core/InputModes） | 消す:ソース | `js/core/InputModes.js` `InputState`（JSDoc：SCALING_SELECTION） | PROJECT_ARCHITECTURE.md:973「**流れ（入力）**」 |  |
| A3-3632 | 974「に載せない理由は、端点への吸い付き」 | 頂点のハンドルの DRAGGING_HANDLE に載せない理由は、端点への吸い付き・'move' のカーソル・頂点の押下時の位置の記憶と混ざるため | 消す:重なる | 06-253 | 06_InputTracker.md:30 |  |
| A3-3633 | 974「配線＝`InputTracker`（」 | 配線は InputTracker（#scaleDrag・公開の isScalingSelection()・第7引数 inputAssist の5項目目 getSelectionFrameBounds）・PressActionRules（順0と第3引数）・CursorShapeRules（(3b) と入力 scaleHandle）・DragTracker（cancel の省ける引数 suppressClick）・KeyboardShortcuts（拡大縮小のドラッグ中の Esc の例外）・CanvasManager（scaleFrame の描画）・VectorModel（replaceShapesKeepingIds）・main.js（scaleFrame・getSelectionFrameBounds・isCancelableDrag の注入と shapeExtentReader の生成位置）。判定・計算を持たない | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc：判定・計算を持たず規則の関数を呼ぶだけ。inputAssist の項目の並びはコード）・`js/main.js` `isCancelableDrag` の注入（コード） | 06_InputTracker.md:29 |  |
| A3-3634 | 974「（Phase 11-03で」 | isCancelableDrag の注入に Phase 11-03 で \|\| itemListWiring.isRowDragging() が並んだ | 消す:経緯 |  |  |  |
| A3-3635 | 974「外枠の値＝`edit/ShapeExt」 | 外枠の値は edit/ShapeExtentReader.getSelectedGeometryBounds() → io/SpriteSerializer.computeShapesGeometryBounds | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（JSDoc：SpriteSerializer.computeShapesGeometryBounds と同じ） | 14_edit.md:5 |  |
| A3-3636 | 974「図形側＝共通メソッド`create」 | 図形側は共通メソッド createTransformed（第18メソッド）と shapes/ShapeGeometry.applyAffineTransformToPoint | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`（JSDoc：共通メソッド契約の第18メソッド。applyAffineTransformToPoint で点を写す）・`js/shapes/ShapeGeometry.js` `applyAffineTransformToPoint`（JSDoc） | 12_shapes.md:81 |  |
| A3-3637 | 975「**外枠の求め方**：選択中の変え」 | 外枠の求め方：選択中の変えられる図形全体の線を含まない外枠（描画要素ごとの形の範囲の和。曲線・弧は極値・端点まで含み、線なし・塗りなしの図形も含む） | 消す:ソース | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（JSDoc）・`js/io/SpriteSerializer.js` `computeShapesGeometryBounds`（JSDoc） |  |  |
| A3-3638 | 975「「線の太さの半分を広げるか」の引数」 | SpriteSerializer の外枠の計算（#computeBounds）に「線の太さの半分を広げるか」の引数を持たせて共有する | 消す:ソース | `js/io/SpriteSerializer.js` `#computeBounds`（JSDoc：includeStroke が偽なら線の太さの半分を広げない） |  |  |
| A3-3639 | 975「引数を足して共有し、」 | #computeBounds に引数を足して共有した | 消す:経緯 |  |  |  |
| A3-3640 | 975「書き出しの`bounds`・ステータスバーの」 | 書き出しの bounds・ステータスバーの W:・H:・整列・分布はいずれも線を含む外枠の値 | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `ShapeExtentReader`（ステータスバーの W:・H:・整列・分布が線を含む外枠を使うことを足す。書き出しの bounds は JSDoc にある） |  |  |
| A3-3641 | 975「の値は変えていない（位置の欄は」 | （書き出しの bounds ほかの）値は変えていない。位置の欄は Phase 10-03 で線を含まない外枠の上の基準点にそろえた（27.） | 消す:経緯 |  |  |  |
| A3-3642 | 975「`W:`・`H:`と外枠のハンドルの位置は」 | W:・H: と外枠のハンドルの位置は線の太さの半分だけずれる | 移す:JSDoc | `js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（線を含まない外枠なので W:・H: と線の太さの半分だけずれることを足す） |  |  |
| A3-3643 | 975「ハンドルは角4つを常に出し」 | ハンドルは角4つを常に出し、辺のハンドルは外枠のその辺が画面上24px以上のときだけ出す。幅だけ0の外枠は上下の2つ、高さだけ0は左右の2つ、幅も高さも0なら外枠もハンドルも出さない | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（JSDoc）・`SCALE_EDGE_HANDLE_MIN_SCREEN_PX`（コード：24） |  |  |
| A3-3644 | 975「当たりはハンドルの中心から画面上6px」 | 当たりはハンドルの中心から画面上6px以内の正方形で、角が辺より優先する | 消す:ソース | `js/core/ScaleHandleRules.js` `hitTestScaleHandle`（JSDoc）・`SCALE_HANDLE_HIT_SCREEN_PX`（コード：6） |  |  |
| A3-3645 | 976「手順の正本はJSDoc）」 | 倍率の計算の手順の正本は computeBoundsScale の JSDoc | 残す:冒頭 |  |  |  |
| A3-3646 | 976「引くハンドルの軸ごとに、動かない点」 | 引くハンドルの軸ごとの動かない点と丸めない倍率の求め方、Shift の角・辺の倍率の決め方、スナップの当て方、倍率がちょうど0になる位置では直前の倍率のまま、裏返りは負の倍率、長さ0の軸は倍率1 | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順1〜8） | 42_ScaleHandleRules.md:4 |  |
| A3-3647 | 976「が動かない点を固定した変換」 | toScaleTransform が動かない点を固定した変換 { a: scaleX, b: 0, c: 0, d: scaleY, e, f } にする | 消す:ソース | `js/core/ScaleHandleRules.js` `toScaleTransform`（JSDoc） | 42_ScaleHandleRules.md:5 |  |
| A3-3648 | 977「**`Esc`・確定・中断**：」 | 拡大縮小のドラッグ中の Esc は cancelDraftOrClearSelection の(1)が DragTracker.cancel({ suppressClick: true }) で中断し、#onLeftDragCancel が閾値超過なら控えた引き始めのインスタンスを replaceShapesKeepingIds で戻す（commitEdit は前後が同じで記録されない） | 消す:ソース | `js/core/InputTracker.js` `#onLeftDragCancel`（JSDoc） | 06_InputTracker.md:34 |  |
| A3-3649 | 977「は中断の後に左ボタンを離したとき」 | suppressClick は中断の後に左ボタンを離したときの click を1回抑止し、離した位置で選択が変わらないようにする（抑止が残った場合は次の押下の clearSuppressedClick() で消える） | 消す:ソース | `js/core/DragTracker.js` `cancel`（JSDoc） | 09_DragTracker.md:3 |  |
| A3-3650 | 977「の受理は3.のキーボード操作の例外」 | Esc の受理は3章3.のキーボード操作の例外のとおり | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc） | 07_KeyboardShortcuts.md:16・PROJECT_ARCHITECTURE.md:979「**発注者の決定**：`Esc`の」 |  |
| A3-3651 | 977「blur・モード切替・`abort」 | blur・モード切替・abortOngoingOperation() の中断も引き始めの形へ戻る（拡大縮小・回転のドラッグだけ。ほかの左ドラッグは反映済みの変化が残って1件記録される） | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc：中断では控えのインスタンスへ戻して記録しない。ほかの左ドラッグは反映済みの変化が残り1件として確定する） | 06_InputTracker.md:34 |  |
| A3-3652 | 978「**図形ごとの扱い**：」 | Line・Curve・Rect・Path は点（Path は 'bezier' の引っ張る点も）を写す | 消す:ソース | `js/shapes/Path.js` `createTransformed`（JSDoc：points と 'bezier' の引っ張る点を写す。`Line`・`Curve`・`Rect` の createTransformed も同様） | 12_shapes.md:81 |  |
| A3-3653 | 978「`Ellipse`は2章のとおり」 | Ellipse は5つの点を写すだけで、縦横別の倍率で楕円になり、弧は上下にも裏返って下半分の弧になる | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`（JSDoc） |  |  |
| A3-3654 | 978「結果は`VectorModel.replace」 | 結果は VectorModel.replaceShapesKeepingIds が位置と id を保ったまま差し替える（選択集合・頂点の選択・ホバー・並び・id の採番には触れない） | 消す:ソース | `js/core/VectorModel.js` `replaceShapesKeepingIds`（JSDoc） | 03_VectorModel.md:14 |  |
| A3-3655 | 979「**発注者の決定**：`Esc`の」 | ドラッグ中の Esc は KeyboardShortcuts の受理判定の手順5で止まって cancelDraftOrClearSelection まで届かないため、受理判定に拡大縮小のドラッグ中は cancel だけを通す例外がある | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc） | 07_KeyboardShortcuts.md:16 |  |
| A3-3656 | 979「例外を足す。対応表は変えない」 | 受理判定に例外を足す。対応表は変えない | 消す:経緯 |  |  |  |
| A3-3657 | 979「**拡大縮小のドラッグ中は`Shift`・」 | 拡大縮小のドラッグ中は Shift・Alt・Ctrl（Meta）を押したままでも Esc で中断して元の形に戻す | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc：Shift・Alt・Ctrl・Meta を読まない） |  |  |
| A3-3658 | 979「元の形に戻すこと**（追加の決定）」 | 上の決定が追加の決定であること | 消す:経緯 |  |  |  |
| A3-3659 | 979「**本作業のREQ・RESで決まっていた点**」 | 本作業のREQ・RESで決まっていた点（見出し） | 消す:経緯 |  |  |  |
| A3-3660 | 979「外枠は線を含まない・ハンドルは角4つ辺4つ」 | 外枠は線を含まない・ハンドルは角4つ辺4つ・小さい外枠は辺のハンドルを出さない | 消す:ソース | `js/core/ScaleHandleRules.js` `collectScaleFrame`（JSDoc） | PROJECT_ARCHITECTURE.md:975「ハンドルは角4つを常に出し」 |  |
| A3-3661 | 979「`Shift`で比率を保つ・`Alt`で外枠」 | Shift で比率を保つ・Alt で外枠の中心を固定・裏返りあり・スナップは引いている辺・角を刻みの目へ | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc） | PROJECT_ARCHITECTURE.md:976「引くハンドルの軸ごとに、動かない点」 |  |
| A3-3662 | 979「離して取り消し1件・`Esc`で引き始めの形」 | 離して取り消し1件・Esc で引き始めの形 | 消す:ソース | `js/core/InputTracker.js` `InputTracker`（クラスJSDoc） | PROJECT_ARCHITECTURE.md:977「**`Esc`・確定・中断**：」 |  |
| A3-3663 | 979「弧も上下に裏返る（Phase」 | 弧も上下に裏返る | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`（JSDoc：弧の上下の裏返しは下半分の弧になる） | PROJECT_ARCHITECTURE.md:978「`Ellipse`は2章のとおり」 |  |
| A3-3664 | 979「（Phase 10-02）」 | 弧も上下に裏返ることを決めたPhase | 消す:経緯 |  |  |  |
| A3-3665 | 979「円は縦横別に伸ばして楕円」 | 円は縦横別に伸ばして楕円 | 消す:ソース | `js/shapes/Ellipse.js` `createTransformed`（JSDoc：拡大縮小・回転・傾き・裏返しを同じ入口で表す） | PROJECT_ARCHITECTURE.md:978「`Ellipse`は2章のとおり」 |  |
| A3-3666 | 979「現場設計の決定**：`Shift`」 | Shift の角の倍率は外枠に対して変化の大きいほう（\|raw − 1\| の大きいほう）にそろえる | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順4） | PROJECT_ARCHITECTURE.md:976「引くハンドルの軸ごとに、動かない点」 |  |
| A3-3667 | 979「**計画の設計判断**：」 | 計画の設計判断（見出し） | 消す:経緯 |  |  |  |
| A3-3668 | 979「cancel`の`suppressCl」 | DragTracker.cancel の suppressClick | 消す:ソース | `js/core/DragTracker.js` `cancel`（JSDoc） | PROJECT_ARCHITECTURE.md:977「は中断の後に左ボタンを離したとき」 |  |
| A3-3669 | 979「態`SCALING_SELECTION`」 | 入力状態 SCALING_SELECTION | 消す:ソース | `js/core/InputModes.js` `InputState`（JSDoc：SCALING_SELECTION） | PROJECT_ARCHITECTURE.md:974「入力の状態＝`InputState.SC」 |  |
| A3-3670 | 979「SELECTION`の新設」 | 入力状態 SCALING_SELECTION を新設した | 消す:経緯 |  |  |  |
| A3-3671 | 979「が選択に触れないこと」 | replaceShapesKeepingIds が選択に触れないこと | 消す:ソース | `js/core/VectorModel.js` `replaceShapesKeepingIds`（JSDoc：選択集合・頂点の選択・ホバー・並び・id の採番には触れない） | PROJECT_ARCHITECTURE.md:978「結果は`VectorModel.replace」 |  |
| A3-3672 | 979「shapeExtentReader`の生成を」 | shapeExtentReader の生成位置は main.js の `// 4.` | 消す:ソース | `js/main.js` `// 4.` のコメント（shapeExtentReader は 4. で生成済み） |  |  |
| A3-3673 | 979「`// 4.`へ移すこと」 | shapeExtentReader の生成を `// 4.` へ移した | 消す:経緯 |  |  |  |
| A3-3674 | 979「例外の判定を`findCancel」 | KeyboardShortcuts の例外の判定は findCancelableDragBinding の1か所で export する | 消す:ソース | `js/core/KeyboardShortcuts.js` `findCancelableDragBinding`（JSDoc：この判定はここ1箇所のみ。export する） | 07_KeyboardShortcuts.md:19 |  |
| A3-3675 | 979「付きの`Esc`は今はテストが無い」 | #handleKeyDown を通した修飾キー付きの Esc は今はテストが無い | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（コード：Escape を Shift・Alt・Ctrl 付きで押して cancel が呼ばれることを確かめる） | PROJECT_ARCHITECTURE.md:983「付きの`Esc`は今はテストが無い」 | 相違 |
| A3-3676 | 980「ふるまいの注意**：(a) 外枠」 | (a) 外枠のハンドルの上でも下にある図形の本体のホバーの強調は出る。押せばハンドルが優先され、カーソルはハンドルの向きの形 | 消す:ソース | `js/core/InputTracker.js` `handleMouseMove`（JSDoc：ホバーは外枠のハンドルの下でも今のまま）・`js/core/PressActionRules.js` `resolvePressAction`（JSDoc：外枠のハンドルが図形の本体より優先） |  |  |
| A3-3677 | 980「(b) スポイトの待ち受け中は」 | (b) スポイトの待ち受け中は外枠とハンドルは出たままだが、押下は何も始めず、クリックはスポイトの取り込みで、カーソルは 'cell'（(3a) が (3b) より前） | 移す:JSDoc | `js/core/InputTracker.js` `InputTracker`（クラスJSDocに待ち受け中の押下・クリック・'cell' はある。待ち受け中も外枠とハンドルは出たままであることを足す） |  |  |
| A3-3678 | 980「(c) 倍率を割り算で求めるため」 | (c) 倍率を割り算で求めるため、ちょうど表せない値では引いた辺・角の位置が刻みの目から 1e-12 程度ずれることがある | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc「精度の注意」） |  |  |
| A3-3679 | 980「(d) `ShapeStyleEdi」 | (d) 色の欄のピッカーを開いたまま（確定前に）ハンドルを引くと、その色の変化は記録されず捨てられる。通常のマウス操作では起こりにくく、対処しない | 移す:JSDoc | `js/edit/ShapeStyleEditor.js` `#finishPreview`（記録した図形が入れ替わると捨てることは JSDoc にある。拡大縮小のドラッグが原因になる場合があり対処しないことを足す） |  |  |
| A3-3680 | 980「(e) 色の欄にフォーカスがある間は」 | (e) 色の欄にフォーカスがある間は、拡大縮小のドラッグ中でも Esc で中断しない。ウィンドウのフォーカスが外れれば中断として元に戻る | 消す:ソース | `js/core/KeyboardShortcuts.js` `#handleKeyDown`（JSDoc 手順5：例外が当たっても色の欄にフォーカスがある間は実行しない）・`js/core/DragTracker.js` `cancel`（blur の中断） |  |  |
| A3-3681 | 980「(f) Windowsでは`Ctrl」 | (f) Windows では Ctrl+Esc・Alt+Esc・Ctrl+Shift+Esc を OS が先に使い、ページに keydown が届かないことがある。その場合はウィンドウのフォーカスが外れ、DragTracker の blur の中断で引き始めの形に戻る | 移す:JSDoc | `js/core/DragTracker.js` `#handleWindowBlur`（blur の中断はある。Windows で OS が先に使うキーでもこの経路で戻ることを足す） |  |  |
| A3-3682 | 981「**基準点を使わない（Phase 10-03で確認）**」 | 基準点を使わない（Phase 10-03 で確認） | 消す:経緯 |  |  |  |
| A3-3683 | 981「外枠のハンドルの拡大縮小の動かない点」 | 外枠のハンドルの拡大縮小の動かない点は反対側の辺（Alt で外枠の中心）で、基準点（27.）を使わない | 消す:ソース | `js/core/ScaleHandleRules.js` `computeBoundsScale`（JSDoc 手順2：動かない点は反対側の辺・fromCenter なら外枠の中心） |  |  |
| A3-3684 | 981「は今のまま（反対側の辺」 | 外枠のハンドルの動かない点は今のまま（変えていない） | 消す:経緯 |  |  |  |
| A3-3685 | 981「幅と高さの数値入力（27.）は同じ`to」 | 幅と高さの数値入力（27.）は同じ toScaleTransform を呼ぶが、動かない点は基準点 | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform`（JSDoc：origin＝動かない点（基準点の位置）） |  |  |
| A3-3686 | 982「のPhase 10-01の分のとおり」 | 1章「存在しないもの」のPhase 10-01の分のとおり | 消す:経緯 |  |  |  |
| A3-3687 | 982「変形の状態に入る操作・回転用のハンドル」 | 変形の状態に入る操作・回転用のハンドル・傾き・遠近・線の太さを拡大縮小に合わせること・頂点の選択で選んだ頂点だけの拡大縮小・外枠のハンドルの端点への吸い付きはやらない | 保留 | 「〜しない」の列挙だが担うはずのファイル・関数が決められない。1章「存在しないもの」（375行）の同種の列挙との扱いをそろえる（なお回転は外枠の角の外側の範囲で今は入っている） | PROJECT_ARCHITECTURE.md:375「Phase 10-01」 |  |
| A3-3688 | 982「「大きさ」を線を含まない外枠にそろえること」 | 「大きさ」を線を含まない外枠にそろえることはやらない | 消す:ソース | `js/edit/TransformInputRules.js` `resolveSizeTransform`（JSDoc：bounds は線を含まない外枠） | PROJECT_ARCHITECTURE.md:981「幅と高さの数値入力（27.）は同じ`to」 | 相違 |
| A3-3689 | 983「**確認の状況**：規則（`Scale」 | 規則（ScaleHandleRules）・押下の判定表・カーソルの判定表・図形の createTransformed・外枠の照会・replaceShapesKeepingIds・findCancelableDragBinding・保存・書き出しの往復は自動テストで確かめている | 保留 | 自動テストの範囲を述べる記述。該当するテストのファイル（`test/core/ScaleHandleRules.test.js` ほか）の先頭の責務に当たるか、消すかを設計側が決める | 16_test.md:184 |  |
| A3-3690 | 983「の拡大縮小の配線・`DragTr」 | InputTracker の拡大縮小の配線・DragTracker.cancel の suppressClick・CanvasManager の描画・main.js の配線は node --test で確かめられず、発注者のテストプレイで確かめる範囲 | 保留 | テストの有無・範囲の記述。テストのファイルの先頭に移すか消すかを設計側が決める（自動テストで確かめられない範囲の記述でソースに置き場が無い） | PROJECT_ARCHITECTURE.md:954「**確認の状況**」 |  |
| A3-3691 | 983「付きの`Esc`は今はテストが無い」 | #handleKeyDown を通した修飾キー付きの Esc は今はテストが無い | 消す:ソース | `test/core/KeyboardShortcuts.keydown.test.js`（コード：Escape を Shift・Alt・Ctrl 付きで押して cancel が呼ばれることを確かめる） | PROJECT_ARCHITECTURE.md:979「付きの`Esc`は今はテストが無い」 | 相違 |
| A3-3692 | 983「（確認項目は`_log/res/」 | 確認項目は Phase 10-01 の RES の4章タスク13にあり、2026-11-22 に発注者のテストプレイで合格した | 消す:経緯 |  |  |  |
| A3-3693 | 984「**対象**（Phase 11-05）」 | 対象を変えられる図形だけにした Phase 11-05 の記述 | 消す:経緯 |  |  |  |
| A3-3694 | 984「拡大縮小の控え（押下時の図形）は」 | 拡大縮小の控え（押下時の図形）は getEditableSelectedShapes() で、外枠・外枠のハンドルも変えられる図形だけから求める。変えられないものだけを選んでいるとき（ロックした図形を含む）は外枠が出ない | 消す:ソース | `js/core/InputTracker.js` `#beginScaleSelection`（コード：originals は getEditableSelectedShapes()）・`js/edit/ShapeExtentReader.js` `getSelectedGeometryBounds`（JSDoc：変えられる選択なしなら null） | PROJECT_ARCHITECTURE.md:974「外枠の値＝`edit/ShapeExt」 |  |
