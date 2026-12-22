const crypto=require("node:crypto");
const issuesOf=r=>Array.isArray(r?.issues)?r.issues:[];
const route=fn=>(req,res)=>Promise.resolve(fn(req,res)).catch(e=>{
 res.status(e.status||500).json({success:false,message:(e.status&&e.message)||"Request failed."});
});
const csvCell=v=>`"${String(v??"").replace(/"/g,'""')}"`;

async function saveReviewAndUsage({admin,userId,result,provider,model,code,language="unknown",workspaceId=null}){
 let validatedWorkspaceId=null;
 if(workspaceId){
  const {data:workspace,error:workspaceError}=await admin.from("workspaces").select("id").eq("id",workspaceId).eq("user_id",userId).maybeSingle();
  if(workspaceError) throw new Error("Could not validate workspace.");
  if(!workspace) throw Object.assign(new Error("Workspace not found."),{status:404});
  validatedWorkspaceId=workspace.id;
 }
 const source=String(code||"");
 const digest=crypto.createHash("sha256").update(source).digest("hex");
 const {data:review,error}=await admin.from("review_history").insert({
  user_id:userId,title:`Code review · ${new Date().toISOString().slice(0,10)}`,
  language,provider,model,result,code_sha256:digest,
  ...(validatedWorkspaceId?{workspace_id:validatedWorkspaceId}:{})
 }).select("id").single();
 if(error) throw new Error("Review completed but could not be saved to history.");
 const output=JSON.stringify(result||{});
 const {error:usageError}=await admin.from("ai_usage_events").insert({
  user_id:userId,review_id:review.id,provider,model,
  input_chars:source.length,output_chars:output.length,
  input_tokens:Math.ceil(source.length/4),output_tokens:Math.ceil(output.length/4),
  usage_source:"estimated",estimated_cost_usd:null
 });
 if(usageError) console.error("Usage tracking failed:",usageError.message);
 return {reviewId:review.id};
}

