<script setup lang="ts">
const route = useRoute();
await navigateTo(
  route.query.intake
    ? `/apply/${encodeURIComponent(String(route.query.intake))}`
    : "/schedule",
  { redirectCode: 302 },
);
</script>
<template><p>Opening the application…</p></template>
