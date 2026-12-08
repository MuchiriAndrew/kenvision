<script setup lang="ts">
defineProps<{ status?: string }>();
</script>
<template>
  <span
    class="portal-status"
    :class="`portal-status--${status || 'pending'}`"
    >{{ (status || "pending").replaceAll("-", " ") }}</span
  >
</template>
