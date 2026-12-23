/**
 * 責務：ブラウザ内保存先（IndexedDB。ほかの保存先とは別のデータベース）への、音の軽い値と中身の読み書きを担う。
 * DOM・音のデータの形式を知らず、中身は不透明に扱う。
 */

/**
 * 音の保存先（IndexedDB）の設定（唯一の定義。exportしない）。
 *
 * - databaseName: データベース名。
 * - databaseVersion: データベースの版。現時点は版1のみ。
 * - summaryStoreName: 軽い値のオブジェクトストア名（`keyPath: 'id'`。値は`SoundStorageSummary`）。
 * - contentStoreName: 中身のオブジェクトストア名（`keyPath: 'id'`。`{ id, content }`を持つ）。
 *
 * キャンバス・下絵・キャラクターのデータベースとは別にしている理由：
 * それらの版を上げると、`onversionchange`を扱わない古いタブの自動保存を巻き込むため。
 *
 * ストアを2つに分けている理由：起動のときに全件を読むのは軽い値だけにし、
 * 大きい中身（数MBの音）は使うものを1件ずつ読むため。
 *
 * 版を上げる手順:
 *   1. databaseVersionを+1する
 *   2. `#handleUpgrade`に、`event.oldVersion`に応じた旧版からの移行処理を追加する
 *      （版1のストア作成は「無ければ作成」のため、旧版から順に適用されるよう条件を書くこと）
 * @type {Readonly<{databaseName: string, databaseVersion: number, summaryStoreName: string, contentStoreName: string}>}
 */
const STORAGE_CONFIG = Object.freeze({
    databaseName: 'oz-vector-editor-sounds',
    databaseVersion: 1,
    summaryStoreName: 'sounds',
    contentStoreName: 'contents'
});

/**
 * 保存する軽い値。
 * `js/sound/edit/SoundListRules.js`の`SoundSummary`と同じ形の二重定義（値を足す・変えるときは両方をそろえること）。
 * @typedef {Object} SoundStorageSummary
 * @property {string} id - 音の識別子
 * @property {string} projectId - プロジェクトの識別子
 * @property {string} name - 拡張子まで含むファイル名
 * @property {'chip'|'mp3'|'wav'} kind - 種類
 * @property {number} revision - 中身を書くたびに1増える数
 */

/**
 * 保存する中身。`chip`は文字列、`mp3`・`wav`は`Blob`。
 * @typedef {string|Blob} SoundStorageContent
 */

/**
 * 音の保存先（IndexedDB）への読み書きを行うクラス。
 *
 * 公開APIはいずれもPromiseを返し、失敗時はrejectする（捕捉・利用者への表示は呼び出し側の責務）。
 * `open()`が完了する前の読み書きの呼び出しはrejectする。
 *
 * 追加・差し替え・削除は、2つのストアを1つのreadwriteトランザクションで書く。
 * 途中で失敗（容量があふれたなど）すると全体が取り消され、前の軽い値と中身がそろって残る。
 *
 * 中身を全件読む口は作らない（全部の音を一度にメモリに持たないため）。中身は`getSoundWithContent`で1件ずつ読む。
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
 *   - importを持たない。DOM・音のデータの形式の知識を持たない。
 */
