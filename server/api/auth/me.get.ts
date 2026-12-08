export default defineEventHandler(async (event) => {
  const { user, student } = await requirePayloadSession(event);
  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      name: user.fullName || user.email,
      student,
    },
  };
});
