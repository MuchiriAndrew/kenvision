<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const { data: upcoming } = await useFetch<any>("/api/cms/intakes", {
  query: { limit: 100, upcoming: true },
});
const intakes = computed(() =>
  (upcoming.value?.docs || []).filter((x: any) => x.state === "open").slice(0, 3),
);
const active = computed(() =>
  (data.value?.enrollments || [])
    .filter((e: any) => ["confirmed", "in-progress"].includes(e.status))
    .sort(
      (a: any, b: any) =>
        new Date(a.intake?.startsAt || 0).getTime() -
        new Date(b.intake?.startsAt || 0).getTime(),
    ),
);
const next = computed(() => active.value[0]);
const days = computed(() =>
  next.value?.intake?.startsAt
    ? Math.max(
        0,
        Math.ceil(
          (new Date(next.value.intake.startsAt).getTime() - Date.now()) /
            86400000,
        ),
      )
    : null,
);
useSeoMeta({ title: "Student overview — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>
        Welcome back, {{ data?.student?.fullName?.split(" ")[0] || "there" }}
      </h1>
      <p>Your classes, payments and certificates in one place.</p>
    </div>
    <NuxtLink
      v-if="data?.student?.access?.canBookClasses !== false"
      to="/portal/book"
      class="portal-button"
      >Book another course</NuxtLink
    >
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><div class="portal-grid portal-grid--four">
      <NuxtLink class="portal-card portal-metric" to="/portal/classes"
        ><span>Next class in</span
        ><strong>{{ days == null ? "—" : `${days} days` }}</strong
        ><small>{{
          next ? portalDate(next.intake?.startsAt) : "No upcoming class"
        }}</small></NuxtLink
      ><NuxtLink class="portal-card portal-metric" to="/portal/classes"
        ><span>My courses</span
        ><strong>{{ data?.enrollments?.length || 0 }}</strong
        ><small>{{ active.length }} active bookings</small></NuxtLink
      ><NuxtLink class="portal-card portal-metric" to="/portal/certificates"
        ><span>Certificates</span
        ><strong>{{ data?.certificates?.length || 0 }}</strong
        ><small>View your achievements →</small></NuxtLink
      ><NuxtLink class="portal-card portal-metric" to="/portal/payments"
        ><span>Balance due</span
        ><strong style="font-size: 27px">{{
          portalMoney(data?.student?.access?.balanceDue)
        }}</strong
        ><small>View payments →</small></NuxtLink
      >
    </div>
    <div class="portal-grid portal-section">
      <section class="portal-card">
        <template v-if="next"
          ><span class="portal-status">Your next class</span>
          <h2 style="font-size: 28px; margin-top: 16px">
            {{ next.intake?.name }}
          </h2>
          <dl class="portal-dl">
            <div>
              <dt>Starts</dt>
              <dd>{{ portalDate(next.intake?.startsAt) }}</dd>
            </div>
            <div>
              <dt>Venue</dt>
              <dd>{{ next.intake?.venue || "To be confirmed" }}</dd>
            </div>
            <div>
              <dt>Trainer</dt>
              <dd>{{ next.trainer || "Assigned before the start date" }}</dd>
            </div>
            <div>
              <dt>Duration</dt>
              <dd>{{ next.intake?.duration || "See class details" }}</dd>
            </div>
          </dl>
          <NuxtLink to="/portal/classes" class="portal-button"
            >Class details</NuxtLink
          ></template
        ><PortalEmptyState
          v-else
          title="Your next class starts here"
          body="Browse the schedule and choose the hands-on skills you want to build."
          href="/portal/book"
        />
      </section>
      <section class="portal-card">
        <h2>Announcements</h2>
        <div v-if="data?.announcements?.length" class="portal-list">
          <div
            v-for="item in data.announcements"
            :key="item.id"
            class="portal-list-item"
          >
            <span class="portal-file-icon" aria-hidden="true">↗</span>
            <div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.message }}</p>
              <small>{{ portalDate(item.postedAt) }}</small>
            </div>
          </div>
        </div>
        <PortalEmptyState
          v-else
          title="You’re up to date"
          body="Updates from your trainers will appear here."
        />
      </section>
    </div>
    <section
      v-if="data?.student?.access?.canBookClasses !== false"
      class="portal-card portal-section"
    >
      <h2>Book your next course</h2>
      <div v-if="intakes.length" class="portal-list">
        <div
          v-for="intake in intakes"
          :key="intake.id"
          class="portal-list-item"
        >
          <div>
            <strong>{{ intake.name }}</strong>
            <p>{{ portalDate(intake.startsAt) }} · {{ intake.venue }}</p>
          </div>
          <strong>{{ portalMoney(intake.fee, intake.currency) }}</strong
          ><NuxtLink
            to="/portal/book"
            class="portal-button portal-button--outline"
            >View class</NuxtLink
          >
        </div>
      </div>
      <PortalEmptyState
        v-else
        title="New intakes coming soon"
        body="Contact the training team to discuss your next course."
      /></section
  ></PortalPageState>
</template>
