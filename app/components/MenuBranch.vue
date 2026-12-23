<script setup lang="ts">
// Accordion used by the mobile drawer. One section is open per level.
const props=withDefaults(defineProps<{items:any[];level?:number}>(),{level:0})
defineEmits(['navigate'])
const open=ref(-1),uid=useId()
const toggle=(index:number)=>{open.value=open.value===index?-1:index}
const linked=(item:any)=>item.href&&item.href!=='#'
</script>
<template>
<ul class="branch" :class="'level-'+props.level">
  <li v-for="(item,index) in items" :key="item.label+index" :class="{open:open===index}">
    <div class="row">
      <a v-if="linked(item)" :href="item.href" @click="$emit('navigate')">{{item.label}}</a>
      <button v-if="item.children?.length" type="button" :class="{wide:!linked(item)}" :aria-label="linked(item)?item.label+' submenu':undefined" :aria-expanded="open===index" :aria-controls="uid+'-'+index" @click="toggle(index)"><span v-if="!linked(item)">{{item.label}}</span><MenuIcon name="chevron" class="chevron"/></button>
    </div>
    <div v-if="item.children?.length" :id="uid+'-'+index" class="fold"><div><MenuBranch :items="item.children" :level="props.level+1" @navigate="$emit('navigate')"/></div></div>
  </li>
</ul>
</template>
<style scoped>
.branch{list-style:none;margin:0;padding:0}
.level-0>li{border-bottom:1px solid var(--kv-line)}
.row{display:flex;align-items:stretch}
.row a,.row .wide{flex:1;min-width:0;display:flex;align-items:center;padding:14px 0;font:600 17px/1.35 var(--kv-font);color:var(--kv-ink);text-decoration:none;text-align:left}
.row button{flex:none;width:48px;display:flex;align-items:center;justify-content:flex-end;background:none;border:0;padding:0;color:var(--kv-muted);cursor:pointer;-webkit-tap-highlight-color:transparent}
.row .wide{width:auto;justify-content:space-between}
.chevron{font-size:20px;color:var(--kv-muted);transition:transform .3s cubic-bezier(.2,.7,.2,1)}
.open>.row .chevron{transform:rotate(180deg);color:var(--kv-blue)}
.open>.row a,.open>.row .wide span{color:var(--kv-blue)}
.fold{display:grid;grid-template-rows:0fr;opacity:0;visibility:hidden;transition:grid-template-rows .32s cubic-bezier(.2,.7,.2,1),opacity .2s ease,visibility 0s .32s}
.fold>div{min-height:0;overflow:hidden}
.open>.fold{grid-template-rows:1fr;opacity:1;visibility:visible;transition:grid-template-rows .32s cubic-bezier(.2,.7,.2,1),opacity .3s ease .05s,visibility 0s}
.level-1{padding-bottom:12px}
.level-1>li>.row a{padding:11px 0;font-size:15px;font-weight:500}
.level-2{margin:0 0 8px;padding-left:14px;border-left:2px solid var(--kv-line)}
.level-2>li>.row a{padding:9px 0;font-size:14px;font-weight:400;line-height:1.45;color:var(--kv-muted)}
a:focus-visible,button:focus-visible{outline:2px solid var(--kv-blue);outline-offset:-2px;border-radius:4px}
@media(prefers-reduced-motion:reduce){.fold,.open>.fold,.chevron{transition:none}}
</style>
