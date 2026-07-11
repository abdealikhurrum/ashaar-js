/**
 * test/justify.test.js — targeted tests for ashaar-justify.js
 */

var AshaarJustify = require('../ashaar-justify.js');

var _n = 0, _pass = 0, _fail = 0, _log = [];

function ok(cond, desc) {
  _n++;
  if (cond) {
    _log.push('ok ' + _n + ' - ' + desc);
    _pass++;
  } else {
    _log.push('not ok ' + _n + ' - ' + desc);
    _fail++;
  }
}

function eq(actual, expected, desc) {
  ok(actual === expected, desc);
}

function finish() {
  _log.unshift('TAP version 13\n1..' + _n);
  process.stdout.write(_log.join('\n') + '\n');
  process.exit(_fail > 0 ? 1 : 0);
}

(function testLamAlefWithDiacriticsIsNotBroken() {
  var text = 'أَلَا';
  var result = AshaarJustify.spreadTatweels(text, 2);
  eq(result, text, 'spreadTatweels keeps lam-alef intact when diacritics are present');
}());

(function testTatweelSlotsIgnoreDiacritics() {
  var slots = AshaarJustify.tatweelSlots('أَلَا');
  eq(slots.length, 0, 'tatweelSlots returns no slots for a lam-alef sequence with diacritics');
}());

(function testAllahWordIsProtected() {
  var slots = AshaarJustify.tatweelSlots('لله');
  deepEq(slots, [], 'tatweelSlots returns no slots for لله');
}());

(function testAllahWordWithMarksIsProtected() {
  var text = 'لِلَّهِ';
  eq(AshaarJustify.spreadTatweels(text, 3), text, 'spreadTatweels keeps marked لله intact');
}());

(function testTatweelSlotsAllowInitialAndMedialForms() {
  var slots = AshaarJustify.tatweelSlots('بيت');
  deepEq(slots, [
    { pos: 1, priority: 7 },
    { pos: 2, priority: 7 }
  ], 'tatweelSlots allows insertion after initial and medial forms');
}());

(function testTatweelSlotsAllowTailAdjacentMedialForm() {
  var slots = AshaarJustify.tatweelSlots('قطعة');
  deepEq(slots, [
    { pos: 1, priority: 7 },
    { pos: 2, priority: 7 },
    { pos: 3, priority: 7 }
  ], 'tatweelSlots allows a slot before a final form when the previous character is medial');
}());

(function testSpreadTatweelsUsesAllLegalSlots() {
  var result = AshaarJustify.spreadTatweels('ليلي', 3);
  eq(result, 'لـيـلـي', 'spreadTatweels uses all legal initial and medial slots');
}());

(function testTatweelSlotsTreatsZwnjAsAJoinBreaker() {
  var slots = AshaarJustify.tatweelSlots('می‌باشد');
  ok(slots.every(function (slot) { return slot.pos !== 2; }), 'tatweelSlots never inserts at the zwnj boundary');
}());

(function testSpreadTatweelsDoesNotInsertBeforeZwnj() {
  var result = AshaarJustify.spreadTatweels('می‌باشد', 3);
  eq(result.indexOf('ـ‌'), -1, 'spreadTatweels does not place a tatweel before zwnj');
}());

(function testSpreadTatweelsCanResumeAfterZwnj() {
  var result = AshaarJustify.spreadTatweels('بی‌اثر', 3);
  eq(result, 'بــی‌اثـر', 'spreadTatweels resumes within the joining run after zwnj');
}());

(function testTatweelSlotsSkipSlotsAroundIsolatedForms() {
  var slots = AshaarJustify.tatweelSlots('ب‌ا');
  deepEq(slots, [], 'tatweelSlots skips insertions around isolated-form characters');
}());

(function testTatweelSlotsAllowJoiningSlotsInNiestan() {
  var slots = AshaarJustify.tatweelSlots('نیستان');
  deepEq(slots, [
    { pos: 1, priority: 7 },
    { pos: 2, priority: 7 },
    { pos: 3, priority: 7 },
    { pos: 4, priority: 7 }
  ], 'tatweelSlots keeps each joining slot in نیستان');
}());

