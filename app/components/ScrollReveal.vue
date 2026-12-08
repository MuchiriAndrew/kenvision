<script setup lang="ts">
const props = withDefaults(defineProps<{
  as?: string
  delay?: number
  direction?: 'up' | 'left' | 'right' | 'none'
}>(), {
  as: 'div',
  delay: 0,
  direction: 'up',
})

const target = ref<HTMLElement | null>(null)
const visible = ref(false)
let observer: IntersectionObserver | undefined

onMounted(() => {
  if (!target.value) return

  observer = new IntersectionObserver(([entry]) => {
    if (entry?.isIntersecting) {
      visible.value = true
      observer?.disconnect()
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -40px' })

  observer.observe(target.value)
})

onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <component
    :is="props.as"
    ref="target"
    class="reveal"
    :class="[`reveal--${props.direction}`, { 'is-visible': visible }]"
    :style="{ '--reveal-delay': `${props.delay}ms` }"
  >
    <slot />
  </component>
</template>
