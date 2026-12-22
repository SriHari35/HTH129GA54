(()=>{
 const $=id=>document.getElementById(id);
 const bar=(name,count,max)=>`<div style="margin:12px 0"><div style="display:flex;justify-content:space-between;font-size:12px"><span>${name}</span><strong>${count}</strong></div><div class="phase2-bar" style="margin-top:7px"><span style="width:${max?Math.max(3,Math.round(count/max*100)):0}%"></span></div></div>`;
 async function load(){
  try{
   const {summary}=await CodeGuardAPI.json("/api/security/summary");
   $("reviewCount").textContent=summary.reviewCount;
   $("issueCount").textContent=summary.totalIssues;
   $("riskScore").textContent=summary.averageRisk===null?"—":summary.averageRisk;
   const severities=Object.entries(summary.severity||{}),maxSeverity=Math.max(1,...severities.map(([,n])=>n));
   $("severityList").innerHTML=severities.map(([name,count])=>bar(name,count,maxSeverity)).join("");
   const maxCategory=Math.max(1,...(summary.categories||[]).map(x=>x.count));
   $("categoryList").innerHTML=summary.categories.length?summary.categories.map(x=>bar(x.name,x.count,maxCategory)).join(""):'<p class="phase2-muted">No findings recorded.</p>';
   const latest=await CodeGuardAPI.json("/api/reviews?limit=1");
   const issues=latest.reviews[0]?.result?.issues||[],critical=issues.some(x=>x.severity==="Critical"),high=issues.some(x=>x.severity==="High"),risk=Number(latest.reviews[0]?.result?.riskScore||0);
   $("qualityGate").textContent=critical||risk>=80?"BLOCK":high?"REVIEW REQUIRED":"PASS";
  }catch(e){$("qualityGate").textContent=e.message;$("severityList").textContent=e.message;$("categoryList").textContent=e.message;}
 }
 load();
})();
