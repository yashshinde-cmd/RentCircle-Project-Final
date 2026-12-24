import React, { createContext, useContext, useState } from 'react'

const CompareContext = createContext(null)

export function CompareProvider({ children }) {
  const [items, setItems] = useState([])
  const [modalOpen, setModalOpen] = useState(false)

  const toggleCompare = (product) => {
    setItems((prev) => {
      const exists = prev.some((p) => p.id === product.id)
      if (exists) return prev.filter((p) => p.id !== product.id)
      if (prev.length >= 3) return [...prev.slice(1), product]
      return [...prev, product]
    })
  }

  const removeCompare = (id) => setItems((prev) => prev.filter((p) => p.id !== id))
  const clearCompare = () => setItems([])

  return (
    <CompareContext.Provider
      value={{ items, toggleCompare, removeCompare, clearCompare, modalOpen, setModalOpen }}
    >
      {children}
    </CompareContext.Provider>
  )
}

export function useCompare() {
  return useContext(CompareContext)
}
