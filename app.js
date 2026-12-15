{
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r0=n=>Math.round(+n||0);
const SLOTS=['Breakfast','Lunch','Snack','Dinner'];
const RICE_KCAL=1.3,RICE_G_PER_ML=0.85;
const FOODS=FOOD_DATA.map(([n,k100,g,t,tag='',pc=0,u='',al=''])=>({n,k100,g,t,tag:tag||'',pc:+pc||0,u:u||'pc',al:al||''}));
const KIND={rice:['#fffaf0','#c9b58c',1.5],meat:['#8a4a22','#6b3518',1.5],fish:['#d9a35a','#b07a35',1.4],veg:['#58a85c','#3f8045',1.1],egg:['#fff3c4','#f5b91f',0.7],noodle:['#e8b75a','#c48d2f',1.1],fried:['#c97b2f','#9a5a1d',1.3],bread:['#e7b778','#c48b45',1.2],sweet:['#d98bb6','#b0628c',1.2],fruit:['#ffb43c','#e08e12',1.0],soup:['#e9c27a','#c99d4d',0],drink:['#7a4a2c','#5b351e',0],other:['#e39a5b','#c0763b',1.2]};
const PLATES=()=>[{name:'Round plate',shape:'round',cm:24.1},{name:'Rectangle plate',shape:'rect',cm:26.4,w:14.5}];
const KEY='kain-app';

let S={goal:1600,cup:160,plates:PLATES(),days:{},weights:[],scanned:{},units:{},planEx:[],ai:{key:'',model:''}};
let day=ymd(new Date()),view='today',plate=[],plateIdx=0,lastPlan=null,installEvt=null;

function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(s,n){const [y,m,d]=s.split('-').map(Number);return ymd(new Date(y,m-1,d+n))}
function dayLabel(s){const t=ymd(new Date());if(s===t)return 'Today';if(s===addDays(t,-1))return 'Yesterday';const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})}
function entries(d=day){return S.days[d]||[]}
function eaten(d=day){return entries(d).reduce((a,e)=>a+r0(e.kcal),0)}
function kindOf(t){return KIND[t]?t:'other'}
function isRice(e){return e.t==='rice'||/\b(rice|kanin|sinangag)\b/i.test(e.n)}
function cupG(){return S.cup*RICE_G_PER_ML}
function riceCups(g){return g/cupG()}
const fmtN=n=>{const q=Math.round(n*4)/4;if(Math.abs(q-n)>0.01)return String(Math.round(n*10)/10);const w=Math.floor(q),fr={0:'',.25:'¼',.5:'½',.75:'¾'}[q-w];return (w?String(w):'')+fr||'0'};
function fmtCup(c){return c<=0?'0 cup':fmtN(Math.round(c*4)/4)+' cup'}
function allFoods(){return FOODS.concat(Object.values(S.scanned||{}).filter(f=>f&&f.k100!=null))}
function findFood(n){return allFoods().find(f=>f.n===n)}
function qtyText(f,g){const near=(v,st)=>{const q=Math.round(v/st)*st;return (Math.abs(q-v)>0.04?'≈':'')+fmtN(q||st)};if(f.t==='rice')return near(g/cupG(),.25)+' my cup';if(f.pc>0)return near(g/f.pc,.5)+' '+f.u;return ''}

function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)}

function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Phone storage is full')}}
function load(){try{const j=JSON.parse(localStorage.getItem(KEY)||'null');if(j)S=Object.assign(S,j)}catch(e){}if(!okPlates(S.plates))S.plates=PLATES();S.ai=S.ai||{key:'',model:''};S.scanned=S.scanned||{};S.units=S.units||{};S.planEx=S.planEx||[]}
function applyTheme(){const t=S.theme||'system',r=document.documentElement;if(t==='system')delete r.dataset.theme;else r.dataset.theme=t;const dark=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.querySelectorAll('meta[name=theme-color]').forEach(m=>{m.content=dark?'#000000':'#f2f2f7'})}
function okPlates(a){return Array.isArray(a)&&a.length===2&&a.every(p=>p&&(p.shape==='round'||p.shape==='rect')&&p.cm>0&&(p.shape==='round'||p.w>0))}
let asked=false;
function persist(){save();if(!asked&&navigator.storage&&navigator.storage.persist){asked=true;navigator.storage.persist().catch(()=>{})}}

function render(){
  const g=S.goal,e=eaten(),l=g-e;
  $('#dlabel').textContent=dayLabel(day);
  $('#next').disabled=day>=ymd(new Date());
  $('#left').textContent=Math.abs(l);
  $('#leftl').textContent=l<0?'kcal over':'kcal left';
  $('#left').className=l<0?'over':'';
  $('#eaten').textContent=e;
  $('#goalv').textContent=g;
  $('#ricev').textContent=fmtCup(riceCups(entries().filter(isRice).reduce((a,x)=>a+(+x.g||0),0)));
  $('#arc').setAttribute('stroke-dasharray',(Math.min(1,e/g)*264)+' 264');
  $('#arc').style.stroke=l<0?'var(--red)':'var(--acc)';
  $('#slots').innerHTML=SLOTS.map(s=>{
    const it=entries().map((x,i)=>({...x,i})).filter(x=>x.s===s);
    const k=it.reduce((a,x)=>a+r0(x.kcal),0);
    return `<div class="slot"><h3>${s}<em>${k?k+' kcal':''}</em></h3>${it.map(x=>`<div class="item"><span class="dot" style="background:${KIND[kindOf(x.t)][0]};border:2px solid ${KIND[kindOf(x.t)][1]}"></span><span class="n">${esc(x.n)}<small>${x.q?esc(x.q)+' · ':''}${x.g?r0(x.g)+' g':''}${isRice(x)&&!/my cup/.test(x.q||'')&&x.g?' · '+fmtCup(riceCups(x.g)):''}</small></span><span class="k">${r0(x.kcal)}</span><button class="x" data-del="${x.i}" aria-label="Remove ${esc(x.n)}">✕</button></div>`).join('')}<button class="add" data-add="${s}">+ Add</button></div>`;
  }).join('');
  $('#installb').classList.toggle('hide',!installEvt);
  if(view==='plan')renderPlan();
  if(view==='plate')renderPlate();
  if(view==='me')renderMe();
  if(view==='snap')renderSnapSetup();
}

