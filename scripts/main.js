const MODULE_ID = "harteschale-rollable";
const FLAG_KEY = "sheet";
const ATTRIBUTES = ["MU", "KL", "IN", "CH", "FF", "GE", "KO", "KK"];

const TALENT_SEEDS = [
  ["Menschenkenntnis","KL|IN|IN"],["Willenskraft","MU|MU|KL"],["Argument./Überzeug.","KL|KL|IN"],["Beleidigen/Provoz.","MU|IN|CH"],["Charme","IN|CH|CH"],["Drohen/Einschüchterung","MU|IN|CH"],["Lügen/Täuschen","KL|IN|CH"],["Verhand./Verbünden","KL|IN|CH"],
  ["Logistik/Organisat.","KL|KL|IN"],["Strategie","KL|KL|IN"],["Taktik","KL|KL|IN"],
  ["Alchemie","KL|IN|FF"],["Traditionelles Handw.","IN|FF|KO"],["Kunst-/Feinhandw.","KL|FF|FF"],
  ["Jagen/Verfolgen","MU|IN|KO"],["Pflanzenkunde","KL|IN|KO"],["Tierkunde","KL|IN|KO"],["Orientierung","KL|IN|IN"],["Wildnisleben","IN|GE|KO"],
  ["Allgemeinwissen","KL|KL|IN"],["Anführen","MU|IN|CH"],["Akadem. Wissen","KL|KL|IN"],["Heilkunst","IN|CH|FF"],["Götter/Kulte","KL|KL|IN"],["Magiekunde","KL|KL|IN"],["Seefahrt","FF|GE|KK"],["Kriegskunst","MU|KL|IN"],
  ["Handel","KL|KL|IN"],["Fahrzeuge Lenken","IN|CH|FF"],["Reiten","IN|GE|KK"],["Darbietung/Künste","IN|CH|CH"],["Sinnesschärfe","KL|IN|IN"],
  ["Athletik","GE|KO|KK"],["Körperbeherrschung","IN|GE|KK"],["Schleichen/Versteck.","IN|GE|GE"],["Selbstbeherrschung","MU|KO|KK"],
  ["Etikette/Geh. Gesell.","KL|IN|CH"],["Gassenw./Unterw.","KL|IN|CH"],["Nachfor./Recherche","KL|IN|CH"],["Stadtleben","KL|IN|CH"]
];

const LITURGY_SEEDS = [
  ["Eidsegen","I*","Berühr.","1 SR","LkP* Monate","MU/WK um 6/10 erleichtert für Erfüllung"],
  ["Schutzsegen","I*","Berühr.","2 Aktionen","LkP* SR","2 Schritt Radius Schutz vor niederen Wesen, SP für höhere"],
  ["Tranksegen","I*","Berühr.","1 Stunde","1 Tag","IN +3, 1 ER; W6 (1) Proph. +5, (2) MU, (3) KO, (4) KK +3, (5) 1 ER, (6) TaW +5"],
  ["Tischgebet {Speisesegen}","I*","Berühr.","6 Aktionen","1 Tag","Schlechte Eigenschaften -3, 1 EP für traviagefällige Arbeit"],
  ["Grabsegen","I*","Berühr.","6 Aktionen","LkP* SR","MU +3, Willenskraft +5, 1 Entrückungspunkt"],
  ["Weisheitssegen","I*","Berühr.","6 Aktionen","LkP* SR","KL +3, gMR +6, ein Reroll KL oder Talent auf KL"],
  ["Märtyrersegen","I*","selbst","4 Aktionen","LkP* SR","keine Abzüge aus Wunden/niedriger LE; SB +5, ein Zäh pro KR"],
  ["Kindersegen {Geburtssegen}","I*","Berühr.","6 Aktionen","LkP* SR","CH +3, Charme +5; verdoppelt wenn für Kinder/Schutzlose einsetzen"],
  ["Glückssegen","I*","Berühr.","6 Aktionen","LkP* SR","eine Wurfwiederholung für Talent, EW oder AW"],
  ["Heilungssegen","I*","Berühr.","2 Aktionen","augenblicklich","heilt augenblicklich 6 + 2 je 5 LkP* LeP"],
  ["Feuersegen","I*","Berühr.","6 Aktionen","LkP* SR","eine Waffe gilt als geweiht"],
  ["Harmoniesegen","I*","Berühr.","6 Aktionen","LkP* SR","MU, KL, IN, CH -6 erleichtert; Schlechte Eigenschaften -6"]
];

