<script setup lang="ts">
const route = useRoute();
const reference = ref(String(route.query.ref || ""));
const email = ref("");
const website = ref("");
const token = ref("");
const reset = ref(0);
const busy = ref(false);
const failure = ref("");
const application = ref<any>(null);
const ticket = ref("");
const lookup = async () => {
  busy.value = true;
  failure.value = "";
  try {
    const result: any = await $fetch("/api/applications/lookup", {
      method: "POST",
      body: {
        reference: reference.value,
        email: email.value,
        website: website.value,
        turnstileToken: token.value,
      },
    });
    ticket.value = result.paymentTicket || "";
    application.value = result.application || result;
  } catch (e) {
    failure.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
onMounted(() => {
  email.value = sessionStorage.getItem("kv-application-email") || "";
});
useSeoMeta({
  title: "Application confirmation — Kenvision Techniks",
  robots: "noindex, nofollow",
});
</script>
<template>
  <main class="public-form-page">
    <div class="public-form-container">
      <ol class="public-steps">
        <li class="current"><span>1</span>Details</li>
        <li class="current"><span>2</span>How to pay</li>
        <li class="current"><span>3</span>Confirmation</li>
      </ol>
      <div class="public-split">
        <section class="portal-card">
          <template v-if="!application"
            ><h1 class="public-form-heading" style="font-size: 34px">
              {{
                route.query.ref
                  ? "Application received"
                  : "Find your application"
              }}
            </h1>
            <p style="margin-bottom: 24px">
              Enter your application reference and booking email to view your
              booking and pay.
            </p>
            <form class="portal-form" @submit.prevent="lookup">
              <label class="portal-field"
                >Application reference<input
                  v-model="reference"
                  required
                  maxlength="80"
                  autocomplete="off" /></label
              ><label class="portal-field"
                >Booking email<input
                  v-model="email"
                  type="email"
                  required
                  autocomplete="email"
              /></label>
              <div class="form-honeypot" aria-hidden="true">
                <label
                  >Website<input
                    v-model="website"
                    tabindex="-1"
                    autocomplete="off"
                /></label>
              </div>
              <FormsSpamGuard v-model="token" :reset-key="reset" />
              <p
                v-if="failure"
                role="alert"
                class="portal-feedback portal-feedback--error"
              >
                {{ failure }}
              </p>
              <button class="portal-button" :disabled="busy">
                {{ busy ? "Finding application…" : "View my application" }}
              </button>
            </form></template
          ><template v-else
            ><PortalStatusChip :status="application.status" />
            <h1
              class="public-form-heading"
              style="font-size: 34px; margin-top: 20px"
            >
              {{
                application.status === "confirmed"
                  ? "Your place is confirmed"
                  : "Your application is recorded"
              }}
            </h1>
            <p v-if="application.status === 'confirmed'">
              We have received your payment and booked your place.
            </p>
            <p v-else>
              Your place is confirmed once your payment is verified. Your
              account invitation will then be sent to your email.
            </p>
            <dl class="portal-dl">
              <div>
                <dt>Reference</dt>
                <dd>{{ application.reference }}</dd>
              </div>
              <div>
                <dt>Course</dt>
                <dd>{{ application.intake?.name }}</dd>
              </div>
              <div v-if="application.fee">
                <dt>
                  {{ application.status === "confirmed" ? "Course fee" : "Amount to pay" }}
                </dt>
                <dd>
                  {{ portalMoney(application.fee * (application.traineeCount || 1), application.currency) }}
                  <template v-if="application.traineeCount > 1">
                    for {{ application.traineeCount }} trainees</template
                  >
                </dd>
              </div>
            </dl>
            <FormsTumiziPayment v-if="application.tumiziEnabled && application.status!=='confirmed'" :reference="application.reference" :email="email" :ticket="ticket" :currency="application.currency" @confirmed="application.status='confirmed'" />
            <div v-if="!application.tumiziEnabled && application.status !== 'confirmed'" class="portal-notice">
              <h3>M-Pesa payment instructions</h3>
              <p>
                {{
                  application.paymentInstructions?.mpesaNumber
                    ? `Pay to ${application.paymentInstructions.mpesaType || "number"} ${application.paymentInstructions.mpesaNumber}.`
                    : "Contact the training team for the M-Pesa payment number."
                }}
                {{ application.paymentInstructions?.mpesaAccountName }}
              </p>
              <p>
                {{
                  application.paymentInstructions?.accountReferenceHint ||
                  `Quote reference ${application.reference}.`
                }}
              </p>
              <p v-if="application.fee">
                Course fee:
                {{ portalMoney(application.fee, application.currency) }}
              </p>
            </div>
            <div
              v-if="!application.tumiziEnabled && ['new', 'awaiting-payment'].includes(application.status)"
              class="portal-section"
            >
              <h2>Already paid?</h2>
              <p style="margin-bottom: 18px">
                Enter the confirmation code from your M-Pesa message.
              </p>
              <FormsMpesaCode
                :reference="application.reference"
                :email="email"
                @submitted="application.status = 'payment-submitted'"
              />
            </div>
            <p
              v-else-if="!application.tumiziEnabled && application.status === 'payment-submitted'"
              class="portal-feedback portal-section"
              role="status"
            >
              Your M-Pesa code is being reviewed. We’ll email you once the
              payment is confirmed.
            </p>
            <NuxtLink
              v-else-if="application.status === 'confirmed'"
              to="/login"
              class="portal-button portal-section"
              >Go to student sign in</NuxtLink
            >
            <p v-else-if="!application.tumiziEnabled" class="portal-section">
              Contact the training team for help with this application.
            </p></template
          >
        </section>
        <aside class="portal-card">
          <h2>What happens next</h2>
          <ol
            v-if="application?.status === 'confirmed'"
            style="padding-left: 20px; display: grid; gap: 16px; color: #3b4160"
          >
            <li>
              Check your email for a link to set your password. It works for 24
              hours.
            </li>
            <li>
              Sign in to the student portal to see your class times and venue.
            </li>
            <li>
              Come to class on the start date. Your materials and certificates
              will be in the portal too.
            </li>
          </ol>
          <ol
            v-else
            style="padding-left: 20px; display: grid; gap: 16px; color: #3b4160"
          >
            <li>Pay by M-Pesa using the details and reference provided.</li>
            <li>Keep this page open. It shows your payment as soon as it arrives, usually within a minute.</li>
            <li>
              Once your payment is confirmed, check your email for the
              invitation to set up your student account.
            </li>
            <li>
              Sign in for class times, venue details, materials and
              certificates.
            </li>
          </ol>
          <NuxtLink
            to="/contact"
            class="portal-button portal-button--outline portal-section"
            >Contact us</NuxtLink
          >
        </aside>
      </div>
    </div>
  </main>
</template>
