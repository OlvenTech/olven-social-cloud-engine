const {chromium}=require('playwright'),fs=require('fs'),{spawn}=require('child_process'),{once}=require('events')
const path=require('path'),{execFileSync}=require('child_process')
const {compactCopy,validateMetaReelsMp4}=require('../render_video.js')
const [dir,master,delivery]=process.argv.slice(2).map(f=>path.resolve(f))
process.chdir(dir)
const timing=JSON.parse(fs.readFileSync('timing.json'))
if(timing.frames<900 || timing.frames>1800 || !timing.has_vo ||
   !timing.word_cues.length || timing.frames!==Math.round(timing.duration*20))
  throw Error('Invalid photographic film timeline')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || ['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(f=>fs.existsSync(f)),args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
 try{
 const page=await browser.newPage()
 page.on('pageerror',console.error)
 const base='http://film.local/index.html'
 await page.route('**/*',route=>{
   const file=new URL(route.request().url()).pathname.slice(1)
   if(!/^(clips\/)?[a-zA-Z0-9_.-]+$/.test(file))return route.abort()
   const root=['index.html','film.js','scene.js','trend.js'].includes(file)?__dirname:
     file.startsWith('logo_')||file.endsWith('woff2')?path.join(__dirname,'../assets'):dir
   return route.fulfill({path:path.join(root,file)})
 })
 await page.goto(base+'?prepare')
 await page.waitForFunction(()=>!!window.paint)
 fs.mkdirSync('clips',{recursive:true})
 for(const [k,len,count] of await page.evaluate(()=>window.clips)){
  for(let i=0;i<len;i++){
   const data=await page.evaluate(([k,i])=>window.keyframe(k,i),[k,i])
   fs.writeFileSync('clips/key'+k+'-'+i+'.png',Buffer.from(data,'base64'))
  }
  require('child_process').execFileSync('ffmpeg',['-v','error','-y','-framerate','12','-i','clips/key'+k+'-%d.png','-vf','format=yuv444p,tpad=stop_mode=clone:stop_duration=1,minterpolate=fps=20:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:mb_size=8:scd=none','-frames:v',String(count),'-start_number','0','clips/'+k+'-%d.png'])
 }
 await page.goto(base)
 await page.waitForFunction(()=>!!window.paint)
 const capture=async i=>Buffer.from(await page.evaluate(i=>window.paint(i),i),'base64')
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate','20','-vcodec','mjpeg','-i','pipe:0',
   '-i','mix.wav','-map','0:v','-map','1:a','-c:v','libx264','-crf',timing.plates?'18':'16','-pix_fmt','yuv420p',
   '-preset','veryfast','-g','24','-keyint_min','24','-sc_threshold','0','-bf','0',
   '-c:a','aac','-b:a','224k','-movflags','+faststart',master],{stdio:['pipe','inherit','inherit']})
 const done=once(ff,'close')
 for(let i=0;i<timing.frames;i++){
   if(!ff.stdin.write(await capture(i)))await once(ff.stdin,'drain')
   if(i%240===0)console.log('Rendering frame',i)
 }
 ff.stdin.end()
 if((await done)[0]!==0)throw Error('Master encode failed')
 }finally{await browser.close()}
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',master]))
 const [v,a]=probe.streams
 if(v.avg_frame_rate!=='20/1'||Number(v.nb_frames)!==timing.frames||v.width!==1080||
   v.height!==1920||a.codec_type!=='audio'||Math.abs(a.duration-v.duration)>.08)
   throw Error('Master failed picture or audio checks')
 const compact=path.join(dir,'delivery.mp4')
 compactCopy(master,'mix.wav',compact,timing)
 const gate=validateMetaReelsMp4(compact)
 if(gate.dur<45||gate.dur>90||Math.abs(gate.dur-v.duration)>.1)throw Error('Invalid delivery duration')
 fs.copyFileSync(compact,delivery)
 console.log('Verified 20 fps master and compact social copy',gate)
})().catch(e=>{console.error(e);process.exitCode=1})
