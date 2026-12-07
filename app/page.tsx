"use client"

import { Suspense } from "react"
import HomePage from "./homePage"

const Home = () => {
  return (
    <Suspense fallback={""}>
      <HomePage/>
    </Suspense>
  )
}

export default Home