/**
 * 責務：キャラクターの一覧（作る・開く・名前の変更・削除・ファイルから読んだ中身で作る／上書きする・プロジェクトへの追いつき）と、開いているキャラクターの中身の自動保存・確定・消去の手順を担う。
 * キャラクターの記録・開いているキャラクター・保存の状態の唯一の持ち主。判定は `CharacterListRules`・`CanvasNameRules` に任せ、DOM・保存先の実体・記録の形式を知らない（注入で受ける）。
 */
import {
    resolveCharacterProjectId,
    listProjectCharacters,
    findCharacterNameConflict,
    nextCharacterName,
    resolveOpenCharacterId,
    resolveCharacterAfterDelete
} from './CharacterListRules.js';
import { normalizeName, suggestNumberedName } from '../../common/edit/CanvasNameRules.js';

/**
 * 自動保存の待ち時間（ミリ秒）。最後の中身の変化（`updateOpenDocument`）からこの時間が経ったら1回保存する。
 * キャンバスの自動保存と同じ値にそろえる。キャンバス側は `js/common/edit/CanvasLibrary.js` の `AUTOSAVE_DELAY_MS`（`export` していない）。
 * どちらかを変えるときは両方を変える。
 * @type {number}
 */
const AUTOSAVE_DELAY_MS = 500;

/**
 * キャラクターの記録（`io/CharacterSerializer` の `CharacterRecord` と同じ形。本クラスは `document` の中身を解釈しない）。
 * @typedef {Object} CharacterRecordLike
 * @property {string} id - 識別子
 * @property {string} name - 名前
 * @property {string} projectId - 属するプロジェクトの識別子（みなしの前の、記録に書かれた値。書き直さない）
 * @property {number} updatedAt - 最後に中身を書いた時刻（ミリ秒）
 * @property {Object} document - キャラクターの中身
 */

/**
 * 保存先（`io/CharacterStorage`）の口。いずれも Promise を返す。
 * @typedef {Object} CharacterStorageLike
 * @property {() => Promise<void>} open
 * @property {() => Promise<Array<*>>} getAllRecords
 * @property {(record: CharacterRecordLike) => Promise<void>} putRecord
 * @property {(ids: string[]) => Promise<void>} deleteRecords
 * @property {() => Promise<Object<string, string>>} getLastOpenedIds
 * @property {(ids: Object<string, string>) => Promise<void>} setLastOpenedIds
 */

/**
 * 形式の持ち主（`io/CharacterSerializer`）の口。
 * @typedef {Object} CharacterSerializerLike
 * @property {() => Object} createEmptyDocument - 新しいキャラクターの中身
 * @property {(raw: *) => (CharacterRecordLike|null)} readRecord - 保存先から読んだ値の読み取り（読めなければ `null`）
 */

/**
 * 保存・読み込みの問題（最後に起きたもの1つ）。
 *   - `'unavailable'`: 保存先を開けない・読み出せない・保存データの消去に失敗した後、または `CanvasLibrary` が `'unavailable'`（`getState()` で合わせる）。
 *     作成・名前の変更・削除を受け付けず、書き込みもしない。解除しない。
 *   - `'writeFailed'`: 中身・名前の保存、作成、削除、プロジェクトの削除に伴う記録の削除に失敗した。`#failedIds` が空になる書き込み（書き直し・作成・削除の成功）で解く。
 * @typedef {null|'unavailable'|'writeFailed'} CharacterIssue
 */

/**
 * 一覧の管理の知らせ（最後に起きたもの1つ。`getState().notice`）。文言は表示側が持つ。
 *   - `characterNameTaken`: 名前の変更が同じプロジェクトの別のキャラクターの名前とぶつかった（`name` は変えようとした名前）。
 *   - `projectSwitchFailed`: プロジェクトの切り替えに失敗した（`CanvasLibrary` の知らせはキャラクターエディタから見えないため）。
 *   - `savedDataEraseFailed`: 保存データの消去に失敗した（`failErase()`。キャラクターエディタで消去したときも見えるように）。
 * @typedef {Object} CharacterNotice
 * @property {'characterNameTaken'|'projectSwitchFailed'|'savedDataEraseFailed'} kind - 知らせの種類
 * @property {string} [name] - 文言に入れる名前（`characterNameTaken` のみ）
 */

/**
 * `getState()` の戻り値（毎回新しいオブジェクト）。
 * @typedef {Object} CharacterLibraryState
 * @property {boolean} loading - 自分か `CanvasLibrary` が読み込み中か
 * @property {boolean} busy - 自分か `CanvasLibrary` が処理中か
 * @property {boolean} canManage - キャラクターの作成・名前の変更・削除ができるか（自分の保存先と `CanvasLibrary` の両方が使える）
 * @property {boolean} canSwitchProject - プロジェクトの切り替えを受理できるか（`switchProject` の受理と同じ1つの判定。理由は `#canAcceptProjectSwitch`）
 * @property {string|null} openCharacterId - 開いているキャラクターの識別子（無ければ `null`）
 * @property {string|null} openCharacterName - 開いているキャラクターの名前（無ければ `null`）
 * @property {Array<{id: string, name: string, isOpen: boolean}>} characters - 今のプロジェクトのキャラクター（名前順）
 * @property {{id: string, name: string}|null} project - 今のプロジェクト（決まっていなければ `null`）
 * @property {Array<{id: string, name: string}>} projects - プロジェクトの一覧（`CanvasLibrary` の並び）
 * @property {CharacterIssue} issue - 保存・読み込みの問題
 * @property {CharacterNotice|null} notice - 一覧の管理の知らせ
 */

