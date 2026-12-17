<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const { data: settings } = await useFetch<any>("/api/cms/site-settings");
const invoice = ref(false);
const pendingBookings = computed(() =>
  (data.value?.applications || []).filter((x: any) =>
    ["new", "awaiting-payment", "payment-submitted"].includes(x.status),
  ),
);
const totals = computed(() => {
  const output: Record<string, number> = {};
  for (const p of data.value?.payments || [])
    if (["paid", "confirmed"].includes(p.status))
      output[p.currency || "KES"] =
        (output[p.currency || "KES"] || 0) + Number(p.amount || 0);
  return output;
});
useSeoMeta({ title: "Payments — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>Payments</h1>
      <p>Your bookings, payments and receipts.</p>
    </div>
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><div class="portal-grid portal-grid--three">
      <div class="portal-card portal-metric">
        <span>Total paid</span
        ><strong style="font-size: 30px">{{
          Object.entries(totals)
            .map(([c, a]) => portalMoney(a, c))
            .join(" + ") || "No payments yet"
        }}</strong
        ><small>Confirmed payments</small>
      </div>
      <div class="portal-card portal-metric">
        <span>Balance due</span
        ><strong style="font-size: 30px">{{
          data?.student?.access?.balanceDue
            ? portalMoney(data.student.access.balanceDue)
            : "Nothing to pay"
        }}</strong
        ><small>Contact training for any balance questions</small>
      </div>
      <div class="portal-card portal-metric">
        <span>Bookings</span
        ><strong>{{ data?.enrollments?.length || 0 }}</strong
        ><small>{{ pendingBookings.length }} awaiting confirmation</small>
      </div>
    </div>
    <section
      v-for="booking in pendingBookings"
      :key="booking.id"
      class="portal-card portal-section"
    >
      <div class="portal-course-heading">
        <div>
          <h2>{{ booking.intake?.name || "Course application" }}</h2>
          <p>
            Reference <strong>{{ booking.reference }}</strong>
          </p>
        </div>
        <PortalStatusChip :status="booking.status" />
      </div>
      <FormsTumiziPayment v-if="settings?.onlineCollectionsEnabled" :reference="booking.reference" :email="data.student.email" :currency="booking.intake?.currency" @confirmed="refresh" />
      <div v-if="!settings?.onlineCollectionsEnabled" class="portal-notice portal-section">
        <strong>M-Pesa payment instructions</strong>
        <p>
          {{
            settings?.paymentInstructions?.mpesaNumber
              ? `Pay to ${settings.paymentInstructions.mpesaType || "number"} ${settings.paymentInstructions.mpesaNumber}.`
              : "The training team will share the M-Pesa number and payment details."
          }}
          {{ settings?.paymentInstructions?.mpesaAccountName }}
          {{ settings?.paymentInstructions?.accountReferenceHint }}
        </p>
      </div>
      <div
        v-if="!settings?.onlineCollectionsEnabled && (booking.status === 'awaiting-payment' || booking.status === 'new')"
        class="portal-section"
      >
        <FormsMpesaCode
          :reference="booking.reference"
          :email="data.student.email"
          @submitted="refresh"
        />
      </div>
      <p v-else-if="!settings?.onlineCollectionsEnabled" class="portal-section">
        Your submitted code is being reviewed. We’ll confirm once it is matched.
      </p>
    </section>
    <section class="portal-card portal-section">
      <h2>Transactions</h2>
      <div v-if="data?.payments?.length" class="portal-table-wrap">
        <table class="portal-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Course</th>
              <th>Method</th>
              <th>Reference</th>
              <th>Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in data.payments" :key="item.id">
              <td>{{ portalDate(item.paidAt || item.createdAt) }}</td>
              <td>
                <strong>{{ item.intake?.name || "Training" }}</strong
                ><small>{{ item.intake?.code }}</small>
              </td>
              <td>{{ item.method || "M-Pesa" }}</td>
              <td>{{ item.mpesaCode || item.reference }}</td>
              <td>
                <strong>{{ portalMoney(item.amount, item.currency) }}</strong>
              </td>
              <td><PortalStatusChip :status="item.status" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PortalEmptyState
        v-else
        title="No transactions yet"
        body="Confirmed payments will appear here once staff match your payment."
      />
    </section>
    <section class="portal-card portal-section">
      <div class="portal-course-heading">
        <div>
          <h2>Need an invoice for your employer?</h2>
          <p>Ask us to issue a company invoice for your booking.</p>
        </div>
        <button
          class="portal-button portal-button--outline"
          @click="invoice = !invoice"
        >
          {{ invoice ? "Close request" : "Request invoice" }}
        </button>
      </div>
      <FormsEnquiryForm
        v-if="invoice"
        title="Request an invoice"
        style="border: 0; padding: 24px 0 0"
      /></section
  ></PortalPageState>
</template>
