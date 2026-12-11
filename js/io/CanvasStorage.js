/**
 * 責務：ブラウザ内保存先（IndexedDB）へのキャンバス記録・最後に開いていたキャンバスの識別子（全体とプロジェクトごと）・キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所）と開閉・書き出していない変更の印の読み書きを担う。
 * IndexedDBのAPIを呼ぶのは本モジュールと、下絵の記録（別のデータベース）の`UnderlayStorage`だけ。作業データの中身は解釈しない。
 */

/**
 * ブラウザ内保存先（IndexedDB）の設定（唯一の定義箇所。exportしない）。
 *
 * - databaseName: データベース名。
 * - databaseVersion: データベースの版。現時点は版1のみ。
 * - canvasStoreName: キャンバス記録のオブジェクトストア名（`keyPath: 'id'`）。
 * - metaStoreName: 補助情報のオブジェクトストア名（キーは外部指定の文字列）。
 * - lastOpenedKey: metaストア内の「最後に開いていたキャンバスの識別子」のキー。
 * - canvasTreeKey: metaストア内の「キャンバスの一覧の構成（プロジェクト・フォルダ・置き場所）」のキー。
 * - collapsedNodeIdsKey: metaストア内の「閉じているプロジェクト・フォルダの識別子の配列」のキー。
 * - projectLastOpenedKey: metaストア内の「プロジェクトごとの最後に開いていたキャンバスの識別子（プロジェクトの識別子→キャンバスの識別子のオブジェクト）」のキー。
 * - unexportedCanvasIdsKey: metaストア内の「書き出していない変更の印のあるキャンバスの識別子の配列」のキー。
 *
 * 他のタブが古い版でデータベースを開いている場合の`onversionchange`は扱っていない
 * （版を上げるときは、自タブの接続を閉じる処理を足すこと）。
 *
 * 版を上げる手順:
 *   1. databaseVersionを+1する
 *   2. `#handleUpgrade`に、`event.oldVersion`に応じた旧版からの移行処理（ストアの追加・インデックスの作成等）を追加する
 *      （版1のストア作成は「無ければ作成」のため、旧版から順に適用されるよう条件を書くこと）
 * @type {Readonly<{databaseName: string, databaseVersion: number, canvasStoreName: string, metaStoreName: string, lastOpenedKey: string, canvasTreeKey: string, collapsedNodeIdsKey: string, projectLastOpenedKey: string, unexportedCanvasIdsKey: string}>}
 */
const STORAGE_CONFIG = Object.freeze({
    databaseName: 'oz-vector-editor',
    databaseVersion: 1,
    canvasStoreName: 'canvases',
    metaStoreName: 'meta',
    lastOpenedKey: 'lastOpenedCanvasId',
    canvasTreeKey: 'canvasTree',
    collapsedNodeIdsKey: 'canvasTreeCollapsed',
    projectLastOpenedKey: 'projectLastOpenedCanvasIds',
    unexportedCanvasIdsKey: 'unexportedCanvasIds'
});

/**
 * キャンバスの一覧の構成（プロジェクト・フォルダ・キャンバスの置き場所）。
 * 本モジュールは中身を解釈しない不透明な値（形の正本は`edit/CanvasTreeRules.js`の`CanvasTree`）。
 * @typedef {Object} CanvasTreeData
 */

/**
 * キャンバス記録：1つのキャンバスの保存単位。
 *
 * 保存しないもの：Undo/Redoの履歴、選択集合・ホバー・作成中の図形・選択矩形、ビュー変換（倍率・表示位置）、
 * クリップボード、操作モード、選んでいるフォルダ、描き込む先、頂点の選択、吸い付きの表示、
 * 新しく描く図形のスタイル（直前に使った値）、表示の状態（アウトライン・背景・グリッド・左右のパネルの表示）、
 * スナップの設定（ON/OFF・単位）、基準点、比率の鍵、その行だけの表示にする前の表示の記憶。
 *
 * `document`は本モジュールでは中身を解釈せず、不透明なオブジェクトとしてそのまま保存先と受け渡す
 * （読み込み・旧版のマイグレーションは呼び出し側がDocumentSerializerを通して行う）。
 * `id`も不透明なキーとして扱い、形式を解釈しない（採番は呼び出し側の責務）。
 * @typedef {Object} CanvasRecord
 * @property {string} id キャンバスの識別子
 * @property {string} name キャンバス名
 * @property {number} updatedAt 最終更新日時（`Date.now()`のミリ秒）
 * @property {Object} document 作業データ形式のオブジェクト（`DocumentSerializer.serialize`の戻り値。版番号を含む）
 */

