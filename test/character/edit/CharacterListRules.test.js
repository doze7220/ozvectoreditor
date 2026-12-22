/**
 * 責務：CharacterListRules（キャラクターの一覧の規則）の公開APIを検証する。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
    resolveCharacterProjectId,
    listProjectCharacters,
    findCharacterNameConflict,
    nextCharacterName,
    resolveOpenCharacterId,
    resolveCharacterAfterDelete
} from '../../../js/character/edit/CharacterListRules.js';
import { toCanvasNameKey } from '../../../js/common/io/DocumentFileIO.js';

const PROJECTS = [{ id: 'p2', name: 'Game B' }, { id: 'p1', name: 'Game A' }];

/**
 * テスト用のキャラクター。
 * @param {string} id - 識別子
 * @param {string} name - 名前
 * @param {string} projectId - プロジェクトの識別子
 * @returns {{id: string, name: string, projectId: string}}
 */
function ch(id, name, projectId) {
    return { id, name, projectId };
}

describe('resolveCharacterProjectId', () => {
    it('今あるプロジェクトの識別子はそのまま返す', () => {
        assert.equal(resolveCharacterProjectId('p2', PROJECTS), 'p2');
    });

    it('空文字列・消えたプロジェクトは名前順の一番目のプロジェクトとみなす', () => {
        assert.equal(resolveCharacterProjectId('', PROJECTS), 'p1');
        assert.equal(resolveCharacterProjectId('gone', PROJECTS), 'p1');
    });

    it('名前が同じなら識別子順の一番目', () => {
        assert.equal(resolveCharacterProjectId('', [{ id: 'b', name: 'X' }, { id: 'a', name: 'X' }]), 'a');
    });

    it('プロジェクトが無ければ null', () => {
        assert.equal(resolveCharacterProjectId('p1', []), null);
    });
});

describe('listProjectCharacters', () => {
    it('そのプロジェクトの物だけを名前順で返す（2 は 10 より前）', () => {
        const characters = [ch('a', 'hero 10', 'p1'), ch('b', 'hero 2', 'p1'), ch('c', 'other', 'p2')];
        const result = listProjectCharacters({ characters, projects: PROJECTS, projectId: 'p1' });
        assert.deepEqual(result.map((c) => c.id), ['b', 'a']);
    });

    it('みなしの物は一番目のプロジェクトに入り、別のプロジェクトには出ない', () => {
        const characters = [ch('a', 'x', ''), ch('b', 'y', 'gone'), ch('c', 'z', 'p2')];
        assert.deepEqual(
            listProjectCharacters({ characters, projects: PROJECTS, projectId: 'p1' }).map((c) => c.id), ['a', 'b']
        );
        assert.deepEqual(
            listProjectCharacters({ characters, projects: PROJECTS, projectId: 'p2' }).map((c) => c.id), ['c']
        );
    });

    it('projectId が null なら空で、引数を書き換えない', () => {
        const characters = [ch('b', 'b', 'p1'), ch('a', 'a', 'p1')];
        assert.deepEqual(listProjectCharacters({ characters, projects: PROJECTS, projectId: null }), []);
        listProjectCharacters({ characters, projects: PROJECTS, projectId: 'p1' });
        assert.deepEqual(characters.map((c) => c.id), ['b', 'a']);
    });
});

describe('findCharacterNameConflict', () => {
    const characters = [ch('a', 'Hero', 'p1'), ch('b', 'Hero', 'p2'), ch('c', 'hero.v2', 'p1')];

    it('同じプロジェクトの同じ名前を見つける', () => {
        const found = findCharacterNameConflict({
            characters, projects: PROJECTS, projectId: 'p1', name: 'Hero', toNameKey: toCanvasNameKey
        });
        assert.deepEqual(found, { id: 'a', name: 'Hero' });
    });

    it('大文字と小文字の違いはぶつかる', () => {
        const found = findCharacterNameConflict({
            characters, projects: PROJECTS, projectId: 'p1', name: 'HERO', toNameKey: toCanvasNameKey
        });
        assert.equal(found.id, 'a');
    });

    it('toCanvasNameKey の規則で、記号を含む名前も同じ名前は同じ名前と判定する', () => {
        const found = findCharacterNameConflict({
            characters, projects: PROJECTS, projectId: 'p1', name: 'HERO.V2', toNameKey: toCanvasNameKey
        });
        assert.equal(found.id, 'c');
    });

    it('渡した比べ方の記号の扱いに従う', () => {
        const toNameKey = (name) => name.replace(/[^a-z0-9]/gi, '').toLowerCase();
        const found = findCharacterNameConflict({
            characters: [ch('a', 'Hero-1', 'p1')], projects: PROJECTS, projectId: 'p1', name: 'hero 1', toNameKey
        });
        assert.equal(found.id, 'a');
    });

    it('別のプロジェクトの名前・自分自身（excludeId）は見ない', () => {
        assert.equal(findCharacterNameConflict({
            characters, projects: PROJECTS, projectId: 'p2', name: 'hero.v2', toNameKey: toCanvasNameKey
        }), null);
        assert.equal(findCharacterNameConflict({
            characters, projects: PROJECTS, projectId: 'p1', name: 'Hero', excludeId: 'a', toNameKey: toCanvasNameKey
        }), null);
    });

    it('ぶつかる物が複数あれば名前順の最初', () => {
        const found = findCharacterNameConflict({
            characters: [ch('z', 'Hero', 'p1'), ch('a', 'hero', 'p1')],
            projects: PROJECTS, projectId: 'p1', name: 'hero', toNameKey: toCanvasNameKey
        });
        assert.equal(found.id, 'a');
    });
});

