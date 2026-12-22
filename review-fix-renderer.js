window.renderCodeGuardFixes=function renderCodeGuardFixes(container,issues){
 if(!container)throw new Error("Fix suggestions container was not found.");
 const escapeHtml=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const items=Array.isArray(issues)?issues.filter(x=>String(x.fix||"").trim()):[];
 if(!items.length){container.innerHTML='<p class="phase2-muted">No AI fix suggestions were returned for this review.</p>';return;}
 container.innerHTML=items.map((issue,index)=>`
 <article class="phase2-card" style="margin:12px 0">
  <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap"><strong>${escapeHtml(issue.title||`Finding ${index+1}`)}</strong><span class="phase2-pill">AI-GENERATED · REVIEW BEFORE APPLYING</span></div>
  <p class="phase2-muted">${escapeHtml(issue.category||"Code quality")} · ${escapeHtml(issue.severity||"Info")} · Line ${Number(issue.line)||"unknown"}</p>
  <p>${escapeHtml(issue.explanation||"")}</p>
  <pre style="white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;border-radius:10px;background:#080d18;border:1px solid var(--cg-line)"><code>${escapeHtml(issue.fix)}</code></pre>
  <button class="phase2-btn" type="button" data-copy-fix="${index}">Copy suggestion</button>
 </article>`).join("");
 container.querySelectorAll("[data-copy-fix]").forEach(button=>{
  button.addEventListener("click",async()=>{
   const value=items[Number(button.dataset.copyFix)]?.fix||"";
   try{await navigator.clipboard.writeText(value);button.textContent="Copied";}catch{button.textContent="Clipboard unavailable";}
  });
 });
};
