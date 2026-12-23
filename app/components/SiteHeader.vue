<script setup lang="ts">
const drawer=ref(false),active=ref(-1),group=ref(0),scrolled=ref(false)
const panel=ref<HTMLElement>(),toggle=ref<HTMLButtonElement>(),bar=ref<HTMLElement>()
const config=useRuntimeConfig(),route=useRoute()
const {data:settings}=await useFetch<any>('/api/cms/site-settings',{key:'site-settings-header',default:()=>null})
const menus=computed(()=>settings.value?.menuConfiguration)
const cta=computed(()=>({href:menus.value?.cta?.href||'/schedule',label:menus.value?.cta?.label||'Apply now'}))
const phone=computed(()=>menus.value?.top?.phone||settings.value?.phone||'')
const email=computed(()=>menus.value?.top?.email||settings.value?.contactEmail||'')
const logo=computed(()=>{const url=settings.value?.logo?.url;return url?(url.startsWith('http')?url:config.public.payloadUrl+url):''})
const linked=(item:any)=>item.href&&item.href!=='#'

// "YR 2027: CCTV…" under "2027 Training Schedules" repeats the year on every line, so it is
// dropped there. A label with any other year (e.g. "YR 2026/7:") keeps its prefix.
const tidy=(items:any[],year?:string):any[]=>items.map(item=>({...item,label:year?item.label.replace(new RegExp(`^YR\\s+${year}:\\s*`,'i'),''):item.label,children:item.children?.length?tidy(item.children,year):undefined}))
const links=computed(()=>{
  const nav=menus.value?.nav||settings.value?.navigation?.map((x:any)=>({...x,href:x.url}))||[]
  return nav.map((item:any)=>({...item,children:item.children?.length?tidy(item.children,item.label.match(/\b20\d\d\b/)?.[0]):undefined}))
})
// The drawer has no footer strip, so those links join the end of their section.
const drawerLinks=computed(()=>links.value.map((item:any)=>item.foot?.length?{...item,children:[...(item.children||[]),...item.foot]}:item))

const path=(href='')=>href.split(/[?#]/)[0]!.replace(/\/+$/,'')||'/'
const contains=(item:any,here:string):boolean=>!!item.children?.some((x:any)=>path(x.href)===here||contains(x,here))
const current=computed(()=>{const here=path(route.path);const own=links.value.findIndex((x:any)=>linked(x)&&path(x.href)===here);return own>-1?own:links.value.findIndex((x:any)=>contains(x,here))})

// Hover: the first menu opens at once. Moving between menus or groups waits a moment, so
// cutting a corner on the way into a panel does not switch it.
let openTimer:any,closeTimer:any,groupTimer:any
const stop=()=>{clearTimeout(openTimer);clearTimeout(closeTimer);clearTimeout(groupTimer)}
const show=(index:number)=>{stop();if(active.value!==index)group.value=0;active.value=links.value[index]?.children?index:-1}
const hide=()=>{stop();active.value=-1}
const enter=(event:PointerEvent,index:number)=>{if(event.pointerType==='touch')return;clearTimeout(closeTimer);clearTimeout(openTimer);if(active.value===-1)show(index);else if(active.value!==index)openTimer=setTimeout(()=>show(index),70)}
const leave=(event:PointerEvent)=>{if(event.pointerType==='touch')return;clearTimeout(openTimer);clearTimeout(closeTimer);closeTimer=setTimeout(hide,180)}
const enterGroup=(event:PointerEvent,index:number)=>{if(event.pointerType==='touch')return;clearTimeout(groupTimer);groupTimer=setTimeout(()=>{group.value=index},60)}
const keepGroup=()=>clearTimeout(groupTimer)

// Touch: the first tap opens, the second follows the link.
const byTouch=ref(false)
const tapItem=(event:MouseEvent,index:number)=>{if(byTouch.value&&links.value[index]?.children&&active.value!==index){event.preventDefault();show(index)}}
const tapGroup=(event:MouseEvent,index:number)=>{if(byTouch.value&&group.value!==index){event.preventDefault();group.value=index}}
const pressChevron=(event:MouseEvent,index:number)=>{const mouse=event.detail>0&&!byTouch.value;if(active.value===index&&!mouse)hide();else show(index)}
const arrowDown=async(index:number)=>{if(!links.value[index]?.children)return;show(index);await nextTick();bar.value?.querySelector<HTMLElement>(`#nav-panel-${index} a`)?.focus()}
const focusOut=(event:FocusEvent)=>{const next=event.relatedTarget as Node|null;if(next&&!(event.currentTarget as HTMLElement).contains(next))hide()}

const closeAll=()=>{drawer.value=false;hide()}
watch(()=>route.fullPath,closeAll)
watch(drawer,async(open)=>{if(!import.meta.client)return;document.body.style.overflow=open?'hidden':'';await nextTick();if(open)panel.value?.querySelector<HTMLButtonElement>('button')?.focus();else toggle.value?.focus()})
const outside=(event:PointerEvent)=>{byTouch.value=event.pointerType==='touch';if(active.value>-1&&!bar.value?.contains(event.target as Node))hide()}
const onScroll=()=>{scrolled.value=window.scrollY>8}
let wide:MediaQueryList|undefined
const onWide=()=>{if(wide?.matches)drawer.value=false;else hide()}
onMounted(()=>{onScroll();window.addEventListener('scroll',onScroll,{passive:true});document.addEventListener('pointerdown',outside,true);wide=window.matchMedia('(min-width:1101px)');wide.addEventListener('change',onWide)})
onBeforeUnmount(()=>{stop();if(!import.meta.client)return;document.body.style.overflow='';window.removeEventListener('scroll',onScroll);document.removeEventListener('pointerdown',outside,true);wide?.removeEventListener('change',onWide)})

const escapeMenu=()=>{const index=active.value;if(index<0)return;if(bar.value?.querySelector(`#nav-panel-${index}`)?.contains(document.activeElement))bar.value?.querySelectorAll<HTMLElement>('.nav-item')[index]?.querySelector<HTMLElement>('a,button')?.focus();hide()}
const drawerKeys=(event:KeyboardEvent)=>{
  if(event.key==='Escape')drawer.value=false
  if(event.key!=='Tab')return
  const nodes=[...(panel.value?.querySelectorAll<HTMLElement>('a,button')||[])].filter(x=>getComputedStyle(x).visibility!=='hidden'&&x.getClientRects().length)
  const first=nodes[0],last=nodes.at(-1)
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus()}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus()}
}
</script>

