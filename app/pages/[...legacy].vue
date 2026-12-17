<script setup lang="ts">
const doc=useState<any>('legacy-document')
if(!doc.value)throw createError({statusCode:404,statusMessage:'Page not found'})
</script>
<template><div /></template>
