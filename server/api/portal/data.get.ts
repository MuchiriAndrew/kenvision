export default defineEventHandler(async (event): Promise<any> => {
  const session = await requirePayloadSession(event);
  const { user, headers } = session;
  const origin = payloadOrigin(event);
  if (user.role !== "student")
    throw createError({
      statusCode: 403,
      statusMessage: "This account does not have a student portal.",
    });
  const studentId = session.student.id;
  try {
    const [
      students,
      payments,
      certificates,
      enrollments,
      announcements,
    ]: any[] = await Promise.all([
      $fetch<any>(
        `${origin}/api/students?where[id][equals]=${encodeURIComponent(studentId)}&depth=2&limit=1`,
        { headers },
      ),
      $fetch<any>(
        `${origin}/api/payments?where[student][equals]=${encodeURIComponent(studentId)}&sort=-createdAt&depth=1&limit=100`,
        { headers },
      ),
      $fetch<any>(
        `${origin}/api/certificates?where[student][equals]=${encodeURIComponent(studentId)}&sort=-issuedAt&depth=1&limit=100`,
        { headers },
      ),
      $fetch<any>(
        `${origin}/api/enrollments?where[student][equals]=${encodeURIComponent(studentId)}&depth=2&limit=100`,
        { headers },
      ),
      $fetch<any>(
        `${origin}/api/announcements?where[published][equals]=true&sort=-postedAt&depth=1&limit=100`,
        { headers },
      ),
    ]);
    const student = students.docs?.[0] || null;
    // Payload applies the student's course and extra-resource entitlements.
    const resources: any = await $fetch<any>(
      `${origin}/api/course-resources?where[published][equals]=true&sort=sortOrder&depth=1&limit=100`,
      { headers },
    );
    const downloadLink = (file: any) => {
      const id = file && typeof file === "object" ? file.id : file;
      return id
        ? { id, url: `/api/portal/files/${encodeURIComponent(String(id))}` }
        : null;
    };
    for (const resource of resources.docs || [])
      resource.file = downloadLink(resource.file);
    for (const certificate of certificates.docs || [])
      certificate.certificateFile = downloadLink(certificate.certificateFile);
    const applications: any = await $fetch<any>(`${origin}/api/applications/mine`, { headers });
    return {
      student,
      payments: payments.docs || [],
      certificates: certificates.docs || [],
      enrollments: enrollments.docs || [],
      resources: resources.docs || [],
      announcements: announcements.docs || [],
      applications: applications.docs || [],
    };
  } catch (error: any) {
    if (error?.statusCode) throw error;
    throw createError({
      statusCode: 502,
      statusMessage: "Student portal data is unavailable.",
    });
  }
});