describe('nextCharacterName', () => {
    it('何も無ければ「キャラクター 1」', () => {
        assert.equal(
            nextCharacterName({ characters: [], projects: PROJECTS, projectId: 'p1', toNameKey: toCanvasNameKey }),
            'キャラクター 1'
        );
    });

    it('空いている最小の番号を使う', () => {
        const characters = [ch('a', 'キャラクター 1', 'p1'), ch('b', 'キャラクター 3', 'p1')];
        assert.equal(
            nextCharacterName({ characters, projects: PROJECTS, projectId: 'p1', toNameKey: toCanvasNameKey }),
            'キャラクター 2'
        );
    });

    it('別のプロジェクトの名前は数えない', () => {
        const characters = [ch('a', 'キャラクター 1', 'p2')];
        assert.equal(
            nextCharacterName({ characters, projects: PROJECTS, projectId: 'p1', toNameKey: toCanvasNameKey }),
            'キャラクター 1'
        );
    });

    it('みなしの物は一番目のプロジェクトの番号として数える', () => {
        const characters = [ch('a', 'キャラクター 1', '')];
        assert.equal(
            nextCharacterName({ characters, projects: PROJECTS, projectId: 'p1', toNameKey: toCanvasNameKey }),
            'キャラクター 2'
        );
    });
});

describe('resolveOpenCharacterId', () => {
    const characters = [ch('a', 'a', 'p1'), ch('b', 'b', 'p1'), ch('c', 'c', 'p2')];

    it('覚えがそのプロジェクトにあればそれ', () => {
        assert.equal(resolveOpenCharacterId({ characters, projects: PROJECTS, projectId: 'p1', preferredId: 'b' }), 'b');
    });

    it('覚えが無ければ名前順の先頭', () => {
        assert.equal(resolveOpenCharacterId({ characters, projects: PROJECTS, projectId: 'p1', preferredId: null }), 'a');
        assert.equal(resolveOpenCharacterId({ characters, projects: PROJECTS, projectId: 'p1', preferredId: 5 }), 'a');
    });

    it('覚えが別のプロジェクトの物・消えた物なら先頭', () => {
        assert.equal(resolveOpenCharacterId({ characters, projects: PROJECTS, projectId: 'p1', preferredId: 'c' }), 'a');
        assert.equal(resolveOpenCharacterId({ characters, projects: PROJECTS, projectId: 'p1', preferredId: 'gone' }), 'a');
    });

    it('キャラクターが無い・プロジェクトが無いときは null', () => {
        assert.equal(resolveOpenCharacterId({ characters: [], projects: PROJECTS, projectId: 'p1', preferredId: 'a' }), null);
        assert.equal(resolveOpenCharacterId({ characters, projects: [], projectId: null, preferredId: 'a' }), null);
    });
});

describe('resolveCharacterAfterDelete', () => {
    const characters = [ch('a', 'a', 'p1'), ch('b', 'b', 'p1'), ch('c', 'c', 'p1'), ch('x', 'x', 'p2')];

    it('次があれば次', () => {
        assert.equal(resolveCharacterAfterDelete({ characters, projects: PROJECTS, projectId: 'p1', deletedId: 'a' }), 'b');
        assert.equal(resolveCharacterAfterDelete({ characters, projects: PROJECTS, projectId: 'p1', deletedId: 'b' }), 'c');
    });

    it('最後なら前', () => {
        assert.equal(resolveCharacterAfterDelete({ characters, projects: PROJECTS, projectId: 'p1', deletedId: 'c' }), 'b');
    });

    it('1つしか無ければ null（別のプロジェクトの物は選ばない）', () => {
        assert.equal(resolveCharacterAfterDelete({ characters, projects: PROJECTS, projectId: 'p2', deletedId: 'x' }), null);
    });

    it('並びに無い識別子は null', () => {
        assert.equal(resolveCharacterAfterDelete({ characters, projects: PROJECTS, projectId: 'p1', deletedId: 'x' }), null);
    });
});
