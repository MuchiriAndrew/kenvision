<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    type?: "general" | "corporate-training" | "site-survey";
    title?: string;
    showHeading?: boolean;
  }>(),
  { type: "general", showHeading: true },
);
const form = reactive({
  name: "",
  email: "",
  phone: "",
  organization: "",
  traineeCount: 1,
  siteLocation: "",
  servicesWanted: [] as string[],
  topic: "A course or booking",
  message: "",
  website: "",
  turnstileToken: "",
});
// "Book this session" links arrive with the course already named.
const about = useRoute().query.about;
if (typeof about === "string" && about.trim())
  form.message = `I would like to book: ${about.trim().slice(0, 300)}\n\n`;
const busy = ref(false);
const success = ref(false);
const error = ref("");
const reset = ref(0);
const submit = async () => {
  busy.value = true;
  error.value = "";
  try {
    await $fetch("/api/enquiries", {
      method: "POST",
      body: { ...form, type: props.type },
    });
    success.value = true;
    form.message = "";
  } catch (e) {
    error.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
</script>
<template>
  <form class="portal-card portal-form" @submit.prevent="submit">
    <h2 v-if="showHeading">
      {{
        title ||
        (type === "corporate-training"
          ? "Request corporate training"
          : type === "site-survey"
            ? "Tell us about your site"
            : "Send a message")
      }}
    </h2>
    <p v-if="success" class="portal-feedback" role="status">
      Thank you. Your request has been sent to the Kenvision team.
    </p>
    <template v-else
      ><div class="portal-form-grid">
        <label class="portal-field"
          >{{ type === "general" ? "Name" : "Your name"
          }}<input
            v-model="form.name"
            autocomplete="name"
            required
            maxlength="160" /></label
        ><label class="portal-field"
          >Phone<input
            v-model="form.phone"
            type="tel"
            autocomplete="tel"
            maxlength="40"
        /></label>
      </div>
      <label class="portal-field"
        >Email<input
          v-model="form.email"
          type="email"
          autocomplete="email"
          required
          maxlength="254" /></label
      ><label v-if="type !== 'general'" class="portal-field"
        >Organisation<input
          v-model="form.organization"
          autocomplete="organization"
          maxlength="200" /></label
      ><label v-if="type === 'corporate-training'" class="portal-field"
        >Number of trainees<input
          v-model.number="form.traineeCount"
          type="number"
          min="1"
          max="100"
          required /></label
      ><label v-if="type === 'site-survey'" class="portal-field"
        >Site location<input
          v-model="form.siteLocation"
          required
          maxlength="200" /></label
      ><label class="portal-field"
        >{{
          type === "general"
            ? "What is it about?"
            : "Training or service needed"
        }}<select v-model="form.topic">
          <option>A course or booking</option>
          <option>Corporate training</option>
          <option>CCTV and access control</option>
          <option>Fire and perimeter protection</option>
          <option>My student account or certificate</option>
          <option>Something else</option>
        </select></label
      ><label class="portal-field"
        >{{ type === "general" ? "Message" : "Details"
        }}<textarea v-model="form.message" required rows="5" maxlength="8000" />
      </label>
      <div class="form-honeypot" aria-hidden="true">
        <label
          >Website<input
            v-model="form.website"
            tabindex="-1"
            autocomplete="off"
        /></label>
      </div>
      <FormsSpamGuard v-model="form.turnstileToken" :reset-key="reset" />
      <p
        v-if="error"
        class="portal-feedback portal-feedback--error"
        role="alert"
      >
        {{ error }}
      </p>
      <button class="portal-button" type="submit" :disabled="busy">
        {{
          busy
            ? "Sending…"
            : type === "general"
              ? "Send message"
              : "Send request"
        }}
      </button></template
    >
  </form>
</template>
