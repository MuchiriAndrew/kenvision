export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  if (!await guardForm(event,body)) return { success:true }
  return submitApplication(event,body)
})