(function testSpreadTatweelsIgnoresMarksInShaping() {
  var result = AshaarJustify.spreadTatweels('تَكَلَّمِي', 20);
  ok(/تَـ+/.test(result), 'spreadTatweels keeps marks attached to the current letter in تَكَلَّمِي');
}());

(function testSpreadTatweelsIgnoresMarksInMarkedWordWithMeem() {
  var result = AshaarJustify.spreadTatweels('مَطِيَّهُم', 20);
  ok(/مَـ+/.test(result), 'spreadTatweels keeps marks attached to the current letter in مَطِيَّهُم');
}());

(function testSpreadTatweelsChangesShortJoinableWords() {
  var result = AshaarJustify.spreadTatweels('مجنة', 3);
  eq(result, 'مـجـنـة', 'spreadTatweels changes short words when the slots are joinable');
}());

(function testSpreadTatweelsDoesNotAppendAfterFinalMarkedYeh() {
  var result = AshaarJustify.spreadTatweels('تَكَلَّمِي', 20);
  ok(!/يـ/.test(result), 'spreadTatweels does not insert after final yeh even when marks are present');
}());

(function testSpreadTatweelsDoesNotAppendAfterFinalMarkedMeem() {
  var result = AshaarJustify.spreadTatweels('مَطِيَّهُم', 20);
  ok(!/مـ$/.test(result), 'spreadTatweels does not insert after final meem even when marks are present');
}());

(function testSpreadTatweelsDoesNotAppendAfterTaaMarbuta() {
  var result = AshaarJustify.spreadTatweels('مجنة', 20);
  ok(result.indexOf('ةـ') === -1, 'spreadTatweels does not insert after final taa marbuta');
}());

(function testTatweelSlotsSkipBareHamza() {
  var slots = AshaarJustify.tatweelSlots('بءت');
  deepEq(slots, [], 'tatweelSlots treats bare hamza as non-joining');
}());

(function testTatweelSlotsSkipArabicPunctuation() {
  var slots = AshaarJustify.tatweelSlots('ب،ت');
  deepEq(slots, [], 'tatweelSlots does not treat Arabic punctuation as a joining letter');
}());

(function testSpreadTatweelsIsIdempotent() {
  var once = AshaarJustify.spreadTatweels('ليلي', 3);
  var twice = AshaarJustify.spreadTatweels(once, 3);
  eq(twice, once, 'spreadTatweels is idempotent — re-applying the same count does not compound tatweels');
}());

(function testSpreadTatweelsZeroStripsExisting() {
  var stretched = AshaarJustify.spreadTatweels('ليلي', 3);
  eq(AshaarJustify.spreadTatweels(stretched, 0), 'ليلي', 'spreadTatweels(text, 0) strips existing tatweels back to the bare line');
}());

(function testJustifyLineReJustifiesDownToNarrowerTarget() {
  var ctx = { measureText: function (s) { return { width: s.replace(/\s/g, '').length }; } };
  var base = 'قفا نبك من ذكرى';
  var wide = AshaarJustify.justifyLine(base, 30, ctx, { targetFill: 1 });
  var narrow = AshaarJustify.justifyLine(wide, 18, ctx, { targetFill: 1 });
  var wideN = (wide.match(/ـ/g) || []).length;
  var narrowN = (narrow.match(/ـ/g) || []).length;
  ok(wideN > 0, 'justifyLine adds tatweels for a wide target');
  ok(narrowN > 0 && narrowN < wideN, 'justifyLine re-justifies an already-stretched line DOWN to a narrower target');
}());

(function testJustifyLineStripsBackToBareWhenItFits() {
  var ctx = { measureText: function (s) { return { width: s.replace(/\s/g, '').length }; } };
  var base = 'قفا نبك من ذكرى';
  var wide = AshaarJustify.justifyLine(base, 30, ctx, { targetFill: 1 });
  var bare = AshaarJustify.justifyLine(wide, base.replace(/\s/g, '').length, ctx, { targetFill: 1 });
  ok(!/ـ/.test(bare), 'justifyLine returns the bare line when it already meets the target (no leftover tatweels)');
}());

