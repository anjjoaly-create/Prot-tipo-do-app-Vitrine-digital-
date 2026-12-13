const sb=supabase.createClient('https://vrteyxcahsihbdobyrdm.supabase.co/rest/v1/', 'sb_publishable_3ZbG2X9QRo8LRLIRIwDZPg_GYsnbzHo');
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const CATS=['Cosméticos','Estética','Serviços de Jardinagem','Carnes e Pescados'];
const ICON={'Cosméticos':'💄','Estética':'💅','Serviços de Jardinagem':'🌿','Carnes e Pescados':'🥩'};
const COR={'Cosméticos':'#f7c6d9','Estética':'#f3d3f7','Serviços de Jardinagem':'#c3f5cc','Carnes e Pescados':'#f9d0c4'};
const brl=v=>Number(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
let forns=[],cur=null,me=null;
function show(id){document.querySelectorAll('.screen').forEach(s=>s.hidden=s.id!==id);window.scrollTo(0,0)}
async function loadForns(){
  const {data,error}=await sb.from('perfis').select('*, produtos(*)').eq('tipo','fornecedor').order('criado_em');
  if(error)throw error;forns=data||[]}
async function goMenu(){
  show('proc');
  try{await Promise.all([loadForns(),loadMe()]);renderMenu();atualizarChip();show('menu')}
  catch(e){show('login');$('#l-err').textContent='Não foi possível carregar o catálogo. Tente novamente.'}}

function atualizarChip(){
  const b=$('#b-conta');b.hidden=!me;
  if(!me)return;
  $('#b-conta-nm').textContent=(me.nome||'Meu perfil').split(' ')[0];
  const av=$('#b-conta-av');
  av.style.backgroundImage=me.foto_url?`url(${me.foto_url})`:'';
  av.textContent=me.foto_url?'':'👤'}
/* utilidades */
async function loadMe(){
  try{const {data:{session}}=await sb.auth.getSession();
    if(!session){me=null;return}
    const {data}=await sb.from('perfis').select('*').eq('id',session.user.id).maybeSingle();me=data||null}
  catch(e){me=null}}
const normTel=t=>{
  t=String(t).replace(/\D/g,'');
  if(t.length<=11)t='55'+t;
  // celular com 8 dígitos (sem o 9 inicial): acrescenta o 9 depois do DDD
  const ddd=t.slice(2,4),num=t.slice(4);
  if(num.length===8&&/^[6-9]/.test(num))t='55'+ddd+'9'+num;
  return t};
const parseValor=v=>{let t=String(v).trim().replace(/[^\d.,]/g,'');
  if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');
  return parseFloat(t)};
function redimensionar(f,max=800){return new Promise((ok,no)=>{
  const im=new Image();
  im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');
    c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    c.toBlob(b=>b?ok(b):no(new Error('foto')),'image/jpeg',.8)};
  im.onerror=()=>no(new Error('foto'));
  im.src=URL.createObjectURL(f)})}
function ligarFoto(d){d.querySelector('.pf').onchange=async ev=>{
  const f=ev.target.files[0];d._blob=null;if(!f)return;
  try{d._blob=await redimensionar(f)}
  catch(_){ev.target.value='';const e=d.querySelector('.err');if(e)e.textContent='Não foi possível ler essa foto.'}}}
async function enviarFoto(uid,blob){
  const path=`${uid}/${Date.now()}-${Math.random().toString(36).slice(2,8)}.jpg`;
  const up=await sb.storage.from('produtos').upload(path,blob,{contentType:'image/jpeg'});
  if(up.error)throw up.error;
  return sb.storage.from('produtos').getPublicUrl(path).data.publicUrl}
const fotoPath=u=>{const m=String(u||'').split('/produtos/')[1];return m?decodeURIComponent(m.split('?')[0]):null};

/* login */
$('#b-entrar').onclick=async()=>{
  const b=$('#b-entrar');b.disabled=true;$('#l-err').textContent='';
  const {error}=await sb.auth.signInWithPassword({email:$('#l-email').value.trim(),password:$('#l-senha').value});
  b.disabled=false;
  if(error)return $('#l-err').textContent='E-mail ou senha incorretos. Crie uma conta para entrar.';
  goMenu()};
$('#b-criar').onclick=()=>show('cad');
$('#b-voltar-login').onclick=()=>show('login');

