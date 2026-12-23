/**
 * 責務：SoundDetail の覚え書きの読み直し・遅れて届いた中身の破棄を、公開APIだけを通して検証する。
 * 読み終える時を手で決められる偽の読み取りを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { SoundDetail } from '../../../js/sound/edit/SoundDetail.js';

/**
 * 保留中の Promise の続きを進める。
 * @returns {Promise<void>}
 */
function flush() {
    return new Promise(setImmediate);
}

/**
 * `handleLibraryChange` に渡す状態を作る。
 * @param {string} id - 識別子
 * @param {number} [revision=1] - 版
 * @param {string} [kind='chip'] - 種類
 * @returns {{ selectedSound: object }}
 */
function selected(id, revision = 1, kind = 'chip') {
    return { selectedSound: { id, kind, revision } };
}

/**
 * 偽の読み取りと `SoundDetail` を作る。
 * @returns {{ detail: SoundDetail, reads: Array<{id: string, finish: (memo: string) => void}>, notified: Array<(string|null)> }}
 */
function setup() {
    const reads = [];
    const notified = [];
    /**
     * 呼ばれた読み取りを控え、`finish` が呼ばれるまで待たせる。
     * @param {string} id - 識別子
     * @returns {Promise<{content: string}>}
     */
    const readContent = (id) => new Promise((resolve) => {
        /**
         * 覚え書きを持つ中身で読み取りを終える。
         * @param {string} memo - 覚え書き
         * @returns {void}
         */
        const finish = (memo) => resolve({ content: JSON.stringify({ memo }) });
        reads.push({ id, finish });
    });
    const detail = new SoundDetail({ readContent });
    /**
     * 通知のときの覚え書きを残す。
     * @returns {void}
     */
    const record = () => { notified.push(detail.getMemo()); };
    detail.onChange(record);
    return { detail, reads, notified };
}

describe('SoundDetail', () => {
    it('chip を選ぶと中身を読んで覚え書きを持ち、同じ音の再通知では読み直さない', async () => {
        const { detail, reads, notified } = setup();
        detail.handleLibraryChange(selected('a'));
        reads[0].finish('爆発');
        await flush();
        detail.handleLibraryChange(selected('a'));
        assert.equal(detail.getMemo(), '爆発');
        assert.equal(reads.length, 1);
        assert.deepEqual(notified, ['爆発']);
    });

    it('遅れて届いた前の音の中身を捨てる', async () => {
        const { detail, reads, notified } = setup();
        detail.handleLibraryChange(selected('a'));
        detail.handleLibraryChange(selected('b'));
        reads[1].finish('B');
        await flush();
        reads[0].finish('A');
        await flush();
        assert.equal(detail.getMemo(), 'B');
        assert.deepEqual(notified, ['B']);
    });

    it('差し替え（版が増える）で読み直す', async () => {
        const { detail, reads } = setup();
        detail.handleLibraryChange(selected('a', 1));
        reads[0].finish('前');
        await flush();
        detail.handleLibraryChange(selected('a', 2));
        assert.equal(detail.getMemo(), null);
        reads[1].finish('後');
        await flush();
        assert.equal(detail.getMemo(), '後');
    });

    it('mp3 では中身を読まず、前の覚え書きを消す', async () => {
        const { detail, reads } = setup();
        detail.handleLibraryChange(selected('a'));
        reads[0].finish('A');
        await flush();
        detail.handleLibraryChange(selected('b', 1, 'mp3'));
        assert.equal(detail.getMemo(), null);
        assert.equal(reads.length, 1);
    });

    it('選択が外れた後に届いた中身を捨てる', async () => {
        const { detail, reads } = setup();
        detail.handleLibraryChange(selected('a'));
        detail.handleLibraryChange({ selectedSound: null });
        reads[0].finish('A');
        await flush();
        assert.equal(detail.getMemo(), null);
    });
});
