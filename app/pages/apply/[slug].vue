<script setup lang="ts">
const route = useRoute();
const {
  data: intakes,
  pending,
  error,
} = await useFetch<any>("/api/cms/intakes", {
  query: {
    [/^\d+$/.test(String(route.params.slug)) ? "id" : "slug"]: String(route.params.slug),
    limit: 1,
  },
});
const intake = computed(() => intakes.value?.docs?.[0]);
const { data: settings } = await useFetch<any>("/api/cms/site-settings");
const form = reactive({
  applicantName: "",
  email: "",
  phone: "",
  country: "Kenya",
  organization: "",
  traineeCount: 1,
  referralSource: "",
  agreedToPolicies: false,
  website: "",
  turnstileToken: "",
});
const org = ref(false);
const step = ref(1);
const busy = ref(false);
const failure = ref("");
const reset = ref(0);
const blocked = computed(
  () =>
    !intake.value ||
    !["open", "filling"].includes(intake.value.status) ||
    new Date(intake.value.startsAt).getTime() <= Date.now() ||
    (intake.value.seatLimit && intake.value.seatsTaken >= intake.value.seatLimit) ||
    (intake.value.registrationDeadline &&
      new Date(intake.value.registrationDeadline).getTime() < Date.now()),
);
const submit = async () => {
  busy.value = true;
  failure.value = "";
  try {
    const result: any = await $fetch("/api/applications", {
      method: "POST",
      body: {
        ...form,
        organization: org.value ? form.organization : "",
        traineeCount: org.value ? form.traineeCount : 1,
        intake: String(intake.value.id),
      },
    });
    sessionStorage.setItem("kv-application-email", form.email);
    await navigateTo({
      path: "/apply/confirmation",
      query: { ref: result.reference || result.application?.reference },
    });
  } catch (e) {
    failure.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
useSeoMeta({
  title: "Apply for training — Kenvision Techniks",
  robots: "noindex, nofollow",
});
</script>
<template>
  <main class="public-form-page">
    <div class="public-form-container">
      <PortalPageState :pending="pending" :error="error"
        ><ol class="public-steps" aria-label="Booking progress">
          <li :class="{ current: step === 1 }"><span>1</span>Details</li>
          <li :class="{ current: step === 2 }"><span>2</span>How to pay</li>
          <li><span>3</span>Confirmation</li>
        </ol>
        <section v-if="blocked" class="portal-card">
          <PortalEmptyState
            title="This intake is not accepting applications"
            body="Choose another upcoming class or contact the training team."
            href="/schedule"
          />
        </section>
        <div v-else class="public-split">
          <form
            class="portal-card portal-form"
            @submit.prevent="step === 1 ? (step = 2) : submit()"
          >
            <template v-if="step === 1"
              ><h1
                class="public-form-heading"
                style="font-size: 32px; margin: 0"
              >
                Your details
              </h1>
              <div
                class="portal-actions"
                role="group"
                aria-label="Who is this booking for"
              >
                <button
                  type="button"
                  class="portal-button"
                  :class="{ 'portal-button--outline': org }"
                  :aria-pressed="!org"
                  @click="org = false"
                >
                  Booking for myself</button
                ><button
                  type="button"
                  class="portal-button"
                  :class="{ 'portal-button--outline': !org }"
                  :aria-pressed="org"
                  @click="org = true"
                >
                  Booking for my organisation
                </button>
              </div>
              <div class="portal-form-grid">
                <label class="portal-field"
                  >Full name<input
                    v-model="form.applicantName"
                    required
                    autocomplete="name"
                    maxlength="160" /></label
                ><label class="portal-field"
                  >Email<input
                    v-model="form.email"
                    required
                    type="email"
                    autocomplete="email"
                    maxlength="254" /></label
                ><label class="portal-field"
                  >Phone (with country code)<input
                    v-model="form.phone"
                    required
                    type="tel"
                    autocomplete="tel"
                    maxlength="40"
                    placeholder="+254 7…" /></label
                ><label class="portal-field"
                  >Country<select v-model="form.country">
                    <option>Kenya</option>
                    <option>Uganda</option>
                    <option>South Sudan</option>
                    <option>Malawi</option>
                    <option>Namibia</option>
                    <option>Other</option>
                  </select></label
                >
              </div>
              <div v-if="org" class="portal-form-grid">
                <label class="portal-field"
                  >Organisation<input
                    v-model="form.organization"
                    required
                    autocomplete="organization"
                    maxlength="200" /></label
                ><label class="portal-field"
                  >Number of trainees<input
                    v-model.number="form.traineeCount"
                    type="number"
                    min="1"
                    :max="intake.seatLimit || 100"
                    required
                /></label>
              </div>
              <label class="portal-field"
                >How did you hear about us? (optional)<select
                  v-model="form.referralSource"
                >
                  <option value="">Choose one</option>
                  <option>Google</option>
                  <option>Facebook / Instagram</option>
                  <option>Referred by a past trainee</option>
                  <option>My employer</option>
                </select></label
              ><label class="portal-check"
                ><input
                  v-model="form.agreedToPolicies"
                  type="checkbox"
                  required
                /><span
                  >I agree to the
                  <a href="/policies" target="_blank" rel="noopener noreferrer"
                    >booking and cancellation policies</a
                  >.</span
                ></label
              ><button class="portal-button">
                Continue to payment instructions
              </button></template
            ><template v-else
              ><h1
                class="public-form-heading"
                style="font-size: 32px; margin: 0"
              >
                How to pay
              </h1>
              <p>
                Save your application, then follow the payment options for your booking. Your place is confirmed after payment is verified.
              </p>
              <div v-if="!settings?.onlineCollectionsEnabled" class="portal-notice">
                <strong
                  >M-Pesa
                  {{
                    settings?.paymentInstructions?.mpesaType || "payment"
                  }}</strong
                >
                <p
                  v-if="settings?.paymentInstructions?.mpesaNumber"
                  style="font-size: 26px; font-weight: 700; margin: 10px 0"
                >
                  {{ settings.paymentInstructions.mpesaNumber }}
                </p>
                <p v-else>
                  The training team will provide the M-Pesa payment number
                  before payment.
                </p>
                <p>{{ settings?.paymentInstructions?.mpesaAccountName }}</p>
                <p>
                  {{
                    settings?.paymentInstructions?.accountReferenceHint ||
                    "Use the application reference shown after you submit your details."
                  }}
                </p>
              </div>
              <p>
                Your application is saved when you continue. You can pay from the confirmation page using its payment instructions.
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
              />
              <p
                v-if="failure"
                role="alert"
                class="portal-feedback portal-feedback--error"
              >
                {{ failure }}
              </p>
              <div class="portal-actions">
                <button
                  type="button"
                  class="portal-button portal-button--outline"
                  :disabled="busy"
                  @click="step = 1"
                >
                  Back</button
                ><button class="portal-button" :disabled="busy">
                  {{
                    busy
                      ? "Saving application…"
                      : "Save application and continue"
                  }}
                </button>
              </div></template
            >
          </form>
          <aside class="portal-card">
            <p class="portal-eyebrow">Your booking</p>
            <h2 style="margin-top: 12px">{{ intake.name }}</h2>
            <dl class="portal-dl" style="grid-template-columns: 1fr">
              <div>
                <dt>Intake</dt>
                <dd>{{ intake.code }}</dd>
              </div>
              <div>
                <dt>Dates</dt>
                <dd>
                  {{ portalDate(intake.startsAt) }} –
                  {{ portalDate(intake.endsAt) }}
                </dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>{{ intake.venue }}</dd>
              </div>
              <div>
                <dt>Trainees</dt>
                <dd>{{ org ? form.traineeCount : 1 }}</dd>
              </div>
            </dl>
            <div style="border-top: 1px solid #e3e5ef; padding-top: 16px">
              <p class="portal-eyebrow">Course fee per trainee</p>
              <strong style="font-size: 30px">{{
                portalMoney(intake.fee, intake.currency)
              }}</strong>
            </div>
          </aside>
        </div></PortalPageState
      >
    </div>
  </main>
</template>
