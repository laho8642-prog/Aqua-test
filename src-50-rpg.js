/* ==== 50-rpg.js ==== */
/* ================= DOMAIN: cá, chỉ số, chăm sóc, phần thưởng ================= */
(function(){
'use strict';
var AQ=window.AQ, D=AQ.data;
var NATURE_KEYS=Object.keys(D.NATURES_DB);
var NAME_TO_ID={}; Object.keys(D.SPECIES_DB).forEach(function(k){NAME_TO_ID[D.SPECIES_DB[k].name]=k;});
var START_DEX={Common:1,Rare:1,Ultra:1,Super:1,Mythic:1};

function rnd(a){return a[Math.floor(Math.random()*a.length)];}
function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function speciesId(f){
  if(f&&f.rpg&&f.rpg.sid&&D.SPECIES_DB[f.rpg.sid]) return f.rpg.sid;
  return NAME_TO_ID[f&&f.species]||'red_barito';
}
function natureFromId(id){var h=0;for(var i=0;i<String(id).length;i++)h=(h*31+String(id).charCodeAt(i))>>>0;return NATURE_KEYS[h%NATURE_KEYS.length];}
function ensureFish(f){
  if(!f) return f;
  if(!f.id) f.id='f_'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);
  var r=f.rpg||(f.rpg={});
  r.sid=speciesId(f); f.species=D.SPECIES_DB[r.sid].name;
  if(!Number.isFinite(r.level)) r.level=1;
  if(!Number.isFinite(r.exp)) r.exp=0;
  if(!D.NATURES_DB[r.nature]) r.nature=natureFromId(f.id+r.sid);
  if(!Number.isFinite(r.stage)) r.stage=0;
  if(!r.equip) r.equip={head:null,dorsal:null,tail:null,aura:null,skin:null};
  if(r.relic===undefined) r.relic=null;
  if(!Number.isFinite(r.bond)) r.bond=0;
  if(!Number.isFinite(r.bondPts)) r.bondPts=0;
  return f;
}
function rarityOf(f){
  var sp=D.SPECIES_DB[speciesId(f)];
  var g=f.genes&&f.genes.rarity;
  if(g&&D.RARITY[g]&&(f.species==='Red Barito'||f.species==='Yellow Sentarum')&&D.RARITY[g].ord>D.RARITY[sp.rarity].ord) return g;
  return sp.rarity;
}
/* Phong Độ: cá no + hồ sạch + tâm trạng tốt => +5%..+15% */
function careBuff(f,state){
  var hunger=Number.isFinite(f.hunger)?f.hunger:state.hunger;
  var env=Number.isFinite(state.environmentStability)?state.environmentStability:0.8;
  var stress=Number.isFinite(f.stress)?f.stress:0;
  if(hunger>70||stress>0.55) return 0;
  var score=clamp((70-hunger)/55,0,1)*0.5+clamp((env-0.55)/0.4,0,1)*0.35+clamp(1-stress*2,0,1)*0.15;
  if(score<0.25) return 0;
  return Math.round((0.05+0.10*clamp((score-0.25)/0.7,0,1))*100)/100;
}
function baseStats(sid,level,stage){
  var b=D.SPECIES_DB[sid].stats, lv=Math.max(1,level)-1, ev=D.EVOLUTION[clamp(stage|0,0,2)].mult;
  return {hp:b.hp*(1+0.065*lv)*ev, atk:b.atk*(1+0.06*lv)*ev, def:b.def*(1+0.055*lv)*ev, spd:(b.spd+0.35*lv)*(1+(ev-1)*0.25),
    crit:b.crit, critDmg:b.critDmg, res:b.res};
}
function applyNature(s,nature){
  var n=D.NATURES_DB[nature]; if(!n) return s;
  s[n.up]*=1.1; s[n.down]*=0.9; return s;
}
function fishStats(f,state){
  ensureFish(f);
  var r=f.rpg, s=applyNature(baseStats(r.sid,r.level,r.stage),r.nature);
  var rare=D.RARITY[rarityOf(f)].ord-D.RARITY[D.SPECIES_DB[r.sid].rarity].ord;
  if(rare>0){s.hp*=1+0.04*rare;s.atk*=1+0.04*rare;}
  var relic=r.relic&&D.COSMETICS_DB.relics[r.relic];
  if(relic){Object.keys(relic.mods).forEach(function(k){
    if(k==='crit'||k==='critDmg'||k==='res') s[k]+=relic.mods[k]; else s[k]*=1+relic.mods[k];});}
  var buff=state?careBuff(f,state):0;
  if(buff){['hp','atk','def','spd'].forEach(function(k){s[k]*=1+buff;});}
  s.hp=Math.round(s.hp);s.atk=Math.round(s.atk);s.def=Math.round(s.def);s.spd=Math.round(s.spd);
  s.buff=buff; s.relicPassive=relic&&relic.passive||null;
  return s;
}
function expNeed(lv){return 40+lv*25;}
function gainExp(f,amount){
  ensureFish(f); var r=f.rpg, ups=0; r.exp+=Math.round(amount);
  while(r.level<40&&r.exp>=expNeed(r.level)){r.exp-=expNeed(r.level);r.level++;ups++;}
  if(r.level>=40) r.exp=0;
  return ups;
}
function canEvolve(f,state){
  ensureFish(f); var next=D.EVOLUTION[f.rpg.stage+1];
  if(!next) return {ok:false,why:'Đã đạt bậc tối đa'};
  if(f.rpg.level<next.lv) return {ok:false,why:'Cần cấp '+next.lv,next:next};
  if(state.rpg.items.stone<next.stones) return {ok:false,why:'Cần '+next.stones+' Đá Tiến Hoá',next:next};
  if(state.rpg.ngoc<next.gems) return {ok:false,why:'Cần '+next.gems+' Ngọc',next:next};
  return {ok:true,next:next};
}
function evolve(f,state){
  var c=canEvolve(f,state); if(!c.ok) return false;
  state.rpg.items.stone-=c.next.stones; state.rpg.ngoc-=c.next.gems; f.rpg.stage++; return true;
}
function addBond(f,pts){
  ensureFish(f); f.rpg.bondPts+=pts;
  while(f.rpg.bond<10&&f.rpg.bondPts>=20+f.rpg.bond*10){f.rpg.bondPts-=20+f.rpg.bond*10;f.rpg.bond++;}
}

/* Tạo cá mới tương thích hồ cá gốc */
function createFish(sid,level,opts){
  opts=opts||{}; var sp=D.SPECIES_DB[sid], now=Date.now();
  var f={ id:'f_'+now.toString(36)+Math.floor(Math.random()*1e6).toString(36), species:sp.name,
    born:now-18*86400000, last:now, growthDays:30, hunger:40, eaten:6, lastMeal:0, nutritionPoints:5, formScore:0.3,
    color_saturation:0.7, bunga_density:0, fin_condition:0.97, geneticSeed:0.6+Math.random()*0.35, genes:opts.genes||null,
    stress:0, stressUntil:0, lastStress:0, lastWallHit:0, gate1Done:true, gate2Done:false, sandboxDays:0, sandboxLength:null,
    rpg:{sid:sid, level:Math.max(1,level|0||1), exp:0, nature:opts.nature||rnd(NATURE_KEYS), stage:0,
      equip:{head:null,dorsal:null,tail:null,aura:null,skin:opts.skin||null}, relic:null, bond:0, bondPts:0} };
  if(f.rpg.level>=25) f.rpg.stage=2; else if(f.rpg.level>=12) f.rpg.stage=1;
  return f;
}
function allFish(state){return (state.fishes||[]).concat(state.storage||[]);}
function findFish(state,id){return allFish(state).find(function(f){return f.id===id;});}
function addFish(state,f){
  markDex(state,speciesId(f),'owned');
  if((state.fishes||[]).length<AQ.boot.tier.maxTank){state.fishes.push(f);return 'tank';}
  state.storage.push(f); return 'storage';
}
function markDex(state,sid,kind){
  var d=state.rpg.dex[sid]||(state.rpg.dex[sid]={seen:false,owned:false,defeated:0});
  d.seen=true;
  if(kind==='owned') d.owned=true;
  if(kind==='defeated') d.defeated++;
}
function teamFish(state){
  var t=(state.rpg.team||[]).map(function(id){return findFish(state,id);}).filter(Boolean);
  if(!t.length) t=(state.fishes||[]).slice(0,3);
  return t.slice(0,3);
}

/* Blindbox: tỉ lệ theo độ hiếm */
function rollSpecies(){
  var x=Math.random(), rar= x<0.008?'Mythic': x<0.04?'Super': x<0.14?'Ultra': x<0.42?'Rare':'Common';
  var keys=Object.keys(D.SPECIES_DB).filter(function(k){var s=D.SPECIES_DB[k];return !s.boss&&s.rarity===rar;});
  if(!keys.length){
    keys= rar==='Mythic'?['red_barito','arowana_gold','gar_ancient']:['red_barito'];
    return {sid:rnd(keys), rarity:rar, mythicSkin: rar==='Mythic'?rnd(['platinum','bloodgold','albino']):null};
  }
  return {sid:rnd(keys), rarity:rar, mythicSkin:null};
}
function captureChance(unit,bait,eventMult){
  var sp=D.SPECIES_DB[unit.sid]; if(!sp.capturable) return 0;
  var ratio=unit.hp/unit.maxHp;
  if(ratio>0.3&&!unit.broken) return 0;
  var c=D.RARITY[sp.rarity].cap*(1.25-ratio)*(unit.broken?1.3:1)*D.BAITS[bait].mult*(eventMult||1);
  return clamp(c,0.05,0.95);
}
function stars(res){
  if(!res.win) return 0;
  var s=1;
  if(res.deaths===0) s++;
  if(res.hpRatio>=0.6) s++;
  if(res.turns<=res.par) s++;
  if(res.breaks>=1) s++;
  return Math.min(5,s);
}
function totalStars(state){return Object.keys(state.rpg.stages).reduce(function(a,k){return a+(state.rpg.stages[k].stars||0);},0);}
function stageUnlocked(state,idx){
  if(state.sandbox) return true;
  return idx===0 || !!state.rpg.stages[D.STAGES_DB[idx-1].id];
}
function towerEnemies(floor){
  var pool=Object.keys(D.SPECIES_DB).filter(function(k){return !D.SPECIES_DB[k].boss;});
  var bosses=Object.keys(D.BOSS_DB), lv=Math.min(40,3+floor*2);
  if(floor%5===0) return [{sp:bosses[(floor/5-1)%bosses.length],lv:lv-1}];
  var n=Math.min(3,1+Math.floor(floor/2)), out=[];
  for(var i=0;i<n;i++) out.push({sp:pool[(floor*7+i*5)%pool.length],lv:lv});
  return out;
}
function checkAchievements(state){
  var r=state.rpg, rep={wins:r.stats.wins,breaks:r.stats.breaks,captures:r.stats.captures,
    dex:Object.keys(r.dex).length, bosses:D.STAGES_DB.filter(function(s){return s.boss&&r.stages[s.id];}).length,
    stars:totalStars(state), tower:r.towerBest, gallery:(state.gallery||[]).length,
    maxStage:allFish(state).reduce(function(m,f){return Math.max(m,f.rpg?f.rpg.stage:0);},0), tankCount:(state.fishes||[]).length};
  var got=[];
  D.ACHIEVEMENTS.forEach(function(a){if(!r.ach[a.id]&&a.test(rep)){r.ach[a.id]=Date.now();r.ngoc+=a.gems;got.push(a);}});
  return got;
}
AQ.rpg={clamp:clamp, speciesId:speciesId, ensureFish:ensureFish, rarityOf:rarityOf, careBuff:careBuff, baseStats:baseStats, applyNature:applyNature,
  fishStats:fishStats, expNeed:expNeed, gainExp:gainExp, canEvolve:canEvolve, evolve:evolve, addBond:addBond, createFish:createFish,
  allFish:allFish, findFish:findFish, addFish:addFish, markDex:markDex, teamFish:teamFish, rollSpecies:rollSpecies,
  captureChance:captureChance, stars:stars, totalStars:totalStars, stageUnlocked:stageUnlocked, towerEnemies:towerEnemies,
  checkAchievements:checkAchievements, NATURE_KEYS:NATURE_KEYS};
})();

