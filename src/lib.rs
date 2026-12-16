//! Experimental Rust implementation of the bootstrap neural engine.
//! The production binary remains the independently tested C/WASM implementation
//! until the compatibility test passes on a compiled Rust build.
#![allow(static_mut_refs)]
const N:usize=768; const K:usize=12; const START:usize=160; const SENS:usize=96; const F:usize=64;
#[repr(C)] #[derive(Clone,Copy)] struct Cell{v:f32,u:f32,trace:f32,rate:f32,drive:f32,kind:u32}
#[repr(C)] #[derive(Clone,Copy)] struct Edge{to:u32,w:f32,elig:f32,age:u32}
const CELL:Cell=Cell{v:0.,u:0.,trace:0.,rate:0.,drive:0.,kind:0};const EDGE:Edge=Edge{to:0,w:0.,elig:0.,age:0};
#[repr(C)] struct State{magic:u32,n:u32,cap:u32,rng:u32,ticks:u32,total:u32,spikes:u32,births:u32,pruned:u32,dopamine:f32,novelty:f32,c:[Cell;N],e:[[Edge;K];N]}
static mut S:State=State{magic:0,n:0,cap:0,rng:1,ticks:0,total:0,spikes:0,births:0,pruned:0,dopamine:0.,novelty:0.,c:[CELL;N],e:[[EDGE;K];N]};
static mut ACT:[f32;N]=[0.;N];static mut FEAT:[f32;F]=[0.;F];
unsafe fn rnd()->u32{let mut x=S.rng;x^=x<<13;x^=x>>17;x^=x<<5;S.rng=x;x}
unsafe fn uniform()->f32{(rnd()>>8) as f32/16777216.}
fn hash(mut x:u32)->u32{x^=x>>16;x=x.wrapping_mul(0x7feb352d);x^=x>>15;x=x.wrapping_mul(0x846ca68b);x^(x>>16)}
unsafe fn wire(i:usize,j:usize){let mut t=rnd()%S.n;for _ in 0..16{if t!=i as u32&&(0..K).all(|k|k==j||S.e[i][k].to!=t){break}t=rnd()%S.n;}S.e[i][j]=Edge{to:t,w:0.7+uniform()*3.,elig:0.,age:0};}
unsafe fn birth(i:usize){let kind=if i>=SENS&&rnd()%5==0{1}else{0};S.c[i]=Cell{v:-65.,u:-13.,trace:0.,rate:0.,drive:0.,kind};for j in 0..K{S.e[i][j].to=u32::MAX;}for j in 0..K{wire(i,j);}}
#[no_mangle] pub unsafe extern "C" fn init(seed:u32,cap:u32){S.magic=0x504e3031;S.n=START as u32;S.cap=cap.clamp(START as u32,N as u32);S.rng=seed.max(1);S.ticks=0;S.total=0;S.spikes=0;S.births=0;S.pruned=0;S.dopamine=0.;S.novelty=0.;S.c.fill(CELL);S.e.fill([EDGE;K]);for i in 0..START{birth(i);}}
macro_rules! getter{($name:ident,$field:ident,$ty:ty)=>{#[no_mangle] pub unsafe extern "C" fn $name()->$ty{S.$field}};}
getter!(count,n,u32);getter!(ticks,ticks,u32);getter!(total_spikes,total,u32);getter!(births,births,u32);getter!(pruned,pruned,u32);getter!(dopamine,dopamine,f32);getter!(novelty,novelty,f32);getter!(last_spikes,spikes,u32);
#[no_mangle] pub unsafe extern "C" fn state_ptr()->u32{core::ptr::addr_of!(S) as usize as u32}
#[no_mangle] pub extern "C" fn state_size()->u32{core::mem::size_of::<State>() as u32}
#[no_mangle] pub unsafe extern "C" fn edge_count()->u32{S.n*K as u32}
#[no_mangle] pub unsafe extern "C" fn edges_ptr()->u32{core::ptr::addr_of!(S.e) as usize as u32}
#[no_mangle] pub unsafe extern "C" fn activity_ptr()->u32{for i in 0..S.n as usize{ACT[i]=S.c[i].trace;}core::ptr::addr_of!(ACT) as usize as u32}
#[no_mangle] pub unsafe extern "C" fn cell_type(i:u32)->u32{if i<S.n{S.c[i as usize].kind}else{0}}
#[no_mangle] pub unsafe extern "C" fn set_cap(cap:u32){S.cap=cap.clamp(S.n,N as u32);}
#[no_mangle] pub unsafe extern "C" fn reward(r:f32){let r=r.clamp(-1.,1.);S.dopamine=(S.dopamine+r*0.8).clamp(-1.,1.);for i in 0..S.n as usize{if S.c[i].kind==0{for j in 0..K{let e=&mut S.e[i][j];e.w=(e.w+0.12*r*e.elig).clamp(0.08,9.);}}}}
#[no_mangle] pub unsafe extern "C" fn stimulate(code:u32,strength:f32){let strength=strength.clamp(0.,2.);for j in 0..8u32{let i=(hash(code.wrapping_add(j.wrapping_mul(0x9e3779b9)))%SENS as u32)as usize;S.c[i].drive=(S.c[i].drive+12.*strength).clamp(0.,30.);}S.novelty=(S.novelty+0.025*strength).clamp(0.,1.);}
#[no_mangle] pub unsafe extern "C" fn grow(){if S.n>=S.cap{return}let i=S.n as usize;S.n+=1;birth(i);for _ in 0..6{let a=rnd()as usize%i;let j=rnd()as usize%K;S.e[a][j]=Edge{to:i as u32,w:1.5,elig:0.,age:0};}S.births=S.births.wrapping_add(1);}
#[no_mangle] pub unsafe extern "C" fn step(steps:u32){for _ in 0..steps.min(512){let n=S.n as usize;let mut currents=[0f32;N];let mut fired=[0f32;N];S.spikes=0;for i in 0..n{let c=S.c[i];if c.v>=30.{for e in S.e[i]{currents[e.to as usize]+=if c.kind==1{-e.w}else{e.w};}}}for i in 0..n{let mut c=S.c[i];let(mut v,mut u)=(c.v,c.u);if v>=30.{v=-65.;u+=if c.kind==1{2.}else{8.};}let current=currents[i]+c.drive+2.5+uniform()*6.+if uniform()<0.008{15.}else{0.};c.drive*=0.82;for _ in 0..2{v+=0.5*(0.04*v*v+5.*v+140.-u+current);if v>=30.{v=30.;break}v=v.clamp(-100.,30.);}u+=(if c.kind==1{0.1}else{0.02})*(0.2*v-u);c.v=v;c.u=u.clamp(-30.,60.);fired[i]=if v>=30.{1.}else{0.};c.rate=0.997*c.rate+0.003*fired[i];S.spikes+=fired[i]as u32;S.c[i]=c;}for i in 0..n{let c=S.c[i];for j in 0..K{let mut e=S.e[i][j];let t=e.to as usize;let d=S.c[t];let delta=0.045*(fired[t]*c.trace-1.08*fired[i]*d.trace);e.elig=(0.995*e.elig+delta).clamp(-2.,2.);if c.kind==0{e.w=(e.w+delta*(0.25+0.12*S.dopamine)+0.0003*S.dopamine*e.elig).clamp(0.08,9.);}if S.ticks&127==0{e.age=e.age.wrapping_add(1);e.w=(e.w+(0.012-d.rate)*0.3).clamp(0.08,9.);if e.age>12&&e.w<0.20{wire(i,j);S.pruned=S.pruned.wrapping_add(1);continue}}S.e[i][j]=e;}}for i in 0..n{S.c[i].trace=(0.94*S.c[i].trace+fired[i]).clamp(0.,4.);}S.total=S.total.wrapping_add(S.spikes);S.ticks=S.ticks.wrapping_add(1);S.dopamine*=0.999;S.novelty*=0.9995;if S.ticks%640==0&&S.novelty>0.04&&uniform()<0.65{grow();}}}
#[no_mangle] pub unsafe extern "C" fn feature_ptr()->u32{FEAT.fill(0.);for i in 0..S.n as usize{let j=hash(i as u32+1)as usize%F;FEAT[j]+=S.c[i].trace*0.24+(S.c[i].v+65.)*0.003;}for v in &mut FEAT{*v=v.clamp(-1.,3.);}core::ptr::addr_of!(FEAT) as usize as u32}
fn valid(x:f32,a:f32,b:f32)->bool{x>=a&&x<=b}
#[no_mangle] pub unsafe extern "C" fn validate()->u32{if S.magic!=0x504e3031||S.n<START as u32||S.n>N as u32||S.cap<S.n||S.cap>N as u32||S.rng==0||!valid(S.dopamine,-1.,1.)||!valid(S.novelty,0.,1.){return 0}for i in 0..S.n as usize{let c=S.c[i];if c.kind>1||!valid(c.v,-100.,30.)||!valid(c.u,-30.,60.)||!valid(c.trace,0.,4.)||!valid(c.rate,0.,1.)||!valid(c.drive,0.,30.){return 0}for e in S.e[i]{if e.to>=S.n||!valid(e.w,0.07,9.)||!valid(e.elig,-2.,2.){return 0}}}1}