<template>
<div class="site-header" @keydown.esc="escapeMenu">
  <div v-if="settings?.announcementBar?.enabled" class="announcement-bar"><a :href="settings.announcementBar.link||'/schedule'">{{settings.announcementBar.text}}</a></div>
  <div v-if="menus?.top" class="topbar"><div class="kv-wrap">
    <div class="topbar-social"><a v-for="social in menus.top.social" :key="social[0]" :href="social[1]" target="_blank" rel="noopener noreferrer" :aria-label="social[0]" :title="social[0]"><MenuIcon :name="social[0]"/></a></div>
    <div class="topbar-contact">
      <a href="/user-services/"><MenuIcon name="download"/>File downloads</a>
      <a :href="'tel:'+phone.replace(/\s/g,'')"><MenuIcon name="phone"/>{{phone}}</a>
      <a :href="'mailto:'+email"><MenuIcon name="mail"/>{{email}}</a>
      <a :href="menus.top.map" target="_blank" rel="noopener noreferrer"><MenuIcon name="pin"/>Find us</a>
    </div>
  </div></div>

  <header ref="bar" class="kv-header" :class="{'is-scrolled':scrolled||active>-1}">
    <div class="kv-wrap kv-header-row">
      <a href="/" class="kv-wordmark" aria-label="Kenvision Techniks home"><img v-if="logo" :src="logo" :alt="settings?.brandName||'Kenvision Techniks'" class="kv-logo"><span v-else>Kenvision Techniks</span></a>

      <nav class="nav" aria-label="Main navigation" @focusout="focusOut">
        <div v-for="(item,index) in links" :key="item.label" class="nav-item" :class="{open:active===index,current:current===index&&(active===-1||active===index),'is-mega':item.kind==='mega'}" @pointerenter="enter($event,Number(index))" @pointerleave="leave">
          <div class="nav-trigger" @keydown.down.prevent="arrowDown(Number(index))">
            <a v-if="linked(item)" :href="item.href" :aria-current="current===index?'page':undefined" @click="tapItem($event,Number(index))">{{item.label}}</a>
            <button v-if="item.children" type="button" :aria-label="linked(item)?item.label+' submenu':undefined" :aria-expanded="active===index" :aria-controls="'nav-panel-'+index" @click="pressChevron($event,Number(index))"><span v-if="!linked(item)">{{item.label}}</span><MenuIcon name="chevron" class="nav-chevron"/></button>
          </div>

          <Transition name="drop">
            <div v-if="item.children" v-show="active===index" :id="'nav-panel-'+index" class="nav-panel">
              <div v-if="item.kind==='mega'" class="kv-wrap"><div class="mega">
                <ul class="mega-groups" :style="{gridTemplateRows:`repeat(${item.children.length},auto) 1fr`}">
                  <li v-for="(section,i) in item.children" :key="section.label" :class="{on:group===i}">
                    <a class="mega-group" :href="section.href" :style="{'--i':i,gridRow:Number(i)+1}" @pointerenter="enterGroup($event,Number(i))" @focus="!byTouch&&(group=Number(i))" @click="tapGroup($event,Number(i))"><span>{{section.label}}</span><MenuIcon name="chevron"/></a>
                    <div class="mega-detail" :style="{gridRow:`1 / span ${item.children.length+1}`}" @pointerenter="keepGroup">
                      <a class="mega-title" :href="section.href">{{section.label}}<MenuIcon name="arrow"/></a>
                      <ul v-if="section.children" class="mega-links"><li v-for="(link,n) in section.children" :key="link.href" :style="{'--i':n}"><a :href="link.href">{{link.label}}</a></li></ul>
                    </div>
                  </li>
                </ul>
                <div v-if="item.foot?.length" class="mega-foot"><a v-for="link in item.foot" :key="link.href" :href="link.href">{{link.label}}<MenuIcon name="arrow"/></a></div>
              </div></div>

              <ul v-else class="list">
                <li v-for="(link,i) in item.children" :key="link.label" :style="{'--i':i}">
                  <a :href="link.href">{{link.label}}</a>
                  <ul v-if="link.children"><li v-for="sub in link.children" :key="sub.label"><a :href="sub.href">{{sub.label}}</a></li></ul>
                </li>
              </ul>
            </div>
          </Transition>
        </div>
      </nav>

      <div class="nav-actions"><a class="nav-login" href="/login"><MenuIcon name="user"/>Student login</a><a class="kv-btn kv-btn-p" :href="cta.href">{{cta.label}}</a></div>
      <button ref="toggle" class="nav-toggle" type="button" aria-label="Open navigation" :aria-expanded="drawer" @click="drawer=true"><i/><i/><i/></button>
    </div>
  </header>

  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="drawer" class="drawer" @click.self="drawer=false" @keydown="drawerKeys">
        <section ref="panel" role="dialog" aria-modal="true" aria-label="Navigation" class="drawer-panel">
          <div class="drawer-head"><img v-if="logo" :src="logo" :alt="settings?.brandName||'Kenvision Techniks'"><strong v-else>Kenvision Techniks</strong><button type="button" aria-label="Close navigation" @click="drawer=false"><MenuIcon name="close"/></button></div>
          <div class="drawer-body">
            <MenuBranch :items="drawerLinks" @navigate="closeAll"/>
            <div class="drawer-actions"><a class="kv-btn kv-btn-p" :href="cta.href">{{cta.label}}</a><a class="kv-btn kv-btn-o" href="/login">Student login</a></div>
            <div class="drawer-contact">
              <a v-if="phone" :href="'tel:'+phone.replace(/\s/g,'')"><MenuIcon name="phone"/>{{phone}}</a>
              <a v-if="email" :href="'mailto:'+email"><MenuIcon name="mail"/>{{email}}</a>
              <p v-if="menus?.address||settings?.address"><MenuIcon name="pin"/>{{menus?.address||settings?.address}}</p>
            </div>
            <div v-if="menus?.top?.social" class="drawer-social"><a v-for="social in menus.top.social" :key="social[0]" :href="social[1]" target="_blank" rel="noopener noreferrer" :aria-label="social[0]"><MenuIcon :name="social[0]"/></a></div>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</div>