function registerPhase2Routes(app,{admin,requireAuth}){
 if(!app||!admin||!requireAuth) throw new Error("Missing Phase 2 route dependencies.");
 app.get("/api/workspaces",requireAuth,route(async(req,res)=>{
  const {data,error}=await admin.from("workspaces").select("*").eq("user_id",req.user.id).order("updated_at",{ascending:false});
  if(error)throw error;res.json({success:true,workspaces:data||[]});
 }));
 app.post("/api/workspaces",requireAuth,route(async(req,res)=>{
  const name=String(req.body?.name||"").trim(),description=String(req.body?.description||"").trim().slice(0,500),url=String(req.body?.repository_url||"").trim();
  if(name.length<2||name.length>80)return res.status(400).json({success:false,message:"Name must be 2–80 characters."});
  if(url&&!/^https:\/\/(github\.com|gitlab\.com)\//i.test(url))return res.status(400).json({success:false,message:"Use a GitHub or GitLab HTTPS URL."});
  const {data,error}=await admin.from("workspaces").insert({user_id:req.user.id,name,description,repository_url:url||null}).select("*").single();
  if(error)throw error;res.status(201).json({success:true,workspace:data});
 }));
 app.delete("/api/workspaces/:id",requireAuth,route(async(req,res)=>{
  const {data,error}=await admin.from("workspaces").delete().eq("id",req.params.id).eq("user_id",req.user.id).select("id").maybeSingle();
  if(error)throw error;if(!data)return res.status(404).json({success:false,message:"Workspace not found."});res.json({success:true});
 }));
 app.get("/api/reviews",requireAuth,route(async(req,res)=>{
  const limit=Math.min(Math.max(Number(req.query.limit)||30,1),100);
  const {data,error}=await admin.from("review_history").select("id,title,language,provider,model,result,workspace_id,created_at").eq("user_id",req.user.id).order("created_at",{ascending:false}).limit(limit);
  if(error)throw error;res.json({success:true,reviews:data||[]});
 }));
 app.get("/api/security/summary",requireAuth,route(async(req,res)=>{
  const {data,error}=await admin.from("review_history").select("result,created_at").eq("user_id",req.user.id).order("created_at",{ascending:false}).limit(100);
  if(error)throw error;
  const severity={Critical:0,High:0,Medium:0,Low:0,Info:0},cats={};let count=0,total=0,risk=0,scored=0;
  for(const row of data||[]){const r=row.result||{};if(Number.isFinite(Number(r.riskScore))){risk+=Number(r.riskScore);scored++;}
   for(const issue of issuesOf(r)){const s=severity[issue.severity]===undefined?"Info":issue.severity;severity[s]++;const c=String(issue.category||"Other").slice(0,40);cats[c]=(cats[c]||0)+1;count++;}}
  res.json({success:true,summary:{reviewCount:(data||[]).length,totalIssues:count,severity,categories:Object.entries(cats).map(([name,n])=>({name,count:n})).sort((a,b)=>b.count-a.count),averageRisk:scored?Math.round(risk/scored):null}});
 }));
 app.get("/api/usage",requireAuth,route(async(req,res)=>{
  const days=Math.min(Math.max(Number(req.query.days)||30,1),90),since=new Date(Date.now()-days*86400000).toISOString();
  const {data,error}=await admin.from("ai_usage_events").select("provider,model,input_tokens,output_tokens,usage_source,estimated_cost_usd,created_at").eq("user_id",req.user.id).gte("created_at",since).order("created_at",{ascending:false}).limit(1000);
  if(error)throw error;
  const totals={requests:(data||[]).length,inputTokens:0,outputTokens:0,estimatedRequests:0,providerReportedRequests:0,estimatedCostUsd:null},providers={};
  for(const x of data||[]){totals.inputTokens+=Number(x.input_tokens||0);totals.outputTokens+=Number(x.output_tokens||0);if(x.usage_source==="estimated")totals.estimatedRequests++;else totals.providerReportedRequests++;
   providers[x.provider]||={requests:0,inputTokens:0,outputTokens:0};providers[x.provider].requests++;providers[x.provider].inputTokens+=Number(x.input_tokens||0);providers[x.provider].outputTokens+=Number(x.output_tokens||0);}
  const costs=(data||[]).map(x=>x.estimated_cost_usd).filter(x=>x!==null);if(costs.length)totals.estimatedCostUsd=costs.reduce((a,b)=>a+Number(b),0);
  res.json({success:true,days,totals,providers});
 }));
 app.get("/api/reports/export.csv",requireAuth,route(async(req,res)=>{
  const {data,error}=await admin.from("review_history").select("id,title,language,provider,model,result,created_at").eq("user_id",req.user.id).order("created_at",{ascending:false}).limit(500);
  if(error)throw error;const rows=[["Review ID","Title","Language","Provider","Model","Risk score","Issue count","Created at"]];
  for(const x of data||[])rows.push([x.id,x.title,x.language,x.provider,x.model,x.result?.riskScore??"",issuesOf(x.result).length,x.created_at]);
  res.setHeader("Content-Type","text/csv; charset=utf-8");res.setHeader("Content-Disposition",'attachment; filename="codeguard-review-report.csv"');res.send("\uFEFF"+rows.map(r=>r.map(csvCell).join(",")).join("\r\n"));
 }));
 app.get("/api/reports/:id.json",requireAuth,route(async(req,res)=>{
  const {data,error}=await admin.from("review_history").select("*").eq("id",req.params.id).eq("user_id",req.user.id).maybeSingle();
  if(error)throw error;if(!data)return res.status(404).json({success:false,message:"Review not found."});
  res.setHeader("Content-Disposition",`attachment; filename="codeguard-${data.id}.json"`);res.json(data);
 }));
}
module.exports={registerPhase2Routes,saveReviewAndUsage};
