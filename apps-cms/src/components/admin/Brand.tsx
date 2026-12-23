import React from 'react'

export const Icon = () => (
  <span className="kv-brand__art">
    <img className="kv-brand__light" src="/brand/logo.png" alt="Kenvision" />
    <img className="kv-brand__dark" src="/brand/logo-white.png" alt="Kenvision" />
  </span>
)
export const Logo = () => (
  <div className="kv-brand">
    <Icon />
  </div>
)
export const BeforeLogin = () => <h1 className="kv-login-title">Staff sign-in</h1>
export const AfterLogin = () => (
  <p className="kv-login-note">
    Are you a student?{' '}
    <a href={`${process.env.SITE_URL || 'http://localhost:3000'}/login`}>Sign in here</a>
  </p>
)
