const makeRoutes: Record<string, string> = {
  "/schedule": "Schedule.html",
  "/intake": "Intake.html",
  "/policies": "Policies.html",
  "/admin": "Admin-Dashboard.html",
  "/admin/staff-dashboard": "Admin-Dashboard-Staff.html",
  "/admin/intake": "Admin-Intake.html",
  "/admin/schedule": "Admin-Schedule.html",
  "/admin/students": "Admin-Students.html",
  "/admin/payments": "Admin-Payments.html",
  "/admin/certificates": "Admin-Certificates.html",
  "/admin/staff": "Admin-Staff.html",
  "/admin/cash": "Admin-Cash.html",
};

export default defineNuxtRouteMiddleware((to) => {
  const screen = makeRoutes[to.path];
  if (screen) {
    return navigateTo(`/kenvision-make/${screen}`, {
      redirectCode: 302,
      external: true,
    });
  }
});
