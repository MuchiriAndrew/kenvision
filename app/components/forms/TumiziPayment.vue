<script setup lang="ts">
const props=defineProps<{reference:string,email:string,currency?:string}>()
const emit=defineEmits<{confirmed:[]}>()
const method=ref('stk'),phone=ref(''),token=ref(''),reset=ref(0),busy=ref(false),error=ref(''),result=ref<any>(null)
const update=async(action:'collect'|'status')=>{
  busy.value=true;error.value=''
  try {
    const response:any=await $fetch(`/api/collections/${action}`,{method:'POST',body:{reference:props.reference,email:props.email,method:method.value,phone:phone.value,turnstileToken:token.value}})
    result.value=response.payment
    if(response.applicationStatus==='confirmed')emit('confirmed')
  }catch(e){error.value=formMessage(e)}finally{busy.value=false;reset.value++}
}
const statusText=computed(()=>({pending:'Waiting for payment confirmation. Check your phone, then check the payment status.',awaiting_payment:'Use the Paybill and account below to pay this booking.',partially_paid:'Part of your payment has arrived. Check the remaining amount before sending more.',succeeded:'Payment received.',failed:'The payment did not complete.',cancelled:'The payment was cancelled.',expired:'These payment instructions have expired.',review_required:'Payment needs review by the training team.',refunded:'This payment was refunded.',reversed:'This payment was reversed.'} as Record<string,string>)[result.value?.status]||'Check the payment status before sending another payment.')
</script>
<template>
  <section class="portal-section" aria-label="Pay for your booking">
    <h2>Pay by M-Pesa</h2>
    <p v-if="currency!=='KES'" class="portal-notice">Contact the training team for payment arrangements in this currency.</p>
    <form v-else class="portal-form" @submit.prevent="update('collect')">
      <template v-if="!result || ['failed','cancelled','expired'].includes(result.status)">
        <label class="portal-field">Payment method<select v-model="method"><option value="stk">M-Pesa prompt on my phone</option><option value="paybill">Paybill and account number</option></select></label>
        <label class="portal-field">M-Pesa phone number<input v-model="phone" type="tel" autocomplete="tel" placeholder="07… or 2547…" required maxlength="20"></label>
        <button class="portal-button" :disabled="busy">{{busy?'Checking…':method==='stk'?'Send M-Pesa prompt':'Get payment details'}}</button>
      </template>
      <div v-if="result" class="portal-notice" role="status">
        <p>{{statusText}}</p>
        <p v-if="result.review">{{result.review}}</p>
        <dl v-if="result.method==='paybill' && result.account" class="portal-dl"><div><dt>Paybill</dt><dd>{{result.paybill}}</dd></div><div><dt>Account number</dt><dd><strong>{{result.account}}</strong></dd></div><div><dt>Booking amount</dt><dd>{{portalMoney(result.amount,'KES')}}</dd></div><div v-if="result.balanceDue"><dt>Remaining</dt><dd>{{portalMoney(result.balanceDue,'KES')}}</dd></div></dl>
        <p v-if="result.method==='paybill' && result.account">Use this exact account for this booking. Do not use a previous booking’s account.</p>
        <p v-if="result.expiresAt">Valid until {{new Date(result.expiresAt).toLocaleString()}}.</p>
        <p v-if="result.receipt">M-Pesa receipt: {{result.receipt}}</p>
      </div>
      <FormsSpamGuard v-model="token" :reset-key="reset"/>
      <p v-if="error" class="portal-feedback portal-feedback--error" role="alert">{{error}}</p>
      <button type="button" class="portal-button portal-button--outline" :disabled="busy" @click="update('status')">{{busy?'Checking…':'Check payment status'}}</button>
      <p class="portal-muted">A phone prompt is not a payment confirmation. Check the status before trying again.</p>
    </form>
  </section>
</template>
