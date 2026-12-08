<script setup lang="ts">
defineProps<{ title: string; body?: string; href?: string; label?: string }>();
</script>
<template>
  <div class="portal-empty">
    <span aria-hidden="true">◇</span>
    <h2>{{ title }}</h2>
    <p v-if="body">{{ body }}</p>
    <NuxtLink v-if="href" :to="href" class="portal-button">{{
      label || "View training schedule"
    }}</NuxtLink
    ><slot />
  </div>
</template>
