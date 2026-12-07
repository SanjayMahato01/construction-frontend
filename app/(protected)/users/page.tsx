"use client"

import { Suspense } from "react"
import UsersPage from './UsersPage';

const Users = () => {
  return (
    <Suspense fallback="">
      <UsersPage/>
    </Suspense>
  )
}

export default Users