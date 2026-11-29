import { useState } from 'react'
import { AppContext } from './context'

export function AppProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  return <AppContext.Provider value={{ sidebarOpen, setSidebarOpen }}>{children}</AppContext.Provider>
}

