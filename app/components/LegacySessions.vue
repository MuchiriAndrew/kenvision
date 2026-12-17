<script setup lang="ts">
defineProps<{ items: any[] }>()
</script>
<template>
  <ul class="ls">
    <li v-for="item in items" :key="item.path">
      <time :datetime="item.startsAt"><b>{{ dayMonth(item.startsAt).day }}</b>{{ dayMonth(item.startsAt).month }}</time>
      <div><NuxtLink :to="item.path">{{ item.title }}</NuxtLink><p>{{ dateRange(item.startsAt, item.endsAt) }}<template v-if="item.venue"> · {{ item.venue }}</template></p></div>
      <p class="ls-fee"><strong>{{ item.fee || 'Ask for fee' }}</strong><span v-if="item.badge">{{ item.badge }}</span></p>
    </li>
  </ul>
</template>
<style>
.ls{list-style:none;margin:0;padding:0;border-top:1px solid var(--kv-line)}
.ls li{position:relative;display:grid;grid-template-columns:60px minmax(0,1fr) auto;gap:22px;align-items:center;padding:18px 0;border-bottom:1px solid var(--kv-line)}
.ls time{display:grid;justify-items:center;padding:8px 0;border-radius:6px;background:var(--kv-ground);font-size:13px;line-height:1.3;color:var(--kv-muted)}.ls time b{font:700 22px/1.1 var(--kv-display);color:var(--kv-ink)}
.ls a{font-weight:600;font-size:17px;line-height:1.4;color:var(--kv-ink);text-decoration:none}.ls a::after{content:"";position:absolute;inset:0}.ls li:hover a{color:var(--kv-blue)}
.ls p{font-size:14px;color:var(--kv-muted);margin-top:4px}.ls .ls-fee{display:grid;justify-items:end;gap:6px;margin:0;white-space:nowrap}.ls-fee strong{font-size:16px;color:var(--kv-ink)}.ls-fee span{font-size:12px;font-weight:600;padding:2px 8px;border-radius:4px;background:#fdecec;color:#b01c23}
@media(max-width:640px){.ls li{grid-template-columns:52px minmax(0,1fr);gap:8px 16px;align-items:start}.ls .ls-fee{grid-column:2;display:flex;align-items:center;gap:10px;white-space:normal}.ls a{font-size:16px}}
</style>
