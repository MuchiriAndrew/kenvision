<script setup lang="ts">
const route = useRoute();
const code = ref(String(route.query.code || ""));
const busy = ref(false);
const failure = ref("");
const result = ref<any>(null);
const verify = async () => {
  busy.value = true;
  failure.value = "";
  result.value = null;
  try {
    result.value = await $fetch("/api/certificates/verify", {
      query: { code: code.value.trim() },
    });
  } catch (e) {
    failure.value = formMessage(e);
  } finally {
    busy.value = false;
  }
};
onMounted(() => {
  if (code.value) verify();
});
useSeoMeta({ title: "Verify a certificate — Kenvision Techniks" });
</script>
<template>
  <section class="public-form-hero">
    <div>
      <div class="portal-eyebrow">Certificate verification</div>
      <h1>Check a Kenvision certificate</h1>
      <p>Enter the code printed on a certificate to confirm the achievement.</p>
    </div>
  </section>
  <main class="public-form-page">
    <div class="public-form-container" style="max-width: 720px">
      <form class="portal-card portal-form" @submit.prevent="verify">
        <label class="portal-field"
          >Certificate code<input
            v-model="code"
            required
            maxlength="100"
            placeholder="KVT-…"
            autocomplete="off" /></label
        ><button class="portal-button" :disabled="busy">
          {{ busy ? "Checking certificate…" : "Verify certificate" }}
        </button>
        <p
          v-if="failure"
          class="portal-feedback portal-feedback--error"
          role="alert"
        >
          {{ failure }}
        </p>
        <div v-if="result" class="portal-notice" role="status">
          <PortalStatusChip :status="result.status || 'not found'" />
          <h2 style="margin-top: 18px">
            {{
              result.status === "valid"
                ? "Certificate verified"
                : result.status === "revoked"
                  ? "Certificate revoked"
                  : "Certificate not found"
            }}
          </h2>
          <dl
            v-if="result.status === 'valid' || result.status === 'revoked'"
            class="portal-dl"
          >
            <div>
              <dt>Student</dt>
              <dd>{{ result.name || result.studentName }}</dd>
            </div>
            <div>
              <dt>Course</dt>
              <dd>{{ result.course }}</dd>
            </div>
            <div>
              <dt>Issued</dt>
              <dd>{{ portalDate(result.date || result.issuedAt) }}</dd>
            </div>
          </dl>
          <p v-else>
            Check the code and try again, or contact the training team.
          </p>
        </div>
      </form>
    </div>
  </main>
</template>