/* cadastro */
$('#c-cat').innerHTML=CATS.map(c=>`<option>${esc(c)}</option>`).join('')+'<option value="__nova">Outra categoria…</option>';
$('#c-cat').onchange=e=>{$('#c-nova').hidden=e.target.value!=='__nova'};
document.querySelectorAll('input[name=tipo]').forEach(r=>r.onchange=()=>{
  $('#forn').hidden=document.querySelector('input[name=tipo]:checked').value!=='fornecedor'});
function addRow(){
  const d=document.createElement('div');d.className='prow';
  d.innerHTML='<input class="pn" placeholder="Nome do produto" aria-label="Nome do produto"><input class="pv" inputmode="decimal" placeholder="Valor (R$)" aria-label="Valor"><input class="pf" type="file" accept="image/*" aria-label="Imagem do produto">';
  ligarFoto(d);
  $('#prows').appendChild(d)}
$('#b-add').onclick=addRow;
$('#b-concluir').onclick=async()=>{
  const b=$('#b-concluir'),err=m=>{$('#c-err').textContent=m};
  err('');
  const email=$('#c-email').value.trim(),nome=$('#c-nome').value.trim(),tel=$('#c-tel').value.replace(/\D/g,''),senha=$('#c-senha').value;
  const tipo=document.querySelector('input[name=tipo]:checked').value;
  if(!email||!nome||!tel||!senha)return err('Preencha e-mail, nome, telefone e senha.');
  if(senha.length<6)return err('A senha precisa ter ao menos 6 caracteres.');
  const telefone=normTel(tel);
  let endereco='',categoria='',prods=[];
  if(tipo==='fornecedor'){
    endereco=$('#c-end').value.trim();
    categoria=$('#c-cat').value==='__nova'?$('#c-nova').value.trim():$('#c-cat').value;
    prods=[...document.querySelectorAll('.prow')].map(r=>({nome:r.querySelector('.pn').value.trim(),valor:parseValor(r.querySelector('.pv').value),blob:r._blob})).filter(p=>p.nome);
    if(!endereco||!categoria)return err('Informe o endereço e a categoria.');
    if(!prods.length||prods.some(p=>isNaN(p.valor)))return err('Adicione ao menos um produto, com nome e valor.');
  }
  b.disabled=true;
  try{
    // o perfil é criado pelo trigger do banco, a partir destes dados
    const {data,error}=await sb.auth.signUp({email,password:senha,options:{data:{nome,telefone,tipo,endereco,categoria}}});
    if(error)throw error;
    if(!data.session){
      if(prods.length)throw new Error('confirm'); // produtos exigem sessão
      alert('Cadastro realizado! Confirme seu e-mail para entrar.');
      return;
    }
    const uid=data.user.id;
    for(const p of prods){
      let url=null;
      if(p.blob){try{url=await enviarFoto(uid,p.blob)}catch(_){}}
      const r=await sb.from('produtos').insert({fornecedor_id:uid,nome:p.nome,valor:p.valor,imagem_url:url});
      if(r.error)throw r.error;
    }
    goMenu();
  }catch(e){
    const m=String(e.message||e);
    err(m==='confirm'?'Desligue "Confirm email" no Supabase (Authentication > Providers > Email) e tente de novo.'
       :/already|registered/i.test(m)?'Este e-mail já tem cadastro. Volte e entre.':'Erro: '+m);
  }finally{b.disabled=false}};
/* menu */
const prodPic=(p,f)=>p.imagem_url?`<div class="ph" style="background-image:url(${esc(p.imagem_url)})"></div>`:`<div class="ph" style="background:${COR[f.categoria]||'#d8e8ff'}">${ICON[f.categoria]||'🛍️'}</div>`;
function pic(f,cls=''){const im=f.foto_url||(f.produtos.find(p=>p.imagem_url)||{}).imagem_url;
  return im?`<div class="ph ${cls}" style="background-image:url(${esc(im)})"></div>`:`<div class="ph ${cls}" style="background:${COR[f.categoria]||'#d8e8ff'}">${ICON[f.categoria]||'🛍️'}</div>`}
