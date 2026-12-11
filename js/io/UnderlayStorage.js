/**
 * 責務：ブラウザ内保存先（IndexedDB。キャンバスの記録とは別のデータベース）への下絵の記録の読み書きを担う。
 * 記録はキャンバスの識別子ごとの画像と位置・倍率・不透明度。DOM・作業データの形式を知らず、識別子・画像は不透明に扱う。
 */

/**
 * 下絵の保存先（IndexedDB）の設定（唯一の定義箇所。exportしない）。
 *
 * - databaseName: データベース名。
 * - databaseVersion: データベースの版。現時点は版1のみ。
 * - storeName: 下絵の記録のオブジェクトストア名（`keyPath: 'canvasId'`）。
 *
 * キャンバスの記録のデータベース（`oz-vector-editor`）とは別にしている理由：
 * あちらの版を上げると、`onversionchange`を扱わない古いタブの自動保存を巻き込むため。
 *
 * 版を上げる手順:
 *   1. databaseVersionを+1する
 *   2. `#handleUpgrade`に、`event.oldVersion`に応じた旧版からの移行処理（ストアの追加・インデックスの作成等）を追加する
 *      （版1のストア作成は「無ければ作成」のため、旧版から順に適用されるよう条件を書くこと）
 * @type {Readonly<{databaseName: string, databaseVersion: number, storeName: string}>}
 */
const STORAGE_CONFIG = Object.freeze({
    databaseName: 'oz-vector-editor-underlay',
    databaseVersion: 1,
    storeName: 'underlays'
});

/**
 * 下絵の記録：1つのキャンバスの下絵の保存単位。
 *
 * 値の受理（倍率・不透明度の範囲など）は呼び出し側の責務で、本モジュールは検証しない。
 * `canvasId`は不透明なキーとして扱い、形式を解釈しない。
 * @typedef {Object} UnderlayRecord
 * @property {string} canvasId キャンバスの識別子
 * @property {Blob} blob 読み込んだ画像そのまま（描き直さない）
 * @property {number} x 画像の左上のワールドX座標
 * @property {number} y 画像の左上のワールドY座標
 * @property {number} scale 倍率（%）
 * @property {number} opacity 不透明度（%）
 */

/**
 * 下絵の保存先（IndexedDB）への読み書きを行うクラス。
 *
 * 公開APIはいずれもPromiseを返し、失敗時はrejectする（捕捉・利用者への表示は呼び出し側の責務）。
 * `open()`が完了する前の読み書きの呼び出しはrejectする。
 *
 * IndexedDBはオリジン単位のため、`file://`で開いた場合・ローカルサーバー経由で開いた場合・ポート番号が違う場合は、別の保存先になる。
 * 複数のタブで同時に開いた場合の整合は扱わない（後から書き込んだ側が残る）。
 * ほかのタブが版を上げようとしたときは、自タブの接続を閉じ、次の呼び出しで開き直す。
 *
 * 書き込み順序の保証:
 *   すべての読み書きは、メソッドの呼び出し時点で同期的にトランザクションを生成する（内部で`await`を挟まない）。
 *   IndexedDBは範囲が重なるreadwriteトランザクションを生成順に実行するため、書き込みは呼び出し順に反映される。
 *   `clearAll()`もこの性質に従い、呼び出し前に作られた書き込みは先に実行されて消え、呼び出し後の読み書きは閉じた状態でrejectされる。
 *
 * 依存の制約:
 *   - importを持たない。DOM・作業データ形式の知識を持たない。
 */
