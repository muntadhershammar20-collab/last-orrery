/* The Last Orrery - the Deep Sky: a second half for every constellation. Nothing here is "a little more of the same":
   each star changes how something behaves, and each constellation ends in one great move of its own. */
(function () {
  'use strict';
  var G = globalThis.G, D = G.data;
  D.KEY2_NEED = 75; D.GREAT_NEED = 85;

  function N(id, name, max, fx, desc, need, val) { return { id: id, name: name, max: max, fx: fx, desc: desc, need: need, val: val }; }
  /* a value that goes by steps instead of growing evenly */
  function steps(list) { return function (r) { return String(list[Math.max(1, Math.min(list.length, r)) - 1]); }; }

  D.CUTS = [10, 14, 20]; D.CUT_EVERY = [120, 100, 80];
  D.CHARGE_SECS = [4, 6, 8]; D.CHARGE_EVERY = 30;
  D.STAR_EVERY = [25, 20, 15];
  D.GOLDEN_EVERY = [30, 22, 15];
  D.STAMPEDE = [0.35, 0.55, 0.8]; D.STAMPEDE_SPEED = 1.6; D.PET_SHOW = 3.1; /* a pet's move on screen, in seconds */

  var DEEP = {
    blade: {
      a: [N('bd1', 'Twin Edge', 5, { twin: 0.08 }, '{v} chance that a strike lands twice', 45),
        N('bd2', 'Cleave', 5, { cleave: 0.2 }, '{v} of the damage left over carries to the next enemy', 55),
        N('bd3', 'Deep Wounds', 5, { bleed: 0.12 }, 'Critical strikes leave a wound that deals {v} of the hit again', 65)],
      b: [N('bd4', 'Ring Breaker', 5, { ringCombo: 3 }, 'Hitting the golden ring adds {v} to your combo', 45),
        N('bd5', 'Steady Breath', 5, { comboKeep: 0.15 }, 'Your combo fades {v} more slowly', 55),
        N('bd6', 'Practised Hand', 5, { autoHit: 0.3 }, 'Strikes you make without tapping hit {v} harder', 65)],
      keys: [{ id: 'lightning', name: 'Storm Caller', desc: 'Every 40th strike calls lightning worth 3 seconds of your whole team.' },
        { id: 'dancer', name: 'Blade Dancer', desc: 'The golden ring stays until you strike it, and comes back twice as fast.' }],
      great: N('bdG', 'Thousand Cuts', 3, { cuts: 1 }, 'Every 120 taps (100, then 80 at higher ranks) a flurry of {v} great slashes falls on the enemy', D.GREAT_NEED, steps(D.CUTS)),
      crown: [N('bdC', 'Heavy Rain', 5, { heavySooner: 1 }, 'Heavy Blow comes round sooner, by {v}', 95, function (r) { return r === 1 ? 'one strike' : r + ' strikes'; }),
        N('bdD', 'Clean Kill', 5, { execute: 0.05 }, 'Ordinary enemies below {v} health fall to your next strike', 95)]
    },
    captain: {
      a: [N('cd1', 'Opening Salvo', 5, { salvo: 0.2 }, 'When an enemy appears, your six strike at once for {v} of a blow', 45),
        N('cd2', 'Long Campaign', 5, { march: 0.012 }, 'In a long fight heroes hit {v} harder each second, for up to 10 seconds', 55),
        N('cd3', 'Veterans', 5, { veterans: 0.004 }, 'Every hero at level 300 or more adds {v} Hero Damage', 65)],
      b: [N('cd4', 'Drumbeat', 5, { drum: 0.06 }, 'After an ultimate, every hero attacks {v} faster for 8 seconds', 45),
        N('cd5', 'Full Ranks', 5, { ranks: 0.015 }, 'Each of your six adds {v} Hero Damage', 55),
        N('cd6', 'Rout', 5, { rout: 0.002 }, 'Each boss beaten adds {v} Hero Damage until you Rewind, up to 50 bosses', 65)],
      keys: [{ id: 'champion', name: 'Champion', desc: 'Your first hero hits twice as hard.' },
        { id: 'stalwart', name: 'Stalwart', desc: 'Bosses wait 20 seconds longer, but heroes attack a tenth slower.' }],
      great: N('cdG', 'Grand Charge', 3, { charge: 1 }, 'Every 30 seconds of fighting your six charge together: {v} seconds of their damage at once', D.GREAT_NEED, steps(D.CHARGE_SECS)),
      crown: [N('cdC', 'Honour Guard', 5, { honour: 0.06 }, 'Evolved heroes hit {v} harder', 95),
        N('cdD', 'No Retreat', 5, { noRetreat: 0.06 }, 'Below half health, bosses take {v} more from your heroes', 95)]
    },
    precision: {
      a: [N('pd1', 'Triple Edge', 5, { mega: 0.03 }, '{v} chance that a critical strike counts three times', 45),
        N('pd2', 'First Strike', 5, { first: 0.4 }, 'Your first strike on every enemy is critical and {v} harder', 55),
        N('pd3', 'Sure Hand', 5, { sure: 1 }, 'Every {v}th strike is critical without fail', 65, steps([12, 11, 10, 9, 8]))],
      b: [N('pd4', 'Echo', 5, { echo: 0.05 }, '{v} chance that a power is ready again at once', 45),
        N('pd5', 'Afterglow', 5, { glow: 0.06 }, 'For 8 seconds after a power, everything hits {v} harder', 55),
        N('pd6', 'Ricochet', 5, { ricochet: 0.02 }, 'Critical strikes also deal {v} of a second of your Hero Damage', 65)],
      keys: [{ id: 'allin', name: 'All or Nothing', desc: 'Critical hits are half as common, but deal two and a half times the damage.' },
        { id: 'steady', name: 'Steady Aim', desc: 'Critical Hit Chance +25%, but critical hits deal a fifth less.' }],
      great: N('pdG', 'Starfall', 3, { starfall: 1 }, 'Every {v}th critical strike pulls down a star worth 2 seconds of your whole team', D.GREAT_NEED, steps(D.STAR_EVERY)),
      crown: [N('pdC', 'Overcharge', 5, { overcharge: 0.1 }, 'Beating a boss takes {v} off the recharge of every power', 95),
        N('pdD', 'Weak Spot', 5, { press: 0.004 }, 'Each critical strike on a boss makes it take {v} more, up to 20 times', 95)]
    },
    fortune: {
      a: [N('fd1', 'Golden Touch', 5, { shake: 0.01 }, '{v} chance that a strike shakes loose a whole enemy’s gold', 45),
        N('fd2', 'Full Chests', 5, { chest: 0.2 }, 'Chests hold {v} more gold', 55),
        N('fd3', 'Heirlooms', 5, { heirloom: 0.04 }, '{v} chance that equipment comes one rarity higher', 65)],
      b: [N('fd4', 'Tide Reader', 5, { fish: 0.15 }, 'Fish are worth {v} more', 45),
        N('fd5', 'Prospector', 5, { ore: 0.1 }, '+{v} Ore from every block that holds some', 55),
        N('fd6', 'Good Host', 5, { townGold: 0.12 }, 'Customers in the Town pay {v} more', 65)],
      keys: [{ id: 'vault', name: 'Bank Vault', desc: 'Gold while you are away is tripled, but chests hold half as much.' },
        { id: 'bargain', name: 'Hard Bargain', desc: 'Hero levels cost a fifth less, but you earn a tenth less gold.' }],
      great: N('fdG', 'Golden Ones', 3, { golden: 1 }, 'Every {v}th ordinary enemy is a Golden One: 20 times the gold, and now and then a chest', D.GREAT_NEED, steps(D.GOLDEN_EVERY)),
      crown: [N('fdC', 'Deep Pockets', 5, { offlineCap: 2 }, 'Gold builds up {v} hours longer while you are away', 95),
        N('fdD', 'Compound Interest', 5, { compound: 0.002 }, '+{v} Gold for every boss beaten since your last Rewind', 95)]
    },
    companion: {
      a: [N('kd1', 'Evolved Bond', 5, { evoBond: 0.004 }, 'Every evolution among your pets adds {v} All Damage', 45),
        N('kd2', 'Double Yolk', 5, { yolk: 0.05 }, '{v} chance that an egg holds a second pet', 55),
        N('kd3', 'Bright Shells', 5, { bright: 0.03 }, '{v} chance that an egg hatches one rarity higher', 65)],
      b: [N('kd4', 'Second Roar', 5, { roar: 0.08 }, '{v} chance that a pet’s move strikes twice as hard', 45),
        N('kd5', 'Lead the Way', 5, { leadPet: 0.3 }, 'Your first pet hits {v} harder', 55),
        N('kd6', 'Quick Recall', 5, { recall: 4 }, 'Beating a boss takes {v} seconds off your pet’s move', 65)],
      keys: [{ id: 'legend', name: 'Legend Keeper', desc: 'Legendary and Mythic pets give half as much again.' },
        { id: 'menagerie', name: 'Menagerie', desc: 'Pets you have not equipped give three quarters of their bonus, but equipped pets hit a quarter less.' }],
      great: N('kdG', 'Stampede', 3, { stampede: 1 }, 'When your pet makes its move, your other pets follow with theirs at {v} force', D.GREAT_NEED, function (r) { return Math.round(D.STAMPEDE[Math.max(1, Math.min(3, r)) - 1] * 100) + '%'; }),
      crown: [N('kdC', 'Ancient Bond', 5, { petCrit: 0.2 }, 'Pets’ critical hits deal {v} more', 95),
        N('kdD', 'Heart of the Pack', 5, { packHeart: 0.03 }, 'Each equipped pet makes the others hit {v} harder', 95)]
    }
  };

  D.trees.forEach(function (t) {
    var d = DEEP[t.id]; t.deepA = d.a; t.deepB = d.b; t.keys2 = d.keys; t.great = d.great; t.crown = d.crown;
    t.nodes = t.nodes.concat(d.a, d.b, [d.great], d.crown); t.nodes.forEach(function (n) { n.tree = t.id; D.nodeById[n.id] = n; });
  });
  D.totalSkillRanks = D.trees.reduce(function (s, t) { return s + 2 + t.nodes.reduce(function (q, n) { return q + n.max; }, 0); }, 0);

  /* the bonuses that depend on how far you have come */
  G.hook('mods', function (add) {
    var s = G.S, r, n, id;
    function bosses(most) { return Math.min(most, Math.floor((s.runBest || 0) / 10)); }
    if ((r = G.rank('cd3'))) { n = 0; for (id in s.heroes) if (s.heroes[id].lv >= 300) n++; if (n) add('hero', 0.004 * r * n, 'skills'); }
    if ((r = G.rank('cd5'))) { n = 0; (s.party || []).forEach(function (h) { if (h && s.heroes[h] && s.heroes[h].lv > 0) n++; }); if (n) add('hero', 0.015 * r * n, 'skills'); }
    if ((r = G.rank('cd6')) && (n = bosses(50))) add('hero', 0.002 * r * n, 'skills');
    if ((r = G.rank('fdD')) && (n = bosses(200))) add('gold', 0.002 * r * n, 'skills');
    if ((r = G.rank('kd1'))) { n = 0; for (id in s.fam) n += s.fam[id].ev || 0; if (n) add('all', 0.004 * r * n, 'skills'); }
  });
  /* what the deep stars do in a fight, read once per change so the fight does not look them up every strike */
  G.hook('out', function (out, sum) {
    ['twin', 'cleave', 'bleed', 'ringCombo', 'comboKeep', 'autoHit', 'execute', 'salvo', 'march', 'drum', 'honour', 'noRetreat', 'mega', 'first', 'echo', 'glow', 'ricochet', 'press', 'overcharge', 'shake', 'heirloom', 'yolk', 'bright', 'roar', 'recall'].forEach(function (k) { out[k] = sum(k); });
    var r;
    out.sureEvery = (r = G.rank('pd3')) ? 13 - r : 0;
    out.cuts = G.rank('bdG'); out.charge = G.rank('cdG'); out.starfall = G.rank('pdG'); out.golden = G.rank('fdG'); out.stampede = G.rank('kdG');
  });
})();
