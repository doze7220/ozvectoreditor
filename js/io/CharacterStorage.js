/**
 * 責務：ブラウザ内保存先（IndexedDB。キャンバス・下絵とは別のデータベース）へのキャラクターの記録と、プロジェクトごとの最後に開いていたキャラクターの識別子・書き出したときの名前と中身の控え（不透明なオブジェクト）の読み書きを担う。
 * DOM・記録の中身の形式を知らず、記録は不透明に扱う。
 */

/**
 * キャラクターの保存先（IndexedDB）の設定（唯一の定義。exportしない）。
 *
 * - databaseName: データベース名。
 * - databaseVersion: データベースの版。現時点は版1のみ。
 * - recordStoreName: キャラクターの記録のオブジェクトストア名（`keyPath: 'id'`）。
 * - metaStoreName: 覚えの値のオブジェクトストア名（`keyPath: 'key'`。`{ key, value }`を持つ）。
 * - lastOpenedKey: `meta`に置く、プロジェクトの識別子 → 最後に開いていたキャラクターの識別子のオブジェクトのキー。
 * - exportedMarksKey: `meta`に置く、キャラクターの識別子 → 書き出したときの名前と中身の控え（文字列）のオブジェクトのキー（中身の形式は本クラスは知らない。同じ`meta`ストアのキーを足すだけなので版は上げない）。
 *
 * キャンバスの記録のデータベース（`oz-vector-editor`）・下絵のデータベース（`oz-vector-editor-underlay`）とは別にしている理由：
 * それらの版を上げると、`onversionchange`を扱わない古いタブの自動保存を巻き込むため。
 *
 * 版を上げる手順:
 *   1. databaseVersionを+1する
 *   2. `#handleUpgrade`に、`event.oldVersion`に応じた旧版からの移行処理を追加する
 *      （版1のストア作成は「無ければ作成」のため、旧版から順に適用されるよう条件を書くこと）
 * @type {Readonly<{databaseName: string, databaseVersion: number, recordStoreName: string, metaStoreName: string, lastOpenedKey: string, exportedMarksKey: string}>}
 */
const STORAGE_CONFIG = Object.freeze({
    databaseName: 'oz-vector-editor-characters',
    databaseVersion: 1,
    recordStoreName: 'characters',
    metaStoreName: 'meta',
    lastOpenedKey: 'lastOpenedCharacterIds',
    exportedMarksKey: 'exportedCharacterMarks'
});

/**
 * キャラクターの保存先（IndexedDB）への読み書きを行うクラス。
 *
 * 公開APIはいずれもPromiseを返し、失敗時はrejectする（捕捉・利用者への表示は呼び出し側の責務）。
 * `open()`が完了する前の読み書きの呼び出しはrejectする。
 * 記録の中身は検証しない（読み取りは`CharacterSerializer`の責務）。読めない記録も`getAllRecords()`は返し、消さない・書き換えない。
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
 *   - importを持たない。DOM・記録の形式の知識を持たない。
 */
export class CharacterStorage {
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
                console.warn('CharacterStorage: 他のタブがデータベースを使用中のため、開く処理が待機しています。');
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
     * 保存しているすべてのキャラクターの記録を読み出す（読めない記録も含め、中身を検証せずそのまま返す）。
     * @returns {Promise<Array<*>>}
     */
    getAllRecords() {
        return this.#runTransaction([STORAGE_CONFIG.recordStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.recordStoreName).getAll();
            return () => (Array.isArray(request.result) ? request.result : []);
        });
    }

    /**
     * キャラクターの記録全体を書き込む（新規・上書き兼用。`record.id`がキー）。
     * @param {Object} record 書き込む記録（`id`を持つこと）
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    putRecord(record) {
        return this.#runTransaction([STORAGE_CONFIG.recordStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.recordStoreName).put(record);
            return () => undefined;
        });
    }

    /**
     * 指定した識別子のキャラクターの記録を、1つのトランザクションで削除する（無い識別子があっても成功として解決する。空の並びなら何もしない）。
     * @param {string[]} ids 削除する記録の識別子の並び
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    deleteRecords(ids) {
        return this.#runTransaction([STORAGE_CONFIG.recordStoreName], 'readwrite', (transaction) => {
            const store = transaction.objectStore(STORAGE_CONFIG.recordStoreName);
            for (const id of ids) {
                store.delete(id);
            }
            return () => undefined;
        });
    }

    /**
     * プロジェクトごとの、最後に開いていたキャラクターの識別子を読み出す。
     * @returns {Promise<Object<string, string>>} プロジェクトの識別子 → キャラクターの識別子。覚えが無い・オブジェクトでないときは空のオブジェクト
     */
    getLastOpenedIds() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.lastOpenedKey);
            return () => {
                const entry = request.result;
                const value = entry && typeof entry === 'object' ? entry.value : null;
                return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
            };
        });
    }

    /**
     * プロジェクトごとの、最後に開いていたキャラクターの識別子を書き込む（全体を置き換える）。
     * @param {Object<string, string>} ids プロジェクトの識別子 → キャラクターの識別子
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setLastOpenedIds(ids) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put({ key: STORAGE_CONFIG.lastOpenedKey, value: ids });
            return () => undefined;
        });
    }

    /**
     * キャラクターごとの、書き出したときの名前と中身の控えを読み出す（中身は解釈しない）。
     * @returns {Promise<Object>} キャラクターの識別子 → 控え。覚えが無い・オブジェクトでないときは空のオブジェクト
     */
    getExportedCharacterMarks() {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.metaStoreName).get(STORAGE_CONFIG.exportedMarksKey);
            return () => {
                const entry = request.result;
                const value = entry && typeof entry === 'object' ? entry.value : null;
                return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
            };
        });
    }

    /**
     * キャラクターごとの、書き出したときの名前と中身の控えを書き込む（全体を置き換える）。
     * @param {Object} marks キャラクターの識別子 → 控え
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    setExportedCharacterMarks(marks) {
        return this.#runTransaction([STORAGE_CONFIG.metaStoreName], 'readwrite', (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.metaStoreName).put({ key: STORAGE_CONFIG.exportedMarksKey, value: marks });
            return () => undefined;
        });
    }

    /**
     * 保存しているすべてのキャラクターの記録と覚えを消す。
     * データベースは消さず、2つのストアの中身を1つのreadwriteトランザクションで`clear()`する（版は1のまま）。
     *
     * 消した後に書き戻させない保証：トランザクションを作ると同時に、この保存先を「閉じた」状態にする。
     * 以後の読み書き（`#runTransaction`を通るもの全部）はrejectする。再読み込みするまで閉じたままで、戻す口は無い。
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
        const stores = [STORAGE_CONFIG.recordStoreName, STORAGE_CONFIG.metaStoreName];
        const clearStores = (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.recordStoreName).clear();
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
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.recordStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.recordStoreName, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.metaStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.metaStoreName, { keyPath: 'key' });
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
            return Promise.reject(new Error('CharacterStorage: すべて消去した後の読み書きは行えません。'));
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
            return Promise.reject(new Error('CharacterStorage: open()の完了前に読み書きは行えません。'));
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
                reject(transaction.error || new Error('CharacterStorage: 読み書きに失敗しました。'));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error('CharacterStorage: 読み書きが中断されました。'));
            };
        });
    }
}
