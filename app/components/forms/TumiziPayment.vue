<script setup lang="ts">
const props = defineProps<{ reference: string; email: string; currency?: string; ticket?: string }>()
const emit = defineEmits<{ confirmed: [] }>()
const method = ref('stk'), phone = ref(''), token = ref(''), reset = ref(0), busy = ref(false), error = ref(''), result = ref<any>(null)
const pass = ref(props.ticket || ''), checking = ref(Boolean(props.ticket)), waiting = ref(false)
const retryable = ['failed', 'cancelled', 'expired'], settled = [...retryable, 'review_required', 'refunded', 'reversed']
let timer: ReturnType<typeof setTimeout> | undefined, started = 0, misses = 0, polling = false

const stop = () => { clearTimeout(timer); timer = undefined; waiting.value = false }
/** Returns true while there is still something to wait for. */
const receive = (response: any) => {
  result.value = response.payment
  if (response.ticket) pass.value = response.ticket
  if (response.applicationStatus === 'confirmed') { stop(); emit('confirmed'); return false }
  return Boolean(response.payment) && !settled.includes(response.payment.status)
}
const schedule = () => {
  clearTimeout(timer)
  const elapsed = Date.now() - started
  // A phone prompt lapses within minutes. A Paybill payment can take the customer longer.
  if (elapsed > (result.value?.method === 'paybill' ? 40 : 10) * 60000) return stop()
  timer = setTimeout(poll, elapsed < 120000 ? 4000 : 10000)
}
const watchPayment = () => { if (!pass.value) return; started = Date.now(); misses = 0; waiting.value = true; schedule() }
const poll = async () => {
  if (polling) return
  polling = true
  try {
    const response: any = await $fetch('/api/collections/poll', { method: 'POST', body: { reference: props.reference, email: props.email, ticket: pass.value } })
    misses = 0
    if (receive(response)) { if (waiting.value) schedule() } else stop()
  } catch (e: any) {
    // One lost request on a mobile connection is not worth an error message.
    if (e?.statusCode === 403 || ++misses > 8) { pass.value = ''; stop() } else if (waiting.value) schedule()
  } finally { polling = false }
}
const update = async (action: 'collect' | 'status') => {
  busy.value = true; error.value = ''
  try {
    const response: any = await $fetch(`/api/collections/${action}`, { method: 'POST', body: { reference: props.reference, email: props.email, method: method.value, phone: phone.value, turnstileToken: token.value } })
    if (receive(response)) watchPayment()
  } catch (e) { error.value = formMessage(e) } finally { busy.value = false; token.value = ''; reset.value++ }
}
// Timers sleep while the customer is in the M-Pesa app, so check the moment they come back.
const returned = () => { if (!document.hidden && waiting.value) { clearTimeout(timer); poll() } }
onMounted(async () => {
  document.addEventListener('visibilitychange', returned)
  if (!pass.value) return
  await poll()
  checking.value = false
  if (result.value && !settled.includes(result.value.status) && pass.value) watchPayment()
})
onBeforeUnmount(() => { stop(); document.removeEventListener('visibilitychange', returned) })

