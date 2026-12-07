"use client"

import { Suspense } from "react"
import InventoryPage from "./InventoryPage"

const Inventory = () => {
  return (
    <Suspense fallback=""><InventoryPage/></Suspense>
  )
}

export default Inventory