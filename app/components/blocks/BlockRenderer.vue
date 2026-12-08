<script setup lang="ts">
defineProps<{blocks:any[]}>()
</script>
<template><BlocksContentBlock v-for="(block,index) in blocks.filter(b=>!b.hidden)" :key="block.id||index" :block="block" /></template>
