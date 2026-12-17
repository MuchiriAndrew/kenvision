import React from 'react'

export const Icon = () => (
  <span className="kv-brand__art">
    <img className="kv-brand__light" src="/brand/logo.png" alt="Kenvision Techniks" />
    <img className="kv-brand__dark" src="/brand/logo-white.png" alt="Kenvision Techniks" />
  </span>
)
export const Logo = () => (
  <div className="kv-brand">
    <Icon />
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
