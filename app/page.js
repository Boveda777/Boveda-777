'use client'
import { useState, useEffect, useRef } from 'react'
import { createClient } from '@supabase/supabase-js'
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const supabase = supabaseUrl ? createClient(supabaseUrl, supabaseKey) : null
export default function Home(){
  const [songs,setSongs]=useState([])
  const [uploading,setUploading]=useState(false)
  const [playing,setPlaying]=useState(null)
  const [isPlaying,setIsPlaying]=useState(false)
  const [search,setSearch]=useState('')
  const [folders,setFolders]=useState([])
  const [folder,setFolder]=useState('Todas')
  const [wall,setWall]=useState('')
  const [eq,setEq]=useState([60,80,50,70,40])
  const audioRef=useRef(null)
  useEffect(()=>{ if(supabase) listSongs() },[])
  async function listSongs(){
    const {data}=await supabase.storage.from('music').list('',{limit:200})
    if(!data) return
    let all=[]; let folds=[]
    for(const f of data){
      if(f.name==='.emptyFolderPlaceholder') continue
      if(!f.id){
        folds.push(f.name)
        const {data:inside}=await supabase.storage.from('music').list(f.name,{limit:200})
        ;(inside||[]).filter(x=>x.id).forEach(x=>{
          const {data:u}=supabase.storage.from('music').getPublicUrl(f.name+'/'+x.name)
          all.push({name:x.name,url:u.publicUrl,id:f.name+'/'+x.name,folder:f.name})
        })
      }else{
        const {data:u}=supabase.storage.from('music').getPublicUrl(f.name)
        all.push({name:f.name,url:u.publicUrl,id:f.name,folder:'Todas'})
      }
    }
    setFolders(folds); setSongs(all)
  }
  async function handleUpload(e){
    const file=e.target.files[0]
    if(!file||!supabase) return
    setUploading(true)
    const clean=file.name.replace(/\s+/g,'_')
    const path=(folder!=='Todas'?folder+'/':'')+Date.now()+'-'+clean
    await supabase.storage.from('music').upload(path,file)
    await listSongs(); setUploading(false)
  }
  async function createFolder(){
    const name=prompt('Nombre de la carpeta')
    if(!name||!supabase) return
    const clean=name.trim().replace(/\s+/g,'_')
    await supabase.storage.from('music').upload(clean+'/.emptyFolderPlaceholder',new Blob(['']))
    setFolder(clean); await listSongs()
  }
  const visible=songs.filter(s=>(folder==='Todas'||s.folder===folder)&&s.name.toLowerCase().includes(search.toLowerCase()))
  function playSong(s){ setPlaying(s); setIsPlaying(true); setTimeout(()=>audioRef.current?.play(),100) }
  function toggle(){ if(!playing&&visible[0]) return playSong(visible[0]); if(isPlaying){audioRef.current.pause();setIsPlaying(false)}else{audioRef.current.play();setIsPlaying(true)} }
  function step(d){ if(!visible.length) return; const i=visible.findIndex(s=>s.id===playing?.id); playSong(visible[(i+d+visible.length)%visible.length]) }
  const btn={flex:1,background:'rgba(255,255,255,.08)',border:'1px solid rgba(255,255,255,.25)',borderRadius:16,padding:'16px 6px',textAlign:'center',color:'white',cursor:'pointer',fontSize:14}
  return(
    <div style={{minHeight:'100vh',maxWidth:480,margin:'0 auto',padding:20,color:'white',fontFamily:'sans-serif',background:wall?`linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,.88)),url(${wall}) center/cover`:'radial-gradient(circle at top,#2b1055,#090014 65%)'}}>
      <h1 style={{textAlign:'center',fontSize:38,margin:'10px 0 2px'}}>BÓVEDA <span style={{color:'#c084fc'}}>777</span></h1>
      <p style={{textAlign:'center',opacity:.65,marginTop:0}}>Tu música en la nube</p>
      <div style={{display:'flex',gap:10,margin:'22px 0'}}>
        <button onClick={createFolder} style={btn}>📁<br/>Crear carpeta</button>
        <label style={btn}>⬆️<br/>{uploading?'Subiendo...':'Subir canción'}<input type="file" accept="audio/*" onChange={handleUpload} style={{display:'none'}}/></label>
        <label style={btn}>🖼️<br/>Foto de pantalla<input type="file" accept="image/*" onChange={e=>e.target.files[0]&&setWall(URL.createObjectURL(e.target.files[0]))} style={{display:'none'}}/></label>
      </div>
      <div style={{display:'flex',gap:8,overflowX:'auto',marginBottom:14}}>
        {['Todas',...folders].map(f=><button key={f} onClick={()=>setFolder(f)} style={{background:folder===f?'#9333ea':'rgba(255,255,255,.1)',color:'white',border:'none',borderRadius:999,padding:'8px 14px',whiteSpace:'nowrap'}}>{f}</button>)}
      </div>
      <h2>Biblioteca</h2>
      <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="🔎 Buscar música" style={{width:'100%',boxSizing:'border-box',padding:14,borderRadius:14,border:'1px solid rgba(255,255,255,.25)',background:'rgba(255,255,255,.08)',color:'white',marginBottom:14}}/>
      {visible.map(s=>(
        <div key={s.id} onClick={()=>playSong(s)} style={{background:playing?.id===s.id?'rgba(147,51,234,.45)':'rgba(255,255,255,.07)',padding:15,borderRadius:14,marginBottom:10,cursor:'pointer'}}>🎵 {s.name.replace(/^[0-9]+-/,'')}</div>
      ))}
      {visible.length===0&&<p style={{opacity:.55}}>Todavía no hay música acá</p>}
      <div style={{background:'rgba(255,255,255,.07)',borderRadius:20,padding:18,marginTop:22,textAlign:'center'}}>
        <div style={{whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',marginBottom:14}}>{playing?playing.name.replace(/^[0-9]+-/,''):'Elegí una canción'}</div>
        <div style={{display:'flex',justifyContent:'center',alignItems:'center',gap:28,fontSize:30}}>
          <span onClick={()=>step(-1)} style={{cursor:'pointer'}}>⏮️</span>
          <span onClick={toggle} style={{cursor:'pointer',background:'#9333ea',borderRadius:'50%',width:64,height:64,display:'grid',placeItems:'center'}}>{isPlaying?'⏸️':'▶️'}</span>
          <span onClick={()=>step(1)} style={{cursor:'pointer'}}>⏭️</span>
        </div>
        <h3>Ecualizador</h3>
        <div style={{display:'flex',justifyContent:'space-around',alignItems:'flex-end',height:90}}>
          {eq.map((v,i)=><div key={i} style={{textAlign:'center'}}><div style={{width:18,height:v,background:'#c084fc',borderRadius:6,margin:'0 auto'}}/><input type="range" min="10" max="90" value={v} onChange={e=>setEq(eq.map((x,j)=>j===i?+e.target.value:x))} style={{width:52}}/></div>)}
        </div>
      </div>
      {playing&&<audio ref={audioRef} src={playing.url} onEnded={()=>step(1)} style={{display:'none'}}/>}
    </div>
  )
}
