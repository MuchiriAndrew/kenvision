<script setup lang="ts">
const props = defineProps<{
  slug: "contact" | "corporate" | "services";
  type: "general" | "corporate-training" | "site-survey";
}>();
const { data: pages } = await useFetch<any>("/api/cms/content-pages", {
  query: { slug: props.slug, limit: 1 },
});
const { data: settings } = await useFetch<any>("/api/cms/site-settings");
const page = computed(() => pages.value?.docs?.[0]);
const defaults = {
  contact: {
    eyebrow: "Contact",
    heading: "Talk to us",
    body: "Questions about a course, a booking, corporate training or a site survey. Call, email or send a message.",
  },
  corporate: {
    eyebrow: "Corporate training",
    heading: "Practical skills for your whole team",
    body: "Send staff to a scheduled intake or have a course designed around your equipment, location and team.",
  },
  services: {
    eyebrow: "Services",
    heading: "Security and smart infrastructure, designed and installed",
    body: "The same engineers who teach our courses install systems for institutions across East and Southern Africa.",
  },
};
const copy = computed(() => defaults[props.slug]);
useSeoMeta({
  title: () =>
    page.value?.seo?.title || `${copy.value.eyebrow} — Kenvision Techniks`,
  description: () => page.value?.seo?.description || copy.value.body,
});
</script>
<template>
  <section class="public-form-hero">
    <div>
      <div class="portal-eyebrow">
        {{ page?.hero?.eyebrow || copy.eyebrow }}
      </div>
      <h1>{{ page?.hero?.heading || copy.heading }}</h1>
      <p>{{ page?.hero?.body || copy.body }}</p>
    </div>
  </section>
  <main class="public-form-page">
    <div class="public-form-container">
      <section
        v-if="slug === 'corporate'"
        class="portal-grid"
        style="margin-bottom: 48px"
      >
        <article class="portal-card">
          <p class="portal-eyebrow">Option 01</p>
          <h2>Join a scheduled intake</h2>
          <p>
            Book several staff onto a course from the training schedule. Each
            trainee receives their own student portal access and certificate.
          </p>
          <a href="/schedule" class="portal-button portal-section"
            >View training schedule</a
          >
        </article>
        <article class="portal-card">
          <p class="portal-eyebrow">Option 02</p>
          <h2>A dedicated session for your team</h2>
          <p>
            Train on your own equipment, at your site or at the Talent Centre.
            We tailor the content, dates and pace to your team.
          </p>
          <a
            href="#enquire"
            class="portal-button portal-button--outline portal-section"
            >Request a proposal</a
          >
        </article>
      </section>
      <section
        v-if="slug === 'services'"
        class="portal-grid"
        style="margin-bottom: 48px"
      >
        <article
          v-for="item in [
            [
              'CCTV & control rooms',
              'Cameras, recording, networking and monitoring rooms.',
            ],
            [
              'Access control',
              'Biometrics, time attendance and controlled entrances.',
            ],
            [
              'Fire detection & alarms',
              'Detection, notification and fire safety systems.',
            ],
            [
              'Intrusion & perimeter',
              'Intruder alarms, electric fencing and perimeter protection.',
            ],
          ]"
          :key="item[0]"
          class="portal-card"
        >
          <h2>{{ item[0] }}</h2>
          <p>{{ item[1] }}</p>
        </article>
      </section>
      <div class="public-split" id="enquire">
        <FormsEnquiryForm :type="type" />
        <aside>
          <section class="portal-card">
            <p class="portal-eyebrow">Training enquiries</p>
            <h2 style="margin-top: 10px">
              {{ settings?.trainingPhone || "+254 731 983 371" }}
            </h2>
            <a
              :href="`mailto:${settings?.trainingEmail || 'ken_trainers@kenvisiontechniks.com'}`"
              >{{
                settings?.trainingEmail || "ken_trainers@kenvisiontechniks.com"
              }}</a
            >
          </section>
          <section class="portal-card">
            <p class="portal-eyebrow">General and services</p>
            <h2 style="margin-top: 10px">
              {{ settings?.phone || "+254 725 579 251" }}
            </h2>
            <a
              :href="`mailto:${settings?.contactEmail || 'info@kenvisiontechniks.com'}`"
              >{{ settings?.contactEmail || "info@kenvisiontechniks.com" }}</a
            >
          </section>
          <section class="portal-card">
            <h2>Kenvision Techniks Talent Centre</h2>
            <p>
              {{
                settings?.address ||
                "Q7–Q9 Feliz Building, Kahawa Sukari Avenue, Nairobi"
              }}
            </p>
            <a
              class="portal-button portal-button--outline portal-section"
              :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(settings?.address || 'Kenvision Techniks Talent Centre Nairobi')}`"
              target="_blank"
              rel="noopener noreferrer"
              >Get directions ↗</a
            >
          </section>
        </aside>
      </div>
    </div>
  </main>
</template>
