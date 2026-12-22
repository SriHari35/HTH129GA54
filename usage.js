(()=>{
 const $=id=>document.getElementById(id);
 async function load(){try{
  const{totals,providers}=await CodeGuardAPI.json("/api/usage?days=30");
  $("requests").textContent=totals.requests;$("inputTokens").textContent=totals.inputTokens.toLocaleString();$("outputTokens").textContent=totals.outputTokens.toLocaleString();
  const keys=Object.keys(providers);
  $("providerRows").innerHTML=keys.length?keys.map(k=>`<div style="display:flex;justify-content:space-between;gap:12px;padding:14px 0;border-bottom:1px solid var(--cg-line)"><strong>${k}</strong><span>${providers[k].requests} requests · ${providers[k].inputTokens.toLocaleString()} input · ${providers[k].outputTokens.toLocaleString()} output</span></div>`).join(""):"No usage recorded yet.";
  $("usageNote").textContent=`${totals.estimatedRequests} requests are estimates; ${totals.providerReportedRequests} are provider-reported. No costs are fabricated.`;
 }catch(e){$("providerRows").textContent=e.message;}}
 load();
})();
