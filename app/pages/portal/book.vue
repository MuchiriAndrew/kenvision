<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const {
  data: intakes,
  pending: intakesPending,
  error: intakesError,
} = await useFetch<any>("/api/cms/intakes", { query: { limit: 100, upcoming: true } });
const category = ref("All disciplines");
const search = ref("");
const selected = ref<any>(null);
const busy = ref(false);
const failure = ref("");
const result = ref<any>(null);
const bookingPaid=ref(false);
const {data:settings}=await useSiteSettings();
const website = ref("");
const turnstileToken = ref("");
const reset = ref(0);
const categories = computed(() => [
  "All disciplines",
  ...new Set<string>(
    (intakes.value?.docs || []).map((x: any) => x.category).filter(Boolean),
  ),
]);
const shown = computed(() =>
  (intakes.value?.docs || []).filter(
    (x: any) =>
      ["open", "filling", "full"].includes(x.status) &&
      (category.value === "All disciplines" || x.category === category.value) &&
      x.name.toLowerCase().includes(search.value.toLowerCase()),
  ),
);
const closed = (item: any) =>
  ["full", "closed"].includes(item.status) ||
  (item.startsAt && new Date(item.startsAt).getTime() <= Date.now()) ||
  (item.registrationDeadline &&
    new Date(item.registrationDeadline).getTime() < Date.now());
const book = async () => {
  busy.value = true;
  failure.value = "";
  try {
    result.value = await $fetch("/api/portal/bookings", {
      method: "POST",
      body: {
        intake: selected.value.id,
        website: website.value,
        turnstileToken: turnstileToken.value,
      },
    });
    await refresh();
  } catch (e) {
    failure.value = formMessage(e);
  } finally {
    busy.value = false;
    reset.value++;
  }
};
useSeoMeta({ title: "Book a class — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>Book a class</h1>
      <p>Choose your next hands-on course and reserve your place.</p>
    </div>
  </div>
  <PortalPageState
    :pending="pending || intakesPending"
    :error="error || intakesError"
    @retry="refresh"
    ><section
      v-if="data?.student?.access?.canBookClasses === false"
      class="portal-card"
    >
      <PortalEmptyState
        title="Bookings are currently restricted"
        body="Contact the training team to book or update your account access."
      />
    </section>
    <template v-else
      ><section v-if="result" class="portal-card">
        <h2>{{bookingPaid ? "Your place is confirmed" : "Your booking request is recorded"}}</h2>
        <p>
          Reference
          <strong>{{
            result.reference || result.application?.reference
          }}</strong
          >. Your place is confirmed after Kenvision verifies your payment.
        </p>
        <FormsTumiziPayment v-if="settings?.onlineCollectionsEnabled && !bookingPaid" :reference="result.reference || result.application?.reference" :email="data.student.email" :currency="selected?.currency" @confirmed="bookingPaid=true;refresh()" />
        <p v-if="!settings?.onlineCollectionsEnabled" class="portal-notice portal-section">
          {{
            result.paymentInstructions?.mpesaNumber
              ? `Pay by M-Pesa to ${result.paymentInstructions.mpesaNumber}.`
              : "The training team will share M-Pesa payment details with you."
          }}
          {{ result.paymentInstructions?.accountReferenceHint }}
        </p>
        <NuxtLink to="/portal/payments" class="portal-button portal-section"
          >View payments</NuxtLink
        >
      </section>
      <section v-else-if="selected" class="portal-card">
        <button
          class="portal-link"
          @click="
            selected = null;
            failure = '';
          "
        >
          ← Back to classes
        </button>
        <h2 style="margin-top: 18px">{{ selected.name }}</h2>
        <dl class="portal-dl">
          <div>
            <dt>Dates</dt>
            <dd>
              {{ portalDate(selected.startsAt) }} –
              {{ portalDate(selected.endsAt) }}
            </dd>
          </div>
          <div>
            <dt>Fee</dt>
            <dd>{{ portalMoney(selected.fee, selected.currency) }}</dd>
          </div>
          <div>
            <dt>Venue</dt>
            <dd>{{ selected.venue }}</dd>
          </div>
          <div>
            <dt>Intake</dt>
            <dd>{{ selected.code }}</dd>
          </div>
        </dl>
        <p>
          Your existing student details will be used for this booking. You’ll
          receive M-Pesa payment instructions after submitting.
        </p>
        <form class="portal-form portal-section" @submit.prevent="book">
          <div class="form-honeypot" aria-hidden="true">
            <label
              >Website<input v-model="website" tabindex="-1" autocomplete="off"
            /></label>
          </div>
          <FormsSpamGuard v-model="turnstileToken" :reset-key="reset" />
          <p
            v-if="failure"
            role="alert"
            class="portal-feedback portal-feedback--error"
          >
            {{ failure }}
          </p>
          <button class="portal-button" :disabled="busy">
            {{ busy ? "Reserving…" : "Reserve my place" }}
          </button>
        </form>
      </section>
      <section v-else class="portal-card">
        <div class="portal-form-grid" style="margin-bottom: 24px">
          <label class="portal-field"
            >Discipline<select v-model="category">
              <option v-for="item in categories" :key="item">{{ item }}</option>
            </select></label
          ><label class="portal-field"
            >Search courses<input
              v-model="search"
              type="search"
              placeholder="Course name"
          /></label>
        </div>
        <div v-for="item in shown" :key="item.id" class="portal-list-item">
          <div>
            <p class="portal-eyebrow">{{ item.category }} · {{ item.code }}</p>
            <strong style="font-size: 17px">{{ item.name }}</strong>
            <p>
              {{ portalDate(item.startsAt) }} – {{ portalDate(item.endsAt) }} ·
              {{ item.venue }}
            </p>
          </div>
          <strong>{{ portalMoney(item.fee, item.currency) }}</strong
          ><button
            v-if="!closed(item)"
            class="portal-button"
            @click="selected = item"
          >
            Book</button
          ><span v-else class="portal-status portal-status--closed">{{
            item.status === "full" ? "Class full" : "Registration closed"
          }}</span>
        </div>
        <PortalEmptyState
          v-if="!shown.length"
          title="No matching classes"
          body="Try another discipline or contact the training team."
        /></section></template
  ></PortalPageState>
</template>