function go(v){
  view=v;
  document.querySelectorAll('.view').forEach(x=>x.classList.toggle('on',x.id==='v-'+v));
  document.querySelectorAll('nav button').forEach(b=>b.dataset.v===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  if(location.hash!=='#'+v)history.replaceState(null,'','#'+v);
  render();
  window.scrollTo(0,0);
}

function logItems(items,slot){
  const d=S.days[day]=entries().slice();
  items.forEach(x=>d.push({n:x.n,g:r0(x.g),kcal:r0(x.kcal),t:x.t||'other',q:x.q||'',s:slot,at:Date.now()}));
  persist();render();
  const l=S.goal-eaten();
  toast(l<0?`Logged · ${-l} kcal over`:`Logged · ${l} kcal left`);
}

function defaultSlot(){const h=new Date().getHours();return h<10?'Breakfast':h<14?'Lunch':h<17?'Snack':'Dinner'}

function recents(){
  const c={};
  for(let i=0;i<21;i++)for(const e of entries(addDays(ymd(new Date()),-i)))c[e.n]=(c[e.n]||0)+1;
  const r=Object.keys(c).sort((a,b)=>c[b]-c[a]).map(findFood).filter(Boolean);
  const seen=new Set(r.map(f=>f.n));
  return r.concat(['White rice','Chicken adobo','Pinakbet (vegetable stew)','Fried egg','Pandesal (bread roll)','Pork sinigang','Fried milkfish (bangus)','Banana (lakatan)','Mung bean stew (monggo)','Stir-fried noodles (pancit canton)'].map(findFood).filter(f=>f&&!seen.has(f.n))).slice(0,14);
}
function search(q){
  const w=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if(!w.length)return recents();
  const common=new Set(recents().map(f=>f.n));
  return allFoods().map(f=>{const h=(f.n+' '+f.al+' '+(f.code||'')).toLowerCase();if(!w.every(x=>h.includes(x)))return null;const nm=f.n.toLowerCase(),ws=new RegExp('(^|[^a-z])'+w[0].replace(/[^a-z0-9]/g,''));const r=(nm.startsWith(w[0])?1:ws.test(nm)?2:3)-(common.has(f.n)&&ws.test(h)?2:0);return [r,f]}).filter(Boolean).sort((a,b)=>a[0]-b[0]||a[1].n.length-b[1].n.length).slice(0,40).map(x=>x[1]);
}

function openAdd(onPick,title){
  $('#dlgt').textContent=title||'Add food';
  $('#dlgb').innerHTML=`<input type="search" id="fq" placeholder="Search: adobo, sinigang, pandesal…" autocomplete="off"><div class="row nowrap"><button class="btn alt" id="fbc">Scan barcode</button>${onPick&&(onPick.toPlate||onPick.onSel)?'':'<button class="btn alt" id="fqk">Quick kcal</button>'}</div><div class="res" id="fres"></div>`;
  const draw=()=>{
    const q=$('#fq').value,r=search(q);
    $('#fres').innerHTML=(q.trim()?'':'<p class="lbl">Recent and common</p>')+r.map(f=>`<button data-n="${esc(f.n)}"><span>${esc(f.n)}${f.code?' <em class="tag">scanned</em>':''}</span><small>${Math.round(f.k100*(f.pc||f.g)/100)} kcal · ${f.pc?'1 '+esc(f.u):f.g+' g'}</small></button>`).join('')||`<p class="note">No match. Try another word, scan the barcode, or use Quick kcal.</p>`;
  };
  $('#fq').oninput=draw;draw();
  $('#fres').onclick=e=>{const b=e.target.closest('button[data-n]');if(b)pickPortion(findFood(b.dataset.n),onPick)};
  $('#fbc').onclick=()=>openBarcode(onPick);
  if($('#fqk'))$('#fqk').onclick=()=>quickAdd(onPick,$('#fq').value.trim());
  if(!$('#dlg').open)$('#dlg').showModal();
}

function quickAdd(onPick,name){
  $('#dlgt').textContent='Quick kcal';
  $('#dlgb').innerHTML=`<label class="f">Food<input type="text" id="qn" value="${esc(name)}" placeholder="e.g. Dessert at the mall"></label><label class="f">Calories<input type="number" id="qk" inputmode="numeric" placeholder="kcal"></label><label class="f">Meal<select id="qs">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label><button class="btn" id="qlog">Log</button>`;
  $('#qs').value=onPick&&onPick.slot||defaultSlot();
  $('#qlog').onclick=()=>{const k=r0($('#qk').value);if(!(k>0)){toast('Enter the calories');return}logItems([{n:$('#qn').value.trim()||'Quick add',g:0,kcal:k,t:'other'}],$('#qs').value);$('#dlg').close()};
  setTimeout(()=>$(name?'#qk':'#qn').focus(),50);
}

const DENS={meat:.85,fish:.7,veg:.6,egg:.7,noodle:.6,fried:.6,bread:.35,sweet:.8,fruit:.65,other:.75};
function unitsFor(f){
  const u=[],d=DENS[f.t]||.75;
  if(f.pc>0)u.push([f.u,f.pc]);
  if(f.t==='rice')u.push(['my cup',cupG()],['serving',f.g],['tbsp',15*RICE_G_PER_ML]);
  else if(f.t==='soup')u.push(['bowl',350],['serving',f.g],['cup',240],['ml',1]);
  else if(f.t==='drink'){if(!f.pc)u.push(['glass',250]);if(f.u!=='sachet')u.push(['ml',1])}
  else{if(!f.pc||f.g!==f.pc)u.push(['serving',f.g]);if(!f.pc&&!f.code)u.push(['cup',240*d],['tbsp',15*d])}
  u.push(['g',1],['oz',28.35]);
  return u.filter((x,i,a)=>a.findIndex(y=>y[0]===x[0])===i);
}
const STEP={g:10,ml:50,oz:.5,cup:.25,'my cup':.25,bowl:.25,glass:.25,serving:.5};

function pickPortion(f,onPick){
  if(!f)return;
  if(onPick&&onPick.onSel){snapItems.push({n:f.n,g:f.g,k100:f.k100,t:f.t});drawSnapItems();$('#dlg').close();return}
  const units=unitsFor(f);
  let ui=Math.max(0,units.findIndex(u=>u[0]===S.units[f.n]));
  const st=()=>STEP[units[ui][0]]||1;
  let amt=units[ui][0]==='my cup'?1:Math.max(st(),Math.round(f.g/units[ui][1]/st())*st());
  const left=S.goal-eaten(),toPlate=onPick&&onPick.toPlate;
  $('#dlgt').textContent=toPlate?'Add to plate':'Add food';
  $('#dlgb').innerHTML=`<div class="pick"><h3>${esc(f.n)}</h3>
  <div class="kc"><span class="big" id="pk">0</span><b id="pg"></b></div>
  <div class="qty"><button class="btn alt" id="pminus" aria-label="Less">−</button><input type="number" id="pn" inputmode="decimal" step="any" min="0" aria-label="Amount"><button class="btn alt" id="pplus" aria-label="More">+</button></div>
  <div class="chips wrap" id="pu" role="group" aria-label="Unit">${units.map((u,i)=>`<button class="chip" data-u="${i}">${esc(u[0])}</button>`).join('')}</div>
  ${toPlate?'':`<label class="f">Meal<select id="ps">${SLOTS.map(s=>`<option>${s}</option>`).join('')}</select></label>`}
  <p class="note">${left>0?left+' kcal left today':'Limit reached for today'}${f.code?' · data: Open Food Facts':''}</p>
  <div class="row nowrap"><button class="btn" id="plog">${toPlate?'Add to plate':'Log'}</button>${toPlate?'':'<button class="btn alt" id="pplate">Show on plate</button>'}</div></div>`;
  if($('#ps'))$('#ps').value=onPick&&onPick.slot||defaultSlot();
  const grams=()=>Math.max(0,amt*units[ui][1]);
  const upd=typing=>{
    const g=grams(),u=units[ui][0];
    if(!typing)$('#pn').value=Math.round(amt*100)/100;
    $('#pk').textContent=Math.round(f.k100*g/100)+' kcal';
    $('#pg').textContent=(u==='g'?'':Math.round(g)+' g')+(f.t==='rice'&&u!=='my cup'?(u==='g'?'':' · ')+fmtCup(riceCups(g)):'');
    document.querySelectorAll('#pu .chip').forEach((b,i)=>b.setAttribute('aria-pressed',i===ui));
  };
  const step=d=>{const s=st();amt=Math.max(0,Math.round((amt+d*s)/s)*s);upd()};
  $('#pminus').onclick=()=>step(-1);$('#pplus').onclick=()=>step(1);
  $('#pn').oninput=e=>{amt=Math.max(0,+e.target.value||0);upd(true)};
  $('#pu').onclick=e=>{const b=e.target.closest('[data-u]');if(!b)return;const g=grams();ui=+b.dataset.u;amt=Math.round(g/units[ui][1]/st())*st();if(g>0&&amt===0)amt=st();upd()};
  upd();
  const item=()=>{const g=grams(),u=units[ui][0];S.units[f.n]=u;save();return {n:f.n,g,kcal:f.k100*g/100,t:f.t,q:u==='g'?'':`${fmtN(amt)} ${u}`}};
  $('#plog').onclick=()=>{if(toPlate){plate.push(item());$('#pvex').classList.add('hide');$('#dlg').close();renderPlate()}else{logItems([item()],$('#ps').value);$('#dlg').close()}};
  if($('#pplate'))$('#pplate').onclick=()=>{plate=[item()];$('#pvex').classList.add('hide');$('#dlg').close();go('plate')};
}

let scanStop=null;
function openBarcode(onPick){
  $('#dlgt').textContent='Scan barcode';
  $('#dlgb').innerHTML=`<div class="bcv" id="bcv"><video id="bv" playsinline muted></video><i class="aim"></i></div><p class="note" id="bst">Point the camera at the barcode</p><div class="row nowrap"><input type="text" id="bcode" inputmode="numeric" placeholder="Or type the number" autocomplete="off"><button class="btn" id="bgo">Find</button></div><div id="bres"></div>`;
  if(!$('#dlg').open)$('#dlg').showModal();
  let stream=null,timer=null,done=false;
  const stop=()=>{done=true;clearTimeout(timer);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
  scanStop=stop;
  const found=async code=>{
    stop();$('#bcv').classList.add('hide');$('#bcode').value=code;
    $('#bst').innerHTML='<span class="spin"></span> Looking up '+esc(code)+'…';
    try{
      const f=await lookup(code);
      if(f&&f.k100!=null){S.scanned[code]=f;persist();pickPortion(f,onPick)}
      else labelForm(code,f,onPick);
    }catch(e){$('#bst').textContent=navigator.onLine?'Lookup failed. Try again or type the calories.':'No internet. Barcode lookup needs internet.';labelForm(code,null,onPick)}
  };
  $('#bgo').onclick=()=>{const c=$('#bcode').value.replace(/\D/g,'');if(c.length>=6)found(c);else toast('Type the full barcode number')};
  const cached=c=>S.scanned[c];
  if(!('BarcodeDetector' in window)||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('#bcv').classList.add('hide');$('#bst').textContent='This phone can’t scan here. Type the number under the barcode.';return}
  (async()=>{
    try{
      const det=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e','code_128']});
      stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}});
      if(done){stop();return}
      const v=$('#bv');v.srcObject=stream;await v.play();
      const tick=async()=>{if(done)return;try{const r=await det.detect(v);if(r.length){if(navigator.vibrate)navigator.vibrate(40);const c=r[0].rawValue;if(cached(c)){stop();pickPortion(cached(c),onPick)}else found(c);return}}catch(e){}timer=setTimeout(tick,200)};
      tick();
    }catch(e){$('#bcv').classList.add('hide');$('#bst').textContent='Camera blocked. Type the number under the barcode.'}
  })();
}

