import React, { useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import ConnectionList from './components/ConnectionList'
import Terminal from './components/Terminal'
import SessionLogs from './components/SessionLogs'
import IPManagement from './components/IPManagement'
import WhitelistManagement from './components/WhitelistManagement'
import { checkAuth } from './services/api'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const verifyAuth = async () => {
      try {
        await checkAuth()
        setIsAuthenticated(true)
      } catch (error) {
        setIsAuthenticated(false)
      } finally {
        setLoading(false)
      }
    }
    verifyAuth()
  }, [])

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      Loading...
    </div>
  }

  return (
    <ConfigProvider theme={{
      token: {
        colorPrimary: '#1890ff',
      },
    }}>
      <Router>
        <Routes>
          <Route 
            path="/login" 
            element={isAuthenticated ? <Navigate to="/" /> : <Login onLogin={() => setIsAuthenticated(true)} />} 
          />
          <Route 
            path="/" 
            element={isAuthenticated ? <Dashboard onLogout={() => setIsAuthenticated(false)} /> : <Navigate to="/login" />} 
          >
            <Route index element={<ConnectionList />} />
            <Route path="connections" element={<ConnectionList />} />
            <Route path="whitelist" element={<WhitelistManagement />} />
            <Route path="ip-management" element={<IPManagement />} />
            <Route path="terminal/:id" element={<Terminal />} />
            <Route path="logs" element={<SessionLogs />} />
          </Route>
        </Routes>
      </Router>
    </ConfigProvider>
  )
}

export default App