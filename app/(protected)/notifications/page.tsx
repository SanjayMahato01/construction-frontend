"use client"

import { Suspense } from "react"
import NotificationsPage from "./NotificationPage"

const Notifications = () => {
  return (
    <Suspense fallback=""><NotificationsPage/></Suspense>
  )
}

export default Notifications