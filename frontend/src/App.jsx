import React from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { Header } from './components/Header'
import { Footer } from './components/Footer'
import { CompareBar } from './components/CompareBar'
import { HomePage } from './pages/HomePage'
import { ExplorePage } from './pages/ExplorePage'
import { ProductDetailsPage } from './pages/ProductDetailsPage'
import { CheckoutPage } from './pages/CheckoutPage'
import { ConfirmationPage } from './pages/ConfirmationPage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { VerificationPage } from './pages/VerificationPage'
import { ProfilePage } from './pages/ProfilePage'
import { WishlistPage } from './pages/WishlistPage'
import { MessagesPage } from './pages/MessagesPage'
import { StudentDashboardPage } from './pages/StudentDashboardPage'
import { AddProductPage } from './pages/AddProductPage'
import { AdminPortalPage } from './pages/AdminPortalPage'

function PageWrap({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  )
}

export default function App() {
  const location = useLocation()
  const hideChrome = location.pathname === '/dashboard' || location.pathname.startsWith('/admin')

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-surface text-ink">
        {!hideChrome && <Header />}
        <main className="flex-1">
          <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<PageWrap><HomePage /></PageWrap>} />
              <Route path="/explore" element={<PageWrap><ExplorePage /></PageWrap>} />
              <Route path="/products/:id" element={<PageWrap><ProductDetailsPage /></PageWrap>} />
              <Route path="/checkout/:productId" element={<PageWrap><CheckoutPage /></PageWrap>} />
              <Route path="/confirmation/:bookingId" element={<PageWrap><ConfirmationPage /></PageWrap>} />
              <Route path="/login" element={<PageWrap><LoginPage /></PageWrap>} />
              <Route path="/register" element={<PageWrap><RegisterPage /></PageWrap>} />
              <Route path="/verification" element={<PageWrap><VerificationPage /></PageWrap>} />
              <Route path="/profile" element={<PageWrap><ProfilePage /></PageWrap>} />
              <Route path="/wishlist" element={<PageWrap><WishlistPage /></PageWrap>} />
              <Route path="/messages" element={<PageWrap><MessagesPage /></PageWrap>} />
              <Route path="/dashboard" element={<StudentDashboardPage />} />
              <Route path="/dashboard/add-product" element={<PageWrap><AddProductPage /></PageWrap>} />
              <Route path="/admin/login" element={<LoginPage adminMode />} />
              <Route path="/admin" element={<AdminPortalPage />} />
              <Route path="*" element={<PageWrap><HomePage /></PageWrap>} />
            </Routes>
          </AnimatePresence>
        </main>
        {!hideChrome && <Footer />}
        {!hideChrome && <CompareBar />}
      </div>
    </MotionConfig>
  )
}
