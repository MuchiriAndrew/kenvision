<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const form = reactive({
  fullName: data.value?.student?.fullName || "",
  phone: data.value?.student?.phone || "",
  website: "",
  turnstileToken: "",
});
const password = reactive({
  currentPassword: "",
  password: "",
  confirm: "",
  website: "",
  turnstileToken: "",
});
const busy = ref("");
const feedback = ref("");
const failure = ref("");
const reset = ref(0);
const save = async (kind: "profile" | "password") => {
  busy.value = kind;
  feedback.value = "";
  failure.value = "";
  try {
    if (kind === "password" && password.password !== password.confirm)
      throw new Error("The new passwords do not match.");
    await $fetch(
      kind === "profile" ? "/api/portal/account" : "/api/auth/change-password",
      {
        method: kind === "profile" ? "PATCH" : "POST",
        body: kind === "profile" ? form : password,
      },
    );
    feedback.value =
      kind === "profile"
        ? "Your account details have been updated."
        : "Your password has been changed.";
    password.currentPassword = "";
    password.password = "";
    password.confirm = "";
    await refresh();
  } catch (e) {
    failure.value = formMessage(e);
  } finally {
    busy.value = "";
    reset.value++;
  }
};
const signOut = async () => {
  await $fetch("/api/auth/logout", { method: "POST" });
  clearNuxtData("portal-data");
  await navigateTo("/login");
};
useSeoMeta({ title: "My account — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>My account</h1>
      <p>Keep your details and password up to date.</p>
    </div>
    <button class="portal-button portal-button--outline" @click="signOut">
      Sign out
    </button>
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><p
      v-if="feedback"
      role="status"
      class="portal-feedback"
      style="margin-bottom: 20px"
    >
      {{ feedback }}
    </p>
    <p
      v-if="failure"
      role="alert"
      class="portal-feedback portal-feedback--error"
      style="margin-bottom: 20px"
    >
      {{ failure }}
    </p>
    <div class="portal-grid">
      <form class="portal-card portal-form" @submit.prevent="save('profile')">
        <h2>Personal details</h2>
        <label class="portal-field"
          >Full name<input
            v-model="form.fullName"
            autocomplete="name"
            required
            maxlength="160" /></label
        ><label class="portal-field"
          >Phone<input
            v-model="form.phone"
            type="tel"
            autocomplete="tel"
            maxlength="40" /></label
        ><label class="portal-field"
          >Email<input :value="data?.student?.email" type="email" readonly
        /></label>
        <p class="portal-muted" style="font-size: 13px">
          Contact the training team to change your booking email.
        </p>
        <div class="form-honeypot" aria-hidden="true">
          <label
            >Website<input
              v-model="form.website"
              tabindex="-1"
              autocomplete="off"
          /></label>
        </div>
        <FormsSpamGuard
          v-model="form.turnstileToken"
          :reset-key="reset"
        /><button class="portal-button" :disabled="!!busy">
          {{ busy === "profile" ? "Saving…" : "Save details" }}
        </button>
      </form>
      <form class="portal-card portal-form" @submit.prevent="save('password')">
        <h2>Change password</h2>
        <label class="portal-field"
          >Current password<input
            v-model="password.currentPassword"
            type="password"
            autocomplete="current-password"
            required /></label
        ><label class="portal-field"
          >New password<input
            v-model="password.password"
            type="password"
            autocomplete="new-password"
            minlength="10"
            required /></label
        ><label class="portal-field"
          >Confirm new password<input
            v-model="password.confirm"
            type="password"
            autocomplete="new-password"
            minlength="10"
            required
        /></label>
        <p class="portal-muted" style="font-size: 13px">
          Use at least 10 characters and a unique password.
        </p>
        <div class="form-honeypot" aria-hidden="true">
          <label
            >Website<input
              v-model="password.website"
              tabindex="-1"
              autocomplete="off"
          /></label>
        </div>
        <FormsSpamGuard
          v-model="password.turnstileToken"
          :reset-key="reset"
        /><button class="portal-button" :disabled="!!busy">
          {{ busy === "password" ? "Updating…" : "Change password" }}
        </button>
      </form>
    </div></PortalPageState
  >
</template>