function renderMenu(){
  const q=$('#busca').value.trim().toLowerCase(),all=forns.filter(f=>!q||(f.nome+f.categoria+f.produtos.map(p=>p.nome).join(' ')).toLowerCase().includes(q));
  const cats=[...CATS,...forns.map(f=>f.categoria)].filter((c,i,x)=>c&&x.indexOf(c)===i);
  const h=cats.map(c=>{
    const l=all.filter(f=>f.categoria===c);
    if(!l.length)return q?'':`<h2>${esc(c)}</h2><p class="empty" style="padding:6px 0 10px;text-align:left;opacity:.75">Ainda não há fornecedores nesta categoria.</p>`;
    return `<h2>${esc(c)}</h2><div class="grid">${l.map(f=>`<button class="tile" data-id="${f.id}">${pic(f)}<span>${esc(f.nome)}</span></button>`).join('')}</div>`}).join('');
  $('#secoes').innerHTML=h||'<p class="empty">Nenhum fornecedor encontrado.</p>'}
$('#busca').oninput=renderMenu;
$('#secoes').onclick=e=>{const t=e.target.closest('.tile');if(t)openPerfil(t.dataset.id)};
$('#b-sair').onclick=async()=>{await sb.auth.signOut();me=null;$('#b-conta').hidden=true;$('#l-senha').value='';show('login')};

/* perfil */
function openPerfil(id){
  const f=forns.find(x=>x.id===id);cur=f;
  const tel=f.telefone.replace(/^55/,'').replace(/(\d{2})(\d{4,5})(\d{4})/,'($1) $2-$3');
  $('#perfil').innerHTML=`<p class="logo">Meu Catálogo</p><h2 style="margin-top:6px">${esc(f.categoria)}</h2>${pic(f,'pic')}<h2 style="margin:10px 0 0">${esc(f.nome)}</h2>
  <div class="info"><b>E-mail:</b> ${esc(f.email)}<br><b>Telefone:</b> ${esc(tel)}<br><b>Endereço:</b> ${esc(f.endereco||'—')}</div>
  ${f.produtos.map((p,i)=>`<div class="prod">${prodPic(p,f)}<div><b>${esc(p.nome)}</b>R$ ${brl(p.valor)}<br><button class="btn wa" data-i="${i}">Quero este</button></div></div>`).join('')}
  ${me&&me.id===f.id?'<button class="btn mag" id="p-editar">Editar meu perfil e produtos</button>':''}
  <button class="btn sky" id="p-voltar">voltar</button>${me&&me.id===f.id?'':'<button class="btn" data-i="-1">Falar com o fornecedor</button>'}`;
  show('perfil')}
$('#perfil').onclick=e=>{
  if(e.target.id==='p-voltar'){show('menu');return}
  if(e.target.id==='p-editar'){abrirConta();return}
  const b=e.target.closest('[data-i]');if(!b)return;
  const i=+b.dataset.i;
  contato(cur,i>=0?`Olá! Vi "${cur.produtos[i].nome}" no Meu Catálogo e quero este produto.`:'Olá! Vi seu perfil no Meu Catálogo e gostaria de conversar.')};
function contato(f,msg){
  // abre direto a conversa com o fornecedor, no mesmo toque (sem bloqueio de pop-up)
  const a=document.createElement('a');
  a.href='https://wa.me/'+normTel(f.telefone)+'?text='+encodeURIComponent(msg);
  a.target='_blank';a.rel='noopener';
  document.body.appendChild(a);a.click();a.remove()}

/* minha conta (fornecedor) */
function msg(el,t,ok){el.textContent=t;el.classList.toggle('ok',!!ok)}
function catOptions(sel,atual){
  const l=[...CATS];if(atual&&!l.includes(atual))l.push(atual);
  sel.innerHTML=l.map(c=>`<option>${esc(c)}</option>`).join('')+'<option value="__nova">Outra categoria…</option>';
  sel.value=atual||l[0];$('#m-nova').hidden=true}
async function abrirConta(){
  if(!me)return;
  const forn=me.tipo==='fornecedor';
  $('#m-tipo').textContent=forn?'Conta de fornecedor':'Conta de cliente';
  $('#m-email').textContent=me.email||'—';
  mostrarFoto();msg($('#m-ferr'),'');
  $('#m-nome').value=me.nome;$('#m-tel').value=normTel(me.telefone).replace(/^55/,'');
  $('#m-forn').hidden=!forn;$('#m-prodsec').hidden=!forn;
  if(forn){$('#m-end').value=me.endereco||'';catOptions($('#m-cat'),me.categoria)}
  $('#m-senha-box').hidden=true;$('#m-senha-t').setAttribute('aria-expanded','false');
  $('#m-s1').value='';$('#m-s2').value='';msg($('#m-serr'),'');
  msg($('#m-err'),'');msg($('#m-st'),'');show('conta');
  if(forn)await carregarMeus()}
