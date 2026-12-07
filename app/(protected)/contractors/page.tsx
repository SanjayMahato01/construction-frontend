"use client"
import { Suspense } from 'react'
import ContractorsPage from './ContractorPage'

const Contractor = () => {
  return (
    <Suspense fallback=""><ContractorsPage/></Suspense>
  )
}

export default Contractor