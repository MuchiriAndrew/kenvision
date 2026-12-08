<script setup lang="ts">
definePageMeta({ middleware: "auth", layout: "portal" });
const { data, pending, error, refresh } = await usePortal();
const current = computed(() =>
  (data.value?.enrollments || []).filter((x: any) =>
    ["confirmed", "in-progress", "pending-payment"].includes(x.status),
  ),
);
const completed = computed(() =>
  (data.value?.enrollments || []).filter((x: any) => x.status === "completed"),
);
useSeoMeta({ title: "My classes — Kenvision Techniks" });
</script>
<template>
  <div class="portal-head">
    <div>
      <h1>My classes</h1>
      <p>Your timetable, venue, trainer and joining instructions.</p>
    </div>
    <NuxtLink to="/portal/book" class="portal-button portal-button--outline"
      >Book another course</NuxtLink
    >
  </div>
  <PortalPageState :pending="pending" :error="error" @retry="refresh"
    ><section v-for="item in current" :key="item.id" class="portal-card">
      <div class="portal-course-heading">
        <div>
          <p class="portal-eyebrow">
            Intake {{ item.intake?.code }} · {{ item.intake?.category }}
          </p>
          <h2 style="font-size: 28px; margin-top: 8px">
            {{ item.intake?.name }}
          </h2>
        </div>
        <PortalStatusChip :status="item.status" />
      </div>
      <div class="portal-split">
        <div>
          <h3>Timetable</h3>
          <div v-if="item.intake?.dailyPlan?.length" class="portal-table-wrap">
            <table class="portal-table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Time</th>
                  <th>Topic</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="day in item.intake.dailyPlan"
                  :key="day.id || day.day"
                >
                  <td>
                    <strong>{{ day.day }}</strong
                    ><small>{{ day.dateLabel }}</small>
                  </td>
                  <td>{{ item.intake?.hours || "To be confirmed" }}</td>
                  <td style="white-space: normal">{{ day.topic }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="portal-notice">
            Your trainer will share the detailed timetable before the course
            starts.
          </p>
          <div v-if="item.joiningInstructions" class="portal-section">
            <h3>Joining instructions</h3>
            <p style="white-space: pre-line">{{ item.joiningInstructions }}</p>
          </div>
        </div>
        <div>
          <div class="portal-notice">
            <p class="portal-eyebrow">Venue</p>
            <strong>{{ item.intake?.venue || "To be confirmed" }}</strong>
            <p style="margin-top: 8px">
              <a
                v-if="item.intake?.venue"
                :href="`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.intake.venue)}`"
                target="_blank"
                rel="noopener noreferrer"
                >Open in Google Maps ↗</a
              >
            </p>
          </div>
          <dl class="portal-dl">
            <div>
              <dt>Trainer</dt>
              <dd>{{ item.trainer || "Assigned before the start date" }}</dd>
            </div>
            <div>
              <dt>Dates</dt>
              <dd>
                {{ portalDate(item.intake?.startsAt) }} –
                {{ portalDate(item.intake?.endsAt) }}
              </dd>
            </div>
          </dl>
          <h3>What to bring</h3>
          <p>
            {{
              item.whatToBring ||
              "Your trainer will confirm any equipment or documents you need."
            }}
          </p>
        </div>
      </div>
    </section>
    <section v-if="!current.length" class="portal-card">
      <PortalEmptyState
        title="No current classes"
        body="Confirmed course bookings will appear here with your timetable and joining instructions."
        href="/portal/book"
      />
    </section>
    <section class="portal-card portal-section">
      <h2>Completed</h2>
      <div v-for="item in completed" :key="item.id" class="portal-list-item">
        <div>
          <strong>{{ item.intake?.name }}</strong>
          <p>
            {{ item.intake?.code }} · {{ portalDate(item.intake?.endsAt) }} ·
            {{ item.intake?.venue }}
          </p>
        </div>
        <NuxtLink
          to="/portal/certificates"
          class="portal-button portal-button--outline"
          >View certificates</NuxtLink
        >
      </div>
      <p v-if="!completed.length" class="portal-muted">
        Your completed courses will appear here.
      </p>
    </section></PortalPageState
  >
</template>
