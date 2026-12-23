<script setup lang="ts">
// Every icon used by the header and drawer. Stroke icons unless listed in `solid`.
const props=defineProps<{name:string}>()
const paths:Record<string,string>={
  chevron:'M6 9.5l6 5.5 6-5.5',
  arrow:'M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5',
  close:'M6.5 6.5l11 11M17.5 6.5l-11 11',
  phone:'M8.2 4.5H5.6c-.7 0-1.2.6-1.1 1.3.6 7.2 6.5 13.1 13.7 13.7.7.1 1.3-.4 1.3-1.1v-2.6c0-.5-.4-1-.9-1.1l-2.6-.6c-.4-.1-.8 0-1.1.3l-1.2 1.2a12 12 0 0 1-5.3-5.3l1.2-1.2c.3-.3.4-.7.3-1.1l-.6-2.6c-.1-.5-.6-.9-1.1-.9z',
  mail:'M4.5 6h15A1.5 1.5 0 0 1 21 7.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-9A1.5 1.5 0 0 1 4.5 6zM3.6 7.2l8.4 6 8.4-6',
  pin:'M12 21s7-6.1 7-11.2A7 7 0 0 0 5 9.8C5 14.9 12 21 12 21zM12 12.4a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2z',
  download:'M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14',
  user:'M12 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5zM4.8 20c.7-3.6 3.600-5.600 7.200-5.600s6.500 2 7.200 5.600',
  instagram:'M8 3.500h8A4.500 4.500 0 0 1 20.500 8v8a4.500 4.500 0 0 1-4.500 4.500H8A4.500 4.500 0 0 1 3.500 16V8A4.500 4.500 0 0 1 8 3.500zM12 15.700a3.700 3.700 0 1 0 0-7.400 3.700 3.700 0 0 0 0 7.400zM16.800 7.200h.01',
  facebook:'M13.700 21v-8h2.700l.4-3.100h-3.100v-2c0-.9.300-1.500 1.600-1.500h1.600V3.600c-.3 0-1.200-.1-2.400-.1-2.400 0-4 1.400-4 4.100v2.300H7.800V13h2.700v8z',
  twitter:'M17.700 3.500h3l-6.600 7.500 7.700 10.200h-6l-4.700-6.200-5.400 6.200H2.600l7-8L2.200 3.500h6.200l4.300 5.700zm-1.100 15.900h1.700L7.500 5.200H5.700z',
  youtube:'M21.600 7.200a2.500 2.500 0 0 0-1.800-1.800C18.300 5 12 5 12 5s-6.300 0-7.800.4A2.500 2.500 0 0 0 2.400 7.200 26 26 0 0 0 2 12c0 1.600.1 3.200.4 4.800a2.500 2.500 0 0 0 1.800 1.800C5.700 19 12 19 12 19s6.300 0 7.800-.4a2.500 2.500 0 0 0 1.800-1.800c.3-1.600.4-3.200.4-4.800s-.1-3.200-.4-4.800zM10 15V9l5.200 3z',
  tiktok:'M16.400 3h-3v12.300a2.500 2.500 0 1 1-2.500-2.500c.3 0 .5 0 .8.1V9.800a5.600 5.600 0 1 0 4.700 5.500V9a7 7 0 0 0 4.100 1.300v-3A4.100 4.100 0 0 1 16.400 3z',
}
const solid=['facebook','twitter','youtube','tiktok']
const key=computed(()=>props.name.toLowerCase()==='x'?'twitter':props.name.toLowerCase())
</script>
<template><svg v-if="paths[key]" class="menu-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" :fill="solid.includes(key)?'currentColor':'none'" :stroke="solid.includes(key)?'none':'currentColor'" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path :d="paths[key]" fill-rule="evenodd"/></svg></template>
<style scoped>.menu-icon{display:block;width:1em;height:1em;flex:none}</style>
