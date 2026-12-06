(async()=>{
try{
 for(const k of [saveKey,originalSaveKey,'charisma-quinta-voz',...Object.keys(origins).map(id=>'charisma-historia-'+id+'-v1')])localStorage.removeItem(k);
 const ok=(v,m)=>{if(!v)throw Error(m)}, click=id=>$(id).click(), sleep=n=>new Promise(r=>setTimeout(r,n));
 for(let i=0;i<60&&!document.getElementById('play-origin');i++)await sleep(70);
 const choose=(mode,id)=>{
  [...$('journey-modes').children][['story','group','survival'].indexOf(mode)].click();
  document.querySelector('[data-pick='+id+']').click();click('play-origin');
 };
 const go=p=>{player.x=p.x;player.y=p.y;};
 const clear=()=>{while(dialog)nextLine()};
 ok(menu.open,'menu open');choose('story','iris');ok($('scene-story'),'intro');
 click('scene-next');ok($('scene-story').textContent.includes('Danielle'),'kidnapping');
 click('scene-next');click('scene-next');clear();
 ok(activeHero==='iris'&&current==='grove'&&Object.keys(units).length===1,'solo origin');go(map().exits[0]);interaction();ok(current==='village','leave origin');
 const door=(id)=>{const p=places[current].find(q=>q.to===id);go(p);interaction();ok(current===id,'door '+id)};
 door('cottage');go(places.cottage.find(p=>p.type==='chest'));interaction();ok(realm().gold===22,'gold chest');
 door('village');door('smithy');go(townsfolk.ilara);interaction();ok($('market-choices'),'shop exists');$('market-choices').children[0].click();clear();ok(realm().gold===4&&weaponBonus()===2,'NPC purchase');
 go(townsfolk.ilara);interaction();$('market-choices').children[2].click();clear();ok(realm().errands.ore===1,'secondary accepted');
 arrive('forest',[203,140]);interaction();ok(realm().errands.ore===2,'ore pickup');arrive('smithy',[407,294]);interaction();$('market-choices').children[2].click();clear();ok(realm().errands.ore===3&&realm().gold===16,'ore hand in');
 arrive('lodge',[585,385]);interaction();$('market-choices').children[2].click();clear();arrive('cottage',[690,255]);interaction();clear();arrive('lodge',[585,385]);interaction();$('market-choices').children[2].click();clear();ok(realm().errands.letter===3,'letter quest');
 player.hp=1;player.ward=0;invincible=0;hurtPlayer(2);clear();
 ok(activeHero==='iris'&&current==='village'&&player.hp===maxHp()&&Object.keys(units).length===1,'solo defeat');
 arrive('lodge',[300,360]);save();click('choose-journey');click('resume-origin');
 ok(current==='lodge'&&player.x===300&&realm().errands.letter===3,'resume point');
 click('choose-journey');choose('group','mika');click('scene-skip');clear();ok(current==='smithy'&&activeHero==='mika'&&Object.keys(units).length===5,'group origin');
 arrive('prison',[345,145]);interaction();clear();ok(!progress.danielleFreed,'prison lock');
 const jailer=mobs.find(m=>m.kind==='gaoler');hurtEnemy(jailer,1000);
 go(map().npcs.find(n=>n.id==='captive-danielle'));interaction();clear();ok(units.danielle&&progress.danielleFreed,'Danielle recruited');
 click('choose-journey');choose('survival','danielle');await sleep(150);ok(survivalModeActive()&&document.querySelector('.survival-stats').textContent.includes('Danielle'),'survival');
 const st=newSurvivalState('danielle');const keys=new Set(['right','jumpTap','fire']);advanceSurvival(st,keys,.02);ok(st.x>200&&st.y<survivalGround&&st.bolts.length,'movement/fire');
 document.querySelector('[data-sv=exit]').click();ok(menu.open&&!survivalModeActive(),'return');document.title='TEST-OK expeditions, intro, solo, shops, errands, rescue, lateral survival';
}catch(e){document.title='TEST-FAIL '+e.message+' '+e.stack?.split('\n')[1]}
})();
