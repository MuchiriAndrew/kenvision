export type MailMode = 'smtp' | 'resend' | 'console'
export function emailMode(env:Record<string,string|undefined>=process.env):MailMode {
  const selected=env.EMAIL_TRANSPORT || (env.SMTP_HOST ? 'smtp' : env.RESEND_API_KEY ? 'resend' : 'console')
  if(!['smtp','resend','console'].includes(selected))throw new Error('Choose a supported email transport.')
  return selected as MailMode
}
export function smtpOptions(env:Record<string,string|undefined>=process.env) {
  const port=Number(env.SMTP_PORT || 465)
  if(!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASSWORD || !env.EMAIL_FROM || ![465,587].includes(port))throw new Error('Complete the SMTP host, TLS port, mailbox credentials and sender address.')
  return {host:env.SMTP_HOST,port,secure:port===465,requireTLS:port===587,auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD},tls:{minVersion:'TLSv1.2' as const,rejectUnauthorized:true,servername:env.SMTP_HOST},connectionTimeout:15000,greetingTimeout:15000,socketTimeout:30000}
}