/**
 * ブラウザ内保存先（IndexedDB）への読み書きを行うクラス。
 *
 * 公開APIはいずれもPromiseを返し、失敗時はrejectする（捕捉・利用者への表示は呼び出し側の責務）。
 * `open()`が完了する前の読み書きの呼び出しはrejectする。
 *
 * IndexedDBはオリジン単位のため、`file://`で開いた場合・ローカルサーバー経由で開いた場合・ポート番号が違う場合は、別のキャンバス一覧になる。
 * 複数のタブで同時に開いた場合の整合は扱わない（後から書き込んだ側が残る）。
 *
 * 書き込み順序の保証:
 *   すべての読み書きは、メソッドの呼び出し時点で同期的にトランザクションを生成する（内部で`await`を挟まない）。
 *   IndexedDBは範囲が重なるreadwriteトランザクションを生成順に実行するため、書き込みは呼び出し順に反映される
 *   （記録と補助情報の2つのストアにまたがるトランザクションも同じ）
 *   （呼び出し側（CanvasLibrary）の保存と切り替え・削除の順序保証はこの性質に依存する）。
 *   `clearAll()`もこの性質に従い、呼び出し前に作られた書き込みは先に実行されて消え、呼び出し後の読み書きは閉じた状態でrejectされる。
 *
 * 依存の制約:
 *   - importを持たない。DOM・図形種別・図形固有のプロパティ名・作業データ形式の知識を持たない。
 */
export class CanvasStorage {
    /**
     * 開いたデータベース。`open()`の成功前は`null`。
     * @type {IDBDatabase|null}
     */
    #db = null;

    /**
     * 進行中または完了済みの`open()`のPromise（2回目以降の呼び出しで同じものを返すため）。失敗時は`null`へ戻す。
     * @type {Promise<void>|null}
     */
    #openPromise = null;

    /**
     * `clearAll()`を呼んだ後は`true`（閉じた状態）。以後の読み書きはrejectする。再読み込みまで戻らない。
     * @type {boolean}
     */
    #isClosed = false;

