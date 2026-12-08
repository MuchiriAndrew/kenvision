<script setup lang="ts">
const route = useRoute();
const password = ref("");
const confirm = ref("");
const website = ref("");
const turnstileToken = ref("");
const reset = ref(0);
const busy = ref(false);
const error = ref("");
const strength = computed(
  () =>
    [
      password.value.length >= 10,
      /[a-z]/.test(password.value) && /[A-Z]/.test(password.value),
      /\d/.test(password.value),
      /[^a-zA-Z0-9]/.test(password.value),
    ].filter(Boolean).length,
);
const submit = async () => {
  error.value = "";
  if (password.value !== confirm.value) {
    error.value = "The passwords do not match.";
    return;
  }
  busy.value = true;
  try {
    await $fetch("/api/auth/reset", {
      method: "POST",
      body: {
        token: String(route.query.token || ""),
        password: password.value,
        website: website.value,
        turnstileToken: turnstileToken.value,
      },
    });
    clearNuxtData("portal-data");
    await navigateTo("/portal");
  } catch (e) {
    error.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
useSeoMeta({
  title: "Set your password — Kenvision Techniks",
  robots: "noindex, nofollow",
});
</script>
<template>
  <main class="public-form-page">
    <div class="auth-panel">
      <form class="portal-card portal-form" @submit.prevent="submit">
        <h1 class="public-form-heading" style="font-size: 32px; margin: 0">
          Set your password
        </h1>
        <template v-if="route.query.token"
          ><p>
            Choose a password to keep your student account secure. Use at least
            10 characters.
          </p>
          <label class="portal-field"
            >New password<input
              v-model="password"
              type="password"
              autocomplete="new-password"
              minlength="10"
              required
          /></label>
          <div
            class="portal-password-meter"
            role="meter"
            aria-label="Password strength"
            :aria-valuenow="strength"
            aria-valuemin="0"
            aria-valuemax="4"
          >
            <span :style="{ width: `${strength * 25}%` }" />
          </div>
          <small class="portal-muted">{{
            ["Enter a password", "Weak", "Fair", "Good", "Strong"][strength]
          }}</small
          ><label class="portal-field"
            >Confirm password<input
              v-model="confirm"
              type="password"
              autocomplete="new-password"
              minlength="10"
              required
          /></label>
          <div class="form-honeypot" aria-hidden="true">
            <label
              >Website<input v-model="website" tabindex="-1" autocomplete="off"
            /></label>
          </div>
          <FormsSpamGuard v-model="turnstileToken" :reset-key="reset" />
          <p
            v-if="error"
            class="portal-feedback portal-feedback--error"
            role="alert"
          >
            {{ error }}
          </p>
          <button class="portal-button" :disabled="busy">
            {{ busy ? "Setting password…" : "Set password and sign in" }}
          </button></template
        ><template v-else
          ><p>This password setup link is missing or invalid.</p>
          <NuxtLink to="/login" class="portal-button"
            >Request a new link</NuxtLink
          ></template
        >
      </form>
    </div>
  </main>
</template>