/**
 * キャラクターの一覧の管理クラス。`CharacterEditorSetup` が1つだけ生成する。
 *
 * ■ 持つ状態
 *   - 読めた記録は `document` ごとメモリ `#records` に持つ。プロジェクトの切り替えに追いつくときに保存先の読み出しを待たず、
 *     保存に失敗した中身もメモリに残るので、どの切り替えでも変更を失わない。
 *   - 開いているプロジェクトは自分では決めない。`CharacterEditorSetup` が `canvasLibrary.onChange` のたびに
 *     `handleCanvasLibraryChange(canvasLibrary.getState())` を呼ぶ（`CanvasLibrary` に足す口は無い）。
 *   - みなし：記録の `projectId` が `projects` に無ければ `projects` の先頭の物（`CharacterListRules`）。記録の `projectId` は書き直さない。
 *     プロジェクトが無くなったことを理由に、自動で記録を消すことはしない。
 *   - `loading`・`busy` は `getState()` では `CanvasLibrary` の値を合わせた値。自分だけの値（`#isLoading`・`#isBusy`）は
 *     `#reconcile`・`deleteNodeWithCharacters`・`countProjectCharacters` の判断に使う（その間は `CanvasLibrary` 側も処理中になることがあるため）。
 *
 * ■ 手順の順序（これを崩さない）
 *   - 起動 `start()`：`open` → `getAllRecords` → `getLastOpenedIds` → `readRecord`（読めない記録は警告して一覧に出さず、保存先からは消さない）→ 読み込み完了 → `#reconcile()`。
 *     保存先が開けない・読み出せないときも `issue = 'unavailable'` を立てて**読み込みは終わった扱い**にする。rejectしない。
 *   - プロジェクトに追いつく `#reconcile()`：呼ぶ所は `handleCanvasLibraryChange`・読み込みの完了・自分の処理の終わり（`finally` で `#isBusy` を偽にした後、通知の前）。
 *     自分の読み込みが済み、`CanvasLibrary` も読み込み済みで、開いているキャンバスがある（`openCanvasName` が `null` でない）ときだけ動く。
 *     自分の処理中・消去中は何もせず、処理の終わりの呼び出しに任せる。プロジェクトが同じで、開いているキャラクターがまだそこにあれば何もしない。
 *     違えば `flushPendingSave()` を呼び（書き込みは呼んだ時点で作られる。待たない）、**同じ同期区間で**次のキャラクターへ入る。
 *     次 ＝ そのプロジェクトで最後に開いていたもの → 名前順の先頭 → 無ければ `null`。保存の失敗でも追いつくのは止めない（中身はメモリと `#dirtyIds` に残り、書き直す）。
 *   - 開く `openCharacter`：受理 → 知らせを消す → `await flushPendingSave()`（偽なら中止） → 入る。
 *   - 作る `createCharacter`：受理 → `await flushPendingSave()`（偽なら中止） → 名前「キャラクター n」 → `putRecord` → 成功したらメモリへ足して入る。
 *     属するプロジェクトは受理したときの物。待つ間にプロジェクトが替わっても記録は押したときのプロジェクトに入り、画面は処理の終わりの `#reconcile()` が今のプロジェクトの物へ直す。
 *   - ファイルから作る `createCharacterFromFile(rawName, document)`：受理（作ると同じ `#canAcceptManage`）→ 知らせを消す → 名前（`checkNewCharacterName` と同じ決め方。ぶつかれば作らず `null`）
 *     → `#isBusy` で直列化 → `putRecord` → 書けてからメモリへ足して識別子を返す（失敗は `'writeFailed'` で `null`）。開かない・開いているキャラクターを替えない・`flushPendingSave` を待たない
 *     （開いている物に触れないため）。`document` は解釈せずそのまま持つ。属するプロジェクトは受理したときの入っているプロジェクト。
 *   - ファイルから上書きする `overwriteCharacterFromFile(id, document)`：受理（`#canAcceptManage` と、`id` が消している途中でない記録）→ `#isBusy` で直列化 → メモリの `document` を替える
 *     → `#launchWrite(id, true)` を待つ。識別子・名前・プロジェクトは変えない。書き込みの失敗でもメモリは新しいまま（名前の変更と同じく `'writeFailed'` で書き直す）で `true`。
 *     開いているキャラクターの履歴・選択は触らない（呼ぶ側が `CharacterPartEditor.handleDocumentReplaced` を呼ぶ）。
 *   - 名前の確かめ `checkNewCharacterName(rawName)`：状態を変えず知らせも立てない照会（`CanvasLibrary.checkNewCanvasName` と同じ形）。上の2つの手順に先立って呼ぶ側が使う。
 *   - 名前の変更 `renameCharacter`：受理 → `normalizeName`（空・同じなら何もしない） → 同じ名前の判定（ぶつかれば知らせだけ） → メモリの名前を変えて通知 → 記録の全体を `putRecord`
 *     （`updatedAt` は変えない。ただし中身に未保存の変更（`#dirtyIds`）があるときは、中身も一緒に書くので今にする）。
 *   - 削除 `deleteCharacter`：確認は呼ぶ側 → 受理 → 次に開く物を消す前の並びから求める → `#removingIds` に入れる（保存・一覧・数え方の対象から外す） → `deleteRecords([id])` → 成功したらメモリから除き、開いていたなら次へ入る。
 *   - 中身の変化 `updateOpenDocument`：メモリの `document` を替え、`#dirtyIds` に入れ、タイマーを張り直す。`AUTOSAVE_DELAY_MS` 後に `flushPendingSave()`。消去中・保存先が使えないときは予約しない。
 *     削除の書き込みを待つ間（`#removingIds`）は `#dirtyIds` に入れるだけでタイマーは張らない（削除に失敗して戻したとき `#restoreRemoving` が張り直し、成功したら `#forgetRecords` が除く）。
 *   - 全部の中身を直す `reviseDocuments(revise)`：自分の読み込み中・消去中は何もしない。消している途中（`#removingIds`）の記録は飛ばす。
 *     `revise` が別の物を返した記録だけメモリの `document` を替え、書けるとき（`#canWrite()`）は `#dirtyIds` に入れ、1つでも入れたら `#scheduleSave()` を**1回**張る
 *     （書けないときはメモリだけ替える）。**通知しない**（呼ぶ側が自分の通知で描き直す）。`revise` の例外はその記録だけ警告して続ける。
 *     `listDocuments()` は消している途中でない記録全部（全プロジェクト）を読み取り用に返す（自分の読み込み中は空）。
 *     `listProjectDocuments(projectId)` は、そのプロジェクトに属する（みなしを含む）消している途中でない記録を名前順で、読み取り用に返す（自分の読み込み中は空）。
 *   - 確定 `flushPendingSave()`：タイマーを解き、`#dirtyIds`（`#removingIds` を除く）の全部を**同期で** `putRecord` し、書き込み中の物すべての完了を待って成否を返す。書くときに `updatedAt` を今にする。
 *   - プロジェクトの削除 `deleteNodeWithCharacters`：下の「プロジェクトの削除」。
 *   - 受理（開く・作る・名前の変更・削除）：`getState()` の `loading`・`busy` が偽（自分と `CanvasLibrary` の両方）・`canManage` が真・プロジェクトが決まっている。
 *   - 受理（`switchProject`）：`#canAcceptProjectSwitch` の1か所。
 *
 * ■ 書き込みの順序と古い結果
 *   - 書き込み（`putRecord`）は、呼び出し時点で同期的に作る（`CharacterStorage` が作った順に反映される）。
 *   - 識別子ごとに最新の書き込みだけを `#writing` に持ち、古い書き込みの結果は状態に反映しない（警告だけ）。
 *   - 失敗：`#dirtyIds` へ戻し、`#failedIds` に入れ、`issue = 'writeFailed'`。`hasUnsavedChanges()` が真になる。次の変化・切り替え・ページを隠すときに書き直し、
 *     書けたら `#failedIds` から除く。`#failedIds` が空になり、書き込み（書き直し・作成・削除）に成功したら `'writeFailed'` を解く。
 *   - 削除の書き込みを待つ間の確定は `#removingIds` の物を飛ばす。削除に失敗して戻した物に `#dirtyIds` の物があり、書き込みができるなら、自動保存のタイマーを張り直す。
 *   - 名前の書き込みの失敗：メモリの名前は新しいまま、中身の保存の失敗と同じ扱いで書き直す。
 *   - 作る書き込みの失敗：作らない（`'writeFailed'`）。削除の失敗：消さない（`#removingIds` から戻し、`'writeFailed'`）。
 *   - `meta`（最後に開いていたキャラクター）の書き込みの失敗：`console.warn` だけ。`'unavailable'`・消去中は書かない。
 *
 * ■ 失敗の扱い
 *   - 保存先が開けない・読み出せない：`issue = 'unavailable'`・`canManage = false`。一覧は空で、書き込みをしない。読み込みは終わった扱いなので、
 *     モードの切り替え・プロジェクトの切り替え・プロジェクトの削除・消去は止まらない。
 *   - `CanvasLibrary` が `canManage` を偽にしている（読み込みの後）：プロジェクトの識別子がその場限りなので、管理（`canManage`）もプロジェクトの切り替え（`canSwitchProject`）も止め、
 *     出すだけで `meta` も書かない。`getState().issue` を `'unavailable'` に合わせる（自分の `#issue` は書き換えない）。
 *   - プロジェクトの切り替えの失敗：知らせ `projectSwitchFailed`。
 *   - リスナーの例外は1件ずつ捕捉して `console.warn`。このクラスはrejectしない（想定した失敗は `issue`・知らせで示し、予期しない例外は `console.warn`）。
 *
 * ■ プロジェクトの削除 `deleteNodeWithCharacters(nodeId, deleteNode)`
 *   1. `nodeId` がプロジェクトでない（フォルダ）なら、`deleteNode(nodeId)` をそのまま返す。
 *   2. 自分の読み込みが済んでいない（`#isLoading`）か、自分の処理中（`#isBusy`）なら、`deleteNode` を呼ばずに `false`（数を知らせずに中のキャラクターを消さないため。読み込みの終わりを待って続けることはしない）。
 *   3. `#isBusy` を真にし、そのプロジェクトのキャラクター（みなしを含む。一覧に見えている物・確認の文の数と同じ）を `#removingIds` に入れる（別のプロジェクトの物として出る・開くのを防ぐ）。
 *   4. `await deleteNode(nodeId)`。偽・例外なら `#removingIds` から戻して `false`（1件も消さない）。
 *   5. 真なら `deleteRecords(ids)` を1つのトランザクションで行い、メモリから除く（0件なら呼ばない）。失敗したら戻して `'writeFailed'`（一番目のプロジェクトの物として残る。戻り値は `true`）。
 *   6. 終わりに `#isBusy` を偽にして `#reconcile()` を呼び、通知する。
 *   4と5の間にページが閉じられた場合も、キャラクターは残る側に倒れる。保存先が開けないときは0件なので `deleteNode` だけが働く。
 *   `countProjectCharacters(projectId)` は、2と同じ条件で数か `null`（確認の文を出せるかの判定）を返す。
 *
 * ■ 保存データの消去
 *   - 受理は呼ぶ側（`SavedDataEraser`）が、両方の側（`CanvasLibrary` のファイル操作を含む状態と `getState()`）について済ませる。
 *   - `beginErase()` は同期で、**断らない**。直後に保存先の `clearAll()` を呼ぶこと（`await` を挟まない）。
 *   - 消去中（`#isErasing`）は、保存を予約せず、`flushPendingSave()` は何も書かず真を返し、`meta` も書かず、プロジェクトに追いつかない。
 *
 * 依存の制約：import は `CharacterListRules`・`CanvasNameRules` だけ。`storage`・`serializer`・`toNameKey`・`switchProject` は注入で受ける。
 * DOM に触れない。`setTimeout`・`clearTimeout`・`Date.now`・`Math.random`・`structuredClone` 以外のブラウザAPIを使わない。
 */
