import React, { useState, useEffect } from 'react'
import { Table, Button, Modal, Form, Input, InputNumber, Select, Space, message, Popconfirm, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, PlayCircleOutlined, CheckCircleOutlined } from '@ant-design/icons'
import { getConnections, createConnection, updateConnection, deleteConnection, testSavedConnection } from '../services/api'

const { Option } = Select

function ConnectionList() {
  const [connections, setConnections] = useState([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [editingConnection, setEditingConnection] = useState(null)
  const [form] = Form.useForm()
  const [authType, setAuthType] = useState('password')

  useEffect(() => {
    fetchConnections()
  }, [])

  const fetchConnections = async () => {
    setLoading(true)
    try {
      const data = await getConnections()
      setConnections(data)
    } catch (error) {
      message.error('获取连接列表失败')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingConnection(null)
    setAuthType('password')
    form.resetFields()
    form.setFieldsValue({ port: 22, auth_type: 'password' })
    setModalVisible(true)
  }

  const handleEdit = (record) => {
    setEditingConnection(record)
    setAuthType(record.auth_type)
    form.setFieldsValue({
      name: record.name,
      host: record.host,
      port: record.port,
      username: record.username,
      auth_type: record.auth_type,
      password: '',
      private_key: '',
      private_key_passphrase: ''
    })
    setModalVisible(true)
  }

  const handleDelete = async (id) => {
    try {
      await deleteConnection(id)
      message.success('删除成功')
      fetchConnections()
    } catch (error) {
      message.error(error.response?.data?.detail || '删除失败')
    }
  }

  const handleTest = async (id) => {
    try {
      await testSavedConnection(id)
      message.success('连接测试成功')
    } catch (error) {
      message.error(error.response?.data?.detail || '连接测试失败')
    }
  }

  const handleSubmit = async (values) => {
    try {
      const data = { ...values }
      
      if (data.auth_type === 'temporary') {
        data.password = null
        data.private_key = null
        data.private_key_passphrase = null
      }
      
      if (editingConnection) {
        await updateConnection(editingConnection.id, data)
        message.success('更新成功')
      } else {
        await createConnection(data)
        message.success('创建成功')
      }
      
      setModalVisible(false)
      fetchConnections()
    } catch (error) {
      message.error(error.response?.data?.detail || '操作失败')
    }
  }

  const handleConnect = (id) => {
    window.open(`/terminal/${id}`, '_blank')
  }

  const columns = [
    {
      title: '名称',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '主机',
      dataIndex: 'host',
      key: 'host',
    },
    {
      title: '端口',
      dataIndex: 'port',
      key: 'port',
      width: 80,
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
    },
    {
      title: '认证方式',
      dataIndex: 'auth_type',
      key: 'auth_type',
      render: (auth_type) => {
        const typeMap = {
          password: { color: 'blue', text: '密码' },
          key: { color: 'green', text: '私钥' },
          temporary: { color: 'orange', text: '临时' },
        }
        const { color, text } = typeMap[auth_type] || { color: 'default', text: auth_type }
        return <Tag color={color}>{text}</Tag>
      },
    },
    {
      title: '最后使用',
      dataIndex: 'last_used_at',
      key: 'last_used_at',
      render: (date) => date ? new Date(date).toLocaleString() : '从未',
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Space>
          <Button
            type="primary"
            icon={<PlayCircleOutlined />}
            onClick={() => handleConnect(record.id)}
            size="small"
          >
            连接
          </Button>
          <Button
            icon={<CheckCircleOutlined />}
            onClick={() => handleTest(record.id)}
            size="small"
          >
            测试
          </Button>
          <Button
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
            size="small"
          >
            编辑
          </Button>
          <Popconfirm
            title="确定要删除此连接吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              danger
              icon={<DeleteOutlined />}
              size="small"
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreate}
        >
          新建连接
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={connections}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title={editingConnection ? '编辑连接' : '新建连接'}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Form.Item
            name="name"
            label="连接名称"
            rules={[{ required: true, message: '请输入连接名称' }]}
          >
            <Input placeholder="例如：生产服务器" />
          </Form.Item>

          <Form.Item
            name="host"
            label="主机地址"
            rules={[{ required: true, message: '请输入主机地址' }]}
          >
            <Input placeholder="例如：192.168.1.100 或 example.com" />
          </Form.Item>

          <Form.Item
            name="port"
            label="SSH端口"
            rules={[{ required: true, message: '请输入SSH端口' }]}
          >
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>

          <Form.Item
            name="username"
            label="用户名"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input placeholder="SSH登录用户名" />
          </Form.Item>

          <Form.Item
            name="auth_type"
            label="认证方式"
            rules={[{ required: true, message: '请选择认证方式' }]}
          >
            <Select onChange={(value) => setAuthType(value)}>
              <Option value="password">密码认证</Option>
              <Option value="key">私钥文件认证</Option>
              <Option value="temporary">临时输入（不保存）</Option>
            </Select>
          </Form.Item>

          {authType === 'password' && (
            <Form.Item
              name="password"
              label="密码"
              rules={editingConnection ? [] : [{ required: true, message: '请输入密码' }]}
            >
              <Input.Password placeholder="SSH登录密码" />
            </Form.Item>
          )}

          {authType === 'key' && (
            <>
              <Form.Item
                name="private_key"
                label="私钥"
                rules={editingConnection ? [] : [{ required: true, message: '请输入私钥内容' }]}
              >
                <Input.TextArea 
                  rows={6} 
                  placeholder="粘贴私钥内容（包括 -----BEGIN RSA PRIVATE KEY----- 和 -----END RSA PRIVATE KEY-----）"
                />
              </Form.Item>
              <Form.Item
                name="private_key_passphrase"
                label="私钥密码（可选）"
              >
                <Input.Password placeholder="如果私钥有密码保护，请输入" />
              </Form.Item>
            </>
          )}

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                {editingConnection ? '更新' : '创建'}
              </Button>
              <Button onClick={() => setModalVisible(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default ConnectionList