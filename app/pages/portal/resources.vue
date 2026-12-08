<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const groups = computed(() => {
  const g: Record<string, any[]> = {};
  for (const item of data.value?.resources || []) {
    const title = item.course?.title || "Additional resources";
    (g[title] ||= []).push(item);
  }
  return g;
});
useSeoMeta({ title: "Course resources — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>Resources</h1>
      <p>Files and learning materials shared by your trainers.</p>
    </div>
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><section v-for="(items, title) in groups" :key="title" class="portal-card">
      <h2>{{ title }}</h2>
      <div v-for="item in items" :key="item.id" class="portal-list-item">
        <span class="portal-file-icon">{{
          item.resourceType === "video"
            ? "VIDEO"
            : item.resourceType === "link"
              ? "LINK"
              : "FILE"
        }}</span>
        <div>
          <strong>{{ item.title }}</strong>
          <p>{{ item.description }}</p>
        </div>
        <a
          v-if="item.file?.url"
          class="portal-button portal-button--outline"
          :href="item.file.url"
          >Download</a
        ><a
          v-else-if="item.externalUrl"
          class="portal-button portal-button--outline"
          :href="item.externalUrl"
          target="_blank"
          rel="noopener noreferrer"
          >Open resource ↗</a
        ><span v-else class="portal-muted">Available soon</span>
      </div>
    </section>
    <section v-if="!Object.keys(groups).length" class="portal-card">
      <PortalEmptyState
        title="Your resources are on the way"
        body="Course notes, joining instructions and files will appear here when your trainer shares them."
      /></section
  ></PortalPageState>
</template>
