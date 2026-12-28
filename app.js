const client = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
const $ = id => document.getElementById(id);
let editingId = null;
const fixedEmail = "serhat-fatma@bizimhikayemiz.app";
function updateCounter(){
 const start=new Date(2025,4,25), now=new Date();
 let y=now.getFullYear()-start.getFullYear(),m=now.getMonth()-start.getMonth(),d=now.getDate()-start.getDate();
 if(d<0){m--;d+=new Date(now.getFullYear(),now.getMonth(),0).getDate()}
 if(m<0){y--;m+=12}
 $("counter").textContent=`${y} yıl · ${m} ay · ${d} gün`;
}
updateCounter();setInterval(updateCounter,60000);
$("loginBtn").onclick=async()=>{
 $("loginMsg").textContent="Giriş yapılıyor…";
 const {error}=await client.auth.signInWithPassword({email:fixedEmail,password:$("password").value});
 if(error){$("loginMsg").textContent="Giriş başarısız. Ortak şifreyi kontrol edin.";return}
 showApp();
};
async function showApp(){$("login").hidden=true;$("app").hidden=false;await loadMemories();client.channel("memories-live").on("postgres_changes",{event:"*",schema:"public",table:"memories"},loadMemories).subscribe()}
client.auth.getSession().then(({data})=>{if(data.session)showApp()});
$("addBtn").onclick=()=>openEditor();
$("cancelBtn").onclick=()=>{$("editor").hidden=true;editingId=null};
function openEditor(row=null){editingId=row?.id||null;$("editorTitle").textContent=row?"Anıyı düzenle":"Yeni anı";$("memoryTitle").value=row?.title||"";$("memoryDate").value=row?.memory_date||new Date().toISOString().slice(0,10);$("memoryText").value=row?.content||"";$("mediaFile").value="";$("saveMsg").textContent="";$("editor").hidden=false;$("editor").scrollIntoView({behavior:"smooth",block:"center"})}
$("saveBtn").onclick=async()=>{
 const {data:{user}}=await client.auth.getUser();if(!user){$("saveMsg").textContent="Oturum süresi dolmuş. Yeniden giriş yapın.";return}
 $("saveMsg").textContent="Kaydediliyor…";
 let media_url=null,media_type=null;const file=$("mediaFile").files[0];
 if(file){const path=`${user.id}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;const up=await client.storage.from("memory-media").upload(path,file);if(up.error){$("saveMsg").textContent="Dosya yüklenemedi: "+up.error.message;return}const signed=await client.storage.from("memory-media").createSignedUrl(path,60*60*24*365);media_url=signed.data?.signedUrl;media_type=file.type.startsWith("video/")?"video":"image"}
 const payload={title:$("memoryTitle").value.trim()||"Bir güzel anı",memory_date:$("memoryDate").value,content:$("memoryText").value,media_url,media_type,created_by:user.id};
 const result=editingId?await client.from("memories").update(payload).eq("id",editingId):await client.from("memories").insert(payload);
 if(result.error){$("saveMsg").textContent="Kaydedilemedi: "+result.error.message;return}
 $("editor").hidden=true;editingId=null;await loadMemories();
};
async function loadMemories(){
 const {data,error}=await client.from("memories").select("*").order("memory_date",{ascending:false});
 if(error){$("memories").innerHTML='<div class="empty">Anılar yüklenemedi. Veritabanı kurulumu kontrol edilmeli.</div>';return}
 if(!data?.length){$("memories").innerHTML='<div class="empty">Henüz anı eklenmemiş. İlk anınızı birlikte ekleyin. ♥</div>';return}
 $("memories").innerHTML="";
 for(const row of data){const el=document.createElement("article");el.className="memory";
 const head=document.createElement("div");head.className="memoryhead";const h=document.createElement("h3");h.textContent=row.title||"Anı";const date=document.createElement("time");date.textContent=row.memory_date||"";head.append(h,date);el.append(head);
 if(row.content){const p=document.createElement("p");p.textContent=row.content;el.append(p)}
 if(row.media_url){const media=row.media_type==="video"?document.createElement("video"):document.createElement("img");media.src=row.media_url;if(row.media_type==="video")media.controls=true;else media.alt=row.title||"Anı";el.append(media)}
 const buttons=document.createElement("div");buttons.className="actions";const edit=document.createElement("button");edit.className="ghost";edit.textContent="Düzenle";edit.onclick=()=>openEditor(row);const del=document.createElement("button");del.className="danger";del.textContent="Sil";del.onclick=async()=>{if(confirm("Bu anı silmek istiyor musunuz?")){await client.from("memories").delete().eq("id",row.id);loadMemories()}};buttons.append(edit,del);el.append(buttons);$("memories").append(el)}
}