const ready = computed(() => !result.value || retryable.includes(result.value.status))
const heading = computed(() => result.value?.status === 'succeeded' ? 'Payment received' : result.value?.status === 'partially_paid' ? 'Waiting for the rest of your payment' : result.value?.method === 'paybill' ? 'Waiting for your payment' : 'Check your phone')
const statusText = computed(() => {
  const p = result.value
  if (p?.status === 'succeeded') return 'We are confirming your place.'
  if (p?.status === 'partially_paid') return 'Part of your payment has arrived. Pay the remaining amount below.'
  return ({ failed: 'The payment did not go through. You can try again.', cancelled: 'The payment was cancelled. You can try again.', expired: 'The payment request has expired. You can try again.', review_required: 'Payment needs review by the training team.', refunded: 'This payment was refunded.', reversed: 'This payment was reversed.' } as Record<string, string>)[p?.status]
    || (p?.method === 'paybill' ? `Pay ${portalMoney(p.amount, 'KES')} using the Paybill and account number below.` : `Enter your M-Pesa PIN to pay ${portalMoney(p?.amount, 'KES')}.`)
})
</script>
<template>
  <section class="portal-section" aria-label="Pay for your booking">
    <h2>Pay by M-Pesa</h2>
    <p v-if="currency !== 'KES'" class="portal-notice">Contact the training team for payment arrangements in this currency.</p>
    <p v-else-if="checking" class="pay-wait" role="status"><span class="pay-spinner" aria-hidden="true" />Checking your payment…</p>
    <form v-else class="portal-form" @submit.prevent="update('collect')">
      <div v-if="result" class="portal-notice" role="status">
        <div v-if="waiting" class="pay-wait"><span class="pay-spinner" aria-hidden="true" /><div><strong>{{ heading }}</strong><p>{{ statusText }}</p></div></div>
        <p v-else>{{ statusText }}</p>
        <p v-if="result.review && result.review !== statusText">{{ result.review }}</p>
        <template v-if="result.method === 'paybill' && result.account && !settled.includes(result.status) && result.status !== 'succeeded'">
          <dl class="portal-dl"><div><dt>Paybill</dt><dd>{{ result.paybill }}</dd></div><div><dt>Account number</dt><dd><strong>{{ result.account }}</strong></dd></div><div><dt>Booking amount</dt><dd>{{ portalMoney(result.amount, 'KES') }}</dd></div><div v-if="result.balanceDue"><dt>Remaining</dt><dd>{{ portalMoney(result.balanceDue, 'KES') }}</dd></div></dl>
          <p>Use this exact account number. It is for this booking only.</p>
          <p v-if="result.expiresAt">Valid until {{ new Date(result.expiresAt).toLocaleString() }}.</p>
        </template>
        <p v-if="result.receipt">M-Pesa receipt: {{ result.receipt }}</p>
      </div>
      <p v-if="waiting" class="portal-muted">This page updates on its own. You do not need to refresh it or pay again.</p>
      <template v-else>
        <template v-if="ready">
          <label class="portal-field">Payment method<select v-model="method"><option value="stk">M-Pesa prompt on my phone</option><option value="paybill">Paybill and account number</option></select></label>
          <label class="portal-field">M-Pesa phone number<input v-model="phone" type="tel" autocomplete="tel" placeholder="07… or 2547…" required maxlength="20"></label>
        </template>
        <FormsSpamGuard v-model="token" :reset-key="reset" />
        <p v-if="error" class="portal-feedback portal-feedback--error" role="alert">{{ error }}</p>
        <button v-if="ready" class="portal-button" :disabled="busy">{{ busy ? 'Please wait…' : method === 'stk' ? 'Send M-Pesa prompt' : 'Get payment details' }}</button>
        <!-- Needed when watching has timed out, or a payment was started on another visit. -->
        <button v-if="!ready || error || !ticket" type="button" class="portal-button portal-button--outline" :disabled="busy" @click="update('status')">{{ busy ? 'Checking…' : 'Check payment status' }}</button>
      </template>
    </form>
  </section>
</template>
<style scoped>
.pay-wait{display:flex;align-items:center;gap:18px}.pay-wait p{margin:4px 0 0}
.pay-spinner{flex:none;width:34px;height:34px;border:3px solid #cfd5ec;border-top-color:var(--kv-blue,#2f3c9a);border-radius:50%;animation:pay-spin .9s linear infinite}
@keyframes pay-spin{to{transform:rotate(1turn)}}
/* The site switches animation off for people who ask for less motion; a slow pulse still shows the page is working. */
@media(prefers-reduced-motion:reduce){.pay-spinner{animation:pay-pulse 2s ease-in-out infinite!important}}
@keyframes pay-pulse{50%{opacity:.35}}
</style>
