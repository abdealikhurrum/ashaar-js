/**
 * test/priority.test.js — GSUB priority-table wiring:
 *   - ligature blocklist (per-pair, generalizing lam-alef)
 *   - calligraphic tier as the slot base score
 *   - Urdu right-joiners no longer receive a trailing tatweel
 */

var AshaarJustify = require('../ashaar-justify.js');

var _n = 0, _pass = 0, _fail = 0, _log = [];
function ok(cond, desc) {
  _n++;
  _log.push((cond ? 'ok ' : 'not ok ') + _n + ' - ' + desc);
  cond ? _pass++ : _fail++;
}
function eq(a, b, desc) { ok(a === b, desc + ' (got ' + JSON.stringify(a) + ')'); }
function finish() {
  _log.unshift('TAP version 13\n1..' + _n);
  process.stdout.write(_log.join('\n') + '\n');
  process.exit(_fail > 0 ? 1 : 0);
}

// --- Blocklist ---------------------------------------------------------------
(function blocklistRemovesSlot() {
  eq(AshaarJustify.tatweelSlots('بم').length, 1, 'beh-meem has one legal slot without a table');
  eq(AshaarJustify.tatweelSlots('بم', { 'بم': { blocked: true } }).length, 0,
     'a blocked pair yields no slot');
}());

(function blocklistPreventsInsertion() {
  var table = { 'بم': { blocked: true } };
  eq(AshaarJustify.spreadTatweels('بم', 4, table), 'بم',
     'spreadTatweels never elongates a blocked pair');
}());

(function blockedPairSkippedInBuildSlots() {
  var slots = AshaarJustify.buildSlots('بم', { priorityTable: { 'بم': { blocked: true } } });
  eq(slots.length, 0, 'buildSlots drops a blocked pair');
}());

// --- Tier as base score ------------------------------------------------------
(function tierOrdersSlots() {
  var table = { 'بت': { priority: 12 }, 'تث': { priority: 7 } };
  var slots = AshaarJustify.buildSlots('بتث', { priorityTable: table });
  eq(slots.length, 2, 'two legal slots in بتث');
  eq(slots[0].score, 12, 'highest-tier slot ranks first');
  eq(slots[1].score, 7, 'lowest-tier slot ranks last');
}());

(function qualityBreaksTiesWithinScore() {
  var table = { 'بت': { priority: 10, quality: 1 }, 'تث': { priority: 10, quality: 0.5 } };
  var slots = AshaarJustify.buildSlots('بتث', { priorityTable: table, fontQualityBoost: 2 });
  // base 10 both; quality 1 → +1 bonus, quality 0.5 → +0 → 11 vs 10.
  eq(slots[0].score, 11, 'designed-kashida quality boosts within the same tier');
  eq(slots[1].score, 10, 'neutral-quality slot stays at the tier base');
}());

// --- Urdu right-joiners ------------------------------------------------------
(function urduRightJoinersDoNotElongateOnward() {
  eq(AshaarJustify.tatweelSlots('بڈ').length, 1, 'a tatweel is legal into ڈ (beh connects onward)');
  eq(AshaarJustify.tatweelSlots('ڈب').length, 0, 'no tatweel after ڈ (a right-joiner)');
  eq(AshaarJustify.tatweelSlots('بڑ').length, 1, 'a tatweel is legal into ڑ');
  eq(AshaarJustify.tatweelSlots('ڑب').length, 0, 'no tatweel after ڑ (a right-joiner)');
}());

// --- Backward compatibility --------------------------------------------------
(function nullTableIsFlat() {
  var slots = AshaarJustify.buildSlots('بتث', {});
  eq(slots.length, 2, 'no table → all legal slots present');
  eq(slots[0].score, 7, 'no table → flat DEFAULT_PRIORITY base');
}());

finish();