async function carregarMeus(){
  const {data,error}=await sb.from('produtos').select('*').eq('fornecedor_id',me.id).order('criado_em');
  const box=$('#m-prods');
  if(error){box.innerHTML='<p class="err">Não foi possível carregar seus produtos. Tente de novo.</p>';return}
  box.innerHTML=data.length?'':'<p class="empty">Você ainda não tem produtos. Toque em "Adicionar produto".</p>';
  data.forEach(p=>box.appendChild(cardProduto(p)))}
function cardProduto(p){
  const d=document.createElement('div');d.className='prow';d.dataset.id=p?p.id:'';d._p=p;
  d.innerHTML=`<div class="mini">${p&&p.imagem_url?`<div class="ph" style="background-image:url(${esc(p.imagem_url)})"></div>`:''}</div>
  <input class="pn" placeholder="Nome do produto" aria-label="Nome do produto" value="${esc(p?p.nome:'')}">
  <input class="pv" inputmode="decimal" placeholder="Valor (R$)" aria-label="Valor em reais" value="${p?brl(p.valor):''}">
  <input class="pf" type="file" accept="image/*" aria-label="${p?'Trocar a foto do produto':'Foto do produto'}">
  <p class="err" role="alert"></p>
  <div class="acts">${p?'<button class="btn" data-a="salvar">Salvar produto</button><button class="btn mag" data-a="apagar">Apagar</button>':'<button class="btn" data-a="criar">Adicionar produto</button><button class="btn sky" data-a="cancelar">Cancelar</button>'}</div>`;
  ligarFoto(d);return d}
$('#m-novo').onclick=()=>{
  const box=$('#m-prods');
  if(box.querySelector('.prow[data-id=""]'))return;
  const em=box.querySelector('.empty');if(em)em.remove();
  const c=cardProduto(null);box.prepend(c);c.querySelector('.pn').focus()};
$('#m-prods').onclick=async e=>{
  const b=e.target.closest('[data-a]');if(!b)return;
  const d=b.closest('.prow'),er=d.querySelector('.err'),a=b.dataset.a,p=d._p;
  msg($('#m-st'),'');msg(er,'');
  if(a==='cancelar'){d.remove();if(!$('#m-prods').children.length)carregarMeus();return}
  if(a==='apagar'){
    if(!confirm(`Apagar "${p.nome}"?`))return;
    b.disabled=true;
    const r=await sb.from('produtos').delete().eq('id',p.id);
    b.disabled=false;
    if(r.error)return msg(er,'Não foi possível apagar. Tente de novo.');
    const f=fotoPath(p.imagem_url);if(f)sb.storage.from('produtos').remove([f]);
    await carregarMeus();return msg($('#m-st'),'Produto apagado.',true)}
  const nome=d.querySelector('.pn').value.trim(),valor=parseValor(d.querySelector('.pv').value);
  if(!nome||isNaN(valor))return msg(er,'Informe o nome e o valor do produto.');
  b.disabled=true;
  try{
    let url=p?p.imagem_url:null;
    if(d._blob){try{url=await enviarFoto(me.id,d._blob)}catch(_){throw new Error('foto')}}
    if(p){
      const r=await sb.from('produtos').update({nome,valor,imagem_url:url}).eq('id',p.id);
      if(r.error)throw r.error;
      if(d._blob){const f=fotoPath(p.imagem_url);if(f)sb.storage.from('produtos').remove([f])}
    }else{
      const r=await sb.from('produtos').insert({fornecedor_id:me.id,nome,valor,imagem_url:url});
      if(r.error)throw r.error}
    await carregarMeus();
    msg($('#m-st'),p?'Produto salvo.':'Produto adicionado.',true);
  }catch(x){msg(er,x.message==='foto'?'Não foi possível enviar a foto. Tente outra imagem.':'Não foi possível salvar. Tente de novo.')}
  finally{b.disabled=false}};
