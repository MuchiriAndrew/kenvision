<script setup lang="ts">
const props = defineProps<{ item: any; level?: 2 | 3 }>()
const label = computed(() => ({ article: 'Article', course: 'Course', event: 'Training session', download: 'Download' } as Record<string, string>)[props.item.template] || 'Page')
const date = computed(() => props.item.startsAt ? dateRange(props.item.startsAt, props.item.endsAt) : props.item.template === 'article' ? longDate(props.item.publishedAt) : '')
// Cards without a photo name their field, so a grid of articles still reads at a glance.
const FIELDS: Array<[RegExp, string]> = [[/cctv|camera|surveillance/i, 'CCTV'], [/record|document|filing|file class|information|data/i, 'Records'], [/fence|fencing/i, 'Electric fencing'], [/access control|biometric/i, 'Access control'], [/alarm|intru|burglar/i, 'Alarms'], [/fire/i, 'Fire safety'], [/car|auto|ecu|engine|vehicle/i, 'Automotive'], [/generator|power|electric/i, 'Power'], [/security/i, 'Security'], [/fibre|network/i, 'Networks'], [/manage|supervis|leader|customer|reception|office|anger|conflict/i, 'Workplace']]
const subject = computed(() => FIELDS.find(([test]) => test.test(props.item.title))?.[1] || label.value)
</script>
<template>
  <article class="lc">
    <div class="lc-media" :class="{ 'is-empty': !item.image }"><img v-if="item.image" :src="cmsImage(item.image)" alt="" width="800" height="500" loading="lazy"><span v-else aria-hidden="true">{{ subject }}</span></div>
    <div class="lc-copy">
      <p class="lc-meta"><span>{{ label }}</span><template v-if="date"> · {{ date }}</template></p>
      <component :is="`h${level || 3}`"><NuxtLink :to="item.path">{{ item.title }}</NuxtLink></component>
      <p v-if="item.excerpt" class="lc-text">{{ item.excerpt }}</p>
      <p v-if="item.fee" class="lc-fee">{{ item.fee }}</p>
    </div>
  </article>
</template>
<style>
.lc{position:relative;display:flex;flex-direction:column;min-width:0;border:1px solid var(--kv-line);border-radius:var(--kv-radius);background:#fff;overflow:hidden;transition:border-color .2s ease,box-shadow .2s ease}
.lc:hover{border-color:#b9bfdc;box-shadow:0 10px 28px rgba(18,22,58,.08)}
.lc-media{position:relative;flex:none;aspect-ratio:16/10;overflow:hidden;background:var(--kv-ground)}.lc-media img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover}
.lc-media.is-empty{display:flex;align-items:flex-end;padding:20px 22px;background:var(--kv-ink);color:#8f99d6;font:700 34px/1 var(--kv-display);letter-spacing:-.03em}
.lc-copy{display:flex;flex-direction:column;gap:10px;padding:20px 22px 24px;flex:1}
.lc-meta{font-size:13px;color:var(--kv-muted)}.lc-meta span{font-weight:600;color:var(--kv-blue)}
.lc h2,.lc h3{font-size:19px;line-height:1.35;letter-spacing:-.01em;color:var(--kv-ink)}.lc a{text-decoration:none}.lc a::after{content:"";position:absolute;inset:0}.lc:hover a{color:var(--kv-blue)}
.lc-text{font-size:14.5px;line-height:1.6;color:var(--kv-muted);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.lc-fee{margin-top:auto;font-weight:600;color:var(--kv-ink)}
</style>
