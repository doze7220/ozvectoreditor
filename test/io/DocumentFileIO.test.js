/**
 * 責務: DocumentFileIOのファイル名とキャンバス名の変換規則（作業データファイル・スプライトのJS）を検証する。
 * download*はdocumentに依存するためテストしない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentFileIO } from '../../js/io/DocumentFileIO.js';

/**
 * テスト用のDocumentFileIOを作る。
 * @returns {DocumentFileIO} 新しいインスタンス
 */
function createIO() {
    return new DocumentFileIO();
}

describe('DocumentFileIO.toSpriteModuleFileName', () => {
    it('拡張子は.jsになる', () => {
        assert.equal(createIO().toSpriteModuleFileName('ship'), 'ship.js');
    });

    it('先頭の_と空白をすべて除く', () => {
        assert.equal(createIO().toSpriteModuleFileName('_hero'), 'hero.js');
        assert.equal(createIO().toSpriteModuleFileName('__ a'), 'a.js');
        assert.equal(createIO().toSpriteModuleFileName('_ _a_b'), 'a_b.js');
    });

    it('除去で空になれば無題になる', () => {
        assert.equal(createIO().toSpriteModuleFileName('___'), '無題.js');
        assert.equal(createIO().toSpriteModuleFileName('_ _'), '無題.js');
        assert.equal(createIO().toSpriteModuleFileName(''), '無題.js');
    });

    it('使えない文字の置換の後に先頭の_を除く', () => {
        assert.equal(createIO().toSpriteModuleFileName('/ship'), 'ship.js');
        assert.equal(createIO().toSpriteModuleFileName('a/b'), 'a_b.js');
    });

    it('前後の空白・末尾のピリオドを除く', () => {
        assert.equal(createIO().toSpriteModuleFileName('  ship. '), 'ship.js');
    });

    it('使えない文字の全部と制御文字を_へ置換する', () => {
        assert.equal(createIO().toSpriteModuleFileName('a\\b/c:d*e?f"g<h>i|j'), 'a_b_c_d_e_f_g_h_i_j.js');
        assert.equal(createIO().toSpriteModuleFileName('a\u0001b'), 'a_b.js');
    });

    it('末尾のピリオドと空白の並びを除く', () => {
        assert.equal(createIO().toSpriteModuleFileName('ship. . '), 'ship.js');
    });

    it('空白とピリオドだけの名前は無題になる', () => {
        assert.equal(createIO().toSpriteModuleFileName('  ..'), '無題.js');
    });

    it('文字列以外は無題として扱う', () => {
        assert.equal(createIO().toSpriteModuleFileName(undefined), '無題.js');
        assert.equal(createIO().toSpriteModuleFileName(42), '無題.js');
    });

    it('null は無題として扱う', () => {
        assert.equal(createIO().toSpriteModuleFileName(null), '無題.js');
    });
});

describe('DocumentFileIO.toPngFileName', () => {
    it('キャンバス名に拡張子.pngを付ける', () => {
        assert.equal(createIO().toPngFileName('ship'), 'ship.png');
    });

    it('使えない文字の置換・先頭の_の除去・空なら無題は toSpriteModuleFileName と拡張子だけが違う', () => {
        const io = createIO();
        for (const name of ['_hero', 'a/b', '  ship. ', 'a\b/c:d*e?f"g<h>i|j', '___', '', undefined, null, 42]) {
            assert.equal(io.toPngFileName(name), io.toSpriteModuleFileName(name).replace(/\.js$/, '.png'));
        }
        assert.equal(io.toPngFileName('_hero'), 'hero.png');
        assert.equal(io.toPngFileName(''), '無題.png');
    });
});

describe('DocumentFileIO.toCanvasName', () => {
    it('.ozve.jsonを除く', () => {
        assert.equal(createIO().toCanvasName('ship.ozve.json'), 'ship');
    });

    it('従来の.jsonを除く', () => {
        assert.equal(createIO().toCanvasName('ship.json'), 'ship');
    });

    it('大文字小文字を区別しない', () => {
        assert.equal(createIO().toCanvasName('ship.OZVE.JSON'), 'ship');
        assert.equal(createIO().toCanvasName('ship.JSON'), 'ship');
    });

    it('1回だけ除く', () => {
        assert.equal(createIO().toCanvasName('a.ozve.json.ozve.json'), 'a.ozve.json');
        assert.equal(createIO().toCanvasName('a.json.json'), 'a.json');
    });

    it('スプライトの.jsを除く（大文字小文字を区別しない）', () => {
        assert.equal(createIO().toCanvasName('ship.js'), 'ship');
        assert.equal(createIO().toCanvasName('ship.JS'), 'ship');
    });

    it('.jsも1回だけ除き、末尾の拡張子だけを見る', () => {
        assert.equal(createIO().toCanvasName('a.json.js'), 'a.json');
        assert.equal(createIO().toCanvasName('a.js.ozve.json'), 'a.js');
        assert.equal(createIO().toCanvasName('a.js.js'), 'a.js');
    });

    it('拡張子が無ければそのまま・文字列以外は空', () => {
        assert.equal(createIO().toCanvasName('ship'), 'ship');
        assert.equal(createIO().toCanvasName(undefined), '');
    });
});

describe('DocumentFileIO の往復（toSpriteModuleFileName → toCanvasName）', () => {
    it('名前が変わらない', () => {
        const io = createIO();
        for (const name of ['a', 'a.ozve', 'a.json', 'a.ozve.json', 'a.js']) {
            assert.equal(io.toCanvasName(io.toSpriteModuleFileName(name)), name);
        }
        assert.equal(io.toSpriteModuleFileName('a.json'), 'a.json.js');
        assert.equal(io.toSpriteModuleFileName('a.ozve.json'), 'a.ozve.json.js');
        assert.equal(io.toSpriteModuleFileName('a.js'), 'a.js.js');
    });

    it('従来のship.jsonはshipとして読める', () => {
        assert.equal(createIO().toCanvasName('ship.json'), 'ship');
    });
});
