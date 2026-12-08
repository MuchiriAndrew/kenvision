<script setup lang="ts">
const token = defineModel<string>({ default: "" });
const props = defineProps<{ resetKey?: number }>();
const config = useRuntimeConfig();
const isDev = import.meta.dev;
const holder = ref<HTMLElement>();
let widget: any;
let timer: any;
const siteKey = computed(() => String(config.public.turnstileSiteKey || ""));
const render = () => {
  const api = (window as any).turnstile;
  if (api && holder.value && widget == null)
    widget = api.render(holder.value, {
      sitekey: siteKey.value,
      callback: (value: string) => {
        token.value = value;
      },
      "expired-callback": () => {
        token.value = "";
      },
      "error-callback": () => {
        token.value = "";
      },
    });
};
onMounted(() => {
  if (!siteKey.value) return;
  if (
    !(window as any).turnstile &&
    !document.querySelector("script[data-kv-turnstile]")
  ) {
    const script = document.createElement("script");
    script.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    script.defer = true;
    script.setAttribute("data-kv-turnstile", "");
    document.head.append(script);
  }
  timer = setInterval(render, 150);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  if (widget != null) (window as any).turnstile?.remove(widget);
});
watch(
  () => props.resetKey,
  () => {
    token.value = "";
    if (widget != null) (window as any).turnstile?.reset(widget);
  },
);
</script>
<template><div v-if="siteKey" ref="holder" class="turnstile-guard" /><p v-else-if="!isDev" role="status" class="portal-notice">Online submissions are temporarily unavailable. Please contact the training team.</p></template>