async function lookup(code){
  if(S.scanned[code])return S.scanned[code];
  if(!navigator.onLine)throw new Error('offline');
  const r=await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_en,brands,nutriments,serving_quantity,serving_size,quantity`);
  if(r.status===404)return null;
  if(!r.ok)throw new Error('http '+r.status);
  const j=await r.json();
  if(j.status!==1||!j.product)return null;
  const p=j.product,nu=p.nutriments||{};
  let k=nu['energy-kcal_100g'];
  if(k==null&&nu.energy_100g!=null)k=nu.energy_100g/4.184;
  const pn=String(p.product_name_en||p.product_name||'').trim();
  const brands=String(p.brands||'').split(',').map(x=>x.trim()).filter(Boolean).sort((a,b)=>a.length-b.length);
  const name=(!pn?brands[0]:brands.some(b=>pn.toLowerCase().includes(b.toLowerCase()))||!brands[0]||brands[0].length>20?pn:brands[0]+' '+pn)||'Product '+code;
  const sq=+p.serving_quantity||0,drink=/\bml\b|\bl\b/i.test(String(p.serving_size||p.quantity||''));
  return {n:name.slice(0,60),k100:k==null?null:Math.round(+k*10)/10,g:sq||100,pc:sq,u:'serving',t:drink?'drink':'other',tag:'',al:'',code};
}

function labelForm(code,f,onPick){
  $('#bres').innerHTML=`<div class="card grid"><b>${f?'No calories listed for this product.':'Not in the database yet.'} Copy them from the label:</b><label class="f">Name<input type="text" id="ln" value="${esc(f?f.n:'')}"></label><div class="row nowrap"><label class="f">kcal per serving<input type="number" id="lk" inputmode="decimal"></label><label class="f">Serving size (g or ml)<input type="number" id="lg" inputmode="decimal"></label></div><button class="btn" id="lsave">Save food</button></div>`;
  $('#lsave').onclick=()=>{
    const n=$('#ln').value.trim(),k=+$('#lk').value,g=+$('#lg').value;
    if(!n||!(k>=0)||!(g>0)){toast('Fill in name, kcal and serving size');return}
    const nf={n:n.slice(0,60),k100:Math.round(k/g*1000)/10,g,pc:g,u:'serving',t:'other',tag:'',al:'',code};
    S.scanned[code]=nf;persist();pickPortion(nf,onPick);
  };
}

function renderPlan(){
  const left=Math.max(0,S.goal-eaten());
  $('#planbud').textContent=`${left} kcal left to plan for ${dayLabel(day).toLowerCase()}`;
  document.querySelectorAll('#planex .chip').forEach(b=>b.setAttribute('aria-pressed',S.planEx.includes(b.dataset.x)));
  if(lastPlan&&lastPlan.day===day)drawPlan(lastPlan);else $('#planout').innerHTML='';
}

const BFAST=['Fried egg','Boiled egg','Scrambled egg','Eggplant omelette (tortang talong)','Omelette with vegetables','Beef tapa','Pork tocino','Chicken tocino','Longganisa sausage','Skinless longganisa','Marinated milkfish (daing na bangus)','Dried herring (tuyo)','Corned beef (canned)','Canned sardines','Smoked fish (tinapa)'];
const SNACK=['Banana (lakatan)','Boiled saba banana','Ripe mango','Papaya','Watermelon','Steamed rice cake (puto)','Brown rice cake (kutsinta)','Boiled sweet potato','Taho (tofu with syrup)','Apple','Pineapple','Sticky rice roll (suman)','Coconut water','Lanzones','Melon'];
const rnd=a=>a[Math.floor(Math.random()*a.length)];
function makePlan(){
  const budget=S.goal-eaten();
  if(budget<100){toast('Limit reached for this day');return}
  const done=new Set(entries().map(e=>e.s)),slots=SLOTS.filter(s=>!done.has(s));
  if(!slots.length){toast('All meals logged');return}
  const ex=new Set(S.planEx.filter(x=>x!=='lr')),lessRice=S.planEx.includes('lr');
  const ok=f=>f&&!ex.has(f.tag);
  const used=new Set();
  const pick=list=>{const c=list.filter(f=>ok(f)&&!used.has(f.n));const f=rnd(c.length?c:list.filter(ok));if(f)used.add(f.n);return f};
  const mains=FOODS.filter(f=>(f.t==='meat'||f.t==='fish')&&f.k100<=310&&!BFAST.includes(f.n)&&f.g>=100);
  const vegs=FOODS.filter(f=>(f.t==='veg'&&f.k100>=40&&f.g>=100&&!/salad|ensalada|pipino|kamatis|kamote|kahoy|boiled|steamed|atchara/i.test(f.n))||['Vegetable soup (bulanglang)','Vegetable soup with fish (dinengdeng)','Visayan vegetable soup (utan)','Misua noodle soup'].includes(f.n));
  const soups=FOODS.filter(f=>f.t==='soup'&&f.tag&&f.k100<=90&&!/lugaw|caldo|goto|pares|mami|batchoy|lomi|molo|sopas/i.test(f.n));
  const share={Breakfast:.27,Lunch:.33,Snack:.1,Dinner:.3},sum=slots.reduce((a,s)=>a+share[s],0);
  const it=(f,g)=>({n:f.n,g,kcal:f.k100*g/100,t:f.t,f});
  const meals=slots.map(s=>{
    const target=budget*share[s]/sum*0.97;
    let items=[];
    if(s==='Snack')items=[it(pick(SNACK.map(findFood)),0)];
    else if(s==='Breakfast'){const m=pick(BFAST.map(findFood));items=[it(m,0)];if(Math.random()<.5&&!lessRice)items.push(it(findFood('White rice'),cupG()*.75));else items.push(it(findFood('Pandesal (bread roll)'),70))}
    else{const soupDay=Math.random()<.35&&soups.some(ok);const m=soupDay?pick(soups):pick(mains);items=[it(m,0),it(findFood('White rice'),cupG()*(lessRice?.5:1))];if(!soupDay)items.push(it(pick(vegs),0))}
    items=items.filter(x=>x.f);
    const fixed=items.filter(x=>x.g>0).reduce((a,x)=>a+x.kcal,0);
    const flex=items.filter(x=>!x.g);
    const base=flex.reduce((a,x)=>a+x.f.k100*x.f.g/100,0)||1;
    const sc=Math.min(1.6,Math.max(.4,(target-fixed)/base));
    flex.forEach(x=>{let g=x.f.g*sc;if(x.f.pc)g=Math.max(1,Math.round(g/x.f.pc))*x.f.pc;x.g=g;x.kcal=x.f.k100*g/100});
    if(items.reduce((a,x)=>a+x.kcal,0)>target/0.97){const r=items.find(x=>x.t==='rice');if(r){r.g=Math.max(cupG()*.25,r.g-cupG()*.25);r.kcal=r.f.k100*r.g/100}}
    return {slot:s,items};
  });
  let tot=meals.reduce((a,m)=>a+m.items.reduce((b,x)=>b+x.kcal,0),0);
  if(tot>budget){const k=budget/tot;meals.forEach(m=>m.items.forEach(x=>{x.g*=k;x.kcal*=k}))}
  meals.forEach(m=>{m.items=m.items.map(x=>{const f=x.f;let g;if(f.t==='rice')g=Math.floor(x.g/cupG()*4)/4*cupG();else if(f.pc)g=Math.floor(x.g/f.pc+1e-6)*f.pc;else{g=Math.floor(x.g/5)*5;if(g<30)g=0}if(g<=0)return null;return {n:f.n,g:Math.round(g),kcal:Math.floor(f.k100*g/100),t:f.t,q:qtyText(f,g)}}).filter(Boolean)});
  const kept=meals.filter(m=>m.items.length);meals.length=0;meals.push(...kept);
  lastPlan={day,meals,light:budget/slots.length<300};
  drawPlan(lastPlan);
}
function drawPlan(p){
  if(!p.meals.length){$('#planout').innerHTML='<p class="note" style="margin-top:14px">Not enough kcal left for another meal.</p>';return}
  const tot=p.meals.reduce((a,m)=>a+m.items.reduce((b,x)=>b+x.kcal,0),0);
  $('#planout').innerHTML=(p.light?'<p class="warn" style="margin-top:14px">Not many kcal left, so these portions are small.</p>':'')+p.meals.map((m,i)=>{const k=m.items.reduce((a,x)=>a+x.kcal,0);return `<div class="card meal"><h3><span>${esc(m.slot)}</span><em>${k} kcal</em></h3><div class="list">${m.items.map(x=>`<div class="r"><span>${esc(x.n)}<small>${x.q?esc(x.q)+' · ':''}${x.g} g</small></span><span>${x.kcal}</span></div>`).join('')}</div><div class="row nowrap"><button class="btn" data-plog="${i}">Log</button><button class="btn alt" data-pshow="${i}">Show on plate</button></div></div>`}).join('')+`<div class="tot"><span>Plan total</span><span>${tot} of ${Math.max(0,S.goal-eaten())} kcal</span></div>`;
}

const IN=2.54;
const inch=cm=>(Math.round(cm/IN*10)/10);
function plateDesc(p){return p.shape==='rect'?`${inch(p.cm)}×${inch(p.w)} in`:`${inch(p.cm)} in`}
function geom(P){
  if(P.shape==='rect'){const s=300/P.cm,hw=150,hh=P.w*s/2,m=1.3*s;return {rect:1,W:320,H:Math.round(hh*2+24),cx:160,cy:hh+10,s,hw,hh,ihw:hw-m,ihh:hh-m,area:(P.cm-2.6)*(P.w-2.6)}}
  const R=150,s=R/(P.cm/2);return {W:320,H:322,cx:160,cy:158,s,R,iR:R*0.86,area:Math.PI*(P.cm/2*0.86)**2}
}
function fits(G,x,y,rx,ry){
  if(G.rect)return Math.abs(x)+rx<=G.ihw&&Math.abs(y)+ry<=G.ihh;
  for(let k=0;k<8;k++){const a=k*Math.PI/4;if(Math.hypot(x+Math.cos(a)*rx,y+Math.sin(a)*ry)>G.iR)return false}return true;
}
function overlap(a,x,y,b){const dx=(a.x-x)/(a.rx+b.rx+3),dy=(a.y-y)/(a.ry+b.ry+3);return Math.max(0,1-Math.hypot(dx,dy))}
function packBlobs(items,G){
  const placed=[],ex=G.rect?G.ihw:G.iR,ey=G.rect?G.ihh:G.iR;
  for(const b of items.slice().sort((a,b)=>b.rx*b.ry-a.rx*a.ry)){
    let best=null,bs=1e9;
    for(let k=0;k<1200;k++){
      const a=k*2.399,t=Math.sqrt(k/1200),x=Math.cos(a)*t*Math.max(0,ex-b.rx),y=Math.sin(a)*t*Math.max(0,ey-b.ry);
      if(!fits(G,x,y,b.rx,b.ry)&&k)continue;
      const o=placed.reduce((m,p)=>m+overlap(p,x,y,b),0);
      if(o<bs){bs=o;best={x,y}}
      if(o===0)break;
    }
    placed.push({...b,...(best||{x:0,y:0})});
  }
  return placed;
}
function blobPath(cx,cy,rx,ry,seed){
  const n=9,pts=[];
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2,w=0.9+0.1*Math.sin(seed*3.1+i*2.3);pts.push([cx+Math.cos(a)*rx*w,cy+Math.sin(a)*ry*w])}
  let d=`M${((pts[0][0]+pts[n-1][0])/2).toFixed(1)},${((pts[0][1]+pts[n-1][1])/2).toFixed(1)}`;
  for(let i=0;i<n;i++){const p=pts[i],q=pts[(i+1)%n];d+=` Q${p[0].toFixed(1)},${p[1].toFixed(1)} ${((p[0]+q[0])/2).toFixed(1)},${((p[1]+q[1])/2).toFixed(1)}`}
  return d+'Z';
}
function texture(kind,cx,cy,rx,ry,seed){
  let s='';const rnd=i=>{const v=Math.sin(seed*99+i*12.9898)*43758.5453;return v-Math.floor(v)};
  const n=Math.min(44,Math.round(rx*ry/30));
  for(let i=0;i<n;i++){
    const a=rnd(i)*6.283,d=Math.sqrt(rnd(i+50))*0.78,x=(cx+Math.cos(a)*d*rx).toFixed(1),y=(cy+Math.sin(a)*d*ry).toFixed(1);
    if(kind==='rice')s+=`<ellipse cx="${x}" cy="${y}" rx="2.6" ry="1.2" transform="rotate(${(rnd(i+9)*180).toFixed(0)} ${x} ${y})" fill="#e4d5b5"/>`;
    else if(kind==='veg')s+=`<circle cx="${x}" cy="${y}" r="${(1.5+rnd(i+3)*2.5).toFixed(1)}" fill="${rnd(i+7)>.5?'#2f6b35':'#8cc96b'}"/>`;
    else if(kind==='noodle')s+=`<path d="M${(+x-6).toFixed(1)},${y} q3,-4 6,0 t6,0" stroke="#c48d2f" stroke-width="1.4" fill="none"/>`;
    else if(i%2===0)s+=`<circle cx="${x}" cy="${y}" r="1.6" fill="#0002"/>`;
  }
  if(kind==='egg')s+=`<ellipse cx="${cx}" cy="${cy}" rx="${(rx*0.42).toFixed(1)}" ry="${(ry*0.42).toFixed(1)}" fill="#f5b91f"/>`;
  return s;
}
function plateArt(P,G){
  const {cx,cy}=G;
  if(G.rect){
    const {hw,hh,s}=G,rr=2.4*s,o=0.35*s,w=1.7*s;
    const R=(i,r)=>`x="${cx-hw+i}" y="${cy-hh+i}" width="${2*(hw-i)}" height="${2*(hh-i)}" rx="${Math.max(4,r-i*0.6)}"`;
    return `<rect ${R(0,rr)} transform="translate(0 6)" fill="#00000022"/><rect ${R(0,rr)} fill="#fff" stroke="#d7cfbf" stroke-width="2"/><rect ${R(o,rr)} fill="none" stroke="#2b2b2b" stroke-width="1.6"/><rect ${R(w,rr)} fill="#fbf9f4" stroke="#ece5d6" stroke-width="2"/>`;
  }
  const {R}=G;let sc='',sw='';
  for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,r=R-(i%2?2.6:0);sc+=(i?'L':'M')+(cx+Math.cos(a)*r).toFixed(1)+','+(cy+Math.sin(a)*r).toFixed(1)}
  for(let i=0;i<28;i++){const a=i/28*Math.PI*2,b=a+0.12;sw+=`<path d="M${(cx+Math.cos(a)*R*0.76).toFixed(1)},${(cy+Math.sin(a)*R*0.76).toFixed(1)} Q${(cx+Math.cos(a+0.1)*R*0.88).toFixed(1)},${(cy+Math.sin(a+0.1)*R*0.88).toFixed(1)} ${(cx+Math.cos(b)*R*0.97).toFixed(1)},${(cy+Math.sin(b)*R*0.97).toFixed(1)}" stroke="#ebe4d5" stroke-width="2" fill="none"/>`}
  return `<circle cx="${cx}" cy="${cy+6}" r="${R}" fill="#00000022"/><path d="${sc}Z" fill="#fff" stroke="#d7cfbf" stroke-width="2"/>${sw}<circle cx="${cx}" cy="${cy}" r="${R*0.72}" fill="#fbf9f4" stroke="#ece5d6" stroke-width="2"/>`;
}

function renderPlate(){
  const P=S.plates[plateIdx]||S.plates[0],G=geom(P);
  $('#platechips').innerHTML=S.plates.map((p,i)=>`<button class="chip" data-p="${i}" aria-pressed="${i===plateIdx}">${esc(p.name)} · ${plateDesc(p)}</button>`).join('');
  const onPlate=plate.filter(x=>KIND[kindOf(x.t)][2]>0);
  const capY=(G.rect?G.ihh:G.iR*0.92);
  const blobs=packBlobs(onPlate.map(x=>{const area=(+x.g||0)/KIND[kindOf(x.t)][2]*G.s*G.s;let r=Math.max(10,Math.sqrt(area/Math.PI)),rx=r,ry=r;if(r>capY){ry=capY;rx=Math.min(G.rect?G.ihw:G.iR,area/Math.PI/ry)}return {...x,rx,ry}}),G);
  const tot=onPlate.reduce((a,x)=>a+(+x.g||0)/KIND[kindOf(x.t)][2],0),cover=tot/G.area;
  $('#pv').setAttribute('viewBox',`0 0 ${G.W} ${G.H}`);
  $('#pv').innerHTML=plateArt(P,G)+
  blobs.map((b,i)=>{const k=kindOf(b.t),[f,s]=KIND[k],x=G.cx+b.x,y=G.cy+b.y;return `<g><path d="${blobPath(x,y+3,b.rx,b.ry,i+1)}" fill="#00000026"/><path d="${blobPath(x,y,b.rx,b.ry,i+1)}" fill="${f}" stroke="${s}" stroke-width="2.5"/>${texture(k,x,y,b.rx,b.ry,i+1)}<path d="${blobPath(x-b.rx*0.25,y-b.ry*0.3,b.rx*0.35,b.ry*0.35,i+5)}" fill="#ffffff40"/></g>`}).join('')+
  blobs.map(b=>{const x=G.cx+b.x,y=G.cy+b.y,t=esc(b.n.replace(/\s*\(.*\)/,'')).slice(0,18),w=inch(b.rx*2/G.s),h=inch(b.ry*2/G.s),sz=Math.abs(w-h)>0.4?`${w}×${h} in`:`${w} in wide`;return `<g font-family="-apple-system,system-ui,sans-serif" font-weight="700" text-anchor="middle"><text x="${x}" y="${y-2}" font-size="12" fill="#2a1a0e" stroke="#fff" stroke-width="3.5" paint-order="stroke">${t}</text><text x="${x}" y="${y+12}" font-size="11" fill="#2a1a0e" stroke="#fff" stroke-width="3" paint-order="stroke">≈${sz}</text></g>`}).join('');
  $('#pvcap').textContent=plate.length?`${Math.round(Math.min(cover,9)*100)}% of plate${cover>1?' · too much for this plate':''}`:'Add food to see your portion';
  drawCup(plate.filter(isRice).reduce((a,x)=>a+(+x.g||0),0));
  $('#pvlist').innerHTML=plate.map((x,i)=>`<div class="r"><span><span class="dot" style="display:inline-block;vertical-align:middle;margin-right:6px;background:${KIND[kindOf(x.t)][0]};border:2px solid ${KIND[kindOf(x.t)][1]}"></span>${esc(x.n)} · ${r0(x.g)} g${KIND[kindOf(x.t)][2]===0?' (bowl/glass)':''}</span><span>${r0(x.kcal)} <button class="x" data-pdel="${i}" aria-label="Remove">✕</button></span></div>`).join('')||'<p class="note">Tap + Food, pick a plan meal, or snap a photo.</p>';
  const k=plate.reduce((a,x)=>a+(+x.kcal||0),0);
  $('#pvtot').textContent=r0(k)+' kcal';
  $('#pvtot').className=k>S.goal-eaten()?'over':'';
}


function drawCup(g){
  const c=riceCups(g),full=Math.min(c,1),extra=Math.max(0,c-1);
  const cx=60,top=44,Hc=74,bot=top+Hc,Rt=46,Rb=35,ery=9,ebr=ery*Rb/Rt;
  const rad=y=>Rb+(Rt-Rb)*y/Hc,F=y=>Rb*Rb*y+Rb*(Rt-Rb)*y*y/Hc+((Rt-Rb)/Hc)**2*y**3/3;
  const lvlFor=f=>{let lo=0,hi=Hc;for(let i=0;i<30;i++){const m=(lo+hi)/2;F(m)/F(Hc)<f?lo=m:hi=m}return (lo+hi)/2};
  const h=lvlFor(full),ly=bot-h,lr=rad(h),lry=ery*lr/Rt;
  let grains='';
  const n=Math.round(full*30);
  for(let i=0;i<n;i++){const yy=ly+lry+3+((i*37)%Math.max(1,(bot-ly-lry-4))),rr=rad(bot-yy)-6,xx=cx-rr+((i*53)%Math.max(1,2*rr));grains+=`<ellipse cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" rx="3" ry="1.4" fill="#d9c9a4" transform="rotate(${(i*47)%180} ${xx.toFixed(1)} ${yy.toFixed(1)})"/>`}
  if(full>0)for(let i=0;i<12;i++){const a=i*2.4,d=Math.sqrt((i+.5)/12)*0.8,xx=cx+Math.cos(a)*d*lr,yy=ly+Math.sin(a)*d*lry;grains+=`<ellipse cx="${xx.toFixed(1)}" cy="${yy.toFixed(1)}" rx="2.6" ry="1" fill="#d9c9a4"/>`}
  const ticks=[.25,.5,.75].map(f=>{const hy=lvlFor(f),y=bot-hy,r=rad(hy);return `<line x1="${cx+r-10}" y1="${y}" x2="${cx+r-2}" y2="${y}" stroke="#8fa39a" stroke-width="2"/><text x="${cx+r-13}" y="${y+4}" font-size="10" font-weight="700" text-anchor="end" fill="#8fa39a" font-family="-apple-system,system-ui,sans-serif">${f===.5?'½':f===.25?'¼':'¾'}</text>`}).join('');
  const body=`M${cx-Rt} ${top} L${cx-Rb} ${bot} A${Rb} ${ebr} 0 0 0 ${cx+Rb} ${bot} L${cx+Rt} ${top}`;
  $('#cv').innerHTML=`<ellipse cx="${cx}" cy="${bot+6}" rx="${Rb+6}" ry="5" fill="#00000026"/>
  <path d="M${cx-Rt} ${top} A${Rt} ${ery} 0 0 1 ${cx+Rt} ${top}" fill="none" stroke="#9fb0a8" stroke-width="2" opacity=".7"/>
  ${full>0?`<path d="M${cx-lr} ${ly} L${cx-Rb} ${bot} A${Rb} ${ebr} 0 0 0 ${cx+Rb} ${bot} L${cx+lr} ${ly} Z" fill="#fffaf0" stroke="#d8c9a6" stroke-width="1.5"/><ellipse cx="${cx}" cy="${ly}" rx="${lr}" ry="${lry}" fill="#f6eedb" stroke="#d8c9a6" stroke-width="1.5"/>${grains}`:''}
  <path d="${body}" fill="#cfe3dc" fill-opacity=".14" stroke="#9fb0a8" stroke-width="2.2"/>
  <path d="M${cx-Rt} ${top} A${Rt} ${ery} 0 0 0 ${cx+Rt} ${top}" fill="none" stroke="#9fb0a8" stroke-width="3.5"/>
  <path d="M${cx-Rt+9} ${top+12} L${cx-Rb+7} ${bot-8}" stroke="#ffffff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>
  ${ticks}
  ${extra>0?`<g><circle cx="100" cy="20" r="17" style="fill:var(--acc)"/><text x="100" y="25" font-size="13" font-weight="700" text-anchor="middle" fill="#fff" font-family="-apple-system,system-ui,sans-serif">+${fmtCup(extra).replace(' cup','')}</text></g>`:''}`;
  $('#cvcap').textContent=g>0?`${fmtCup(c)} pressed · ${r0(g)} g · ${r0(g*RICE_KCAL)} kcal`:`No rice · ${S.cup} ml cup`;
}