export class CharacterLibrary {
    /**
     * 保存先。
     * @type {CharacterStorageLike}
     */
    #storage;

    /**
     * 記録の形式の持ち主。
     * @type {CharacterSerializerLike}
     */
    #serializer;

    /**
     * キャラクター名の比べ方（`io/DocumentFileIO` の `toCanvasNameKey`）。
     * @type {(name: string) => string}
     */
    #toNameKey;

    /**
     * プロジェクトの切り替え（`canvasLibrary.switchProject`）。
     * @type {(projectId: string) => Promise<boolean>}
     */
    #requestSwitchProject;

    /**
     * 読めた記録（識別子 → 記録）。`document` ごと持つ。
     * @type {Map<string, CharacterRecordLike>}
     */
    #records = new Map();

    /**
     * 開いているキャラクターの識別子（無ければ `null`）。
     * @type {string|null}
     */
    #openId = null;

    /**
     * 入っているプロジェクトの識別子（一覧に出すプロジェクト。まだ入っていなければ `null`）。
     * @type {string|null}
     */
    #enteredProjectId = null;

    /**
     * プロジェクトの識別子 → そのプロジェクトで最後に開いていたキャラクターの識別子。
     * @type {Map<string, string>}
     */
    #lastOpenedIds = new Map();

    /**
     * `CanvasLibrary` の状態の控え：プロジェクトの一覧。
     * @type {Array<{id: string, name: string}>}
     */
    #projects = [];

    /**
     * `CanvasLibrary` の状態の控え：開いているプロジェクトの識別子。
     * @type {string|null}
     */
    #projectId = null;

    /**
     * `CanvasLibrary` の状態の控え：読み込み中か（最初の通知が来るまで真）。
     * @type {boolean}
     */
    #canvasLoading = true;

    /**
     * `CanvasLibrary` の状態の控え：処理中か。
     * @type {boolean}
     */
    #canvasBusy = false;

    /**
     * `CanvasLibrary` の状態の控え：管理ができるか（偽なら `'unavailable'`）。
     * @type {boolean}
     */
    #canvasCanManage = true;

    /**
     * `CanvasLibrary` の状態の控え：開いているキャンバスの名前（`null` の間はプロジェクトを変えない）。
     * @type {string|null}
     */
    #openCanvasName = null;

    /**
     * まだ書いていない変更のある識別子。
     * @type {Set<string>}
     */
    #dirtyIds = new Set();

    /**
     * 書き込みに失敗して、まだ書けていない識別子。
     * @type {Set<string>}
     */
    #failedIds = new Set();

    /**
     * 書き込み中の物（識別子 → 最新の書き込みの札と完了を待つ Promise。Promise は rejectしない）。
     * @type {Map<string, {token: number, promise: Promise<boolean>}>}
     */
    #writing = new Map();

    /**
     * 書き込みの札の連番。
     * @type {number}
     */
    #writeSeq = 0;

    /**
     * 消している途中の識別子（保存・一覧・数え方の対象から外す）。
     * @type {Set<string>}
     */
    #removingIds = new Set();

    /**
     * 自分の読み込み中か（`start()` の完了まで真）。
     * @type {boolean}
     */
    #isLoading = true;

    /**
     * 自分の処理中か（開く・作る・名前の変更・削除・プロジェクトの削除・消去）。
     * @type {boolean}
     */
    #isBusy = false;

    /**
     * 保存データの消去中か。
     * @type {boolean}
     */
    #isErasing = false;

    /**
     * 保存データの消去に失敗したか（未保存として扱う）。
     * @type {boolean}
     */
    #isEraseFailed = false;

    /**
     * 自分の保存・読み込みの問題。
     * @type {CharacterIssue}
     */
    #issue = null;

    /**
     * 一覧の管理の知らせ。
     * @type {CharacterNotice|null}
     */
    #notice = null;

    /**
     * 自動保存のタイマー。
     * @type {ReturnType<typeof setTimeout>|null}
     */
    #saveTimer = null;

    /**
     * 変更通知のリスナー。
     * @type {Function[]}
     */
    #listeners = [];

    /**
     * @param {Object} deps - 注入する依存
     * @param {CharacterStorageLike} deps.storage - 保存先
     * @param {CharacterSerializerLike} deps.serializer - 記録の形式の持ち主
     * @param {(name: string) => string} deps.toNameKey - キャラクター名の比べ方
     * @param {(projectId: string) => Promise<boolean>} deps.switchProject - プロジェクトの切り替え（`canvasLibrary.switchProject`）
     */
    constructor({ storage, serializer, toNameKey, switchProject }) {
        this.#storage = storage;
        this.#serializer = serializer;
        this.#toNameKey = toNameKey;
        this.#requestSwitchProject = switchProject;
    }