const DEFAULTS = {
  attributes: Object.fromEntries(ATTRIBUTES.map(k => [k, 11])),
  stats: { LE:"", LEmax:"", LEregen:"", INI:"", GS:"", RS:"", MR:"", gMR:"", kMR:"", AT:"", PA:"", AW:"", FK:"", WS:"", uRS:"", exhaustion:"", Frei:"", Wunden:"" },
  ap: { total:"", remaining:"", bonus:"" },
  languages: [], specialAbilities: [], talents: [], weapons: [], ranged: [], spells: [], liturgies: [], gifts: [], notes: ""
};

function seedTalents(){ return TALENT_SEEDS.map(([name,probe])=>({name,probe,taw:"0",mod:"0"})); }
function seedLiturgies(){ return LITURGY_SEEDS.map(([name,grad,range,ld,duration,effect])=>({name,grad,probe:"",wert:"0",mod:"0",range,ld,duration,cost:"",effect,deity:"",source:""})); }
function mergeSheetData(stored){
  const data = foundry.utils.deepClone(DEFAULTS);
  if(stored && typeof stored === "object"){
    for(const key of ["attributes","stats","ap"]){ if(stored[key] && typeof stored[key]==="object") Object.assign(data[key],stored[key]); }
    for(const key of ["languages","specialAbilities","talents","weapons","ranged","spells","liturgies","gifts"]){ if(Array.isArray(stored[key])) data[key]=foundry.utils.deepClone(stored[key]); }
    if(typeof stored.notes === "string") data.notes=stored.notes;
  }
  if(!data.talents.length) data.talents=seedTalents();
  if(!data.liturgies.length) data.liturgies=seedLiturgies();
  return data;
}
function n(value,fallback=0){ const x=Number(String(value??"").replace(",",".")); return Number.isFinite(x)?x:fallback; }
function probeParts(probe){ return String(probe??"").split(/[|,;/]+/).map(x=>x.trim().toUpperCase()).filter(Boolean).slice(0,3); }