$('#m-cat').onchange=e=>{$('#m-nova').hidden=e.target.value!=='__nova'};
$('#m-salvar').onclick=async()=>{
  const b=$('#m-salvar'),er=$('#m-err'),forn=me.tipo==='fornecedor';
  const nome=$('#m-nome').value.trim(),tel=$('#m-tel').value.replace(/\D/g,'');
  const upd={nome,telefone:normTel(tel)};
  if(!nome||!tel)return msg(er,'Preencha nome e telefone.');
  if(tel.length<10)return msg(er,'Informe o telefone com DDD.');
  if(forn){
    const endereco=$('#m-end').value.trim();
    const categoria=$('#m-cat').value==='__nova'?$('#m-nova').value.trim():$('#m-cat').value;
    if(!endereco||!categoria)return msg(er,'Preencha endereço e categoria.');
    upd.endereco=endereco;upd.categoria=categoria}
  b.disabled=true;msg(er,'');
  const {data,error}=await sb.from('perfis').update(upd).eq('id',me.id).select().single();
  b.disabled=false;
  if(error)return msg(er,'Não foi possível salvar. Tente de novo.');
  me=data;$('#m-tel').value=me.telefone.replace(/^55/,'');
  if(forn)catOptions($('#m-cat'),me.categoria);
  atualizarChip();
  msg(er,'Alterações salvas.',true)};
$('#m-senha-t').onclick=()=>{
  const bx=$('#m-senha-box'),abrir=bx.hidden;bx.hidden=!abrir;
  $('#m-senha-t').setAttribute('aria-expanded',String(abrir));
  if(abrir)$('#m-s1').focus()};
$('#m-senha-ok').onclick=async()=>{
  const er=$('#m-serr'),s1=$('#m-s1').value,s2=$('#m-s2').value;
  if(s1.length<6)return msg(er,'A senha precisa ter ao menos 6 caracteres.');
  if(s1!==s2)return msg(er,'As senhas não são iguais.');
  const b=$('#m-senha-ok');b.disabled=true;msg(er,'');
  const {error}=await sb.auth.updateUser({password:s1});
  b.disabled=false;
  if(error)return msg(er,/different|same/i.test(error.message)?'Escolha uma senha diferente da atual.':'Não foi possível alterar a senha. Tente de novo.');
  $('#m-s1').value='';$('#m-s2').value='';msg(er,'Senha alterada.',true)};
/* foto de perfil (cliente e fornecedor) */
function mostrarFoto(){
  const av=$('#m-av');
  av.style.backgroundImage=me.foto_url?`url(${me.foto_url})`:'';
  av.textContent=me.foto_url?'':'👤';
  $('#m-foto-btn').textContent=me.foto_url?'Trocar foto':'Adicionar foto';
  $('#m-foto-rm').hidden=!me.foto_url}
async function salvarFoto(url){
  const antiga=fotoPath(me.foto_url);
  const {data,error}=await sb.from('perfis').update({foto_url:url}).eq('id',me.id).select().single();
  if(error)throw error;
  me=data;if(antiga&&antiga!==fotoPath(url))sb.storage.from('produtos').remove([antiga]);
  mostrarFoto();atualizarChip()}
$('#m-foto-btn').onclick=()=>$('#m-foto').click();
$('#m-foto').onchange=async ev=>{
  const f=ev.target.files[0],er=$('#m-ferr');if(!f)return;
  const b=$('#m-foto-btn');b.disabled=true;msg(er,'Enviando foto...');
  try{
    const url=await enviarFoto(me.id,await redimensionar(f,400));
    await salvarFoto(url);msg(er,'Foto atualizada.',true)
  }catch(_){msg(er,'Não foi possível salvar a foto. Tente outra imagem.')}
  finally{b.disabled=false;ev.target.value=''}};
$('#m-foto-rm').onclick=async()=>{
  const er=$('#m-ferr');msg(er,'');
  try{await salvarFoto(null);msg(er,'Foto removida.',true)}
  catch(_){msg(er,'Não foi possível remover a foto.')}};
$('#b-conta').onclick=abrirConta;
$('#m-voltar').onclick=goMenu;

/* início */
addRow();
(async()=>{
  const {data}=await sb.auth.getSession();
  if(data.session)goMenu();else show('login')})();
