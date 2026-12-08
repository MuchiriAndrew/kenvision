export default defineNuxtRouteMiddleware(async (to) => {
  try {
    const session: any = await useRequestFetch()("/api/auth/me");
    if (session?.user?.role !== "student") return navigateTo("/login");
  } catch {
    return navigateTo({ path: "/login", query: { next: to.fullPath } });
  }
});
