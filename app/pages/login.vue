<script setup lang="ts">
const route = useRoute();
const view = ref<"signin" | "forgot" | "sent">("signin");
const email = ref("");
const password = ref("");
const website = ref("");
const turnstileToken = ref("");
const reset = ref(0);
const busy = ref(false);
const error = ref("");
const submit = async () => {
  busy.value = true;
  error.value = "";
  try {
    if (view.value === "forgot") {
      await $fetch("/api/auth/forgot", {
        method: "POST",
        body: {
          email: email.value,
          website: website.value,
          turnstileToken: turnstileToken.value,
        },
      });
      view.value = "sent";
    } else {
      await $fetch("/api/auth/login", {
        method: "POST",
        body: {
          email: email.value,
          password: password.value,
          website: website.value,
          turnstileToken: turnstileToken.value,
        },
      });
      clearNuxtData("portal-data");
      const next =
        typeof route.query.next === "string" &&
        route.query.next.startsWith("/portal") &&
        !route.query.next.startsWith("//")
          ? route.query.next
          : "/portal";
      await navigateTo(next);
    }
  } catch (e) {
    error.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
useSeoMeta({
  title: "Student sign in — Kenvision Techniks",
  robots: "noindex, nofollow",
});
</script>
<template>
  <main class="public-form-page">
    <div class="auth-panel">
      <form class="portal-card portal-form" @submit.prevent="submit">
        <h1 class="public-form-heading" style="font-size: 32px; margin: 0">
          {{
            view === "signin"
              ? "Sign in"
              : view === "forgot"
                ? "Reset your password"
                : "Check your email"
          }}
        </h1>
        <template v-if="view !== 'sent'"
          ><p class="portal-muted">
            {{
              view === "signin"
                ? "Your classes, materials, payments and certificates in one place."
                : "Enter the email you booked with. If an account exists, we’ll send a password reset link."
            }}
          </p>
          <label class="portal-field"
            >Email<input
              v-model="email"
              type="email"
              autocomplete="email"
              required
              maxlength="254" /></label
          ><label v-if="view === 'signin'" class="portal-field"
            >Password<input
              v-model="password"
              type="password"
              autocomplete="current-password"
              required /></label
          ><button
            v-if="view === 'signin'"
            type="button"
            class="portal-link"
            style="text-align: right"
            @click="
              view = 'forgot';
              error = '';
            "
          >
            Forgot password?
          </button>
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
            {{
              busy
                ? "Please wait…"
                : view === "signin"
                  ? "Sign in"
                  : "Send reset link"
            }}</button
          ><button
            v-if="view === 'forgot'"
            type="button"
            class="portal-button portal-button--outline"
            @click="
              view = 'signin';
              error = '';
            "
          >
            Back to sign in
          </button>
          <p
            v-if="view === 'signin'"
            style="
              font-size: 14px;
              border-top: 1px solid #e3e5ef;
              padding-top: 18px;
            "
          >
            No account yet? Accounts are created after Kenvision confirms your
            course payment. <a href="/schedule">See the schedule</a>.
          </p></template
        ><template v-else
          ><p>
            If that email has an account, a reset link is on its way. Check your
            inbox and spam folder.
          </p>
          <button
            type="button"
            class="portal-button portal-button--outline"
            @click="view = 'signin'"
          >
            Back to sign in
          </button></template
        >
      </form>
    </div>
  </main>
</template>