</template>

<style scoped>
.site-header{display:contents;--ease:cubic-bezier(.2,.7,.2,1)}
a,button{-webkit-tap-highlight-color:transparent}
a:focus-visible,button:focus-visible{outline:2px solid var(--kv-blue);outline-offset:2px;border-radius:4px}

.topbar{background:var(--kv-ink);color:#C9CDE4;font:500 13px/1 var(--kv-font)}
.topbar .kv-wrap,.topbar-social,.topbar-contact{display:flex;align-items:center}
.topbar .kv-wrap{justify-content:space-between;height:40px}
.topbar a{display:flex;align-items:center;gap:7px;color:inherit;text-decoration:none;transition:color .2s ease}
.topbar a:hover{color:#fff}
.topbar a:focus-visible{outline-color:#fff}
.topbar-social{gap:4px;margin-left:-8px;font-size:16px}
.topbar-social a{padding:8px}
.topbar-contact{gap:24px}
.topbar-contact svg{font-size:15px;opacity:.8}

.kv-header{z-index:40}
.kv-logo{display:block;height:52px;width:auto;max-width:170px;object-fit:contain}
.nav{display:flex;align-self:stretch;margin:0 auto 0 8px}
.nav-item{display:flex;align-items:center;position:relative}
.nav-item.is-mega{position:static}
.nav-trigger{position:relative;display:flex;align-items:center;height:100%;padding:0 12px;font:500 15px/1 var(--kv-font);color:var(--kv-ink);transition:color .2s ease}
.nav-trigger a,.nav-trigger button{display:flex;align-items:center;gap:5px;height:44px;color:inherit;font:inherit;text-decoration:none;background:none;border:0;padding:0;cursor:pointer;white-space:nowrap}
.nav-trigger a+button{padding-left:5px}
.nav-chevron{font-size:16px;opacity:.55;transition:transform .28s var(--ease),opacity .2s ease}
.nav-trigger::after{content:"";position:absolute;left:12px;right:12px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--kv-red);transform:scaleX(0);transform-origin:left;transition:transform .28s var(--ease)}
.nav-item:hover .nav-trigger,.nav-item.open .nav-trigger,.nav-item.current .nav-trigger{color:var(--kv-blue)}
.nav-item:hover .nav-trigger::after,.nav-item.open .nav-trigger::after,.nav-item.current .nav-trigger::after{transform:scaleX(1)}
.nav-item.open .nav-chevron{transform:rotate(180deg);opacity:1}

/* The panel touches the header, so the pointer never crosses a gap on the way in. */
.nav-panel{position:absolute;top:100%;left:0;z-index:2;transform-origin:top}
.is-mega>.nav-panel{right:0}
.list,.mega{background:#fff;border:1px solid var(--kv-line);border-top:0;border-radius:0 0 14px 14px;box-shadow:0 24px 48px -12px rgba(18,22,58,.2)}
.list,.list ul,.mega ul{list-style:none;margin:0;padding:0}
.nav-panel a{color:var(--kv-ink);text-decoration:none}

.list{width:290px;padding:10px}
.list a{display:block;padding:10px 12px;border-radius:8px;font:500 15px/1.4 var(--kv-font);transition:background .16s ease,color .16s ease}
.list a:hover,.list a:focus-visible{background:var(--kv-ground);color:var(--kv-blue)}
.list ul{margin:2px 0 6px 12px;padding-left:8px;border-left:2px solid var(--kv-line)}
.list ul a{padding:7px 10px;font-size:14px;font-weight:400;color:var(--kv-muted)}

.mega{overflow:auto;max-height:calc(100dvh - 130px)}
.mega-groups{display:grid;grid-template-columns:340px minmax(0,1fr);position:relative}
.mega-groups::before{content:"";grid-column:1;grid-row:1/-1;background:var(--kv-ground)}
.mega-groups>li{display:contents}
.mega-group{grid-column:1;position:relative;display:flex;align-items:center;justify-content:space-between;gap:16px;margin:0 0 0 14px;padding:15px 18px;border-radius:10px 0 0 10px;font:500 15px/1.35 var(--kv-font);transition:background .18s ease,color .18s ease}
.mega-groups>li:first-child .mega-group{margin-top:14px}
.mega-group svg{font-size:16px;transform:translateX(-6px) rotate(-90deg);opacity:0;transition:transform .22s var(--ease),opacity .18s ease}
.on .mega-group{background:#fff;color:var(--kv-blue)}
.on .mega-group svg{transform:rotate(-90deg);opacity:1}
.mega-detail{grid-column:2;padding:26px 32px 30px;visibility:hidden;opacity:0}
.on .mega-detail{visibility:visible;opacity:1;transition:opacity .2s ease}
.mega-title{display:inline-flex;align-items:center;gap:10px;font:600 21px/1.25 var(--kv-display);letter-spacing:-.01em}
.mega-title svg{font-size:19px;color:var(--kv-red);transition:transform .22s var(--ease)}
.mega-title:hover{color:var(--kv-blue)}
.mega-title:hover svg{transform:translateX(5px)}
.mega-links{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 20px;margin:16px -12px 0!important}
.mega-links a{display:block;padding:11px 12px;border-radius:8px;font:400 15px/1.45 var(--kv-font);transition:background .16s ease,color .16s ease}
.mega-links a:hover,.mega-links a:focus-visible{background:var(--kv-ground);color:var(--kv-blue)}
.on .mega-links li{animation:rise .32s var(--ease) both;animation-delay:calc(var(--i)*28ms)}
.mega-foot{display:flex;gap:32px;padding:16px 32px;border-top:1px solid var(--kv-line)}
.mega-foot a{display:flex;align-items:center;gap:8px;font:600 14px/1.4 var(--kv-font);color:var(--kv-blue)}
.mega-foot svg{font-size:16px;transition:transform .22s var(--ease)}
.mega-foot a:hover svg{transform:translateX(4px)}

.drop-enter-active{transition:opacity .1s ease-out,transform .3s var(--ease)}
.drop-leave-active{transition:opacity .13s ease,transform .13s ease;pointer-events:none}
.drop-enter-from{opacity:0;transform:translateY(-12px) scaleY(.97)}
.drop-leave-to{opacity:0;transform:translateY(-6px)}
.drop-enter-active .list>li,.drop-enter-active .mega-group{animation:rise .32s var(--ease) both;animation-delay:calc(var(--i)*28ms)}
@keyframes rise{from{opacity:0;transform:translateY(8px)}}

.nav-actions{display:flex;align-items:center;gap:20px;white-space:nowrap}
.nav-login{display:flex;align-items:center;gap:7px;font:500 15px/1 var(--kv-font);color:var(--kv-ink);text-decoration:none;transition:color .2s ease}
.nav-login svg{font-size:18px}
.nav-login:hover{color:var(--kv-blue)}
.nav-toggle{display:none;flex-direction:column;align-items:flex-end;justify-content:center;gap:6px;width:48px;height:48px;margin-right:-10px;padding:0 10px;background:none;border:0;cursor:pointer}
.nav-toggle i{display:block;width:26px;height:2px;border-radius:2px;background:var(--kv-ink);transition:width .25s var(--ease)}
.nav-toggle i:nth-child(2){width:18px}
.nav-toggle:hover i{width:26px}

.drawer{--ease:cubic-bezier(.2,.7,.2,1);position:fixed;inset:0;z-index:200;display:flex;justify-content:flex-end;background:rgba(18,22,58,.55)}
.drawer-panel{display:flex;flex-direction:column;width:min(420px,90vw);height:100dvh;background:#fff}
.drawer-head{display:flex;align-items:center;justify-content:space-between;padding:14px 14px 14px 24px;border-bottom:1px solid var(--kv-line)}
.drawer-head img{height:44px;width:auto}
.drawer-head button{display:flex;align-items:center;justify-content:center;width:48px;height:48px;font-size:26px;color:var(--kv-ink);background:none;border:0;cursor:pointer}
.drawer-body{flex:1;overflow-y:auto;overscroll-behavior:contain;padding:6px 24px 32px}
.drawer-actions{display:grid;gap:10px;margin:24px 0}
.drawer-contact{display:grid;gap:14px;font:400 15px/1.5 var(--kv-font);color:var(--kv-muted)}
.drawer-contact>*{display:flex;gap:12px;margin:0;color:inherit;font:inherit;text-decoration:none;overflow-wrap:anywhere}
.drawer-contact svg{font-size:18px;margin-top:2px;color:var(--kv-blue)}
.drawer-social{display:flex;gap:4px;margin:20px 0 0 -12px;font-size:20px}
.drawer-social a{padding:12px;color:var(--kv-ink)}
.drawer-enter-active{transition:background-color .3s ease}
.drawer-leave-active{transition:background-color .22s ease}
.drawer-enter-from,.drawer-leave-to{background-color:rgba(18,22,58,0)}
.drawer-enter-active .drawer-panel{transition:transform .36s var(--ease)}
.drawer-leave-active .drawer-panel{transition:transform .22s ease-in}
.drawer-enter-from .drawer-panel,.drawer-leave-to .drawer-panel{transform:translateX(100%)}
.drawer-enter-active :deep(.level-0>li){animation:slide .4s var(--ease) both}
.drawer-enter-active :deep(.level-0>li:nth-child(2)){animation-delay:.04s}
.drawer-enter-active :deep(.level-0>li:nth-child(3)){animation-delay:.08s}
.drawer-enter-active :deep(.level-0>li:nth-child(4)){animation-delay:.12s}
.drawer-enter-active :deep(.level-0>li:nth-child(n+5)){animation-delay:.16s}
@keyframes slide{from{opacity:0;transform:translateX(28px)}}

@media(max-width:1280px){.nav-login svg{display:none}.nav-trigger{padding:0 9px;font-size:14px}.nav-trigger::after{left:9px;right:9px}.nav-login{font-size:14px}.nav-actions{gap:14px}.nav-actions .kv-btn{padding:0 14px;font-size:14px}.kv-header-row{gap:14px}}
@media(max-width:1100px){.nav,.nav-actions,.topbar{display:none}.nav-toggle{display:flex}}
@media(prefers-reduced-motion:reduce){.site-header *,.drawer,.drawer *{animation:none!important;transition:none!important}}
</style>
