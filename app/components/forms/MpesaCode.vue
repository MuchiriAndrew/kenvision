<script setup lang="ts">
const props = defineProps<{ reference: string; email: string }>();
const emit = defineEmits(["submitted"]);
const code = ref("");
const busy = ref(false);
const success = ref(false);
const error = ref("");
const website = ref("");
const token = ref("");
const reset = ref(0);
const submit = async () => {
  busy.value = true;
  error.value = "";
  try {
    await $fetch(
      `/api/applications/${encodeURIComponent(props.reference)}/mpesa`,
      {
        method: "POST",
        body: {
          email: props.email,
          mpesaCode: code.value,
          website: website.value,
          turnstileToken: token.value,
        },
      },
    );
    success.value = true;
    emit("submitted");
  } catch (e) {
    error.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
</script>
<template>
  <form class="portal-form" @submit.prevent="submit">
    <p v-if="success" class="portal-feedback" role="status">
      Your M-Pesa code has been submitted. Kenvision will verify it and confirm
      your place.
    </p>
    <template v-else
      ><label class="portal-field"
        >M-Pesa confirmation code<input
          v-model="code"
          maxlength="40"
          required
          autocomplete="off"
          placeholder="e.g. UAB123XYZ"
          style="text-transform: uppercase"
      /></label>
      <div class="form-honeypot" aria-hidden="true">
        <label
          >Website<input v-model="website" tabindex="-1" autocomplete="off"
        /></label>
      </div>
      <FormsSpamGuard v-model="token" :reset-key="reset" />
      <p
        v-if="error"
        class="portal-feedback portal-feedback--error"
        role="alert"
      >
        {{ error }}
      </p>
      <button class="portal-button" :disabled="busy">
        {{ busy ? "Submitting…" : "Submit M-Pesa code" }}
      </button></template
    >
  </form>
</template>
