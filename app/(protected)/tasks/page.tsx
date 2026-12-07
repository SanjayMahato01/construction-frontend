"use client"

import { Suspense } from "react"
import TasksBoardPage from "./taskPage"

const Task = () => {
  return (
    <Suspense fallback=""><TasksBoardPage /></Suspense>
  )
}

export default Task