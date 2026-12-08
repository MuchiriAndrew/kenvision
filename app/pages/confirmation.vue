<script setup lang="ts">
const route = useRoute();
await navigateTo(
  { path: "/apply/confirmation", query: route.query },
  { redirectCode: 302 },
);
</script>
<template><p>Opening your application…</p></template>
