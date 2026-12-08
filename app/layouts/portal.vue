<script setup lang="ts">
const route = useRoute();
const menu = ref(false);
const { data } = await usePortal();
const links = computed(() => [
  ["/portal", "Overview", "⌂"],
  ["/portal/classes", "My classes", "▦"],
  ...(data.value?.student?.access?.canBookClasses === false
    ? []
    : [["/portal/book", "Book a class", "+"]]),
  ["/portal/payments", "Payments", "↔"],
  ["/portal/certificates", "Certificates", "◇"],
  ["/portal/resources", "Resources", "▤"],
  ["/portal/account", "My account", "○"],
]);
const signOut = async () => {
  await $fetch("/api/auth/logout", { method: "POST" });
  clearNuxtData("portal-data");
  await navigateTo("/login");
};
watch(
  () => route.path,
  () => {
    menu.value = false;
  },
);
useSeoMeta({ robots: "noindex, nofollow" });
</script>
<template>
  <div class="portal-shell">
    <aside class="portal-sidebar" :class="{ 'is-open': menu }">
      <NuxtLink class="portal-brand" to="/"
        >Kenvision<small>TECHNIKS</small></NuxtLink
      >
      <div class="portal-sidebar-label">STUDENT PORTAL</div>
      <nav aria-label="Student navigation">
        <NuxtLink
          v-for="link in links"
          :key="link[0]"
          :to="link[0]"
          :class="{ active: route.path === link[0] }"
          ><span aria-hidden="true">{{ link[2] }}</span
          >{{ link[1] }}</NuxtLink
        >
      </nav>
      <div class="portal-sidebar-bottom">
        <a href="/contact">Need help? Contact training →</a
        ><button @click="signOut">Sign out</button>
      </div>
    </aside>
    <div class="portal-body">
      <header class="portal-topbar">
        <button
          class="portal-menu"
          :aria-expanded="menu"
          aria-label="Toggle student navigation"
          @click="menu = !menu"
        >
          ☰</button
        ><NuxtLink to="/" class="portal-home-link">Back to website ↗</NuxtLink>
        <div class="portal-user">
          <span class="portal-avatar">{{
            data?.student?.fullName
              ?.split(" ")
              .map((x: string) => x[0])
              .slice(0, 2)
              .join("") || "KV"
          }}</span
          ><span
            ><strong>{{ data?.student?.fullName || "Student account" }}</strong
            ><small>Student</small></span
          >
        </div>
      </header>
      <main class="portal-main"><slot /></main>
    </div>
  </div>
</template>
