/**
 * 責務：CharacterMarkRules の指紋・控えの読み取り・印の決め方・消去の確認に並べる順を検証する。
 * 状態を持たない関数だけを使う。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    toExportFingerprint,
    readExportedFingerprints,
    isCharacterUnexported,
    carryExportedFingerprint,
    listUnexportedCharacters
} from '../../../js/character/edit/CharacterMarkRules.js';

const DOC = { parts: [{ id: 'p', name: null, canvasName: 'arm', x: 1 }] };

describe('toExportFingerprint', () => {
    it('名前と parts の JSON', () => {
        assert.equal(toExportFingerprint({ name: 'hero', document: DOC }), JSON.stringify(['hero', DOC.parts]));
    });
    it('parts が配列でなければ空の並び', () => {
        assert.equal(toExportFingerprint({ name: 'a', document: { parts: 3 } }), '["a",[]]');
        assert.equal(toExportFingerprint({ name: 'a', document: null }), '["a",[]]');
    });
    it('名前・中身が違えば違う指紋', () => {
        const base = toExportFingerprint({ name: 'hero', document: DOC });
        assert.notEqual(base, toExportFingerprint({ name: 'hero2', document: DOC }));
        assert.notEqual(base, toExportFingerprint({ name: 'hero', document: { parts: [] } }));
    });
});

describe('toExportFingerprint（アンカー）', () => {
    const ANCHOR = { id: 'anchor-1', name: 'vulcan_l', parentId: null, x: 1, y: 2, angle: 0 };
    it('アンカーが空・無い・配列でなければ今と同じ文字列', () => {
        const expected = JSON.stringify(['hero', DOC.parts]);
        assert.equal(toExportFingerprint({ name: 'hero', document: { ...DOC, anchors: [] } }), expected);
        assert.equal(toExportFingerprint({ name: 'hero', document: DOC }), expected);
        assert.equal(toExportFingerprint({ name: 'hero', document: { ...DOC, anchors: 3 } }), expected);
        assert.equal(toExportFingerprint({ name: 'hero', document: { ...DOC, anchors: null } }), expected);
    });
    it('アンカーだけが違うと指紋が違い、印が付く。同じアンカーに戻すと同じ指紋で外れる', () => {
        const base = { ...DOC, anchors: [] };
        const withAnchor = { ...DOC, anchors: [ANCHOR] };
        const moved = { ...DOC, anchors: [{ ...ANCHOR, x: 5 }] };
        const fingerprint = toExportFingerprint({ name: 'hero', document: base });
        assert.notEqual(fingerprint, toExportFingerprint({ name: 'hero', document: withAnchor }));
        assert.notEqual(toExportFingerprint({ name: 'hero', document: withAnchor }), toExportFingerprint({ name: 'hero', document: moved }));
        assert.equal(toExportFingerprint({ name: 'hero', document: withAnchor }), toExportFingerprint({ name: 'hero', document: { ...DOC, anchors: [{ ...ANCHOR }] } }));
        const fingerprints = new Map([['c1', fingerprint]]);
        const record = (document) => ({ id: 'c1', name: 'hero', document });
        assert.equal(isCharacterUnexported({ record: record(withAnchor), fingerprints, loaded: true }), true);
        assert.equal(isCharacterUnexported({ record: record(base), fingerprints, loaded: true }), false);
    });
});

describe('readExportedFingerprints', () => {
    it('文字列の値だけを Map にする', () => {
        const map = readExportedFingerprints({ a: 'x', b: 3, c: null, d: 'y' });
        assert.deepEqual([...map], [['a', 'x'], ['d', 'y']]);
    });
    it('オブジェクトでなければ空', () => {
        for (const raw of [undefined, null, 'x', 5, ['a']]) {
            assert.equal(readExportedFingerprints(raw).size, 0);
        }
    });
    it('引数を書き換えない', () => {
        const raw = { a: 'x', b: 1 };
        readExportedFingerprints(raw);
        assert.deepEqual(raw, { a: 'x', b: 1 });
    });
});

describe('isCharacterUnexported', () => {
    const record = { id: 'c1', name: 'hero', document: DOC };
    const fingerprint = toExportFingerprint(record);

    it('読み込み前は印あり', () => {
        assert.equal(isCharacterUnexported({ record, fingerprints: new Map([['c1', fingerprint]]), loaded: false }), true);
    });
    it('控えが無ければ印あり', () => {
        assert.equal(isCharacterUnexported({ record, fingerprints: new Map(), loaded: true }), true);
    });
    it('同じ名前と中身なら印なし', () => {
        assert.equal(isCharacterUnexported({ record, fingerprints: new Map([['c1', fingerprint]]), loaded: true }), false);
    });
    it('名前が変われば印あり、戻せば外れる', () => {
        const fingerprints = new Map([['c1', fingerprint]]);
        assert.equal(isCharacterUnexported({ record: { ...record, name: 'x' }, fingerprints, loaded: true }), true);
        assert.equal(isCharacterUnexported({ record: { ...record, name: 'hero' }, fingerprints, loaded: true }), false);
    });
    it('中身（canvasName の合わせを含む）が変われば印あり', () => {
        const fingerprints = new Map([['c1', fingerprint]]);
        const revised = { parts: [{ ...DOC.parts[0], canvasName: 'arm2' }] };
        assert.equal(isCharacterUnexported({ record: { ...record, document: revised }, fingerprints, loaded: true }), true);
    });
});

describe('listUnexportedCharacters', () => {
    it('プロジェクトの順・照会の並びのまま、印のあるものだけ', () => {
        const projects = [{ id: 'p2', name: 'B' }, { id: 'p1', name: 'A' }];
        const docs = {
            p1: [{ id: 'a2', name: 'z' }, { id: 'a1', name: 'a' }],
            p2: [{ id: 'b1', name: 'm' }]
        };
        const items = listUnexportedCharacters({
            projects,
            listProjectDocuments: (id) => docs[id],
            isUnexported: (record) => record.id !== 'a1'
        });
        assert.deepEqual(items, [
            { projectName: 'B', characterName: 'm' },
            { projectName: 'A', characterName: 'z' }
        ]);
    });
    it('印が無ければ空', () => {
        assert.deepEqual(listUnexportedCharacters({ projects: [{ id: 'p', name: 'P' }], listProjectDocuments: () => [{ id: 'x', name: 'x' }], isUnexported: () => false }), []);
    });
});

describe('carryExportedFingerprint', () => {
    it('控えが無ければ控えを置かない（印のまま）', () => {
        assert.equal(carryExportedFingerprint({ exported: undefined, before: 'b', after: 'a' }), undefined);
    });
    it('控えが書き直す前と同じなら、書き直した後の指紋にする（印が無いまま）', () => {
        assert.equal(carryExportedFingerprint({ exported: 'b', before: 'b', after: 'a' }), 'a');
    });
    it('印があり、控えが書き直した後と同じなら、控えを消して印を残す', () => {
        assert.equal(carryExportedFingerprint({ exported: 'a', before: 'b', after: 'a' }), undefined);
    });
    it('印があり、どちらとも違えば控えのまま', () => {
        assert.equal(carryExportedFingerprint({ exported: 'x', before: 'b', after: 'a' }), 'x');
    });
    it('前後が同じ指紋で控えも同じなら、そのまま', () => {
        assert.equal(carryExportedFingerprint({ exported: 'b', before: 'b', after: 'b' }), 'b');
    });
});