async function fitPlate(){
  if(!plate.length){toast('Add food first');return}
  const left=S.goal-eaten(),k=plate.reduce((a,x)=>a+(+x.kcal||0),0);
  if(left<=0){toast('No kcal left today');return}
  const meals=SLOTS.filter(s=>!entries().some(e=>e.s===s)).length||1;
  const target=Math.min(left,Math.round(left/meals));
  const f=target/k;
  plate=plate.map(x=>{const g=Math.floor(x.g*f),food=findFood(x.n);return {...x,g,kcal:Math.floor(x.kcal*f),q:food?qtyText(food,g):''}});
  renderPlate();toast(`Sized to ${target} kcal`);
}

async function shrink(file,max){
  const url=URL.createObjectURL(file);
  try{const im=new Image();im.src=url;await im.decode();const s=Math.min(1,max/Math.max(im.width,im.height));const c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);return c}
  finally{URL.revokeObjectURL(url)}
}

function renderSnapSetup(){
  const has=!!S.ai.key;
  $('#snapsetup').classList.toggle('hide',has);
  $('#snapmain').classList.toggle('hide',!has);
}

let snapItems=[];
async function onSnap(file){
  if(!file)return;
  $('#drop').classList.add('hide');$('#snapres').classList.remove('hide');
  const c=await shrink(file,1024);
  const im=document.createElement('img');im.className='photo';im.alt='Your meal';im.src=c.toDataURL('image/jpeg',.8);$('#snapimgw').replaceChildren(im);
  $('#snapplate').innerHTML=S.plates.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')+'<option value="-1">Other</option>';
  $('#snapslot').innerHTML=SLOTS.map(s=>`<option>${s}</option>`).join('');$('#snapslot').value=defaultSlot();
  snapItems=[];drawSnapItems();
  $('#snaperr').classList.add('hide');
  if(!navigator.onLine){showSnapErr('No internet. Photo scan needs internet. Add the foods by hand.');return}
  $('#snapbusy').classList.remove('hide');$('#snapitems').classList.add('hide');
  const b64=c.toDataURL('image/jpeg',.85).split(',')[1];
  const P=S.plates[+$('#snapplate').value];
  try{
    const j=await aiScan(b64,P);
    snapItems=(j.items||[]).map(x=>{const f=x.match&&findFood(String(x.match));const g=r0(x.grams);return {n:f?f.n:String(x.name||'Food').slice(0,60),g,k100:f?f.k100:(+x.grams>0?+x.kcal/+x.grams*100:100),t:f?f.t:kindOf(x.kind)}}).filter(x=>x.g>0);
    if(!snapItems.length)showSnapErr('No food found. Add it by hand.');
  }catch(e){showSnapErr(e.message||'Couldn’t read the photo. Add the foods by hand.')}
  $('#snapbusy').classList.add('hide');$('#snapitems').classList.remove('hide');drawSnapItems();
}
function showSnapErr(t){$('#snaperr').textContent=t;$('#snaperr').classList.remove('hide');$('#snapitems').classList.remove('hide')}