(function testJustifyLineFillsWideColumnBeyondOneTatweelPerChar() {
  var ctx = { measureText: function (s) { return { width: s.replace(/\s/g, '').length * 10 }; } };
  var line = 'هل مظهر ذي العرش سوى صنو الرسول';
  var cap = line.replace(/\s/g, '').length;
  var target = cap * 10 * 3; // wide column: 3× the natural width
  var out = AshaarJustify.justifyLine(line, target, ctx, { targetFill: 1 });
  var tw = (out.match(/ـ/g) || []).length;
  ok(tw > cap, 'adds more than one tatweel per character to fill a wide column');
  eq(ctx.measureText(out).width, target, 'fills a wide column to the target');
}());

function deepEq(actual, expected, desc) {
  ok(JSON.stringify(actual) === JSON.stringify(expected), desc);
}

// ── justifyRunsConcentrated: budget + em-cap + maxPositions ──────────────────
(function () {
  var assert = require('assert');
  var J = require('../ashaar-justify');
  // measure: every char (incl. tatweel U+0640) is 10px wide.
  function mk(text, fontSize) {
    return { text: text, fontSize: fontSize || 12, measure: function (s) { return s.length * 10; } };
  }
  var WORD = 'ببب ببب';                 // 7 chars → natural 70px (see Step 1)
  var natural = 70;

  // (a) natural already >= target → no-op
  var r0 = J.justifyRunsConcentrated([mk(WORD)], 50, {});
  assert.strictEqual(r0.positionsUsed, 0, 'no-op when natural>=target');
  assert.strictEqual(r0.achievedPx, natural);
  assert.strictEqual(r0.runs[0].text, WORD);

  // (b) concentration: a large per-position cap lets ONE best slot absorb the whole budget.
  //     fontSize 12, perPositionEm 5 → capPx = 5*12*96/72 = 80px (up to 8 tatweels/pos).
  //     target 100 → +30px → 3 tatweels, all on the first slot.
  var rc = J.justifyRunsConcentrated([mk(WORD)], 100, { perPositionEm: 5 });
  assert.strictEqual(rc.positionsUsed, 1, 'concentrates onto one position');
  assert.strictEqual(rc.achievedPx, 100);
  assert.strictEqual((rc.runs[0].text.match(/ـ/g) || []).length, 3, '3 tatweels total');

  // (c) small em-cap forces spread across positions (1 tatweel each).
  //     perPositionEm 0.5 → capPx = 0.5*12*96/72 = 8px < 10px → each position caps at 1.
  var rs = J.justifyRunsConcentrated([mk(WORD)], 100, { perPositionEm: 0.5 });
  assert.strictEqual(rs.positionsUsed, 3, 'spreads to 3 positions under a tight em-cap');
  assert.strictEqual(rs.achievedPx, 100);

  // (d) maxPositions caps the count even if the target is unmet.
  var rm = J.justifyRunsConcentrated([mk(WORD)], 1000, { perPositionEm: 0.5, maxPositions: 1 });
  assert.strictEqual(rm.positionsUsed, 1, 'maxPositions=1 stops after one position');
  assert.strictEqual(rm.achievedPx, 80, 'one 10px tatweel added → 80px');
  assert.ok(rm.achievedPx < 1000, 'accepts short when capped');

  // (e) achievedPx equals the measured width of the returned runs.
  var measured = rc.runs.reduce(function (a, r) { return a + r.text.length * 10; }, 0);
  assert.strictEqual(rc.achievedPx, measured, 'achievedPx matches measured width');

  // (f) zero-width tatweels (measure ignores U+0640) → no progress, no infinite loop.
  var rz = J.justifyRunsConcentrated(
    [{ text: WORD, fontSize: 12, measure: function (s) { return s.replace(/ـ/g, '').length * 10; } }],
    1000, { perPositionEm: 5 });
  assert.strictEqual(rz.positionsUsed, 0, 'abandons positions that add no width');
  assert.strictEqual(rz.achievedPx, natural);
  assert.strictEqual((rz.runs[0].text.match(/ـ/g) || []).length, 0);

  // (g) missing measure throws.
  assert.throws(function () { J.justifyRunsConcentrated([{ text: WORD }], 100, {}); }, TypeError);

  console.log('justifyRunsConcentrated tests passed');
})();

finish();
