<script setup lang="ts">
const props = defineProps<{ pending?: boolean; error?: any }>();
defineEmits(["retry"]);
watch(
  () => props.error,
  (value) => {
    if (value?.statusCode === 401 || value?.status === 401) {
      clearNuxtData("portal-data");
      navigateTo("/login");
    }
  },
  { immediate: true },
);
</script>
<template>
  <div v-if="pending" class="portal-loading" role="status" aria-live="polite">
    <div />
    <div />
    <div />
    <span>Loading your portal…</span>
  </div>
  <div v-else-if="error" class="portal-card portal-error" role="alert">
    <h2>We couldn’t load your information</h2>
    <p>
      {{
        error?.statusCode === 401
          ? "Your session has expired. Sign in again to continue."
          : "Please try again in a moment."
      }}
    </p>
    <NuxtLink v-if="error?.statusCode === 401" to="/login" class="portal-button"
      >Sign in</NuxtLink
    ><button v-else class="portal-button" @click="$emit('retry')">
      Try again
    </button>
  </div>
  <slot v-else />
</template>