const GEM='https://generativelanguage.googleapis.com/v1beta/';
async function gsend(path,opt,mode){
  const url=GEM+path+(mode==='q'?(path.includes('?')?'&':'?')+'key='+encodeURIComponent(S.ai.key):'');
  const h={'Content-Type':'application/json',...(mode==='h'?{'x-goog-api-key':S.ai.key}:{})};
  return fetch(url,{...opt,headers:h});
}
async function gfetch(path,opt={}){
  let r;
  try{r=await gsend(path,opt,S.ai.mode||'h')}catch(e){throw new Error(navigator.onLine?'Couldn’t reach Google. Try again.':'No internet. Photo scan needs internet.')}
  if((r.status===400||r.status===401||r.status===403)&&!S.ai.mode){
    const r2=await gsend(path,opt,'q').catch(()=>null);
    if(r2&&r2.ok){S.ai.mode='q';save();r=r2}
  }
  if(r.ok){if(!S.ai.mode){S.ai.mode='h';save()}return r.json()}
  let msg='';try{const e=await r.json();msg=(e.error&&(e.error.message||e.error.status))||''}catch(e){}
  if(r.status===429)throw Object.assign(new Error('Free photo limit reached for now. Try again later.'),{code:'rate'});
  if(r.status===404)throw Object.assign(new Error('Model not found'),{code:'model'});
  if(r.status===400||r.status===401||r.status===403)throw Object.assign(new Error('Google didn’t accept this key'+(msg?': '+msg:'.')),{code:'key'});
  if(r.status>=500)throw Object.assign(new Error('Google’s servers are busy right now. Try again in a minute.'),{code:'busy'});
  throw new Error('Photo scan failed ('+r.status+(msg?': '+msg:'')+').');
}
async function pickModel(){
  let j;
  try{j=await gfetch('models?pageSize=1000')}catch(e){if(e.code==='key'||e.code==='rate')throw e;S.ai.model='models/gemini-flash-latest';S.ai.alts=['models/gemini-flash-lite-latest'];save();return}
  const ver=n=>{const m=n.match(/gemini-(\d+(?:\.\d+)?)/);return m?+m[1]:0};
  const ms=(j.models||[]).filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/flash/.test(m.name)&&!/(image|tts|live|audio|embed|8b)/.test(m.name));
  const stable=ms.filter(m=>!/(preview|exp|lite)/.test(m.name));
  const best=(stable.length?stable:ms).sort((a,b)=>ver(b.name)-ver(a.name)||a.name.length-b.name.length)[0];
  S.ai.model=best?best.name:'models/gemini-flash-latest';
  const rest=ms.filter(m=>m.name!==S.ai.model&&!/exp/.test(m.name)).sort((a,b)=>(/lite/.test(a.name)-/lite/.test(b.name))||(/preview/.test(a.name)-/preview/.test(b.name))||ver(b.name)-ver(a.name)).map(m=>m.name);
  S.ai.alts=rest.slice(0,4);save();
}
async function gen(body){
  if(!S.ai.model)await pickModel();
  const list=[S.ai.model,S.ai.model,...(S.ai.alts||[])];
  let last;
  for(let i=0;i<list.length;i++){
    try{return await gfetch(list[i]+':generateContent',{method:'POST',body})}
    catch(e){last=e;if(e.code!=='busy'&&e.code!=='model')throw e;if(i===0)await new Promise(r=>setTimeout(r,1500))}
  }
  throw last;
}
async function testKey(){
  const st=$('#aistat');st.textContent='Testing…';
  if(!navigator.onLine){st.textContent='No internet. Connect and test again.';return}
  try{
    S.ai.model='';S.ai.mode='';await pickModel();
    await gen(JSON.stringify({contents:[{parts:[{text:'Reply with the word ok.'}]}]}));
    st.textContent='Key works. Photo scan is on.';
  }catch(e){st.textContent=e.code==='busy'?'Your key works, but Google’s servers are busy right now. Photo scan will work once they calm down.':e.message}
}
async function aiScan(b64,P){
  const prompt=`You are a nutrition assistant for a Filipino user in the Philippines. Identify every food and drink in this photo, thinking first of Filipino dishes and Filipino home or carinderia cooking, including oil and sauce. White rice is common: estimate its cooked grams carefully. ${P?(P.shape==='rect'?`The plate is rectangular, about ${P.cm} by ${P.w} cm; use it for scale.`:`The plate is round, about ${P.cm} cm across; use it for scale.`):''} Estimate the grams on the plate and the kcal for each item. If an item is one of these known foods, put its exact name in "match", else "": ${FOODS.map(f=>f.n).join('; ')}. Reply JSON only: {"items":[{"name":"food name","match":"","grams":0,"kcal":0,"kind":"rice|meat|fish|veg|egg|noodle|fried|bread|sweet|fruit|soup|drink|other"}]}. No food: {"items":[]}.`;
  const body=JSON.stringify({contents:[{parts:[{text:prompt},{inline_data:{mime_type:'image/jpeg',data:b64}}]}],generationConfig:{responseMimeType:'application/json',temperature:0.2}});
  const j=await gen(body);
  const t=(((j.candidates||[])[0]||{}).content||{}).parts||[];
  const txt=t.map(p=>p.text||'').join('').replace(/^```(json)?|```$/g,'').trim();
  try{return JSON.parse(txt)}catch(e){throw new Error('Couldn’t read the photo. Add the foods by hand.')}
}