    /**
     * データベースを開く（ストアが無ければ作成する）。2回目以降の呼び出しは何もしない（同じPromiseを返す）。
     * `indexedDB`が使えない環境・開くことに失敗した場合（プライベートブラウズ等）はrejectする。
     * @returns {Promise<void>}
     */
    open() {
        if (this.#openPromise) {
            return this.#openPromise;
        }
        this.#openPromise = new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined' || !indexedDB) {
                reject(new Error('このブラウザではIndexedDBを利用できません。'));
                return;
            }
            let request;
            try {
                request = indexedDB.open(STORAGE_CONFIG.databaseName, STORAGE_CONFIG.databaseVersion);
            } catch (error) {
                reject(error);
                return;
            }
            request.onupgradeneeded = (event) => {
                this.#handleUpgrade(request.result, event);
            };
            request.onblocked = () => {
                console.warn('CanvasStorage: 他のタブがデータベースを使用中のため、開く処理が待機しています。');
            };
            request.onsuccess = () => {
                this.#db = request.result;
                resolve();
            };
            request.onerror = () => {
                reject(request.error || new Error('データベースを開けませんでした。'));
            };
        });
        this.#openPromise.catch(() => {
            this.#openPromise = null;
        });
        return this.#openPromise;
    }

    /**
     * 保存されているすべてのキャンバス記録を読み出す（並び順は保証しない。内容の検証は呼び出し側の責務）。
     * @returns {Promise<CanvasRecord[]>}
     */
    getAllRecords() {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.canvasStoreName).getAll();
            return () => (Array.isArray(request.result) ? request.result : []);
        });
    }

    /**
     * 指定した識別子のキャンバス記録を読み出す。
     * @param {string} id キャンバスの識別子
     * @returns {Promise<CanvasRecord|null>} 記録が無ければ`null`
     */
    getRecord(id) {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.canvasStoreName).get(id);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * キャンバス記録全体を書き込む（新規・上書き兼用）。
     * @param {CanvasRecord} record 書き込む記録
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    putRecord(record) {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.canvasStoreName).put(record);
            return () => undefined;
        });
    }

    /**
     * キャンバス記録の名前のみを変更する（`updatedAt`・`document`は変えない）。
     * 1つのreadwriteトランザクション内で読み出し→名前の変更→書き込みを行う。
     * @param {string} id キャンバスの識別子
     * @param {string} name 新しいキャンバス名（検証は呼び出し側の責務）
     * @returns {Promise<boolean>} 記録が見つかり変更した場合`true`、記録が無ければ`false`
     */
    renameRecord(id, name) {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName], 'readwrite', (transaction) => {
            const store = transaction.objectStore(STORAGE_CONFIG.canvasStoreName);
            const request = store.get(id);
            let found = false;
            request.onsuccess = () => {
                const record = request.result;
                if (record === undefined || record === null || typeof record !== 'object') {
                    return;
                }
                found = true;
                store.put({ ...record, name });
            };
            return () => found;
        });
    }

    /**
     * 最後に開いていたキャンバスの識別子を読み出す。
     * @returns {Promise<string|null>} 保存されていない（または文字列でない）場合は`null`
     */
    getLastOpenedId() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.lastOpenedKey);
            return () => (typeof request.result === 'string' ? request.result : null);
        });
    }

    /**
     * 最後に開いていたキャンバスの識別子を書き込む。
     * @param {string} id キャンバスの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setLastOpenedId(id) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put(id, STORAGE_CONFIG.lastOpenedKey);
            return () => undefined;
        });
    }

    /**
     * 保存されているキャンバスの一覧の構成（プロジェクト・フォルダ・置き場所）を読み出す。検証は呼び出し側の責務。
     * @returns {Promise<CanvasTreeData|null>} 保存されていなければ`null`
     */
    getCanvasTree() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.canvasTreeKey);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * 閉じているプロジェクト・フォルダの識別子の配列を読み出す。検証は呼び出し側の責務。
     * @returns {Promise<unknown|null>} 保存されていなければ`null`
     */
    getCollapsedNodeIds() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.collapsedNodeIdsKey);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * 閉じているプロジェクト・フォルダの識別子の配列を書き込む。
     * @param {string[]} ids 閉じているプロジェクト・フォルダの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setCollapsedNodeIds(ids) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put(ids, STORAGE_CONFIG.collapsedNodeIdsKey);
            return () => undefined;
        });
    }

    /**
     * プロジェクトごとの最後に開いていたキャンバスの識別子（プロジェクトの識別子→キャンバスの識別子のオブジェクト）を読み出す。
     * 検証は呼び出し側の責務。
     * @returns {Promise<unknown|null>} 保存されていなければ`null`
     */
    getProjectLastOpenedIds() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.projectLastOpenedKey);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * プロジェクトごとの最後に開いていたキャンバスの識別子を書き込む。
     * @param {Object<string, string>} ids プロジェクトの識別子→キャンバスの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setProjectLastOpenedIds(ids) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put(ids, STORAGE_CONFIG.projectLastOpenedKey);
            return () => undefined;
        });
    }

    /**
     * 書き出していない変更の印のあるキャンバスの識別子の配列を読み出す。検証は呼び出し側の責務。
     * @returns {Promise<unknown|null>} 保存されていなければ`null`
     */
    getUnexportedCanvasIds() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.unexportedCanvasIdsKey);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * 書き出していない変更の印のあるキャンバスの識別子の配列を書き込む（毎回、印の集合の全体を書く）。
     * @param {string[]} ids 印のあるキャンバスの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setUnexportedCanvasIds(ids) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put(ids, STORAGE_CONFIG.unexportedCanvasIdsKey);
            return () => undefined;
        });
    }

    /**
     * 構成の書き込みと、複数のキャンバス記録の削除・書き込みを、1つのトランザクションでまとめて行う。
     * 処理の順は、`deleteRecordIds`の削除、`putRecords`の書き込み、`tree`の書き込み。
     * どれかが失敗すれば全体が中断されrejectする（一部だけ変わった状態を残さない）。
     * @param {Object} change 変更の内容
     * @param {CanvasTreeData} change.tree 書き込む構成
     * @param {CanvasRecord[]} [change.putRecords] 書き込む記録
     * @param {string[]} [change.deleteRecordIds] 削除する記録の識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    commitTreeChange({ tree, putRecords = [], deleteRecordIds = [] }) {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName, STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            const canvasStore = transaction.objectStore(STORAGE_CONFIG.canvasStoreName);
            for (const id of deleteRecordIds) {
                canvasStore.delete(id);
            }
            for (const record of putRecords) {
                canvasStore.put(record);
            }
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put(tree, STORAGE_CONFIG.canvasTreeKey);
            return () => undefined;
        });
    }

    /**
     * キャンバス記録の書き込みと、保存されている構成の更新を、1つのトランザクションで行う。
     * 使い手は、置き場所がまだ構成に書かれていないキャンバスの記録を書く`CanvasLibrary`の自動保存
     * （記録と置き場所を同じトランザクションで書くためにある）。
     * 記録を書き、同じトランザクションの中で保存されている構成を読み、`updateTree`の戻り値が`null`でなければ構成として書く。
     * `updateTree`が例外を投げたらトランザクション全体を中断する（記録も書かれずrejectする）。
     * 本モジュールは構成の中身を解釈しない。
     * @param {CanvasRecord} record 書き込む記録
     * @param {(stored: CanvasTreeData|null) => (CanvasTreeData|null)} updateTree 保存されている構成（無ければ`null`）から、書く構成（書かないなら`null`）を返す関数
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    putRecordWithTreeUpdate(record, updateTree) {
        return this.#runTransaction([STORAGE_CONFIG.canvasStoreName, STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.canvasStoreName).put(record);
            const metaStore = transaction.objectStore(STORAGE_CONFIG.metaStoreName);
            const request = metaStore.get(STORAGE_CONFIG.canvasTreeKey);
            request.onsuccess = () => {
                try {
                    const stored = request.result === undefined ? null : request.result;
                    const next = updateTree(stored);
                    if (next !== null) {
                        metaStore.put(next, STORAGE_CONFIG.canvasTreeKey);
                    }
                } catch (error) {
                    try {
                        transaction.abort();
                    } catch (abortError) {
                        void abortError;
                    }
                }
            };
            return () => undefined;
        });
    }

    /**
     * 保存しているものをすべて消す（記録・構成・開閉・最後に開いていたキャンバス（全体とプロジェクトごと）・書き出していない変更の印）。
     * データベースは消さず、`canvases`・`meta`の2つのストアの中身を1つのreadwriteトランザクションで`clear()`する
     * （データベースの版は1のまま。ほかのタブの接続に待たされない）。
     *
     * 消した後に書き戻させない保証：トランザクションを作ると同時に、この保存先を「閉じた」状態にする。
     * 以後の読み書き（`#runTransaction`を通るもの全部）はrejectする。再読み込みするまで閉じたままで、戻す口は無い。
     * トランザクションは呼び出し時点で同期的に作るので、これより前に作られた書き込みは先に実行され、まとめて消える。
     *
     * `open()`できていない（`#db`が無い）ときは、先に閉じた状態にしてから`open()`を試し、開ければ同じく消す
     * （`open()`は閉じた状態を見ない。接続を開くだけで書かない）。開けなければreject。
     * `indexedDB`が使えない環境は、消すものが無いので閉じた状態にして成功とする。
     * 2回目以降の呼び出し（失敗の後の再試行）も消しにいく。
     *
     * 使い手は`SavedDataEraser`（ほかの保存先の消去が失敗しても本メソッドは呼ばれ、本メソッドが失敗してもほかの保存先の消去は試される）。
     * @returns {Promise<void>} 消去のトランザクションの完了で解決する。失敗はreject
     */
    clearAll() {
        if (typeof indexedDB === 'undefined' || !indexedDB) {
            this.#isClosed = true;
            return Promise.resolve();
        }
        const stores = [STORAGE_CONFIG.canvasStoreName, STORAGE_CONFIG.metaStoreName];
        const clearStores = (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.canvasStoreName).clear();
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).clear();
            return () => undefined;
        };
        if (this.#db) {
            const cleared = this.#transact(stores, 'readwrite', clearStores);
            this.#isClosed = true;
            return cleared;
        }
        this.#isClosed = true;
        return this.open().then(() => this.#transact(stores, 'readwrite', clearStores));
    }

    /**
     * データベースの版の更新時に、無いオブジェクトストアを作成する（現時点は版1のストア作成のみ）。
     * 版を上げる場合は、`event.oldVersion`に応じた移行処理をここへ追加する（STORAGE_CONFIGのJSDoc参照）。
     * @param {IDBDatabase} db 更新中のデータベース
     * @param {IDBVersionChangeEvent} event 版の更新イベント
     * @returns {void}
     */
    #handleUpgrade(db, event) {
        void event;
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.canvasStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.canvasStoreName, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.metaStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.metaStoreName);
        }
    }

    /**
     * トランザクションを呼び出し時点で同期的に生成して要求を発行し、トランザクションの完了をPromiseへ包む。
     * `operate`は生成したトランザクションへ要求を発行し、完了時に結果を返す関数を返す。
     * 完了（`oncomplete`）で結果を返して解決し、`onerror`/`onabort`でrejectする。
     * `open()`の完了前・トランザクションの生成に失敗した場合はrejectする。
     * `clearAll()`の後（閉じた状態）もrejectする（消した後に書き戻させない保証）。閉じた判定を持たない口は`#transact`。
     * @template T
     * @param {string[]} storeNames 対象のオブジェクトストア名
     * @param {IDBTransactionMode} mode `'readonly'`または`'readwrite'`
     * @param {(transaction: IDBTransaction) => (() => T)} operate 要求の発行と結果の取り出し関数の生成
     * @returns {Promise<T>}
     */
    #runTransaction(storeNames, mode, operate) {
        if (this.#isClosed) {
            return Promise.reject(new Error('CanvasStorage: すべて消去した後の読み書きは行えません。'));
        }
        return this.#transact(storeNames, mode, operate);
    }

    /**
     * `#runTransaction`の本体（閉じた状態を見ない）。`clearAll()`だけが、閉じた状態にしたあとの消去のために直接呼ぶ。
     * トランザクションは呼び出し時点で同期的に生成する。
     * @template T
     * @param {string[]} storeNames 対象のオブジェクトストア名
     * @param {IDBTransactionMode} mode `'readonly'`または`'readwrite'`
     * @param {(transaction: IDBTransaction) => (() => T)} operate 要求の発行と結果の取り出し関数の生成
     * @returns {Promise<T>}
     */
    #transact(storeNames, mode, operate) {
        if (!this.#db) {
            return Promise.reject(new Error('CanvasStorage: open()の完了前に読み書きは行えません。'));
        }
        let transaction;
        let readResult;
        try {
            transaction = this.#db.transaction(storeNames, mode);
            readResult = operate(transaction);
        } catch (error) {
            if (transaction) {
                try {
                    transaction.abort();
                } catch (abortError) {
                    void abortError;
                }
            }
            return Promise.reject(error);
        }
        return new Promise((resolve, reject) => {
            transaction.oncomplete = () => {
                resolve(readResult());
            };
            transaction.onerror = () => {
                reject(transaction.error || new Error('CanvasStorage: 読み書きに失敗しました。'));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error('CanvasStorage: 読み書きが中断されました。'));
            };
        });
    }
}
