const axios = require('axios');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DREAM = 'https://api.dream.ai';
const FIREBASE_KEY = 'AIzaSyDxCoSRCFvdsYcJalNfBQQfGl0-YycRkdE';
const MORPH_BASE = 'https://ai.hardstonepte.ltd';
const MORPH_CONFIG = 'https://hardstonepte.ltd';
const BUCKET = 'stn2_hs_us';
const MORPH_PUBLIC_KEY = 'MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAo+yvc35R8VPsfy1ScmQap+vVg/IYTcZCiJP5iiIo0HFLBrfDhwZ30wpvQ8lpezTN3exdZU3edIspp+weCgifbjFEyI7/Ecce7GTYXZyLncBrjzvO6IohPnaz/hx7+Uy6eNw8DNk15sxcJrQeSOULtOWJJ8dJ2IbR1eRIp0PXwJeXqdfoT52WzT/FaNzwh7sWmt4Zl8cw9o9JvdTqdU3WsCsdqsOXWIgyP/UIFWM+uu7P1xJ/DY40nMokHlG+fDdiT0us5Vu4LNUt3Er8OOZynnOESSQUocSvpb9UOcK5SurLCjWsk0RnQY2RBQluBnC9isJK5RC9FyK/5ezjmaQ1hQIDAQAB';
const ANIME_BASE = 'https://ai-anime-maker-api-production.app-info-d11.workers.dev';
const ANIME_KEY = '45406128eaf930be174298e6bbf83de80a9b789199392f6a23b077a20e8d1c04-prod';
const ANIME_STYLES = {
  anime:'Anime','detective-adventure-days':'Detective Adventure Days',chibi:'Chibi',ghibli:'Ghibli','urban-crime-legends':'Urban Crime Legends','anime-josei':'Elegant Josei','dreamy-candy-seduction-anime':'Dreamy Candy Anime','halloween-anime':'Halloween','rose-garden':'Rose Garden',manga:'Manga','school-life':'School Life','crayon-painting':'Crayon Painting','maid-coffee':'Maid Cafe','christmas-anime':'Christmas Anime','sweet-temptation':'Sweet Temptation','seaside-summer-dreams':'Seaside Summer Dreams','anime-shounen':'Shounen Action','eternal-spring':'Eternal Spring','angle-core':'Angelcore','ocean-sailor':'Ocean Sailor Anime','anime-magical-girl':'Magical Girl','retro-90s':'90s Retro','anime-mermaid-romance':'Anime Mermaid Romance','cat-cosplay-anime':'Anime Neko Cosplay',cyberpunk:'Cyberpunk',idol:'Idol',kawaii:'Kawaii','epic-indian-fantasy':'Epic Indian Fantasy Anime','character-sheet':'Character','cursed-energy-chronicles':'Cursed Energy Chronicles','easter-spring-anime':'Easter Spring Anime','demon-blade-legends':'Demon Blade Legends','thanksgiving-harvest-anime':'Thanksgiving Harvest Anime'
};
const DREAM_FALLBACK = ['Realistic v4','Golden Hour v4','Anime v3','Cartoon v3','Dreamland v3','Surrealism v3','3D v4','Dark Fantasy v3','Comic v3','Sticker v3','Papercut v3','Watercolor','Ghibli'];
const MORPH_STYLES = ['AnimeMask','3D','Ghiblipro','Pixar','Kawaii','Chibi','Miyazaki','Roblox','Comic Strut','Caricature','BlindBox','ClayFP','Cyberpunk','Gothic','Van Gogh','Watercolor','Pencil Sketch','Retro Toon','PixelCraft','Lego World','Toy Figurine','Starry Night','KPop Hunter','Movie Poster','Selfie','ProHeadshot','Royal','Angel','Dragon','Galaxy','Japanese','JOJO'];
let dreamToken = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function sendError(res, code, message) { return res.status(code).json({ ok:false, error:message }); }
async function dreamHeaders() {
  if (!dreamToken) {
    const r = await axios.post('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + FIREBASE_KEY, { returnSecureToken:true }, { timeout:20000 });
    dreamToken = r.data.idToken;
  }
  return { Authorization:'Bearer '+dreamToken, 'X-App-Version':'Android-7.0.9', 'X-OS-Version':'35', service:'Dream', 'X-Service':'Dream', 'Content-Type':'application/json' };
}
async function getDreamStyles() {
  const r = await axios.get(DREAM+'/api/styles/', { headers:await dreamHeaders(), timeout:30000 });
  return r.data.map(s => ({ id:s.id, name:s.name, premium:!!s.is_premium, supports_input_images:!!s.supports_input_images }));
}
async function getPhoto(url) {
  let u; try { u = new URL(url); } catch (_) { throw new Error('URL foto tidak valid.'); }
  if (u.protocol !== 'https:' || /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(u.hostname)) throw new Error('URL foto harus HTTPS publik.');
  const r = await axios.get(url, { responseType:'arraybuffer', timeout:30000, maxContentLength:8*1024*1024, headers:{ 'User-Agent':'Mozilla/5.0', Accept:'image/*' } });
  const b = Buffer.from(r.data); if (!b.length || b.length > 8*1024*1024) throw new Error('Foto maksimal 8 MB.');
  let ext = 'jpg'; if (b[0]===0x89 && b[1]===0x50) ext='png'; else if (b.toString('ascii',0,4)==='RIFF') ext='webp';
  const file = path.join('/tmp', `muui-${crypto.randomUUID()}.${ext}`); fs.writeFileSync(file,b); return file;
}
async function dreamUpload(file) {
  const ext = path.extname(file).slice(1) || 'jpg'; const suffix = ext==='jpeg'?'jpg':ext;
  const h = await dreamHeaders(); const slot = (await axios.post(DREAM+'/api/mediastore/', {num_uploads:1,media_suffix:suffix}, {headers:h,timeout:30000})).data[0];
  await axios.put(slot.media_url, fs.readFileSync(file), {headers:{'Content-Type':suffix==='png'?'image/png':suffix==='webp'?'image/webp':'image/jpeg'},timeout:60000,maxBodyLength:Infinity}); return slot.id;
}
async function dreamGenerate(body) {
  const styles = await getDreamStyles(); const style = styles.find(s => String(s.id)===String(body.style) || s.name.toLowerCase()===String(body.style||'').toLowerCase());
  if (!style) throw new Error('Style WOMBO tidak ditemukan. Muat ulang pilihan style.');
  const spec = { prompt:String(body.prompt||'').trim(), style:style.id, aspect_ratio:['ratio_1','ratio_9_16'].includes(body.ratio)?body.ratio:'ratio_1', gen_type:'NORMAL' };
  if (!spec.prompt) throw new Error('Prompt gambar wajib diisi.');
  if (body.photoUrl) spec.input_image = { mediastore_id:await dreamUpload(await getPhoto(body.photoUrl)), weight:Math.min(1,Math.max(0,Number(body.weight??0.5))) };
  const h = await dreamHeaders(); const task = (await axios.post(DREAM+'/api/v2/tasks/', {is_premium:false,input_spec:spec}, {headers:h,timeout:30000})).data;
  for(let i=0;i<75;i++) { await sleep(3000); const r=await axios.get(DREAM+'/api/v2/tasks/'+task.id,{headers:h,timeout:25000}); if(r.data.state==='completed') return {ok:true,feature:'AI Image Generator',style:style.name,prompt:spec.prompt,imageUrl:r.data.result?.final||r.data.photo_url_list?.[0]}; if(r.data.state==='failed') throw new Error('WOMBO gagal memproses gambar. Coba prompt atau style lain.'); }
  throw new Error('Waktu generate WOMBO habis. Coba lagi.');
}
function morphToken(uid) { const mid=crypto.createHash('md5').update(uid+'META-INF/CERT.RSA').digest('hex'); const c=crypto.createCipheriv('aes-128-cbc',Buffer.from('kpqLnvKWkZnwy1#3'),Buffer.from('LnvKW-Zn2f#3kpq@')); return Buffer.concat([c.update(mid),c.final()]).toString('hex'); }
async function morphPost(route, body) {
  const uid=crypto.randomUUID(), key=crypto.randomUUID().replace(/-/g,''); const c=crypto.createCipheriv('aes-128-cbc',Buffer.from(key.slice(0,16)),Buffer.from(key.slice(16,32))); const data=Buffer.concat([c.update(JSON.stringify(body)),c.final()]).toString('base64');
  let ki; try {
    const pub=`-----BEGIN PUBLIC KEY-----\n${MORPH_PUBLIC_KEY}\n-----END PUBLIC KEY-----`;
    // PKCS#1 v1.5 encryption block is assembled explicitly for Node runtimes
    // that disable RSA_PKCS1_PADDING in publicEncrypt.
    const keyBytes=Buffer.from(key), modulusBytes=256;
    if(keyBytes.length>modulusBytes-11) throw new Error('Key terlalu panjang.');
    const ps=Buffer.alloc(modulusBytes-keyBytes.length-3); for(let i=0;i<ps.length;i++){let v=0;while(!v)v=crypto.randomBytes(1)[0];ps[i]=v;}
    const em=Buffer.concat([Buffer.from([0,2]),ps,Buffer.from([0]),keyBytes]);
    ki=crypto.publicEncrypt({key:pub,padding:crypto.constants.RSA_NO_PADDING},em).toString('base64');
  } catch (_) { throw new Error('Enkripsi AI Morph gagal di runtime server.'); }
  const r=await axios.post(MORPH_BASE+route,JSON.stringify({rv:1,ki,data}),{headers:{'User-Agent':'okhttp/4.12.0','Content-Type':'application/json; charset=utf-8',platform:'android',version:'137001',pkg:'photoeditor.aiart.animefilter.snapai',uid,token:morphToken(uid),'--v2-time':String(Date.now())},timeout:180000,validateStatus:()=>true});
  if(typeof r.data?.data==='string'&&r.data.data){const d=crypto.createDecipheriv('aes-128-cbc',Buffer.from(key.slice(0,16)),Buffer.from(key.slice(16,32)));r.data.data=JSON.parse(Buffer.concat([d.update(Buffer.from(r.data.data,'base64')),d.final()]).toString());}
  if(r.data?.response!=='ok') throw new Error('AI Morph menolak permintaan. Coba style lain atau ulangi nanti.'); return r.data;
}
async function morphGenerate(body) {
  if(!body.photoUrl) throw new Error('Pilih foto untuk AI Morph.');
  const cfg=await axios.get(MORPH_CONFIG+'/snapAi/avatar/home_config.json',{timeout:40000}); const styles=[];
  for(const cat of cfg.data.category||[]) for(const it of cat.items||[]) if([0,1,3].includes(it.style_type)&&it.style_id) styles.push(String(it.style_id));
  const chosen=String(body.style||'3d'); if(!styles.includes(chosen)) throw new Error('Style AI Morph tidak ditemukan. Muat ulang pilihan style.');
  const file=await getPhoto(body.photoUrl); const ext=path.extname(file).slice(1)||'jpg'; const date=new Date(Date.now()+8*3600e3).toISOString().slice(0,10); const name=`snap_img2img/upload/${date}/${crypto.randomUUID()}_0.${ext}`;
  const up=await axios.post(`https://firebasestorage.googleapis.com/v0/b/${BUCKET}/o?name=${encodeURIComponent(name)}`,fs.readFileSync(file),{headers:{'Content-Type':ext==='png'?'image/png':ext==='webp'?'image/webp':'image/jpeg'},timeout:120000});
  const r=await morphPost('/snap/img2img/v2/',{image_name:up.data.name,nb:BUCKET,style_id:chosen,strength:String(Math.min(100,Math.max(1,Number(body.strength??50)))),bs:'4',ratio:body.ratio==='9:16'?'9:16':'',is_first:'1',gender:body.gender==='male'?'male':'female'});
  const paths=[].concat(r.data?.image_url||[]); if(!paths.length) throw new Error('AI Morph tidak mengembalikan gambar.'); const urls=paths.map(p=>String(p).startsWith('http')?p:`https://storage.googleapis.com/${BUCKET}/${p}`);
  for(let i=0;i<45;i++){try{const h=await axios.head(urls[0],{timeout:15000,validateStatus:()=>true});if(h.status===200)return {ok:true,feature:'AI Morph',style:chosen,imageUrl:urls[0]};}catch(_){} await sleep(3000);}
  throw new Error('Hasil AI Morph belum siap. Coba lagi.');
}
function animeSig(device, body) { const nonce=crypto.randomBytes(16).toString('hex'), ts=String(Date.now()), sig=crypto.createHmac('sha256',ANIME_KEY).update(`${device}|${nonce}|${ts}|${body||''}`).digest('hex'); return {'User-Agent':'okhttp/4.12.0','Accept':'application/json','Content-Type':'application/json','X-Lang':'en','X-Platform':'android','X-Device-Id':device,'X-Hmac-Sig':sig,'X-Nonce':nonce,'X-Ts':ts}; }
function animeApiMessage(data, fallback) {
  if (typeof data === 'string' && data.trim()) return data.trim().slice(0, 500);
  if (data && typeof data === 'object') {
    const e = data.error;
    if (typeof e === 'string' && e) return e.slice(0, 500);
    if (e && typeof e === 'object' && (e.message || e.code)) return [e.code, e.message].filter(Boolean).join(': ').slice(0, 500);
    if (data.message || data.detail || data.reason) return String(data.message || data.detail || data.reason).slice(0, 500);
  }
  return fallback;
}
async function animeApi(device,method,route,data,extra={}) {
  const body=data?JSON.stringify(data):'';
  let r;
  try {
    r=await axios({method,url:ANIME_BASE+route,data:body||undefined,headers:{...animeSig(device,body),...extra},timeout:180000,validateStatus:()=>true});
  } catch(e) {
    throw new Error(`AI Art: koneksi ke server gagal (${e.code||e.message||'network error'}).`);
  }
  if(r.status<200||r.status>=300) {
    const detail=animeApiMessage(r.data, r.statusText || 'Permintaan ditolak');
    throw new Error(`AI Art server HTTP ${r.status}: ${detail}`);
  }
  if(!r.data?.success) throw new Error(animeApiMessage(r.data,'AI Art Generator gagal memproses permintaan.'));
  return r.data.data;
}
async function animeGenerate(body) {
  if(!body.photoUrl) throw new Error('Pilih foto untuk AI Art Generator.');
  const style=String(body.style||'anime');
  if(!ANIME_STYLES[style]) throw new Error('Style AI Art tidak tersedia.');
  const file=await getPhoto(body.photoUrl), buf=fs.readFileSync(file), device=crypto.randomUUID();
  const ext=path.extname(file).toLowerCase(), ct=ext==='.png'?'image/png':ext==='.webp'?'image/webp':'image/jpeg';

  // Step 1: ask the service for a signed upload URL.
  const pre=await animeApi(device,'POST','/v1/uploads',{deviceId:device,contentType:ct});
  const uploadUrl=pre?.uploadUrl||pre?.upload_url||pre?.url;
  const photoId=pre?.photoId||pre?.photo_id||pre?.id;
  if(!uploadUrl || !photoId) throw new Error('AI Art: server upload tidak mengirim upload URL atau photo ID yang valid.');

  // Step 2: upload the actual image bytes to the signed URL.
  const put=await axios.put(uploadUrl,buf,{
    headers:{'Content-Type':ct,'User-Agent':'okhttp/4.12.0'},
    timeout:120000, maxBodyLength:Infinity, validateStatus:()=>true
  });
  if(put.status<200||put.status>=300) {
    throw new Error(`AI Art: upload foto ditolak (HTTP ${put.status}). Periksa ulang foto lalu coba lagi.`);
  }

  // Step 3: keep the generation payload minimal; omit unsupported null/undefined fields.
  let d=await animeApi(device,'POST','/v1/generate',{
    deviceId:device,
    photoId,
    styleId:style,
    fidelity:'face',
    fidelitySource:'default',
    modelId:'premium',
    variantCount:1
  },{'X-Gen-Pending':'1'});

  let n=0;
  while(d?.pending?.generationId && n++<60) {
    await sleep(Math.max(1500,Math.min(10000,Number(d.pending.pollAfterMs)||3000)));
    d=await animeApi(device,'GET',`/v1/generations/${encodeURIComponent(d.pending.generationId)}`);
  }
  const v=d?.variants?.[0] || d?.generation?.variants?.[0] || d?.result?.variants?.[0];
  const url=typeof v==='string'?v:(v?.imageUrl||v?.image_url||v?.url||v?.uri);
  if(!url) throw new Error(animeApiMessage(d,'AI Art selesai tetapi URL hasil tidak tersedia dari server.'));
  return {ok:true,feature:'AI Art Generator',style:ANIME_STYLES[style],imageUrl:url};
}
module.exports = async (req,res) => {
  res.setHeader('Cache-Control','no-store');
  if(req.method==='GET') { try { const action=String(req.query.action||''); if(action==='styles') return res.status(200).json({ok:true,styles:await getDreamStyles()}); if(action==='morph-styles') { const r=await axios.get(MORPH_CONFIG+'/snapAi/avatar/home_config.json',{timeout:40000}); const a=[]; for(const c of r.data.category||[])for(const x of c.items||[])if([0,1,3].includes(x.style_type)&&x.style_id)a.push({id:String(x.style_id),name:x.style_name||x.name||String(x.style_id)}); return res.status(200).json({ok:true,styles:a}); } return sendError(res,400,'Aksi tidak dikenal.'); } catch(e){return sendError(res,502,e.message||'Gagal mengambil style.');} }
  if(req.method!=='POST')return sendError(res,405,'Metode tidak didukung.');
  try { const b=req.body||{}; let out; if(b.feature==='generator')out=await dreamGenerate(b); else if(b.feature==='morph')out=await morphGenerate(b); else if(b.feature==='art')out=await animeGenerate(b); else return sendError(res,400,'Fitur AI tidak dikenal.'); return res.status(200).json(out); }
  catch(e){return sendError(res,502,e.message||'AI gagal memproses permintaan.');}
};