function drawSnapItems(){
  const tot=snapItems.reduce((a,x)=>a+x.k100*x.g/100,0);
  $('#snapitems').innerHTML=`${snapItems.map((x,i)=>`<div class="ed"><input type="text" value="${esc(x.n)}" data-sn="${i}" aria-label="Food name"><input type="number" inputmode="numeric" value="${x.g}" data-sg="${i}" aria-label="Grams"><span class="k" id="sk${i}">${r0(x.k100*x.g/100)}</span><button class="x" data-sdel="${i}" aria-label="Remove">✕</button></div>`).join('')}
  ${snapItems.length?'<p class="note">Grams · kcal. Fix anything that looks off.</p>':''}
  <button class="add" id="sadd">+ Add food</button>
  <div class="tot"><span>Total</span><span id="stot">${r0(tot)} kcal</span></div>
  <div class="row nowrap"><button class="btn" id="slog" ${snapItems.length?'':'disabled'}>Log</button><button class="btn alt" id="splate" ${snapItems.length?'':'disabled'}>Show on plate</button></div>
  <button class="add" id="sagain">New photo</button>`;
}
function snapList(){return snapItems.map(x=>{const f=findFood(x.n);return {n:x.n,g:x.g,kcal:x.k100*x.g/100,t:x.t,q:f?qtyText(f,x.g):''}})}
function resetSnap(){snapItems=[];$('#drop').classList.remove('hide');$('#snapres').classList.add('hide');$('#snaperr').classList.add('hide')}