export class SoundStorage {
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
                console.warn('SoundStorage: 他のタブがデータベースを使用中のため、開く処理が待機しています。');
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
     * 保存しているすべての音の軽い値を読み出す（中身は読まない。値は検証せずそのまま返す）。
     * @returns {Promise<SoundStorageSummary[]>}
     */
    getAllSummaries() {
        return this.#runTransaction([STORAGE_CONFIG.summaryStoreName], 'readonly', (transaction) => {
            const request = transaction.objectStore(STORAGE_CONFIG.summaryStoreName).getAll();
            return () => (Array.isArray(request.result) ? request.result : []);
        });
    }

    /**
     * 音の軽い値と中身を、1つのトランザクションで書き込む（新規・差し替え兼用。`summary.id`がキー）。
     * 軽い値は`SoundStorageSummary`の項目だけを書く。
     * @param {SoundStorageSummary} summary 軽い値
     * @param {SoundStorageContent} content 中身
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    putSound(summary, content) {
        const stores = [STORAGE_CONFIG.summaryStoreName, STORAGE_CONFIG.contentStoreName];
        return this.#runTransaction(stores, 'readwrite', (transaction) => {
            const { id, projectId, name, kind, revision } = summary;
            transaction.objectStore(STORAGE_CONFIG.summaryStoreName).put({ id, projectId, name, kind, revision });
            transaction.objectStore(STORAGE_CONFIG.contentStoreName).put({ id, content });
            return () => undefined;
        });
    }

    /**
     * 指定した識別子の音の軽い値と中身を、1つのreadonlyトランザクションで読み出す
     * （`revision`と中身が食い違わないようにするため）。
     * @param {string} id 音の識別子
     * @returns {Promise<{summary: SoundStorageSummary, content: SoundStorageContent}|null>} どちらかが無ければ`null`
     */
    getSoundWithContent(id) {
        const stores = [STORAGE_CONFIG.summaryStoreName, STORAGE_CONFIG.contentStoreName];
        return this.#runTransaction(stores, 'readonly', (transaction) => {
            const summaryRequest = transaction.objectStore(STORAGE_CONFIG.summaryStoreName).get(id);
            const contentRequest = transaction.objectStore(STORAGE_CONFIG.contentStoreName).get(id);
            return () => {
                const summary = summaryRequest.result;
                const entry = contentRequest.result;
                return summary && entry ? { summary, content: entry.content } : null;
            };
        });
    }

    /**
     * 指定した識別子の音の軽い値と中身を、1つのトランザクションで削除する（無い識別子があっても成功として解決する。空の並びなら何もしない）。
     * @param {string[]} ids 削除する音の識別子の並び
     * @returns {Promise<void>} トランザクションの完了で解決する
     */
    deleteSounds(ids) {
        const stores = [STORAGE_CONFIG.summaryStoreName, STORAGE_CONFIG.contentStoreName];
        return this.#runTransaction(stores, 'readwrite', (transaction) => {
            const summaryStore = transaction.objectStore(STORAGE_CONFIG.summaryStoreName);
            const contentStore = transaction.objectStore(STORAGE_CONFIG.contentStoreName);
            for (const id of ids) {
                summaryStore.delete(id);
                contentStore.delete(id);
            }
            return () => undefined;
        });
    }

    /**
     * 保存しているすべての音の軽い値と中身を消す。
     * データベースは消さず、2つのストアの中身を1つのreadwriteトランザクションで`clear()`する（版は1のまま）。
     *
     * 消した後に書き戻させない保証：トランザクションを作ると同時に、この保存先を「閉じた」状態にする。
     * 以後の読み書き（`#runTransaction`を通るもの全部）はrejectする。再読み込みするまで閉じたままで、戻す口は無い。
     * トランザクションは呼び出し時点で同期的に作るので、これより前に作られた書き込みは先に実行され、まとめて消える。
     *
     * `open()`できていない（`#db`が無い）ときは、先に閉じた状態にしてから`open()`を試し、開ければ同じく消す。開けなければreject。
     * `indexedDB`が使えない環境は、消すものが無いので閉じた状態にして成功とする。2回目以降の呼び出し（失敗の後の再試行）も消しにいく。
     * @returns {Promise<void>} 消去のトランザクションの完了で解決する。失敗はreject
     */
    clearAll() {
        if (typeof indexedDB === 'undefined' || !indexedDB) {
            this.#isClosed = true;
            return Promise.resolve();
        }
        const stores = [STORAGE_CONFIG.summaryStoreName, STORAGE_CONFIG.contentStoreName];
        /**
         * 2つのストアの中身を消す要求を発行する。
         * @param {IDBTransaction} transaction 2つのストアを対象にしたreadwriteトランザクション
         * @returns {() => void} 結果の取り出し関数（返す値は無い）
         */
        const clearStores = (transaction) => {
            transaction.objectStore(STORAGE_CONFIG.summaryStoreName).clear();
            transaction.objectStore(STORAGE_CONFIG.contentStoreName).clear();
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
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.summaryStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.summaryStoreName, { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains(STORAGE_CONFIG.contentStoreName)) {
            db.createObjectStore(STORAGE_CONFIG.contentStoreName, { keyPath: 'id' });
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
            return Promise.reject(new Error('SoundStorage: すべて消去した後の読み書きは行えません。'));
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
            return Promise.reject(new Error('SoundStorage: open()の完了前に読み書きは行えません。'));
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
                reject(transaction.error || new Error('SoundStorage: 読み書きに失敗しました。'));
            };
            transaction.onabort = () => {
                reject(transaction.error || new Error('SoundStorage: 読み書きが中断されました。'));
            };
        });
    }
}