export class UnderlayStorage {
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
                console.warn('UnderlayStorage: 他のタブがデータベースを使用中のため、開く処理が待機しています。');
            };
            request.onsuccess = () => {
                const db = request.result;
                db.onversionchange = () => {
                    db.close();
                    this.#db = null;
                    this.#openPromise = null;
                };
                this.#db = db;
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
     * 指定したキャンバスの下絵の記録を読み出す。
     * @param {string} canvasId キャンバスの識別子
     * @returns {Promise<UnderlayRecord|null>} 記録が無ければ`null`
     */
    getRecord(canvasId) {
        return this.#runTransaction([STORAGE_CONFIG.storeName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.storeName).get(canvasId);
            return () => (request.result === undefined ? null : request.result);
        });
    }

    /**
     * 下絵の記録全体を書き込む（新規・上書き兼用）。
     * @param {UnderlayRecord} record 書き込む記録
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    putRecord(record) {
        return this.#runTransaction([STORAGE_CONFIG.storeName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.storeName).put(record);
            return () => undefined;
        });
    }

    /**
     * 指定したキャンバスの下絵の記録を削除する（記録が無くても成功として解決する）。
     * @param {string} canvasId キャンバスの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    deleteRecord(canvasId) {
        return this.#runTransaction([STORAGE_CONFIG.storeName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.storeName).delete(canvasId);
            return () => undefined;
        });
    }

    /**
     * 指定した識別子の一覧に無いキャンバスの下絵の記録をすべて削除する。
     * 1つのreadwriteトランザクション内で、キーの読み出しと削除を行う。
     * @param {string[]} keepIds 残すキャンバスの識別子の配列
     * @returns {Promise<number>} 削除した記録の数
     */
    deleteRecordsExcept(keepIds) {
        return this.#runTransaction([STORAGE_CONFIG.storeName], 'readwrite', (transaction) => {
            const store = transaction.objectStore(STORAGE_CONFIG.storeName);
            const keep = new Set(keepIds);
            let deleted = 0;
            const request = store.getAllKeys();
            request.onsuccess = () => {
                const keys = Array.isArray(request.result) ? request.result : [];
                for (const key of keys) {
                    if (!keep.has(key)) {
                        store.delete(key);
                        deleted += 1;
                    }
                }
            };
            return () => deleted;
        });
    }

    /**
     * 保存しているすべてのキャンバスの下絵の記録を消す。
     * データベースは消さず、`underlays`のストアの中身を1つのreadwriteトランザクションで`clear()`する（版は1のまま）。
     *
     * 消した後に書き戻させない保証：トランザクションを作ると同時に、この保存先を「閉じた」状態にする。
     * 以後の読み書き（`#runTransaction`を通るもの全部）はrejectする（`UnderlayController`の書き込みは`await storage.open()`の後に口を呼ぶので、
     * 消去の後に呼ばれた書き込みはrejectされ、書き戻さない）。再読み込みするまで閉じたままで、戻す口は無い。
     * トランザクションは呼び出し時点で同期的に作るので、これより前に作られた書き込みは先に実行され、まとめて消える。
     *
     * `open()`できていない（`#db`が無い）ときは、先に閉じた状態にしてから`open()`を試し、開ければ同じく消す。開けなければreject。
     * `indexedDB`が使えない環境は、消すものが無いので閉じた状態にして成功とする。2回目以降の呼び出し（失敗の後の再試行）も消しにいく。
     *
     * 使い手は`SavedDataEraser`（ほかの保存先の消去が失敗しても本メソッドは呼ばれ、本メソッドが失敗してもほかの保存先の消去は試される）。
     * @returns {Promise<void>} 消去のトランザクションの完了で解決する。失敗はreject
     */
    clearAll() {
        if (typeof indexedDB === 'undefined' || !indexedDB) {
            this.#isClosed = true;
            return Promise.resolve();
        }
        const stores = [STORAGE_CONFIG.storeName];
        const clearStores = (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.storeName).clear();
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
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.storeName)) {
            db.createObjectStore(STORAGE_CONFIG.storeName, { keyPath: 'canvasId' });
        }
    }

    /**
     * トランザクションを呼び出し時点で同期的に生成して要求を発行し、トランザクションの完了をPromiseへ包む。
     * `operate`は生成したトランザクションへ要求を発行し、完了時に結果を返す関数を返す。
     * 完了（`oncomplete`）で結果を返して解決し、`onerror`/`onabort`でrejectする。
     * `open()`の完了前・トランザクションの生成に失敗した場合はrejectする。
     * `clearAll()`の後（閉じた状態）もrejectする（消した後に書き戻させない保証。`open()`し直されても同じ）。閉じた判定を持たない口は`#transact`。
     * @template T
     * @param {string[]} storeNames 対象のオブジェクトストア名
     * @param {IDBTransactionMode} mode `'readonly'`または`'readwrite'`
     * @param {(transaction: IDBTransaction) => (() => T)} operate 要求の発行と結果の取り出し関数の生成
     * @returns {Promise<T>}
     */
    #runTransaction(storeNames, mode, operate) {
        if (this.#isClosed) {
            return Promise.reject(new Error('UnderlayStorage: すべて消去した後の読み書きは行えません。'));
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
            return Promise.reject(new Error('UnderlayStorage: open()の完了前に読み書きは行えません。'));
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
                reject(transaction.error || new Error('UnderlayStorage: 読み書きに失敗しました。'));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error('UnderlayStorage: 読み書きが中断されました。'));
            };
        });
    }
}
