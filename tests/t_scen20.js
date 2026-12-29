// ---------------- NPC 아군: 적 편집창 재사용, 자기 턴, 0 HP에도 남기, 적 → 아군 ----------------
(()=>{const R=T.run;
const mk=id=>{npcAllyForm(id);const set=(f,v)=>{document.querySelector(`#modal [data-f="${f}"]`).value=v};set('maxHp',50);set('def',11);foeSave();return P.combat.allies.at(-1)};
R('NPC 아군 추가와 수치 기억',()=>{T.reset();P.combat.allies=[];P.npcs=[{id:'nx',name:'프리마',imgs:[]}];const a=mk('nx'),u=unitOf('a:'+a.id);
  T.ok('이름·HP',a.name==='프리마'&&a.hp===50&&u.def===11&&u.ally&&u.npc,JSON.stringify(a));T.ok('적 목록에는 없음',!P.combat.enemies.some(e=>e.id===a.id));
  T.ok('인물사전에 수치 저장',P.npcs[0].battle?.maxHp===50&&P.npcs[0].battle.id===undefined);P.combat.allies=[];npcAllyForm('nx');T.ok('다음 전투에 다시 채움',document.querySelector('#modal [data-f="maxHp"]').value==='50');foeSave()});
R('NPC 아군 턴과 대상',()=>{const a=P.combat.allies[0],k='a:'+a.id;P.combat.acted={};for(const c of pcs())P.combat.acted['c:'+c.id]=true;for(const e of P.combat.enemies)P.combat.acted['e:'+e.id]=true;
  T.ok('NPC 턴이 남음',nextTurn()==='pc');P.combat.acted[k]=true;T.ok('모두 끝',nextTurn()==='end');P.combat.acted={};
  a.atk=[{n:'베기',range:'근접',a1:'dex',a2:'mig',acc:0,dmg:5,type:'물리',multi:1,d:'명중하면 중독'}];actOpen(k);AF.act='atk';AF.opt=0;
  const pool=actPool0(unitOf(k),actOptions(unitOf(k),'atk')[0]);T.ok('적을 노림',pool.length&&pool.every(t=>t.k.startsWith('e:')));
  const foe=P.combat.enemies.find(e=>e.hp>0);T.ok('적도 NPC를 노림',(()=>{const A=AF.act;AF.act='atk';const p=actPool0(unitOf('e:'+foe.id),{});AF.act=A;return p.some(t=>t.k===k)})());$('#modal').innerHTML=''});
R('NPC 아군은 아군 쪽으로 판정·표시',()=>{const a=P.combat.allies[0],k='a:'+a.id,foe=P.combat.enemies.find(e=>e.hp>0);P.combat.acted={};P.combat.first='pc';actOpen(k);T.act('atk','베기');T.tg(foe.name);T.roll();
  T.ok('판정이 아군 쪽',AF.res?.e?.side==='pc',AF.res?.e?.side);$('#modal').innerHTML='';renderCombat();const cl=()=>document.querySelector(`#units [data-k="${k}"]`)?.className||'';T.ok('아군 차례에 강조',/\bpc\b/.test(cl())&&/\bturn\b/.test(cl()),cl());
  P.combat.first='npc';renderCombat();T.ok('적 차례에는 강조 없음',!/\bturn\b/.test(cl()),cl());P.combat.first='pc'});
R('NPC 아군은 쓰러져도 남음',()=>{const a=P.combat.allies[0];applyDmg('a:'+a.id,999,'물리');T.ok('0 HP로 남음',P.combat.allies.includes(a)&&a.hp===0)});
R('적을 아군으로',()=>{const e=P.combat.enemies[0],n=P.combat.enemies.length;P.combat.acted['e:'+e.id]=true;foeToAlly(e.id);const a=P.combat.allies.at(-1);
  T.ok('옮겨짐',P.combat.enemies.length===n-1&&a.id===e.id&&a.kind==='npc'&&a.hp===e.hp);T.ok('행동 표시 유지',P.combat.acted['a:'+e.id]===true&&!('e:'+e.id in P.combat.acted))});
P.combat.allies=[];P.npcs=[];T.reset();
})();
