(()=>{
 const $=id=>document.getElementById(id),grid=$("workspaceGrid");
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function load(){try{
  const {workspaces}=await CodeGuardAPI.json("/api/workspaces");
  grid.innerHTML=workspaces.length?workspaces.map(w=>`<article class="phase2-card phase2-span-4"><div class="phase2-pill">PROJECT</div><h3 style="margin-top:14px">${esc(w.name)}</h3><p class="phase2-muted">${esc(w.description||"No description added.")}</p>${w.repository_url?`<p><a href="${esc(w.repository_url)}" target="_blank" rel="noopener noreferrer">Open repository ↗</a></p>`:""}<div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px"><small class="phase2-muted">${new Date(w.created_at).toLocaleDateString()}</small><button class="phase2-btn" data-delete="${esc(w.id)}">Delete</button></div></article>`).join(""):'<div class="phase2-card phase2-span-12 phase2-empty">No workspaces yet. Create one to organize projects.</div>';
  grid.querySelectorAll("[data-delete]").forEach(b=>b.onclick=async()=>{if(confirm("Delete workspace? Saved reviews will remain, but be unlinked.")){await CodeGuardAPI.json("/api/workspaces/"+b.dataset.delete,{method:"DELETE"});load();}});
 }catch(e){grid.innerHTML=`<div class="phase2-card phase2-span-12 phase2-empty">${esc(e.message)}</div>`;}}
 $("newWorkspace").onclick=()=>$("createPanel").hidden=false;
 $("cancelCreate").onclick=()=>$("createPanel").hidden=true;
 $("workspaceForm").onsubmit=async e=>{
  e.preventDefault();$("formStatus").textContent="Creating…";
  try{await CodeGuardAPI.json("/api/workspaces",{method:"POST",body:JSON.stringify({name:$("workspaceName").value,description:$("workspaceDescription").value,repository_url:$("workspaceRepo").value})});e.target.reset();$("createPanel").hidden=true;load();}
  catch(x){$("formStatus").textContent=x.message;}
 };
 load();
})();
