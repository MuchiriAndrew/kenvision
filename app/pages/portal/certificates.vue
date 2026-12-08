<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const copied = ref("");
const config = useRuntimeConfig();
const copy = async (code: string) => {
  try {
    await navigator.clipboard.writeText(
      `${config.public.siteUrl}/verify?code=${encodeURIComponent(code)}`,
    );
    copied.value = code;
  } catch {
    copied.value = "Unable to copy. Open the verification link below.";
  }
};
useSeoMeta({ title: "My certificates — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>Certificates</h1>
      <p>Your achievements, ready to download and share.</p>
    </div>
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><section
      v-for="item in data?.certificates || []"
      :key="item.id"
      class="portal-card"
    >
      <div class="portal-grid">
        <div class="portal-certificate">
          <div class="portal-brand">Kenvision<small>TECHNIKS</small></div>
          <div>
            <p class="portal-eyebrow">Certificate of completion</p>
            <strong>{{ data.student.fullName }}</strong>
            <p style="margin-top: 12px">
              has completed<br /><b>{{ item.course?.title }}</b>
            </p>
            <small>{{ portalDate(item.issuedAt) }}</small>
          </div>
          <small>{{ item.code }}</small>
        </div>
        <div
          style="
            display: flex;
            flex-direction: column;
            gap: 16px;
            align-items: flex-start;
            justify-content: center;
          "
        >
          <PortalStatusChip :status="item.status" />
          <h2 style="margin: 0">{{ item.course?.title }}</h2>
          <p>
            Certificate code <strong>{{ item.code }}</strong
            >. Employers can verify your achievement online.
          </p>
          <div class="portal-actions">
            <a
              v-if="
                item.certificateFile?.url &&
                data.student.access?.canDownloadCertificates !== false &&
                item.status === 'valid'
              "
              class="portal-button"
              :href="item.certificateFile.url"
              >Download PDF</a
            ><button
              class="portal-button portal-button--outline"
              @click="copy(item.code)"
            >
              Copy verification link
            </button>
          </div>
          <NuxtLink :to="`/verify?code=${encodeURIComponent(item.code)}`"
            >Verify certificate →</NuxtLink
          >
          <p v-if="copied" role="status" class="portal-muted">
            {{ copied === item.code ? "Verification link copied." : copied }}
          </p>
          <p
            v-if="data.student.access?.canDownloadCertificates === false"
            class="portal-notice"
          >
            Certificate downloads are currently restricted. Contact the training
            team for assistance.
          </p>
        </div>
      </div>
    </section>
    <section v-if="!data?.certificates?.length" class="portal-card">
      <PortalEmptyState
        title="Your achievements will appear here"
        body="Once you complete a course and Kenvision issues your certificate, you can download and share it here."
      /></section
  ></PortalPageState>
</template>
