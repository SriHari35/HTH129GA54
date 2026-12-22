window.CodeGuardAPI=(()=>{
 const c=window.CODEGUARD_CONFIG;
 if(!c?.supabaseUrl||!c?.supabasePublishableKey||c.supabasePublishableKey.includes("PASTE_"))throw Error("Configure public-config.js with your Supabase publishable key.");
 const auth=window.supabase.createClient(c.supabaseUrl,c.supabasePublishableKey),base=c.apiBaseUrl||"";
 async function session(){const {data,error}=await auth.auth.getSession();if(error||!data.session){location.replace("auth.html");throw Error("Sign in required.");}return data.session;}
 async function request(path,options={}){const s=await session();const r=await fetch(base+path,{...options,headers:{"Content-Type":"application/json",Authorization:`Bearer ${s.access_token}`,...(options.headers||{})}});if(!r.ok){const b=await r.json().catch(()=>({}));throw Error(b.message||`Request failed (${r.status})`);}return r;}
 async function json(path,options={}){const b=await(await request(path,options)).json();if(b.success===false)throw Error(b.message||"Request failed.");return b;}
 async function download(path,name){const blob=await(await request(path)).blob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);}
 return{auth,session,request,json,download};
})(); 
