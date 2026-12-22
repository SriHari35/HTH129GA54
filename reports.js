(()=>{
 const $=id=>document.getElementById(id);
 const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 async function load(){try{
  const {reviews}=await CodeGuardAPI.json("/api/reviews?limit=50");
  $("reportRows").innerHTML=reviews.length?reviews.map(r=>`<tr><td>${esc(r.title||"Code review")}</td><td>${esc(r.provider)} · ${esc(r.model)}</td><td>${Number(r.result?.riskScore??0)}</td><td>${(r.result?.issues||[]).length}</td><td>${new Date(r.created_at).toLocaleString()}</td><td><button class="phase2-btn" data-export="${esc(r.id)}">JSON</button></td></tr>`).join(""):'<tr><td colspan="6">No saved reviews yet.</td></tr>';
  document.querySelectorAll("[data-export]").forEach(b=>b.onclick=()=>CodeGuardAPI.download(`/api/reports/${b.dataset.export}.json`,`codeguard-${b.dataset.export}.json`));
 }catch(e){$("reportRows").innerHTML=`<tr><td colspan="6">${esc(e.message)}</td></tr>`;}}
 $("downloadCsv").onclick=()=>CodeGuardAPI.download("/api/reports/export.csv","codeguard-review-report.csv");
 $("printReport").onclick=()=>window.print();
 load();
})();