function renderMe(){
  document.querySelectorAll('#theme button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===(S.theme||'system')));
  $('#goal').value=S.goal;$('#cupml').value=String(S.cup);
  $('#plates').innerHTML=S.plates.map((p,i)=>{const G=geom(p);return `<div class="pl"><svg viewBox="0 0 ${G.W} ${G.H}" aria-hidden="true">${plateArt(p,G)}</svg><input type="text" value="${esc(p.name)}" data-pname="${i}" aria-label="Plate name">${p.shape==='rect'?`<div class="row nowrap"><label class="f">Length (in)<input type="number" inputmode="decimal" step="0.1" value="${inch(p.cm)}" data-pin="${i}:cm"></label><label class="f">Width (in)<input type="number" inputmode="decimal" step="0.1" value="${inch(p.w)}" data-pin="${i}:w"></label></div>`:`<label class="f">Across (in)<input type="number" inputmode="decimal" step="0.1" value="${inch(p.cm)}" data-pin="${i}:cm"></label>`}</div>`}).join('');
  const days=[...Array(7)].map((_,i)=>addDays(ymd(new Date()),i-6));
  const vals=days.map(d=>eaten(d)),mx=Math.max(S.goal*1.25,...vals);
  $('#bars').innerHTML=days.map((d,i)=>{const [y,m,dd]=d.split('-').map(Number);return `<div><small>${vals[i]||''}</small><i class="${vals[i]>S.goal?'o':''}" style="height:${vals[i]/mx*120}px"></i>${i===6?'Today':new Date(y,m-1,dd).toLocaleDateString(undefined,{weekday:'short'})}</div>`}).join('')+`<span class="goal" style="bottom:${S.goal/mx*120+22}px"></span>`;
  drawWeights();
  $('#aikey').value=S.ai.key?'••••••••'+S.ai.key.slice(-4):'';
  $('#aistat').textContent=S.ai.key?'Photo scan is on.':'Photo scan is off.';
}

function drawWeights(){
  const svg=$('#wchart'),W=svg.clientWidth||320,H=150,w=S.weights.slice(-30);
  svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
  if(!w.length){svg.innerHTML=`<text x="${W/2}" y="80" text-anchor="middle" font-weight="700" fill="currentColor" opacity=".55" font-family="-apple-system,system-ui,sans-serif">Add your weight to start the line</text>`;$('#wnote').textContent='';return}
  const ks=w.map(x=>x.kg),lo=Math.min(...ks)-1,hi=Math.max(...ks)+1;
  const X=i=>w.length===1?W/2:20+i*(W-40)/(w.length-1),Y=k=>14+(hi-k)/(hi-lo)*(H-34);
  svg.innerHTML=`<polyline points="${w.map((x,i)=>X(i)+','+Y(x.kg)).join(' ')}" fill="none" style="stroke:var(--acc)" stroke-width="2.5" stroke-linejoin="round"/>${w.map((x,i)=>`<circle cx="${X(i)}" cy="${Y(x.kg)}" r="4" style="fill:var(--acc)"/>`).join('')}<text x="${X(w.length-1)}" y="${Y(w[w.length-1].kg)-10}" text-anchor="${w.length>1?'end':'middle'}" font-weight="700" fill="currentColor" font-family="-apple-system,system-ui,sans-serif">${w[w.length-1].kg} kg</text>`;
  const ch=w.length>1?w[w.length-1].kg-w[0].kg:0;
  $('#wnote').textContent=w.length>1?`${ch<=0?'Down':'Up'} ${Math.abs(ch).toFixed(1)} kg since ${w[0].d}`:'';
}

function backup(){
  const data=JSON.stringify({app:'plateful',saved:new Date().toISOString(),data:{...S,ai:{key:'',model:''}}});
  const blob=new Blob([data],{type:'application/json'}),name=`plateful-backup-${ymd(new Date())}.json`;
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  S.lastBackup=ymd(new Date());save();toast('Backup saved to Downloads');
}
async function restore(file){
  try{
    const j=JSON.parse(await file.text());
    if(!j||(j.app!=='plateful'&&j.app!=='kain')||!j.data||typeof j.data.days!=='object')throw 0;
    const key=S.ai;S=Object.assign(S,j.data);S.ai=key;if(!okPlates(S.plates))S.plates=PLATES();
    persist();render();toast('Backup restored');
  }catch(e){toast('That file isn’t a Plateful backup')}
}

$('#prev').onclick=()=>{day=addDays(day,-1);render()};
$('#next').onclick=()=>{if(day<ymd(new Date())){day=addDays(day,1);render()}};
document.querySelector('nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;go(b.dataset.v);if(b.dataset.v==='snap'&&S.ai.key&&!$('#drop').classList.contains('hide'))$('#cam').click()};
$('#slots').onclick=e=>{
  const d=e.target.closest('[data-del]');if(d){const arr=entries().slice();const [x]=arr.splice(+d.dataset.del,1);S.days[day]=arr;persist();render();undoBar('Removed '+x.n,()=>{const a=entries().slice();a.splice(+d.dataset.del,0,x);S.days[day]=a;persist();render()});return}
  const a=e.target.closest('[data-add]');if(a)openAdd({slot:a.dataset.add});
};
function undoBar(t,fn){const e=$('#toast');e.innerHTML=`${esc(t)} <button id="undo">Undo</button>`;e.classList.add('on');$('#undo').onclick=()=>{fn();e.classList.remove('on')};clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),4000)}
$('#dlgx').onclick=()=>$('#dlg').close();
$('#dlg').addEventListener('close',()=>{if(scanStop)scanStop();scanStop=null});
$('#addfab').onclick=()=>openAdd({slot:defaultSlot()});
$('#cam').onchange=e=>{onSnap(e.target.files[0]);e.target.value=''};
$('#snapitems').addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.sn!=null)snapItems[+t.dataset.sn].n=t.value;
  if(t.dataset.sg!=null){const i=+t.dataset.sg;snapItems[i].g=Math.max(0,+t.value||0);$('#sk'+i).textContent=r0(snapItems[i].k100*snapItems[i].g/100);$('#stot').textContent=r0(snapItems.reduce((a,x)=>a+x.k100*x.g/100,0))+' kcal'}
});
$('#snapitems').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.sdel!=null){snapItems.splice(+t.dataset.sdel,1);drawSnapItems()}
  else if(t.id==='sadd')openAdd({onSel:1},'Add food');
  else if(t.id==='slog'){logItems(snapList(),$('#snapslot').value);resetSnap();go('today')}
  else if(t.id==='splate'){plate=snapList();$('#pvex').classList.add('hide');const pi=+$('#snapplate').value;if(pi>=0)plateIdx=pi;go('plate')}
  else if(t.id==='sagain'){resetSnap();$('#cam').click()}
});
$('#snapgo').onclick=()=>go('me');
$('#mkplan').onclick=makePlan;
$('#planex').onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;const x=b.dataset.x;S.planEx=S.planEx.includes(x)?S.planEx.filter(y=>y!==x):S.planEx.concat(x);save();renderPlan()};
$('#planout').onclick=e=>{
  const l=e.target.closest('[data-plog]'),s=e.target.closest('[data-pshow]');
  if(l){const i=+l.dataset.plog,m=lastPlan.meals[i];logItems(m.items,m.slot);lastPlan.meals.splice(i,1);drawPlan(lastPlan)}
  if(s){plate=lastPlan.meals[+s.dataset.pshow].items.map(x=>({...x}));$('#pvex').classList.add('hide');go('plate')}
};
$('#platechips').onclick=e=>{const b=e.target.closest('[data-p]');if(b){plateIdx=+b.dataset.p;renderPlate()}};
$('#pvadd').onclick=()=>openAdd({toPlate:1},'Add to plate');
$('#pvfit').onclick=fitPlate;
$('#pvclr').onclick=()=>{plate=[];$('#pvex').classList.add('hide');renderPlate()};
$('#pvlog').onclick=()=>{if(!plate.length){toast('Add food first');return}logItems(plate,defaultSlot());plate=[];renderPlate()};
$('#pvlist').onclick=e=>{const b=e.target.closest('[data-pdel]');if(b){plate.splice(+b.dataset.pdel,1);renderPlate()}};
$('#goal').onchange=e=>{const v=Math.min(5000,Math.max(800,r0(e.target.value)));S.goal=v;e.target.value=v;persist();render();toast('Limit set to '+v)};
$('#cupml').onchange=e=>{S.cup=+e.target.value;persist();render()};
$('#plates').onchange=e=>{const t=e.target;if(t.dataset.pname!=null){S.plates[+t.dataset.pname].name=t.value.trim()||'Plate';persist()}if(t.dataset.pin){const [i,k]=t.dataset.pin.split(':'),v=Math.min(16,Math.max(3,+t.value||0));S.plates[+i][k]=Math.round(v*IN*10)/10;persist();renderMe()}};
$('#wsave').onclick=()=>{const kg=Math.round(+$('#wkg').value*10)/10;if(!(kg>20&&kg<400)){toast('Enter your weight in kg');return}const d=ymd(new Date());S.weights=S.weights.filter(x=>x.d!==d).concat({d,kg}).sort((a,b)=>a.d<b.d?-1:1);persist();$('#wkg').value='';drawWeights();toast('Saved '+kg+' kg')};
$('#aisave').onclick=()=>{const v=$('#aikey').value.trim();if(!v||v.startsWith('••')){toast('Paste your key first');return}S.ai={key:v,model:'',mode:''};persist();renderMe();testKey()};
$('#aitest').onclick=()=>{if(!S.ai.key){toast('Paste your key first');return}testKey()};
$('#aioff').onclick=()=>{S.ai={key:'',model:''};persist();renderMe();toast('Key removed')};
$('#aikey').onfocus=e=>{if(e.target.value.startsWith('••'))e.target.value=''};
$('#bkup').onclick=backup;
$('#theme').onclick=e=>{const b=e.target.closest('[data-t]');if(!b)return;S.theme=b.dataset.t;save();applyTheme();renderMe()};
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',applyTheme);
$('#rest').onclick=()=>$('#restf').click();
$('#restf').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)restore(f)};
$('#installb').onclick=async()=>{if(!installEvt)return;installEvt.prompt();await installEvt.userChoice.catch(()=>{});installEvt=null;render()};
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;render()});
window.addEventListener('appinstalled',()=>{installEvt=null;render();toast('Installed')});
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(['today','plan','snap','plate','me'].includes(v)&&v!==view)go(v)});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&view==='today'){const t=ymd(new Date());if(day!==t&&day===addDays(t,-1)){day=t;render()}}});
const ro=new ResizeObserver(()=>{if(view==='me')drawWeights()});ro.observe($('#wchart'));

load();
applyTheme();
plate=[{n:'White rice',g:136,kcal:177,t:'rice',q:'1 my cup'},{n:'Chicken adobo',g:120,kcal:228,t:'meat'},{n:'Pinakbet (vegetable stew)',g:120,kcal:84,t:'veg'}];
const startV=location.hash.slice(1);
go(['today','plan','snap','plate','me'].includes(startV)?startV:'today');
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js').catch(()=>{});
}
