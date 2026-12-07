"use client"

import { Suspense } from 'react'
import LoginPage from './LoginPage'

const Login = () => {
  return (
    <Suspense fallback="">
      <LoginPage/>
    </Suspense>
  )
}

export default Login