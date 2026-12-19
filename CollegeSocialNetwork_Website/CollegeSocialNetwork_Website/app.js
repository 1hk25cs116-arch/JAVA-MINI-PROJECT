const $ = (id) => document.getElementById(id);
const STORAGE_KEY = "campusConnectDemo_v1";
let state = loadState();
let currentUserId = null;
let activePage = "feed";

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.users)) return saved;
  } catch (e) {}
  const users = [
    {id:"demo-student",name:"Aarav Sharma",email:"student@demo.com",password:"student123",role:"Student",department:"Computer Science",batch:"2025",connections:[]},
    {id:"demo-alumni",name:"Ananya Rao",email:"alumni@demo.com",password:"alumni123",role:"Alumni",department:"Information Science",batch:"2021",connections:[]},
    {id:"demo-alumni2",name:"Rahul N",email:"rahul@demo.com",password:"rahul123",role:"Alumni",department:"Computer Science",batch:"2020",connections:[]},
    {id:"demo-student2",name:"Meera K",email:"meera@demo.com",password:"meera123",role:"Student",department:"Electronics",batch:"2026",connections:[]}
  ];
  return {users,posts:[
    {id:"p1",userId:"demo-alumni",text:"Happy to share that I have started a new role as a software engineer. Always glad to connect with students exploring technology careers!",createdAt:Date.now()-3600000},
    {id:"p2",userId:"demo-student2",text:"Our department is organising a project showcase this month. Looking forward to seeing everyone's ideas and innovations.",createdAt:Date.now()-7200000}
  ],requests:[]};
}
function save(){localStorage.setItem(STORAGE_KEY,JSON.stringify(state))}
function user(){return state.users.find(u=>u.id===currentUserId)}
function initials(name){return name.split(/\s+/).filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase()}
function safe(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2400)}
function switchAuth(which){
  const login=which==="login";
  $("loginForm").classList.toggle("hidden",!login);$("registerForm").classList.toggle("hidden",login);
  document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.auth===which));
  $("authMessage").textContent="";
}
document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>switchAuth(t.dataset.auth)));
document.querySelectorAll("[data-demo]").forEach(b=>b.addEventListener("click",()=>{
  const alumni=b.dataset.demo==="alumni";
  $("loginEmail").value=alumni?"alumni@demo.com":"student@demo.com";
  $("loginPassword").value=alumni?"alumni123":"student123";
}));
$("registerForm").addEventListener("submit",e=>{
  e.preventDefault();
  const email=$("regEmail").value.trim().toLowerCase();
  if(state.users.some(u=>u.email.toLowerCase()===email)){$("authMessage").textContent="An account with this email already exists.";return}
  const u={id:"u"+Date.now(),name:$("regName").value.trim(),email,password:$("regPassword").value,role:$("regRole").value,department:$("regDept").value.trim(),batch:$("regBatch").value.trim(),connections:[]};
  state.users.push(u);save();currentUserId=u.id;enterApp();toast("Welcome to CampusConnect!");
});
$("loginForm").addEventListener("submit",e=>{
  e.preventDefault();const email=$("loginEmail").value.trim().toLowerCase(),pass=$("loginPassword").value;
  const u=state.users.find(x=>x.email.toLowerCase()===email&&x.password===pass);
  if(!u){$("authMessage").textContent="Email or password is incorrect.";return}
  currentUserId=u.id;enterApp();
});
function enterApp(){
  $("authView").classList.add("hidden");$("appView").classList.remove("hidden");$("mainNav").classList.remove("hidden");$("logoutBtn").classList.remove("hidden");$("userBadge").classList.remove("hidden");
  const u=user();$("userBadge").textContent=u.name;$("profileName").textContent=u.name;$("profileMeta").textContent=u.role+" · "+u.department;$("profileAvatar").textContent=initials(u.name);$("composerAvatar").textContent=initials(u.name);
  showPage("feed");
}
function logout(){currentUserId=null;$("appView").classList.add("hidden");$("authView").classList.remove("hidden");$("mainNav").classList.add("hidden");$("logoutBtn").classList.add("hidden");$("userBadge").classList.add("hidden");switchAuth("login")}
$("logoutBtn").addEventListener("click",logout);
document.querySelectorAll("[data-page]").forEach(b=>b.addEventListener("click",()=>showPage(b.dataset.page)));
function showPage(page){
  activePage=page;
  ["feed","directory","connections"].forEach(p=>$ (p+"Page").classList.toggle("hidden",p!==page));
  document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.classList.contains("nav-link")&&b.dataset.page===page));
  document.querySelectorAll(".side-link").forEach(b=>b.classList.toggle("selected",b.dataset.page===page));
  renderAll();
}
$("publishBtn").addEventListener("click",()=>{
  const text=$("postText").value.trim();if(!text){toast("Write something before publishing.");return}
  state.posts.unshift({id:"p"+Date.now(),userId:currentUserId,text,createdAt:Date.now()});$("postText").value="";save();renderFeed();toast("Your post has been published.");
});
function renderFeed(){
  const list=$("feedList");const posts=[...state.posts].sort((a,b)=>b.createdAt-a.createdAt);
  if(!posts.length){list.innerHTML='<div class="empty">No posts yet. Be the first to share an update!</div>';return}
  list.innerHTML=posts.map(p=>{const author=state.users.find(u=>u.id===p.userId);if(!author)return "";
    return `<article class="post-card"><div class="post-head"><div class="avatar">${safe(initials(author.name))}</div><div><b>${safe(author.name)}</b><small>${safe(author.role)} · ${safe(author.department)} · ${timeAgo(p.createdAt)}</small></div></div><div class="post-content">${safe(p.text)}</div></article>`;
  }).join("");
}
function timeAgo(ts){const mins=Math.max(1,Math.floor((Date.now()-ts)/60000));if(mins<60)return mins+" min ago";const hrs=Math.floor(mins/60);if(hrs<24)return hrs+" hr ago";return Math.floor(hrs/24)+" days ago"}
$("directorySearch").addEventListener("input",renderDirectory);
function relationship(targetId){
  const me=user(),target=state.users.find(u=>u.id===targetId);if(!me||!target)return "none";
  if((me.connections||[]).includes(targetId))return "connected";
  if(state.requests.some(r=>r.from===me.id&&r.to===targetId))return "sent";
  if(state.requests.some(r=>r.from===targetId&&r.to===me.id))return "incoming";
  return "none";
}
function personCard(u,mode="directory"){
  const rel=relationship(u.id);let action="";
  if(mode==="request")action=`<button class="person-action" data-action="accept" data-id="${u.id}">Accept</button> <button class="person-action" data-action="decline" data-id="${u.id}">Decline</button>`;
  else if(rel==="connected")action='<button class="person-action" disabled>Connected ✓</button>';
  else if(rel==="sent")action='<button class="person-action" disabled>Request sent</button>';
  else if(rel==="incoming")action=`<button class="person-action" data-action="accept" data-id="${u.id}">Accept request</button>`;
  else action=`<button class="person-action" data-action="connect" data-id="${u.id}">＋ Connect</button>`;
  return `<article class="person-card"><div class="avatar">${safe(initials(u.name))}</div><div class="person-info"><b>${safe(u.name)}</b><small>${safe(u.role)} · ${safe(u.department)} · ${safe(u.batch)}</small></div>${action}</article>`;
}
function renderDirectory(){
  const q=$("directorySearch").value.trim().toLowerCase();
  const matches=state.users.filter(u=>u.id!==currentUserId&&[u.name,u.role,u.department,u.batch].join(" ").toLowerCase().includes(q));
  $("directoryList").innerHTML=matches.length?matches.map(u=>personCard(u)).join(""):'<div class="empty">No people match your search.</div>';
}
function renderConnections(){
  const me=user();if(!me)return;
  const incoming=state.requests.filter(r=>r.to===me.id).map(r=>state.users.find(u=>u.id===r.from)).filter(Boolean);
  const connected=(me.connections||[]).map(id=>state.users.find(u=>u.id===id)).filter(Boolean);
  $("pendingLabel").textContent=incoming.length+" requests";$("connectionsLabel").textContent=connected.length+" people";
  $("requestCount").textContent=incoming.length;
  $("requestsList").innerHTML=incoming.length?incoming.map(u=>personCard(u,"request")).join(""):'<div class="empty">You have no pending connection requests.</div>';
  $("connectionsList").innerHTML=connected.length?connected.map(u=>personCard(u)).join(""):'<div class="empty">Your connections will appear here. Visit the directory to meet people.</div>';
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-action]");if(!b)return;
  const targetId=b.dataset.id,action=b.dataset.action,me=user();if(!me)return;
  if(action==="connect"){
    if(relationship(targetId)!=="none"){toast("A request or connection already exists.");return}
    state.requests.push({from:me.id,to:targetId});toast("Connection request sent.");
  }else if(action==="accept"){
    const idx=state.requests.findIndex(r=>r.from===targetId&&r.to===me.id);
    if(idx>=0){state.requests.splice(idx,1);if(!me.connections.includes(targetId))me.connections.push(targetId);
      const other=state.users.find(u=>u.id===targetId);if(other&&!other.connections.includes(me.id))other.connections.push(me.id);toast("Connection accepted.");}
  }else if(action==="decline"){
    state.requests=state.requests.filter(r=>!(r.from===targetId&&r.to===me.id));toast("Request declined.");
  }
  save();renderAll();
});
function renderAll(){if(activePage==="feed")renderFeed();if(activePage==="directory")renderDirectory();if(activePage==="connections")renderConnections();const pending=state.requests.filter(r=>r.to===currentUserId).length;$("requestCount").textContent=pending}
save();
