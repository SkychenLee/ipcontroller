import React from 'react'
import { Layout, Menu, Dropdown, Avatar } from 'antd'
import { UserOutlined, LogoutOutlined, ApiOutlined, FileTextOutlined, SecurityOutlined, SafetyOutlined } from '@ant-design/icons'
import { useNavigate, useLocation, Outlet } from 'react-router-dom'
import { logout } from '../services/api'

const { Header, Content, Sider } = Layout

function Dashboard({ onLogout }) {
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    try {
      await logout()
      onLogout()
      navigate('/login')
    } catch (error) {
      console.error('Logout failed:', error)
    }
  }

  const menuItems = [
    {
      key: '/connections',
      icon: <ApiOutlined />,
      label: 'SSH连接管理',
    },
    {
      key: '/whitelist',
      icon: <SafetyOutlined />,
      label: '统一白名单管理',
    },
    {
      key: '/ip-management',
      icon: <SecurityOutlined />,
      label: 'IP防火墙管理',
    },
    {
      key: '/logs',
      icon: <FileTextOutlined />,
      label: '会话日志',
    },
  ]

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ]

  const getSelectedKey = () => {
    const path = location.pathname
    if (path.includes('/terminal')) {
      return '/connections'
    }
    if (path.includes('/whitelist')) {
      return '/whitelist'
    }
    if (path.includes('/ip-management')) {
      return '/ip-management'
    }
    return path
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        background: '#001529'
      }}>
        <div style={{ color: 'white', fontSize: '18px', fontWeight: 'bold' }}>
          SSH Controller
        </div>
        <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
          <div style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}>
            <Avatar icon={<UserOutlined />} style={{ marginRight: 8 }} />
            <span style={{ color: 'white' }}>用户</span>
          </div>
        </Dropdown>
      </Header>
      <Layout>
        <Sider width={200} style={{ background: '#fff' }}>
          <Menu
            mode="inline"
            selectedKeys={[getSelectedKey()]}
            items={menuItems}
            onClick={({ key }) => navigate(key)}
            style={{ height: '100%', borderRight: 0 }}
          />
        </Sider>
        <Layout style={{ padding: '24px' }}>
          <Content
            style={{
              background: '#fff',
              padding: 24,
              margin: 0,
              minHeight: 280,
              borderRadius: '8px',
            }}
          >
            <Outlet />
          </Content>
        </Layout>
      </Layout>
    </Layout>
  )
}

export default Dashboard