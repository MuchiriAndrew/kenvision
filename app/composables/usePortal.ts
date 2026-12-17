export const usePortal = () => {
  const requestFetch = useRequestFetch();
  return useAsyncData<any>(
    "portal-data",
    () => requestFetch("/api/portal/data"),
    {
      default: () => ({
        student: null,
        enrollments: [],
        payments: [],
        certificates: [],
        resources: [],
        announcements: [],
        applications: [],
      }),
    },
  );
};
export const portalDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Africa/Nairobi",
      })
    : "To be confirmed";
export const portalMoney = (amount: unknown, currency = "KES") =>
  `${currency} ${Number(amount || 0).toLocaleString("en-KE")}`;
export const formMessage = (error: any) =>
  error?.data?.statusMessage ||
  error?.data?.message ||
  error?.message ||
  "Something went wrong. Please try again.";
