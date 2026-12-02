const HS = {
  attrs: ["MU","KL","IN","CH","FF","GE","KO","KK"],
  attrNames: {MU:"Mut",KL:"Klugheit",IN:"Intuition",CH:"Charisma",FF:"Fingerfertigkeit",GE:"Gewandtheit",KO:"Konstitution",KK:"Körperkraft"},
  defaults: {
    attributes:{MU:11,KL:11,IN:11,CH:11,FF:11,GE:11,KO:11,KK:11},
    stats:{LE:26,AE:0,KE:0,INI:"11 + 1W6",GS:8,MR:0,gMR:0,kMR:0,AT:7,PA:7,AW:7,FK:7,WS:"6/12/18",RS:0,Erm:0,AP:0,RestAP:0,BonusAP:0},
    talents:[], weapons:[], ranged:[], spells:[], liturgies:[], notes:""
  },
  async ensure(actor){
    const s=actor.system||{};
    const d=foundry.utils.deepClone(HS.defaults);
    const patch={};
    for(const k of Object.keys(d.attributes)) if(s.attributes?.[k]==null) patch[`attributes.${k}`]=d.attributes[k];
    for(const k of Object.keys(d.stats)) if(s.stats?.[k]==null) patch[`stats.${k}`]=d.stats[k];
    for(const k of ['talents','weapons','ranged','spells','liturgies']) if(!Array.isArray(s[k])) patch[k]=[];
    if(s.notes==null) patch.notes='';
    if(Object.keys(patch).length) await actor.update({system:patch});
  },
  formula3(a,b,c,mod=0){ return `1d20 + 1d20 + 1d20`; },
  async roll3(name, attrs, value, mod=0){
    const r=await new Roll('1d20 + 1d20 + 1d20').evaluate();
    const dice=r.dice?.[0]?.results?.map(x=>x.result)??[];
    const total=dice.reduce((a,b)=>a+b,0);
    const target=(Number(value)||0)+Number(mod||0);
    const msg=`<div class="hs-roll"><b>${foundry.utils.escapeHTML(name)}</b><div class="hs-dice">${dice.join(' + ')} = ${total}</div><div>TaW/Zielwert: ${target}</div><div class="hs-attrs">${attrs.join(' / ')}</div></div>`;
    await ChatMessage.create({content:msg}); return r;
  },
  async roll1(name, value=0){
    const r=await new Roll('1d20').evaluate();
    const total=r.total; const target=Number(value)||0;
    await ChatMessage.create({content:`<div class="hs-roll"><b>${foundry.utils.escapeHTML(name)}</b><div class="hs-dice">${r.result}</div><div>Wert: ${target}</div></div>`});
  }
};

class HarteschaleSheet extends foundry.appv1.sheets.ActorSheet {
  static get defaultOptions(){ return foundry.utils.mergeObject(super.defaultOptions,{classes:['sheet','actor','harteschale-sheet'],width:1100,height:820,resizable:true,tabs:[{navSelector:'.sheet-tabs',contentSelector:'.sheet-body',initial:'basis'}]}); }
  get template(){return 'modules/harteschale-rollable/templates/character-sheet.hbs';}
  async getData(options={}){ const data=await super.getData(options); await HS.ensure(this.actor); data.system=this.actor.system; data.actor=this.actor; data.attrs=HS.attrs; data.attrNames=HS.attrNames; return data; }
  activateListeners(html){
    super.activateListeners(html);
    html.find('[data-edit]').on('change',async ev=>{const el=ev.currentTarget; await this.actor.update({[el.dataset.edit]:el.value});});
    html.find('.hs-attr-roll').on('click',ev=>{const k=ev.currentTarget.dataset.attr; HS.roll1(`${HS.attrNames[k]} (${k})`,this.actor.system.attributes[k]);});
    html.find('.hs-talent-roll').on('click',ev=>{const i=Number(ev.currentTarget.dataset.index), t=this.actor.system.talents[i]; HS.roll3(t.name,t.attrs||[],t.value,t.mod||0);});
    html.find('.hs-weapon-roll').on('click',async ev=>{const i=Number(ev.currentTarget.dataset.index), w=this.actor.system.weapons[i]; const r=await new Roll(w.atFormula||'1d20').evaluate(); await ChatMessage.create({content:`<div class="hs-roll"><b>${foundry.utils.escapeHTML(w.name||'Waffe')}</b><div class="hs-dice">${r.result}</div><div>AT ${w.at??''} / PA ${w.pa??''} · TP ${w.tp??''}</div></div>`});});
    html.find('.hs-ranged-roll').on('click',async ev=>{const i=Number(ev.currentTarget.dataset.index), w=this.actor.system.ranged[i]; const r=await new Roll(w.fkFormula||'1d20').evaluate(); await ChatMessage.create({content:`<div class="hs-roll"><b>${foundry.utils.escapeHTML(w.name||'Fernkampf')}</b><div class="hs-dice">${r.result}</div><div>FK ${w.fk??''} · TP ${w.tp??''}</div></div>`});});
    html.find('.hs-spell-roll').on('click',ev=>{const i=Number(ev.currentTarget.dataset.index), s=this.actor.system.spells[i]; HS.roll3(s.name,s.attrs||[],s.zfw,s.mod||0);});
    html.find('.hs-lit-roll').on('click',ev=>{const i=Number(ev.currentTarget.dataset.index), l=this.actor.system.liturgies[i]; HS.roll3(l.name,l.attrs||[],l.lkp,l.mod||0);});
    html.find('.hs-add').on('click',async ev=>{const type=ev.currentTarget.dataset.add; const item={name:'Neue '+type}; if(type==='talent')Object.assign(item,{attrs:['KL','IN','CH'],value:0,mod:0}); if(type==='weapon')Object.assign(item,{at:0,pa:0,tp:'',atFormula:'1d20'}); if(type==='ranged')Object.assign(item,{fk:0,tp:'',fkFormula:'1d20'}); if(type==='spell')Object.assign(item,{attrs:['KL','IN','CH'],zfw:0}); if(type==='liturgy')Object.assign(item,{attrs:['MU','KL','CH'],lkp:0}); const arr=foundry.utils.deepClone(this.actor.system[type+'s']||[]); arr.push(item); await this.actor.update({system:{[type+'s']:arr}}); this.render(false);});
    html.find('.hs-delete').on('click',async ev=>{const type=ev.currentTarget.dataset.type, i=Number(ev.currentTarget.dataset.index); const arr=foundry.utils.deepClone(this.actor.system[type]||[]); arr.splice(i,1); await this.actor.update({system:{[type]:arr}}); this.render(false);});
  }
}

Hooks.once('init', () => {
  Actors.registerSheet('harteschale-rollable', HarteschaleSheet, {
    types: ['character'],
    makeDefault: true,
    label: 'Harteschale – Rollbarer Charakterbogen'
  });
});
Hooks.on('renderActorSheet', (app,html)=>{ if(app.actor.type==='character' && !app.opt
