/**
 * 責務: DocumentFileIOのファイル名とキャンバス名の変換規則（作業データファイル・スプライトのJS）を検証する。
 * download*はdocumentに依存するためテストしない。
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DocumentFileIO, toCanvasNameKey } from '../../js/io/DocumentFileIO.js';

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

    it('先頭の+・#も除き、途中の#は残す', () => {
        assert.equal(createIO().toSpriteModuleFileName('+hero'), 'hero.js');
        assert.equal(createIO().toSpriteModuleFileName('#a'), 'a.js');
        assert.equal(createIO().toSpriteModuleFileName('a#b'), 'a#b.js');
        assert.equal(createIO().toSpriteModuleFileName('_+# x'), 'x.js');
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

describe('DocumentFileIO.toCharacterName', () => {
    it('拡張子と頭の+を1つ除く', () => {
        assert.equal(createIO().toCharacterName('+hero.js'), 'hero');
        assert.equal(createIO().toCharacterName('+hero (2).js'), 'hero (2)');
        assert.equal(createIO().toCharacterName('+hero.ozve.json'), 'hero');
    });

    it('頭の+が無ければ拡張子だけ除く', () => {
        assert.equal(createIO().toCharacterName('hero.js'), 'hero');
    });

    it('頭の+は1つだけ除く', () => {
        assert.equal(createIO().toCharacterName('++a.js'), '+a');
    });

    it('文字列以外は空', () => {
        assert.equal(createIO().toCharacterName(undefined), '');
        assert.equal(createIO().toCharacterName(null), '');
        assert.equal(createIO().toCharacterName(5), '');
    });
});

describe('DocumentFileIO.isOpenableFileName', () => {
    it('.js・.json・.ozve.json（大文字小文字を区別しない）は真', () => {
        for (const name of ['a.js', 'A.JS', 'a.json', 'a.ozve.json', 'a.OZVE.JSON']) {
            assert.equal(createIO().isOpenableFileName(name), true, name);
        }
    });

    it('それ以外の名前・文字列以外は偽', () => {
        for (const name of ['a.txt', 'a.png', 'a.js.txt', 'ajs', '', undefined, null, 1]) {
            assert.equal(createIO().isOpenableFileName(name), false, String(name));
        }
    });
});

describe('DocumentFileIO.isSpriteModuleFileName', () => {
    it('.js（大文字小文字を区別しない）で終わる名前は真', () => {
        for (const name of ['a.js', 'a.JS', 'a.json.js']) {
            assert.equal(createIO().isSpriteModuleFileName(name), true, name);
        }
    });

    it('.json・.ozve.json・画像・空・文字列以外は偽', () => {
        for (const name of ['a.json', 'a.ozve.json', 'a.png', '', undefined, null, 1]) {
            assert.equal(createIO().isSpriteModuleFileName(name), false, String(name));
        }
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

describe('DocumentFileIO.toFolderName', () => {
    it('使えない文字・前後の空白・末尾のピリオド・先頭の_を規則どおり直す', () => {
        const io = createIO();
        assert.equal(io.toFolderName('a/b'), 'a_b');
        assert.equal(io.toFolderName('  背景. '), '背景');
        assert.equal(io.toFolderName('_ _hero'), 'hero');
    });

    it('空・文字列以外は無題になる', () => {
        const io = createIO();
        assert.equal(io.toFolderName(''), '無題');
        assert.equal(io.toFolderName('___'), '無題');
        assert.equal(io.toFolderName(undefined), '無題');
        assert.equal(io.toFolderName(null), '無題');
        assert.equal(io.toFolderName(42), '無題');
    });

    it('toSpriteModuleFileName から .js を除いたものと同じ', () => {
        const io = createIO();
        for (const name of ['ship', '_hero', 'a/b', '  x. ', '', undefined, 'ＡＢ']) {
            assert.equal(io.toFolderName(name), io.toSpriteModuleFileName(name).replace(/\.js$/, ''));
        }
    });
});

describe('DocumentFileIO.toZipFileName', () => {
    it('日付時間とプロジェクト名から名前を作る', () => {
        assert.equal(createIO().toZipFileName('バトリティア', new Date(2026, 11, 11, 15, 30)), '261211_1530_バトリティア.zip');
    });

    it('1桁の月・日・時・分は0で2桁にそろえる', () => {
        assert.equal(createIO().toZipFileName('a', new Date(2026, 0, 2, 3, 4)), '260102_0304_a.zip');
    });

    it('年は下2桁（2009年は09）', () => {
        assert.equal(createIO().toZipFileName('a', new Date(2009, 11, 11, 15, 30)), '091211_1530_a.zip');
    });

    it('名前の規則は toFolderName と同じ', () => {
        const io = createIO();
        const date = new Date(2026, 11, 11, 15, 30);
        for (const name of ['a/b', '_hero', '', undefined, '  x. ']) {
            assert.equal(io.toZipFileName(name, date), '261211_1530_' + io.toFolderName(name) + '.zip');
        }
    });
});

describe('DocumentFileIO.toZipFolderName', () => {
    it('日付時間と名前から拡張子なしの名前を作る', () => {
        assert.equal(createIO().toZipFolderName('hero', new Date(2026, 11, 11, 15, 30)), '261211_1530_hero');
    });

    it('toZipFileName は toZipFolderName に .zip を付けた物と一致する', () => {
        const io = createIO();
        const date = new Date(2026, 0, 2, 3, 4);
        for (const name of ['a/b', '+hero', '#a', '', undefined, '  x. ']) {
            assert.equal(io.toZipFileName(name, date), io.toZipFolderName(name, date) + '.zip');
        }
    });
});

describe('DocumentFileIO.toCharacterModuleFileName', () => {
    it('頭に+を付け、拡張子は.js', () => {
        assert.equal(createIO().toCharacterModuleFileName('hero'), '+hero.js');
    });

    it('名前の頭の+は重ねない', () => {
        assert.equal(createIO().toCharacterModuleFileName('+hero'), '+hero.js');
    });

    it('空・文字列以外は+無題.js', () => {
        assert.equal(createIO().toCharacterModuleFileName(''), '+無題.js');
        assert.equal(createIO().toCharacterModuleFileName(undefined), '+無題.js');
    });
});

describe('DocumentFileIO.toZipPathKey', () => {
    it('大文字小文字だけ違うパスは同じ値になる', () => {
        const io = createIO();
        assert.equal(io.toZipPathKey('背景/Ship.js'), io.toZipPathKey('背景/ship.js'));
    });

    it('末尾の/の有無だけ違うパスは同じ値になる', () => {
        const io = createIO();
        assert.equal(io.toZipPathKey('A/'), io.toZipPathKey('a'));
        assert.equal(io.toZipPathKey('a/b/'), io.toZipPathKey('a/b'));
    });

    it('段の違うパスは別の値になる', () => {
        const io = createIO();
        assert.notEqual(io.toZipPathKey('a/b'), io.toZipPathKey('a'));
        assert.notEqual(io.toZipPathKey('a/b.js'), io.toZipPathKey('b.js'));
    });

    it('日本語のパスはそのまま', () => {
        assert.equal(createIO().toZipPathKey('背景/船.js'), '背景/船.js');
    });
});

describe('toCanvasNameKey', () => {
    it('大文字と小文字の違いは同じ名前になる', () => {
        assert.equal(toCanvasNameKey('Hero'), toCanvasNameKey('hero'));
        assert.equal(toCanvasNameKey('Hero'), 'hero');
    });

    it('ファイル名に使えない文字は_になり、a/bとa_bは同じになる', () => {
        assert.equal(toCanvasNameKey('a/b'), toCanvasNameKey('a_b'));
    });

    it('先頭の_は除かれ、_heroとheroは同じになる', () => {
        assert.equal(toCanvasNameKey('_hero'), toCanvasNameKey('hero'));
    });

    it('先頭の+・#も除かれ、+hero・#heroとheroは同じになる', () => {
        assert.equal(toCanvasNameKey('+Hero'), toCanvasNameKey('hero'));
        assert.equal(toCanvasNameKey('#hero'), toCanvasNameKey('hero'));
    });

    it('末尾のピリオド・空白は除かれ、hero.とheroは同じになる', () => {
        assert.equal(toCanvasNameKey('hero.'), toCanvasNameKey('hero'));
        assert.equal(toCanvasNameKey(' hero '), toCanvasNameKey('hero'));
    });

    it('違う名前は違う値になる', () => {
        assert.notEqual(toCanvasNameKey('hero'), toCanvasNameKey('hero 2'));
    });

    it('空・空白だけ・文字列以外は「無題」の比べ方になる', () => {
        const untitled = toCanvasNameKey('無題');
        assert.equal(toCanvasNameKey(''), untitled);
        assert.equal(toCanvasNameKey('   '), untitled);
        assert.equal(toCanvasNameKey(null), untitled);
        assert.equal(toCanvasNameKey(undefined), untitled);
        assert.equal(toCanvasNameKey(123), untitled);
    });

    it('書き出すファイル名の拡張子を除いた部分を小文字にした値と一致する', () => {
        const io = createIO();
        for (const name of ['Hero', 'a/b', '_Ship.', '', 'ＡＢＣ']) {
            const fileName = io.toSpriteModuleFileName(name);
            assert.equal(toCanvasNameKey(name), fileName.slice(0, -'.js'.length).toLowerCase());
        }
    });
});