    /**
     * 起動：保存先を開いて記録を読み、読み込みを終えてプロジェクトに追いつく（手順はクラスのJSDoc）。
     * `CanvasLibrary` の読み込みとどちらが先に終わってもよい。rejectしない。保存先が開けない・読み出せないときも読み込みは終わった扱い。
     * @returns {Promise<void>}
     */
    async start() {
        try {
            await this.#storage.open();
            const rawRecords = await this.#storage.getAllRecords();
            const lastOpened = await this.#storage.getLastOpenedIds();
            for (const raw of rawRecords) {
                const record = this.#serializer.readRecord(raw);
                if (record === null) {
                    console.warn('CharacterLibrary: 読めないキャラクターの記録を一覧に出しません（保存先からは消しません）。');
                    continue;
                }
                this.#records.set(record.id, record);
            }
            if (lastOpened && typeof lastOpened === 'object') {
                for (const [projectId, characterId] of Object.entries(lastOpened)) {
                    if (typeof characterId === 'string') {
                        this.#lastOpenedIds.set(projectId, characterId);
                    }
                }
            }
        } catch (error) {
            console.warn('CharacterLibrary: キャラクターの保存先を読み込めませんでした。', error);
            this.#records.clear();
            this.#lastOpenedIds.clear();
            this.#issue = 'unavailable';
        } finally {
            this.#isLoading = false;
            this.#reconcileSafely();
            this.#notifyChange();
        }
    }

    /**
     * `CanvasLibrary` の状態の変化を受け取り、状態の控えを更新してプロジェクトに追いつく（`CharacterEditorSetup` が `canvasLibrary.onChange` のたびに呼ぶ）。
     * @param {import('../../common/edit/CanvasLibrary.js').CanvasLibraryState} canvasState - `canvasLibrary.getState()`
     * @returns {void}
     */
    handleCanvasLibraryChange(canvasState) {
        this.#canvasLoading = canvasState.loading;
        this.#canvasBusy = canvasState.busy;
        this.#canvasCanManage = canvasState.canManage;
        this.#openCanvasName = canvasState.openCanvasName;
        this.#projects = canvasState.projects.map((project) => ({ id: project.id, name: project.name }));
        this.#projectId = canvasState.project ? canvasState.project.id : null;
        this.#reconcileSafely();
        this.#notifyChange();
    }

