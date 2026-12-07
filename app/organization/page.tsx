"use client"

import { Suspense } from "react"
import OrganizationPage from "./OrganizationPage"

const Organization = () => {
  return (
    <Suspense fallback="">
      <OrganizationPage/>
    </Suspense>
  )
}

export default Organization