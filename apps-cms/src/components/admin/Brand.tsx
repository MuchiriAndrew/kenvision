import React from 'react'

export const Icon = () => (
  <svg className="kv-brand__mark" viewBox="0 0 48 48" aria-label="Kenvision" role="img">
    <rect width="48" height="48" rx="10" fill="#2F3C9A" />
    <path d="M13 11v26h6V25l12 12h8L24 22l14-11h-9L19 20v-9z" fill="white" />
    <path d="M35 7h6v6h-6z" fill="#E3262E" />
  </svg>
)
export const Logo = () => (
  <div className="kv-brand">
    <Icon />
    <span className="kv-brand__name">
      Kenvision<small>TECHNIKS · CMS</small>
    </span>
  </div>
)
export const BeforeLogin = () => (
  <p className="kv-login-note">
    Staff sign-in. Students sign in at{' '}
    <a href={`${process.env.SITE_URL || 'http://localhost:3000'}/login`}>
      kenvisiontechniks.com/login
    </a>
    .
  </p>
)