    /**
     * キャラクターを開く（手順はクラスのJSDoc）。受理しない・同じキャラクター・一覧に無いときは何もせず `false`。確定に失敗したら中止して `false`（今のまま）。
     * @param {string} id - 開くキャラクターの識別子
     * @returns {Promise<boolean>} 開いたか
     */
    async openCharacter(id) {
        if (!this.#canAcceptManage() || id === this.#openId || !this.#findVisibleRecord(id)) {
            return false;
        }
        this.#notice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.flushPendingSave())) {
                return false;
            }
            const record = this.#findVisibleRecord(id);
            if (!record) {
                return false;
            }
            this.#enterCharacter(resolveCharacterProjectId(record.projectId, this.#projects), id);
            return true;
        } catch (error) {
            console.warn('CharacterLibrary: キャラクターを開く処理で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * 新しいキャラクター「キャラクター n」を作って開く（手順はクラスのJSDoc）。受理しなければ何もせず `false`。確定・書き込みに失敗したら作らず `false`。
     * @returns {Promise<boolean>} 作ったか
     */
    async createCharacter() {
        if (!this.#canAcceptManage()) {
            return false;
        }
        const projectId = this.#enteredProjectId;
        this.#notice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            if (!(await this.flushPendingSave())) {
                return false;
            }
            const record = {
                id: this.#issueCharacterId(),
                name: nextCharacterName({
                    characters: this.#visibleSummaries(),
                    projects: this.#projects,
                    projectId,
                    toNameKey: this.#toNameKey
                }),
                projectId,
                updatedAt: Date.now(),
                document: this.#serializer.createEmptyDocument()
            };
            try {
                await this.#storage.putRecord({ ...record });
            } catch (error) {
                console.warn('CharacterLibrary: キャラクターを作る書き込みに失敗しました。', error);
                this.#markWriteFailed();
                return false;
            }
            this.#records.set(record.id, record);
            this.#clearWriteIssueIfSettled();
            this.#enterCharacter(projectId, record.id);
            return true;
        } catch (error) {
            console.warn('CharacterLibrary: キャラクターを作る処理で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * ファイルから作ろうとしているキャラクターの名前が、入っているプロジェクトでぶつかるかを調べる（照会。状態を変えない・知らせも立てない）。
     * `name` は `normalizeName(rawName)`（空なら「キャラクター n」）、`conflict` は同じプロジェクトで名前（`toNameKey`）が同じキャラクター（無ければ `null`）、
     * `projectName` は入っているプロジェクトの名前（無ければ空文字列）、`suggestion` はぶつかるときだけ番号を足した（「hero 2」）ぶつからない名前（ぶつからなければ `null`）。
     * @param {*} rawName - キャラクター名の候補（`null`・空なら「キャラクター n」）
     * @returns {{name: string, conflict: ({id: string, name: string}|null), projectName: string, suggestion: (string|null)}}
     */
    checkNewCharacterName(rawName) {
        const projectId = this.#enteredProjectId;
        const characters = this.#visibleSummaries();
        const findConflict = (candidate) => findCharacterNameConflict({
            characters, projects: this.#projects, projectId, name: candidate, toNameKey: this.#toNameKey
        });
        const name = normalizeName(rawName) || nextCharacterName({
            characters, projects: this.#projects, projectId, toNameKey: this.#toNameKey
        });
        const conflict = findConflict(name);
        const project = this.#projects.find((candidate) => candidate.id === projectId);
        return {
            name,
            conflict,
            projectName: project ? project.name : '',
            suggestion: conflict === null ? null : suggestNumberedName(name, (candidate) => findConflict(candidate) !== null)
        };
    }

    /**
     * ファイルから読んだ中身で新しいキャラクターを、開かずに作る（手順はクラスのJSDoc）。
     * 受理しない・同じプロジェクトにぶつかる名前（呼ぶ側が先に `checkNewCharacterName` で確かめる前提の防御。知らせは立てない）のときは作らず `null`。
     * 書き込みに失敗したら作らず（一覧にも残らない）`'writeFailed'` で `null`。開いているキャラクターは替えない。
     * @param {*} rawName - キャラクター名の候補（`null`・空なら「キャラクター n」）
     * @param {Object} document - キャラクターの中身（解釈せずそのまま持つ。呼ぶ側は渡した後に書き換えない）
     * @returns {Promise<string|null>} 作ったキャラクターの識別子。作れなければ `null`
     */
    async createCharacterFromFile(rawName, document) {
        if (!this.#canAcceptManage()) {
            return null;
        }
        const projectId = this.#enteredProjectId;
        const check = this.checkNewCharacterName(rawName);
        if (check.conflict !== null) {
            return null;
        }
        this.#notice = null;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const record = {
                id: this.#issueCharacterId(),
                name: check.name,
                projectId,
                updatedAt: Date.now(),
                document
            };
            try {
                await this.#storage.putRecord({ ...record });
            } catch (error) {
                console.warn('CharacterLibrary: ファイルからキャラクターを作る書き込みに失敗しました。', error);
                this.#markWriteFailed();
                return null;
            }
            this.#records.set(record.id, record);
            this.#clearWriteIssueIfSettled();
            return record.id;
        } catch (error) {
            console.warn('CharacterLibrary: ファイルからキャラクターを作る処理で予期しないエラーが発生しました。', error);
            return null;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * 前からあるキャラクターの中身を、ファイルから読んだ中身で入れ替える（手順はクラスのJSDoc）。識別子・名前・プロジェクトは変えない。
     * 受理しない・消している途中の記録・一覧に無い識別子のときは何もせず `false`。
     * 書き込みの失敗でもメモリの中身は新しいまま（`'writeFailed'` で書き直す）で `true`。開いているキャラクターの履歴・選択は触らない（呼ぶ側が `CharacterPartEditor.handleDocumentReplaced` を呼ぶ）。
     * @param {string} id - 上書きするキャラクターの識別子
     * @param {Object} document - 新しい中身（解釈せずそのまま持つ。呼ぶ側は渡した後に書き換えない）
     * @returns {Promise<boolean>} 入れ替えたか
     */
    async overwriteCharacterFromFile(id, document) {
        if (!this.#canAcceptManage()) {
            return false;
        }
        const record = this.#findVisibleRecord(id);
        if (!record) {
            return false;
        }
        this.#notice = null;
        record.document = document;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const write = this.#launchWrite(id, true);
            if (write !== null) {
                await write;
            }
            return true;
        } catch (error) {
            console.warn('CharacterLibrary: ファイルからキャラクターを上書きする処理で予期しないエラーが発生しました。', error);
            return true;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * キャラクターの名前を変える（手順はクラスのJSDoc）。受理しない・空・同じ名前のときは何もせず `false`。
     * 同じプロジェクトの別のキャラクターと名前がぶつかるときは知らせ `characterNameTaken` だけ立てて `false`。
     * 書き込みの失敗でもメモリの名前は新しいまま（`true`。`'writeFailed'` で書き直す）。
     * @param {string} id - キャラクターの識別子
     * @param {*} rawName - 新しい名前の候補
     * @returns {Promise<boolean>} 名前を変えたか
     */
    async renameCharacter(id, rawName) {
        if (!this.#canAcceptManage()) {
            return false;
        }
        const record = this.#findVisibleRecord(id);
        if (!record) {
            return false;
        }
        const name = normalizeName(rawName);
        if (name === '' || name === record.name) {
            return false;
        }
        this.#notice = null;
        const conflict = findCharacterNameConflict({
            characters: this.#visibleSummaries(),
            projects: this.#projects,
            projectId: resolveCharacterProjectId(record.projectId, this.#projects),
            name,
            excludeId: id,
            toNameKey: this.#toNameKey
        });
        if (conflict !== null) {
            this.#notice = { kind: 'characterNameTaken', name };
            this.#notifyChange();
            return false;
        }
        record.name = name;
        this.#isBusy = true;
        this.#notifyChange();
        try {
            const write = this.#launchWrite(id, this.#dirtyIds.has(id));
            if (write !== null) {
                await write;
            }
            return true;
        } catch (error) {
            console.warn('CharacterLibrary: キャラクターの名前を変える処理で予期しないエラーが発生しました。', error);
            return true;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * キャラクターを削除する（確認は呼ぶ側。手順はクラスのJSDoc）。受理しなければ何もせず `false`。
     * 記録の削除に失敗したら消さず（開いているものもそのまま）`'writeFailed'` で `false`。
     * 開いているものを消したら、消す前の並びの次（無ければ前、無ければ無し）へ入る。
     * @param {string} id - 削除するキャラクターの識別子
     * @returns {Promise<boolean>} 削除したか
     */
    async deleteCharacter(id) {
        if (!this.#canAcceptManage() || !this.#findVisibleRecord(id)) {
            return false;
        }
        const wasOpen = id === this.#openId;
        const nextId = wasOpen
            ? resolveCharacterAfterDelete({
                characters: this.#visibleSummaries(),
                projects: this.#projects,
                projectId: this.#enteredProjectId,
                deletedId: id
            })
            : null;
        this.#notice = null;
        this.#removingIds.add(id);
        this.#isBusy = true;
        this.#notifyChange();
        try {
            try {
                await this.#storage.deleteRecords([id]);
            } catch (error) {
                console.warn('CharacterLibrary: キャラクターの記録を削除できませんでした。', error);
                this.#restoreRemoving([id]);
                this.#markWriteFailed();
                return false;
            }
            this.#forgetRecords([id]);
            if (wasOpen) {
                this.#enterCharacter(this.#enteredProjectId, nextId);
            }
            return true;
        } catch (error) {
            console.warn('CharacterLibrary: キャラクターを削除する処理で予期しないエラーが発生しました。', error);
            return false;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * プロジェクトを切り替える。受理は `#canAcceptProjectSwitch` の1か所（自分の保存先の可否は見ない）。
     * 受理しない・知らないプロジェクト・今のプロジェクトのときは、注入の `switchProject` を呼ばずに `false`。
     * 注入の `switchProject` が偽・例外のときは知らせ `projectSwitchFailed` を出して `false`。
     * キャラクターの側は `CanvasLibrary` の通知（`handleCanvasLibraryChange`）から追いつくので、どちらのモードで切り替えても同じ道を通る。
     * @param {string} projectId - 切り替え先のプロジェクトの識別子
     * @returns {Promise<boolean>} 切り替えたか
     */
    async switchProject(projectId) {
        if (!this.#canAcceptProjectSwitch()
            || projectId === this.#projectId
            || !this.#projects.some((project) => project.id === projectId)) {
            return false;
        }
        this.#notice = null;
        let switched = false;
        try {
            switched = (await this.#requestSwitchProject(projectId)) === true;
        } catch (error) {
            console.warn('CharacterLibrary: プロジェクトを切り替える処理で予期しないエラーが発生しました。', error);
        }
        if (!switched) {
            this.#notice = { kind: 'projectSwitchFailed' };
        }
        this.#notifyChange();
        return switched;
    }

    /**
     * 開いているキャラクターの中身を替える（メモリの `document` を替え、書き直す印を付けて自動保存を予約する）。
     * 開いているキャラクターが無いときは何もしない。消去中・保存先が使えないときはメモリだけ替え、予約しない。
     * 削除の書き込みを待つ間（`#removingIds` に入っている間）は、書き直す印（`#dirtyIds`）だけ付け、タイマーは張らない（削除に失敗して戻したとき `#restoreRemoving` が張り直し、成功したら `#forgetRecords` が印を除く）。
     * 渡した `document` はそのままメモリに持つ（呼ぶ側は、渡した後に中身を書き換えず、変えるときは新しい物を渡す）。
     * @param {Object} document - 新しい中身
     * @returns {void}
     */
    updateOpenDocument(document) {
        const record = this.#openId === null ? undefined : this.#records.get(this.#openId);
        if (!record) {
            return;
        }
        record.document = document;
        if (!this.#canWrite()) {
            return;
        }
        this.#dirtyIds.add(record.id);
        if (this.#removingIds.has(record.id)) {
            return;
        }
        this.#scheduleSave();
    }

    /**
     * 開いているキャラクターの中身を返す（読み取り用。書き換えず、変えるときは `updateOpenDocument` へ新しい物を渡す）。
     * @returns {Object|null} 開いているキャラクターが無ければ `null`
     */
    getOpenDocument() {
        const record = this.#openId === null ? undefined : this.#records.get(this.#openId);
        return record ? record.document : null;
    }

    /**
     * 消している途中でない記録全部（全プロジェクト）の識別子・名前・中身を返す（読み取り用。別のキャラクターを使うパーツの照会などに使う）。
     * 自分の読み込み中は空。`document` はメモリの物そのもの（書き換えず、直すときは `reviseDocuments` を使う）。
     * @returns {Array<{id: string, name: string, document: Object}>}
     */
    listDocuments() {
        if (this.#isLoading) {
            return [];
        }
        const documents = [];
        for (const record of this.#records.values()) {
            if (!this.#removingIds.has(record.id)) {
                documents.push({ id: record.id, name: record.name, document: record.document });
            }
        }
        return documents;
    }

    /**
     * プロジェクトに属する（みなしを含む）、消している途中でない記録の識別子・名前・中身を名前順（`CharacterListRules.listProjectCharacters`）で返す（読み取り用。プロジェクトのzipに入れるキャラクターの照会などに使う）。
     * 自分の読み込み中は空。`document` はメモリの物そのもの（書き換えない）。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {Array<{id: string, name: string, document: Object}>}
     */
    listProjectDocuments(projectId) {
        if (this.#isLoading) {
            return [];
        }
        return listProjectCharacters({
            characters: this.#visibleSummaries(),
            projects: this.#projects,
            projectId
        }).map((summary) => {
            const record = this.#records.get(summary.id);
            return { id: record.id, name: record.name, document: record.document };
        });
    }

    /**
     * 消している途中でない記録ごとに中身を直す（`revise` が新しい中身を返した記録だけ、メモリの `document` を替えて書き直しを予約する）。
     * 自分の読み込み中・消去中は何もせず `false`。`revise(document)` が同じ `document` を返した記録は何もしない。
     * 書けないとき（保存先が使えない等）は `#canWrite()` が偽のためメモリだけ替える。書き直しの予約は、1つでも印を付けたら1回だけ張る。
     * 通知しない（呼ぶ側が自分の通知で描き直す）。`revise` の例外はその記録だけ `console.warn` で捕まえ、残りの記録は続ける。
     * 渡す `revise` は `document` を書き換えず、変えるときは新しい物を返す。
     * @param {(document: Object) => Object} revise - 中身を直す関数
     * @returns {boolean} 開いているキャラクターの中身を替えたか
     */
    reviseDocuments(revise) {
        if (this.#isLoading || this.#isErasing) {
            return false;
        }
        let openChanged = false;
        let marked = false;
        for (const record of [...this.#records.values()]) {
            if (this.#removingIds.has(record.id)) {
                continue;
            }
            let next;
            try {
                next = revise(record.document);
            } catch (error) {
                console.warn('CharacterLibrary: キャラクターの中身を直す処理で例外が発生しました。', error);
                continue;
            }
            if (next === record.document) {
                continue;
            }
            record.document = next;
            if (record.id === this.#openId) {
                openChanged = true;
            }
            if (this.#canWrite()) {
                this.#dirtyIds.add(record.id);
                marked = true;
            }
        }
        if (marked) {
            this.#scheduleSave();
        }
        return openChanged;
    }

    /**
     * 書いていない変更を確定する（手順はクラスのJSDoc）。タイマーを解き、`#dirtyIds`（`#removingIds` を除く）の全部の書き込みを同期で作り、
     * 書き込み中の物すべての完了を待って成否を返す。消去中は何も書かず `true`。rejectしない。
     * @returns {Promise<boolean>} 書けていない物（`#removingIds` を除く）が無ければ `true`
     */
    async flushPendingSave() {
        this.#clearSaveTimer();
        if (this.#isErasing) {
            return true;
        }
        for (const id of [...this.#dirtyIds]) {
            if (this.#removingIds.has(id)) {
                continue;
            }
            if (!this.#records.has(id)) {
                this.#dirtyIds.delete(id);
                continue;
            }
            this.#launchWrite(id, true);
        }
        await Promise.all([...this.#writing.values()].map((entry) => entry.promise));
        if (this.#isErasing) {
            return true;
        }
        return [...this.#failedIds].every((id) => this.#removingIds.has(id));
    }

    /**
     * 書けていない変更があるか（`beforeunload` の確認用）。書き込みに失敗した物がある・消去に失敗したときだけ真。
     * タイマーを待っているだけの変更は含めない（`pagehide` で書かれるため。キャンバスと同じ）。
     * @returns {boolean}
     */
    hasUnsavedChanges() {
        return this.#failedIds.size > 0 || this.#isEraseFailed;
    }

    /**
     * プロジェクトの中のキャラクターの数（プロジェクトの削除の確認の文に出す。みなしを含み、一覧に見えている数と同じ）。
     * `deleteNodeWithCharacters` が受理しない条件（自分の読み込み中・自分の処理中）と同じ1つの判定で、数えられない間は `null`
     * （呼ぶ側は確認の文を出さず、プロジェクトを消させない）。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {number|null}
     */
    countProjectCharacters(projectId) {
        if (!this.#canCountProjectCharacters()) {
            return null;
        }
        return this.#listCharacterIdsOfProject(projectId).length;
    }

    /**
     * プロジェクトの削除と、その中のキャラクターの削除をまとめる（手順はクラスのJSDoc「プロジェクトの削除」）。
     * `deleteNode` は `canvasLibrary.deleteNode` を包んだ関数（プロジェクトの削除の成否を返す）。
     * @param {string} nodeId - 削除するプロジェクト・フォルダの識別子
     * @param {(nodeId: string) => Promise<boolean>} deleteNode - ノードの削除（成否を返す）
     * @returns {Promise<boolean>} 削除したか（フォルダは `deleteNode` の結果。プロジェクトは、プロジェクトを消せたら `true`）
     */
    async deleteNodeWithCharacters(nodeId, deleteNode) {
        const isProject = this.#projects.some((project) => project.id === nodeId);
        if (!isProject) {
            return deleteNode(nodeId);
        }
        if (!this.#canCountProjectCharacters()) {
            return false;
        }
        const ids = this.#listCharacterIdsOfProject(nodeId);
        for (const id of ids) {
            this.#removingIds.add(id);
        }
        this.#isBusy = true;
        this.#notifyChange();
        try {
            let deleted = false;
            try {
                deleted = (await deleteNode(nodeId)) === true;
            } catch (error) {
                console.warn('CharacterLibrary: プロジェクトを削除できませんでした。', error);
            }
            if (!deleted) {
                this.#restoreRemoving(ids);
                return false;
            }
            if (ids.length > 0) {
                try {
                    await this.#storage.deleteRecords(ids);
                    this.#forgetRecords(ids);
                } catch (error) {
                    console.warn('CharacterLibrary: プロジェクトの中のキャラクターの記録を削除できませんでした。', error);
                    this.#restoreRemoving(ids);
                    this.#markWriteFailed();
                }
            }
            return true;
        } finally {
            this.#finishProcess();
        }
    }

    /**
     * 保存データの消去を始める（同期。**断らない**）。受理は呼ぶ側（`SavedDataEraser`）が、キャンバスの側（ファイル操作を含む）と
     * この側の `getState()` の `loading`・`busy` がどれも偽であることを確かめて済ませている。断る形にすると、キャンバスの側が消去中になった後で止まり、
     * 戻す口が無いため。直前の `canvasLibrary.beginErase()` の通知で `CanvasLibrary` は処理中になっているので、`getState().busy` を見て断ってもいけない。
     *
     * `#isBusy`・`#isErasing` を真にし、知らせを消し、タイマーを解き、`#dirtyIds`・`#failedIds`・`#writing` を空に・`#isEraseFailed` を偽にして
     * `hasUnsavedChanges()` を偽にし（読み込み直すときに離れる確認を出さないため）、通知する。
     * 呼んだ直後（`await` を挟まずに）保存先の `clearAll()` を呼ぶこと。
     *
     * 進行中だった書き込みは、消去より先にトランザクションが作られているので消去が後から消す。その結果は、成功も失敗も状態
     * （`#dirtyIds`・`#failedIds`・`issue`）に反映しない（`#writing` を空にしたので「最新の書き込み」に当たらない。失敗は `console.warn` だけ）。
     * 成功のときはページを読み込み直すまで消去中のまま。
     * @returns {void}
     */
    beginErase() {
        this.#isBusy = true;
        this.#isErasing = true;
        this.#notice = null;
        this.#clearSaveTimer();
        this.#dirtyIds.clear();
        this.#failedIds.clear();
        this.#writing.clear();
        this.#isEraseFailed = false;
        this.#notifyChange();
    }

    /**
     * 保存データの消去に失敗したときだけ呼ぶ（成功のときは呼ばない）。消去中でなければ何もしない。
     * 消去中を解き、処理中を解き、未保存を真（`#isEraseFailed`）・`issue` を `'unavailable'`・知らせを `savedDataEraseFailed` にして通知する
     * （キャラクターエディタで消去したときも見えるように）。
     * @returns {void}
     */
    failErase() {
        if (!this.#isErasing) {
            return;
        }
        this.#isErasing = false;
        this.#isBusy = false;
        this.#isEraseFailed = true;
        this.#issue = 'unavailable';
        this.#notice = { kind: 'savedDataEraseFailed' };
        this.#notifyChange();
    }

    /**
     * 現在の状態を返す（毎回新しいオブジェクト）。
     * `loading`・`busy` は `CanvasLibrary` の値を合わせた値。`issue` は `CanvasLibrary` の `canManage` が偽のとき（読み込みの後）も `'unavailable'`。
     * `canSwitchProject` は `switchProject` の受理と同じ1つの判定（`#canAcceptProjectSwitch`）。
     * @returns {CharacterLibraryState}
     */
    getState() {
        const issue = this.#effectiveIssue();
        const openRecord = this.#openId === null ? undefined : this.#records.get(this.#openId);
        const project = this.#projects.find((candidate) => candidate.id === this.#enteredProjectId);
        return {
            loading: this.#isLoading || this.#canvasLoading,
            busy: this.#isBusy || this.#canvasBusy,
            canManage: issue !== 'unavailable',
            canSwitchProject: this.#canAcceptProjectSwitch(),
            openCharacterId: this.#openId,
            openCharacterName: openRecord ? openRecord.name : null,
            characters: listProjectCharacters({
                characters: this.#visibleSummaries(),
                projects: this.#projects,
                projectId: this.#enteredProjectId
            }).map((character) => ({ id: character.id, name: character.name, isOpen: character.id === this.#openId })),
            project: project ? { id: project.id, name: project.name } : null,
            projects: this.#projects.map((candidate) => ({ id: candidate.id, name: candidate.name })),
            issue,
            notice: this.#notice
        };
    }

    /**
     * 状態の変化時に呼び出されるリスナーを登録する。
     * @param {Function} listener - 登録するリスナー（関数以外は無視する）
     * @returns {void}
     */
    onChange(listener) {
        if (typeof listener === 'function') {
            this.#listeners.push(listener);
        }
    }

    /**
     * 外へ見せる `issue`（`CanvasLibrary` の `canManage` が偽のとき、読み込みの後は `'unavailable'`。自分の `#issue` は書き換えない）。
     * @returns {CharacterIssue}
     */
    #effectiveIssue() {
        return !this.#canvasLoading && !this.#canvasCanManage ? 'unavailable' : this.#issue;
    }

    /**
     * 開く・作る・名前の変更・削除を受理できるか（自分と `CanvasLibrary` の両方が読み込み中・処理中でなく、管理ができ、プロジェクトが決まっている）。
     * @returns {boolean}
     */
    #canAcceptManage() {
        return !this.#isLoading && !this.#canvasLoading
            && !this.#isBusy && !this.#canvasBusy
            && this.#effectiveIssue() !== 'unavailable'
            && this.#enteredProjectId !== null;
    }

    /**
     * プロジェクトの切り替えを受理できるか（唯一の判定。`getState().canSwitchProject` も同じ）。
     * 自分と `CanvasLibrary` の両方が読み込み中・処理中でなく、**`CanvasLibrary` 側の** `canManage` が真。
     * 自分の保存先の可否（自分の `#issue`）は見ない：キャラクターの保存先だけが開けないときに止めるのは、作成・名前の変更・削除だけのため。
     * `getState().canManage` は2つの保存先を合わせた値なので、これと見分けられない。
     * @returns {boolean}
     */
    #canAcceptProjectSwitch() {
        return !this.#isLoading && !this.#canvasLoading
            && !this.#isBusy && !this.#canvasBusy
            && this.#canvasCanManage;
    }

    /**
     * プロジェクトの削除・その確認の文の数を受理できるか（唯一の判定。自分の読み込みが済み、自分の処理中でない）。
     * `CanvasLibrary` 側の値は見ない（その間は `CanvasLibrary` 側も処理中になることがあるため）。
     * @returns {boolean}
     */
    #canCountProjectCharacters() {
        return !this.#isLoading && !this.#isBusy;
    }

    /**
     * 書き込みをしてよいか（消去中でなく、自分の保存先と `CanvasLibrary` が使える）。
     * @returns {boolean}
     */
    #canWrite() {
        return !this.#isErasing && this.#issue !== 'unavailable' && this.#canvasCanManage;
    }

    /**
     * 消している途中でない記録を探す。
     * @param {string} id - 識別子
     * @returns {CharacterRecordLike|undefined}
     */
    #findVisibleRecord(id) {
        return this.#removingIds.has(id) ? undefined : this.#records.get(id);
    }

    /**
     * 一覧の規則に渡す、消している途中でない記録の要約。
     * @returns {Array<{id: string, name: string, projectId: string}>}
     */
    #visibleSummaries() {
        const summaries = [];
        for (const record of this.#records.values()) {
            if (!this.#removingIds.has(record.id)) {
                summaries.push({ id: record.id, name: record.name, projectId: record.projectId });
            }
        }
        return summaries;
    }

    /**
     * プロジェクトに属する（みなしを含む）、消している途中でないキャラクターの識別子。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {string[]}
     */
    #listCharacterIdsOfProject(projectId) {
        return listProjectCharacters({
            characters: this.#visibleSummaries(),
            projects: this.#projects,
            projectId
        }).map((character) => character.id);
    }

    /**
     * 新しいキャラクターの識別子を採番する（`character-<Date.now()の36進>-<Math.randomの36進8文字>`）。同じ識別子があれば採り直す。形式の知識は本メソッドに閉じる。
     * @returns {string}
     */
    #issueCharacterId() {
        let id;
        do {
            const randomPart = Math.random().toString(36).slice(2).padEnd(8, '0').slice(0, 8);
            id = `character-${Date.now().toString(36)}-${randomPart}`;
        } while (this.#records.has(id));
        return id;
    }

    /**
     * キャラクターへ入る（開いているキャラクターと入っているプロジェクトを替え、最後に開いていた物を覚える）。通知は呼ぶ側が行う。
     * @param {string|null} projectId - 入るプロジェクトの識別子
     * @param {string|null} characterId - 開くキャラクターの識別子（無ければ `null`）
     * @returns {void}
     */
    #enterCharacter(projectId, characterId) {
        this.#enteredProjectId = projectId;
        this.#openId = characterId;
        if (projectId !== null && characterId !== null) {
            this.#rememberLastOpened(projectId, characterId);
        }
    }

    /**
     * 最後に開いていたキャラクターを覚える。値が同じなら書かない。`'unavailable'`・消去中は書かない（メモリだけ）。
     * 書き込みは待たず、失敗は `console.warn` だけ（次に開く物の覚えだけのため）。
     * @param {string} projectId - プロジェクトの識別子
     * @param {string} characterId - キャラクターの識別子
     * @returns {void}
     */
    #rememberLastOpened(projectId, characterId) {
        if (this.#lastOpenedIds.get(projectId) === characterId) {
            return;
        }
        this.#lastOpenedIds.set(projectId, characterId);
        if (!this.#canWrite()) {
            return;
        }
        try {
            Promise.resolve(this.#storage.setLastOpenedIds(Object.fromEntries(this.#lastOpenedIds))).catch((error) => {
                console.warn('CharacterLibrary: 最後に開いていたキャラクターを書き込めませんでした。', error);
            });
        } catch (error) {
            console.warn('CharacterLibrary: 最後に開いていたキャラクターを書き込めませんでした。', error);
        }
    }

    /**
     * 自動保存のタイマーを張り直す（最後の変化から `AUTOSAVE_DELAY_MS` 後に `flushPendingSave()`）。
     * @returns {void}
     */
    #scheduleSave() {
        this.#clearSaveTimer();
        this.#saveTimer = setTimeout(() => {
            this.#saveTimer = null;
            void this.flushPendingSave();
        }, AUTOSAVE_DELAY_MS);
    }

    /**
     * 削除に失敗した物を `#removingIds` から戻す。戻した物に `#dirtyIds` の物があり書き込みができるなら、確定に飛ばされた分の書き直しのためタイマーを張り直す。
     * @param {string[]} ids - 戻す識別子
     * @returns {void}
     */
    #restoreRemoving(ids) {
        let hasDirty = false;
        for (const id of ids) {
            this.#removingIds.delete(id);
            hasDirty = this.#dirtyIds.has(id) || hasDirty;
        }
        if (hasDirty && this.#canWrite()) {
            this.#scheduleSave();
        }
    }

    /**
     * 記録をメモリと書き込みの状態から除く（保存先の削除に成功した後）。`#failedIds` が空になったら `'writeFailed'` を解く。
     * 開いていた物が含まれるときは `#openId` を `null` にする（次に開く物は呼ぶ側か `#reconcile` が決める）。
     * @param {string[]} ids - 除く識別子
     * @returns {void}
     */
    #forgetRecords(ids) {
        for (const id of ids) {
            this.#records.delete(id);
            this.#removingIds.delete(id);
            this.#dirtyIds.delete(id);
            this.#writing.delete(id);
            this.#failedIds.delete(id);
            if (this.#openId === id) {
                this.#openId = null;
            }
        }
        this.#clearWriteIssueIfSettled();
    }

    /**
     * 書き込みの失敗を示す（`issue = 'writeFailed'`。`'unavailable'` は上書きしない）。通知は呼ぶ側が行う。
     * @returns {void}
     */
    #markWriteFailed() {
        if (this.#issue !== 'unavailable') {
            this.#issue = 'writeFailed';
        }
    }

    /**
     * 書けていない物が無くなったら `'writeFailed'` を解く。
     * @returns {void}
     */
    #clearWriteIssueIfSettled() {
        if (this.#failedIds.size === 0 && this.#issue === 'writeFailed') {
            this.#issue = null;
        }
    }

    /**
     * 記録の全体の書き込みを、呼んだ時点で同期的に作る（`putRecord`）。書けないとき（消去中・保存先が使えない・消している途中・記録が無い）は `null`。
     * `touch` が真なら `updatedAt` を今にする（中身の保存。名前だけの変更では変えない。中身に未保存の変更がある識別子の名前の変更は真で呼ぶ）。この識別子の書き直しの印は外し、この書き込みを最新にする。
     * @param {string} id - 識別子
     * @param {boolean} touch - `updatedAt` を今にするか
     * @returns {Promise<boolean>|null} 書けたかを返す Promise（rejectしない。古い書き込みの結果は状態に反映しない）
     */
    #launchWrite(id, touch) {
        const record = this.#records.get(id);
        if (!record || this.#removingIds.has(id) || !this.#canWrite()) {
            return null;
        }
        if (touch) {
            record.updatedAt = Date.now();
        }
        this.#dirtyIds.delete(id);
        this.#writeSeq += 1;
        const token = this.#writeSeq;
        let put;
        try {
            put = Promise.resolve(this.#storage.putRecord({
                id: record.id,
                name: record.name,
                projectId: record.projectId,
                updatedAt: record.updatedAt,
                document: record.document
            }));
        } catch (error) {
            put = Promise.reject(error);
        }
        const promise = put.then(
            () => this.#settleWrite(id, token, null),
            (error) => this.#settleWrite(id, token, error)
        );
        this.#writing.set(id, { token, promise });
        return promise;
    }

    /**
     * 書き込みの結果を状態へ反映する。最新の書き込みでなければ（古い・消去で空にした・消した）反映せず、失敗は警告だけ。
     * @param {string} id - 識別子
     * @param {number} token - 書き込みの札
     * @param {*} error - 失敗の理由（成功は `null`）
     * @returns {boolean} 書けたか
     */
    #settleWrite(id, token, error) {
        const current = this.#writing.get(id);
        const isLatest = current !== undefined && current.token === token;
        if (error !== null) {
            console.warn('CharacterLibrary: キャラクターの記録を書き込めませんでした。', error);
        }
        if (!isLatest) {
            return error === null;
        }
        this.#writing.delete(id);
        if (error === null) {
            const hadFailure = this.#failedIds.delete(id);
            const wasWriteFailed = this.#issue === 'writeFailed';
            this.#clearWriteIssueIfSettled();
            if (hadFailure || wasWriteFailed !== (this.#issue === 'writeFailed')) {
                this.#notifyChange();
            }
            return true;
        }
        if (this.#records.has(id)) {
            this.#dirtyIds.add(id);
            this.#failedIds.add(id);
        }
        this.#markWriteFailed();
        this.#notifyChange();
        return false;
    }

    /**
     * 自分の処理（開く・作る・名前の変更・削除・プロジェクトの削除）の終わり：`#isBusy` を偽にし、プロジェクトに追いつき、通知する（この順）。
     * @returns {void}
     */
    #finishProcess() {
        this.#isBusy = false;
        this.#reconcileSafely();
        this.#notifyChange();
    }

    /**
     * `#reconcile()` を、予期しない例外を警告にとどめて呼ぶ。
     * @returns {void}
     */
    #reconcileSafely() {
        try {
            this.#reconcile();
        } catch (error) {
            console.warn('CharacterLibrary: プロジェクトに追いつく処理で予期しないエラーが発生しました。', error);
        }
    }

    /**
     * 開いているプロジェクトに追いつく（手順はクラスのJSDoc「プロジェクトに追いつく」）。通知は呼ぶ側が行う。
     * @returns {void}
     */
    #reconcile() {
        if (this.#isLoading || this.#isBusy || this.#isErasing || this.#canvasLoading
            || this.#openCanvasName === null || this.#projectId === null) {
            return;
        }
        const projectId = this.#projectId;
        if (this.#isSettled(projectId)) {
            return;
        }
        void this.flushPendingSave();
        const nextId = resolveOpenCharacterId({
            characters: this.#visibleSummaries(),
            projects: this.#projects,
            projectId,
            preferredId: this.#lastOpenedIds.get(projectId)
        });
        this.#enterCharacter(projectId, nextId);
    }

    /**
     * `projectId` のプロジェクトに入っていて、開いているキャラクターがそこにある（開いていなければ、そこにキャラクターが無い）か。
     * @param {string} projectId - プロジェクトの識別子
     * @returns {boolean}
     */
    #isSettled(projectId) {
        if (this.#enteredProjectId !== projectId) {
            return false;
        }
        const listed = this.#listCharacterIdsOfProject(projectId);
        return this.#openId === null ? listed.length === 0 : listed.includes(this.#openId);
    }

    /**
     * 自動保存のタイマーを解く。
     * @returns {void}
     */
    #clearSaveTimer() {
        if (this.#saveTimer !== null) {
            clearTimeout(this.#saveTimer);
            this.#saveTimer = null;
        }
    }

    /**
     * 登録されたすべてのリスナーに変更を通知する。リスナーごとに例外を捕捉して `console.warn` し、残りのリスナーへの通知を続ける。
     * @returns {void}
     */
    #notifyChange() {
        for (const listener of this.#listeners) {
            try {
                listener();
            } catch (error) {
                console.warn('CharacterLibrary: 変更通知のリスナーで例外が発生しました。', error);
            }
        }
    }
}