Hooks.once("init",()=>{
  const {api,sheets}=foundry.applications; const {HandlebarsApplicationMixin}=api; const {ActorSheetV2}=sheets; const {DocumentSheetConfig}=foundry.applications.apps;
  class HarteschaleAddonSheet extends HandlebarsApplicationMixin(ActorSheetV2){
    static DEFAULT_OPTIONS=foundry.utils.mergeObject(super.DEFAULT_OPTIONS,{id:"harteschale-addon-sheet",classes:["sheet","actor","harteschale-addon-sheet"],tag:"form",position:{width:1180,height:900},window:{resizable:true},form:{closeOnSubmit:false,handler:async function(event,form){event.preventDefault();await this._saveForm(form);}}});
    static PARTS={form:{template:"modules/harteschale-rollable/templates/character-sheet.hbs",root:true}};
    get actor(){return this.document;}
    async _prepareContext(options){const c=await super._prepareContext(options);c.actor=this.actor;c.hs=mergeSheetData(this.actor.getFlag(MODULE_ID,FLAG_KEY));return c;}
    async _onRender(context,options){await super._onRender(context,options);
      // Foundry V14: force the actual application content to be the scroll container.
      // 0.9.5: make the Foundry window content a non-scrolling viewport and
      // make the sheet root itself the single, reliable scroll container.
      const app=this.element?.closest?.(".window-app") ?? this.element;
      const content=app?.querySelector?.(".window-content") ?? this.window?.content;
      const form=this.element?.closest?.("form") ?? this.form ?? this.element?.querySelector?.("form");
      const root=this.element?.matches?.(".harteschale-addon-sheet") ? this.element : this.element?.querySelector?.(".harteschale-addon-sheet");
      const body=root?.querySelector?.(".hs-body");
      if(content){
        Object.assign(content.style,{display:"flex",flexDirection:"column",overflow:"hidden",minHeight:"0",height:"100%",maxHeight:"100%",padding:"0"});
      }
      if(form){
        Object.assign(form.style,{display:"flex",flexDirection:"column",flex:"1 1 auto",minHeight:"0",height:"100%",maxHeight:"100%",overflow:"hidden"});
      }
      if(root){
        Object.assign(root.style,{display:"block",flex:"1 1 auto",minHeight:"0",height:"100%",maxHeight:"100%",overflowY:"auto",overflowX:"hidden",overscrollBehavior:"contain",scrollbarGutter:"stable"});
      }
      if(body){
        Object.assign(body.style,{display:"block",minHeight:"max-content",height:"auto",overflow:"visible"});
      }
      if(this._hsListenersBound)return;this._hsListenersBound=true;this.element.addEventListener("click",async e=>{const b=e.target.closest("button[data-action]");if(!b)return;e.preventDefault();try{switch(b.dataset.action){case"save-sheet":return this._saveForm(this.element.querySelector("form"));case"roll-attribute":return this._rollAttribute(b.dataset.attr);case"roll-talent":return this._rollRow(b,"talents","taw","TaP");case"roll-spell":return this._rollSpell(b);case"roll-liturgie":return this._rollRow(b,"liturgies","wert","LkP");case"roll-weapon":return this._rollWeapon(b);case"roll-ranged":return this._rollRanged(b);case"add-row":return this._addRow(b.dataset.type);case"delete-row":return this._deleteRow(b);}}catch(err){console.error(`${MODULE_ID} | Aktion fehlgeschlagen`,err);ui.notifications.error("Harteschale-Zusatzbogen: Aktion fehlgeschlagen. Siehe Konsole.");}});}
    async _saveForm(form){if(!form)return;const cur=mergeSheetData(this.actor.getFlag(MODULE_ID,FLAG_KEY));const fd=new FormData(form);for(const a of ATTRIBUTES)cur.attributes[a]=n(fd.get(`attributes.${a}`),0);for(const k of Object.keys(cur.stats))cur.stats[k]=String(fd.get(`stats.${k}`)??"");for(const k of Object.keys(cur.ap))cur.ap[k]=String(fd.get(`ap.${k}`)??"");cur.notes=String(fd.get("notes")??"");for(const type of ["languages","specialAbilities","talents","weapons","ranged","spells","liturgies","gifts"]){const src=Array.isArray(cur[type])?cur[type]:[];cur[type]=src.map((row,i)=>{const out={...row};for(const f of Object.keys(row))out[f]=String(fd.get(`${type}.${i}.${f}`)??"");return out;});}await this.actor.setFlag(MODULE_ID,FLAG_KEY,cur);ui.notifications.info("Harteschale-Zusatzbogen gespeichert.");await this.render({force:true});}
    async _addRow(type){const cur=mergeSheetData(this.actor.getFlag(MODULE_ID,FLAG_KEY));const defs={languages:{name:"Neue Sprache",value:"",writing:""},specialAbilities:{name:"Neue Sonderfertigkeit",note:""},talents:{name:"Neues Talent",probe:"KL|IN|CH",taw:"0",mod:"0"},weapons:{name:"Neue Waffe",tpkk:"",tpge:"",ini:"0",wm:"",at:"0",pa:"0",weaponTp:"",totalTp:"",dk:"",q:"",special:""},ranged:{name:"Neue Fernkampfwaffe",tpkk:"",tpge:"",lz:"",fk:"0",tp:"",range:"",tprange:"",q:"",special:"",count:""},spells:{name:"Neuer Zauber",stg:"",probe:"KL|IN|CH",zfw:"0",mod:"0",tp:"",ses:"",spez:"",zd:"",cost:"",range:"",duration:"",merkmale:"",lcd:""},liturgies:{name:"Neue Liturgie",grad:"",probe:"",wert:"0",mod:"0",range:"",ld:"",duration:"",cost:"",effect:"",deity:"",source:""},gifts:{name:"Neuer Eintrag",wert:"0",probe:"",mod:"0",note:""}};if(!defs[type])return;cur[type].push(foundry.utils.deepClone(defs[type]));await this.actor.setFlag(MODULE_ID,FLAG_KEY,cur);await this.render({force:true});}
    async _deleteRow(button){const row=button.closest(".hs-row");if(!row)return;const type=row.dataset.type,index=Number(row.dataset.index),cur=mergeSheetData(this.actor.getFlag(MODULE_ID,FLAG_KEY));if(!cur[type]?.[index])return;cur[type].splice(index,1);await this.actor.setFlag(MODULE_ID,FLAG_KEY,cur);await this.render({force:true});}
    async _rollAttribute(attr){const target=n(this.actor.getFlag(MODULE_ID,`${FLAG_KEY}.attributes.${attr}`),0),r=await new Roll("1d20").evaluate();await r.toMessage({speaker:ChatMessage.getSpeaker({actor:this.actor}),flavor:`${attr}-Probe`});ui.notifications[target&&r.total<=target?"info":"warn"](`${attr}: ${r.total} ${r.total<=target?"≤":">"} ${target}`);}
    async _rollRow(button,type,valueField,label){
      const row=button.closest(".hs-row, .hs-entry");
      if(!row){ui.notifications.warn("Keine Zeile für den Wurf gefunden.");return;}
      const probe=row.querySelector('[data-field="probe"]')?.value??"";
      const attrs=probeParts(probe);
      if(attrs.length!==3 || attrs.some(a=>!ATTRIBUTES.includes(a))){
        ui.notifications.warn(`${row.querySelector('[data-field="name"]')?.value||label}: Bitte drei gültige Probeattribute eintragen (z. B. MU|IN|CH).`);
        return;
      }
      const target=n(row.querySelector(`[data-field="${valueField}"]`)?.value,0);
      const mod=n(row.querySelector('[data-field="mod"]')?.value,0);
      let remaining=target+mod;
      const parts=[];
      for(const attr of attrs){
        const av=n(this.actor.getFlag(MODULE_ID,`${FLAG_KEY}.attributes.${attr}`),0);
        const r=await new Roll("1d20").evaluate();
        const cost=Math.max(0,r.total-av);
        remaining-=cost;
        parts.push(`${attr}: ${r.total}/${av}${cost?` (-${cost})`:" ✓"}`);
      }
      const name=row.querySelector('[data-field="name"]')?.value||label;
      const success=remaining>=0;
      const flavor=`<strong>${name}</strong><br>Probe: ${attrs.join(" / ")}<br>${parts.join(" · ")}<br>${label}: ${target} · Mod: ${mod}<br><strong>${success?"Probe gelungen":"Probe misslungen"}</strong> · ${label}*: ${remaining}`;
      await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:this.actor}),content:`<div class="hs-roll-result">${flavor}</div>`});
      ui.notifications[success?"info":"warn"](`${name}: ${success?"gelungen":"misslungen"} · ${label}* ${remaining}`);
    }
    async _rollSpell(button){
      const row=button?.closest?.(".hs-entry");
      if(!row){ui.notifications.warn("Keine Zauberzeile gefunden.");return;}
      const name=(row.querySelector('[data-field="name"]')?.value||"Zauber").trim();
      const probe=row.querySelector('[data-field="probe"]')?.value||"";
      const value=n(row.querySelector('[data-field="zfw"]')?.value,0);
      const mod=n(row.querySelector('[data-field="mod"]')?.value,0);
      const parts=probeParts(probe);
      if(parts.length!==3){ui.notifications.warn(`${name}: Bitte drei Probeattribute eintragen.`);return;}
      const attrs=parts.map(a=>n(this.actor.getFlag(MODULE_ID,`${FLAG_KEY}.attributes.${a}`),0));
      const rolls=await Promise.all([1,2,3].map(()=>new Roll("1d20").evaluate({async:true})));
      const costs=rolls.map((r,i)=>Math.max(0,r.total-attrs[i]));
      const remaining=value+mod-costs.reduce((a,b)=>a+b,0);
      const ok=remaining>=0;
      const rawTp=(row.querySelector('[data-field="tp"]')?.value||"").trim();
      const rawSes=(row.querySelector('[data-field="ses"]')?.value||"").trim();
      let damageHtml="";
      if(ok){
        const rollDamage=async(raw,label)=>{
          if(!raw)return "";
          const formula=raw.replace(/(\d*)W(\d+)/gi,(mm,d,sides)=>`${d||1}d${sides}`);
          try{
            const dr=await new Roll(formula).evaluate({async:true});
            return `<br>${label}: <strong>${dr.total}</strong> <span class="hs-muted">(${formula})</span>`;
          }catch(err){
            console.warn(`${MODULE_ID} | Zauber-Schadensformel ungültig`,raw,err);
            return `<br>${label}: <strong>nicht würfelbar</strong> <span class="hs-muted">(${raw})</span>`;
          }
        };
        damageHtml += await rollDamage(rawTp,"TP");
        damageHtml += await rollDamage(rawSes,"SES");
      }
      const flavor=`<strong>${name}</strong><br>Probe: ${parts.join("/")}, ZfW: ${value}${mod?` · Mod: ${mod}`:""}<br>W20: <strong>${rolls.map(r=>r.total).join(" / ")}</strong><br>Verbleibend: <strong>${remaining}</strong><br><strong>${ok?"Zauber gelingt":"Zauber misslingt"}</strong>${damageHtml}`;
      await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:this.actor}),content:`<div class="hs-roll-result">${flavor}</div>`});
      ui.notifications[ok?"info":"warn"](`${name}: ${ok?"Zauber gelingt":"Zauber misslingt"}${ok&&(rawTp||rawSes)?" – Schaden gewürfelt":""}`);
    }
    async _rollRanged(button){
      const row=button?.closest?.(".hs-row");
      if(!row){ui.notifications.warn("Keine Fernkampfzeile gefunden.");return;}
      const name=(row.querySelector('[data-field="name"]')?.value||"Fernkampfangriff").trim();
      const fkField=row.querySelector('[data-field="fk"]');
      const fk=n(fkField?.value, n(this.actor.getFlag(MODULE_ID,`${FLAG_KEY}.stats.FK`),0));
      const r=await new Roll("1d20").evaluate({async:true});
      const ok=fk>0 && r.total<=fk;
      const rawDamage=(row.querySelector('[data-field="tp"]')?.value || "").trim();
      let damageHtml="";
      if(ok){
        if(rawDamage){
          const formula=rawDamage.replace(/(\d*)W(\d+)/gi,(m,d,sides)=>`${d||1}d${sides}`);
          try{
            const dr=await new Roll(formula).evaluate({async:true});
            damageHtml=`<br>TP: <strong>${dr.total}</strong> <span class="hs-muted">(${formula})</span>`;
          }catch(err){
            console.warn(`${MODULE_ID} | Fernkampf-Schadensformel ungültig`,rawDamage,err);
            damageHtml=`<br>TP: <strong>nicht würfelbar</strong> <span class="hs-muted">(${rawDamage})</span>`;
          }
        }else{
          damageHtml=`<br>TP: <strong>keine TP eingetragen</strong>`;
        }
      }
      const range=row.querySelector('[data-field="range"]')?.value||"";
      const flavor=`<strong>${name}</strong><br>FK: ${fk}${range?` · Entfernung: ${range}`:""}<br>W20: <strong>${r.total}</strong><br><strong>${ok?"Angriff gelingt":"Angriff misslingt"}</strong>${damageHtml}`;
      await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:this.actor}),content:`<div class="hs-roll-result">${flavor}</div>`});
      ui.notifications[ok?"info":"warn"](`${name}: ${ok?"Angriff gelingt":"Angriff misslingt"}${ok&&rawDamage?" – TP gewürfelt":""}`);
    }
    async _rollWeapon(button){
      const row=button?.closest?.(".hs-row");
      if(!row){ui.notifications.warn("Keine Waffenzeile gefunden.");return;}
      const name=(row.querySelector('[data-field="name"]')?.value||"Nahkampfangriff").trim();
      const atField=row.querySelector('[data-field="at"]');
      const at=n(atField?.value, n(this.actor.getFlag(MODULE_ID,`${FLAG_KEY}.stats.AT`),0));
      const r=await new Roll("1d20").evaluate({async:true});
      const ok=at>0 && r.total<=at;
      const rawDamage=(row.querySelector('[data-field="totalTp"]')?.value || row.querySelector('[data-field="weaponTp"]')?.value || "").trim();
      let damageHtml="";
      if(ok){
        if(rawDamage){
          const formula=rawDamage.replace(/(\d*)W(\d+)/gi,(m,d,sides)=>`${d||1}d${sides}`);
          try{
            const dr=await new Roll(formula).evaluate({async:true});
            damageHtml=`<br>TP: <strong>${dr.total}</strong> <span class="hs-muted">(${formula})</span>`;
          }catch(err){
            console.warn(`${MODULE_ID} | Schadensformel ungültig`,rawDamage,err);
            damageHtml=`<br>TP: <strong>nicht würfelbar</strong> <span class="hs-muted">(${rawDamage})</span>`;
          }
        }else{
          damageHtml=`<br>TP: <strong>keine TP eingetragen</strong>`;
        }
      }
      const flavor=`<strong>${name}</strong><br>AT: ${at}<br>W20: <strong>${r.total}</strong><br><strong>${ok?"Angriff gelingt":"Angriff misslingt"}</strong>${damageHtml}`;
      await ChatMessage.create({speaker:ChatMessage.getSpeaker({actor:this.actor}),content:`<div class="hs-roll-result">${flavor}</div>`});
      ui.notifications[ok?"info":"warn"](`${name}: ${ok?"Angriff gelingt":"Angriff misslingt"}${ok&&rawDamage?" – TP gewürfelt":""}`);
    }
  }
  DocumentSheetConfig.registerSheet(foundry.documents.Actor,MODULE_ID,HarteschaleAddonSheet,{types:["character"],makeDefault:false,label:"Harteschale Zusatzbogen"});
  console.log(`${MODULE_ID} | 0.9.9 geladen`);
});
