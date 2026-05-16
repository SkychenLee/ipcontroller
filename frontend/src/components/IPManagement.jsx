import React, { useState, useEffect } from 'react'
import { 
  Card, 
  Select, 
  Button, 
  Table, 
  Tag, 
  Space, 
  Modal, 
  Form, 
  Input, 
  message, 
  Tabs, 
  Alert, 
  Statistic, 
  Row, 
  Col,
  Divider,
  Popconfirm
} from 'antd'
import { 
  PlusOutlined, 
  DeleteOutlined, 
  SafetyOutlined, 
  HistoryOutlined,
  WarningOutlined,
  CheckCircleOutlined
} from '@ant-design/icons'
import { 
  getConnections, 
  getFirewallStatus, 
  addIPRule, 
  removeIPRule, 
  bulkAddIPRules, 
  getSSHLogs, 
  blockAllSSHExceptWhitelist 
} from '../services/api'

function IPManagement() {
  const [connections, setConnections] = useState([])
  const [selectedConnection, setSelectedConnection] = useState(null)
  const [firewallStatus, setFirewallStatus] = useState(null)
  const [sshLogs, setSSHLogs] = useState(null)
  const [loadingStatus, setLoadingStatus] = useState(false)
  const [loadingLogs, setLoadingLogs] = useState(false)
  const [addRuleModalVisible, setAddRuleModalVisible] = useState(false)
  const [bulkAddModalVisible, setBulkAddModalVisible] = useState(false)
  const [whitelistOnlyModalVisible, setWhitelistOnlyModalVisible] = useState(false)
  const [addRuleForm] = Form.useForm()
  const [bulkAddForm] = Form.useForm()
  const [whitelistForm] = Form.useForm()

  useEffect(() => {
    fetchConnections()
  }, [])

  const fetchConnections = async () => {
    try {
      const data = await getConnections()
      setConnections(data)
      if (data.length > 0 && !selectedConnection) {
        setSelectedConnection(data[0].id)
      }
    } catch (error) {
      message.error('获取连接列表失败')
    }
  }

  useEffect(() => {
    if (selectedConnection) {
      fetchFirewallStatus()
      fetchSSHLogs()
    }
  }, [selectedConnection])

  const fetchFirewallStatus = async () => {
    setLoadingStatus(true)
    try {
      const status = await getFirewallStatus(selectedConnection)
      setFirewallStatus(status)
    } catch (error) {
      message.error(error.response?.data?.detail || '获取防火墙状态失败')
      setFirewallStatus(null)
    } finally {
      setLoadingStatus(false)
    }
  }

  const fetchSSHLogs = async () => {
    setLoadingLogs(true)
    try {
      const logs = await getSSHLogs(selectedConnection, 100)
      setSSHLogs(logs)
    } catch (error) {
      message.error(error.response?.data?.detail || '获取SSH日志失败')
      setSSHLogs(null)
    } finally {
      setLoadingLogs(false)
    }
  }

  const handleAddRule = async (values) => {
    try {
      await addIPRule(selectedConnection, values)
      message.success('规则添加成功')
      setAddRuleModalVisible(false)
      addRuleForm.resetFields()
      fetchFirewallStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '添加规则失败')
    }
  }

  const handleRemoveRule = async (record) => {
    try {
      await removeIPRule(selectedConnection, {
        ip_address: record.ip_address,
        action: record.action,
        port: record.port,
        protocol: record.protocol
      })
      message.success('规则删除成功')
      fetchFirewallStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '删除规则失败')
    }
  }

  const handleBulkAdd = async (values) => {
    try {
      const ipList = values.ip_addresses.split('\n').filter(ip => ip.trim())
      const result = await bulkAddIPRules(selectedConnection, {
        ip_addresses: ipList,
        action: values.action
      })
      
      if (result.failed > 0) {
        message.warning(`批量添加完成：成功 ${result.successful}，失败 ${result.failed}`)
      } else {
        message.success(`批量添加成功：共 ${result.successful} 条规则`)
      }
      
      setBulkAddModalVisible(false)
      bulkAddForm.resetFields()
      fetchFirewallStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '批量添加失败')
    }
  }

  const handleWhitelistOnly = async (values) => {
    try {
      const ipList = values.whitelist_ips.split('\n').filter(ip => ip.trim())
      await blockAllSSHExceptWhitelist(selectedConnection, ipList)
      message.success('白名单模式配置成功，其他IP将被阻止访问SSH')
      setWhitelistOnlyModalVisible(false)
      whitelistForm.resetFields()
      fetchFirewallStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '配置白名单失败')
    }
  }

  const rulesColumns = [
    {
      title: 'IP地址',
      dataIndex: 'ip_address',
      key: 'ip_address',
    },
    {
      title: '操作',
      dataIndex: 'action',
      key: 'action',
      render: (action) => (
        <Tag color={action === 'allow' ? 'green' : 'red'}>
          {action === 'allow' ? '允许' : '拒绝'}
        </Tag>
      ),
    },
    {
      title: '端口',
      dataIndex: 'port',
      key: 'port',
    },
    {
      title: '协议',
      dataIndex: 'protocol',
      key: 'protocol',
    },
    {
      title: '操作',
      key: 'action_btn',
      render: (_, record) => (
        <Popconfirm
          title="确定要删除此规则吗？"
          onConfirm={() => handleRemoveRule(record)}
          okText="确定"
          cancelText="取消"
        >
          <Button danger size="small" icon={<DeleteOutlined />}>
            删除
          </Button>
        </Popconfirm>
      ),
    },
  ]

  const logsColumns = [
    {
      title: 'IP地址',
      dataIndex: 'ip_address',
      key: 'ip_address',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => (
        <Tag color={status === 'failed' ? 'red' : status === 'success' ? 'green' : 'default'}>
          {status === 'failed' ? '失败' : status === 'success' ? '成功' : '未知'}
        </Tag>
      ),
    },
    {
      title: '用户',
      dataIndex: 'user',
      key: 'user',
      render: (user) => user || '-',
    },
    {
      title: '时间',
      dataIndex: 'attempt_time',
      key: 'attempt_time',
    },
  ]

  const tabItems = [
    {
      key: 'rules',
      label: '防火墙规则',
      icon: <SafetyOutlined />,
      children: (
        <div>
          <Alert
            message="防火墙管理"
            description="配置SSH访问的IP白名单和黑名单。注意：需要SSH连接具有root权限或sudo权限。"
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          
          {firewallStatus && (
            <Card style={{ marginBottom: 16 }}>
              <Row gutter={16}>
                <Col span={6}>
                  <Statistic
                    title="防火墙类型"
                    value={firewallStatus.firewall_type}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="状态"
                    value={firewallStatus.is_active ? '启用' : '禁用'}
                    valueStyle={{ color: firewallStatus.is_active ? '#3f8600' : '#cf1322' }}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="SSH端口"
                    value={firewallStatus.ssh_port}
                  />
                </Col>
                <Col span={6}>
                  <Statistic
                    title="规则数量"
                    value={firewallStatus.total_rules}
                  />
                </Col>
              </Row>
            </Card>
          )}
          
          <Space style={{ marginBottom: 16 }}>
            <Button 
              type="primary" 
              icon={<PlusOutlined />}
              onClick={() => setAddRuleModalVisible(true)}
            >
              添加规则
            </Button>
            <Button 
              icon={<PlusOutlined />}
              onClick={() => setBulkAddModalVisible(true)}
            >
              批量添加
            </Button>
            <Button 
              danger 
              icon={<WarningOutlined />}
              onClick={() => setWhitelistOnlyModalVisible(true)}
            >
              白名单模式
            </Button>
            <Button 
              icon={<CheckCircleOutlined />}
              onClick={fetchFirewallStatus}
              loading={loadingStatus}
            >
              刷新状态
            </Button>
          </Space>
          
          <Table
            columns={rulesColumns}
            dataSource={firewallStatus?.rules || []}
            rowKey={(record) => `${record.ip_address}-${record.action}`}
            loading={loadingStatus}
          />
        </div>
      ),
    },
    {
      key: 'logs',
      label: 'SSH登录日志',
      icon: <HistoryOutlined />,
      children: (
        <div>
          <Alert
            message="SSH登录监控"
            description="查看SSH服务器的登录尝试记录，包括成功和失败的尝试。"
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
          />
          
          {sshLogs && (
            <Card style={{ marginBottom: 16 }}>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic
                    title="总尝试次数"
                    value={sshLogs.total_attempts}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="失败尝试"
                    value={sshLogs.failed_attempts}
                    valueStyle={{ color: '#cf1322' }}
                  />
                </Col>
                <Col span={8}>
                  <Statistic
                    title="成功登录"
                    value={sshLogs.successful_attempts}
                    valueStyle={{ color: '#3f8600' }}
                  />
                </Col>
              </Row>
            </Card>
          )}
          
          <Button 
            icon={<CheckCircleOutlined />}
            onClick={fetchSSHLogs}
            loading={loadingLogs}
            style={{ marginBottom: 16 }}
          >
            刷新日志
          </Button>
          
          <Table
            columns={logsColumns}
            dataSource={sshLogs?.logs || []}
            rowKey={(record, index) => `${record.ip_address}-${index}`}
            loading={loadingLogs}
          />
        </div>
      ),
    },
  ]

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Form layout="inline">
          <Form.Item label="选择服务器">
            <Select
              style={{ width: 300 }}
              value={selectedConnection}
              onChange={setSelectedConnection}
              placeholder="选择要管理的SSH服务器"
            >
              {connections.map(conn => (
                <Select.Option key={conn.id} value={conn.id}>
                  {conn.name} ({conn.host}:{conn.port})
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Card>
      
      {selectedConnection ? (
        <Tabs items={tabItems} />
      ) : (
        <Alert
          message="请选择SSH服务器"
          description="请先选择一个SSH服务器连接来管理其防火墙规则。"
          type="warning"
          showIcon
        />
      )}
      
      <Modal
        title="添加防火墙规则"
        open={addRuleModalVisible}
        onCancel={() => setAddRuleModalVisible(false)}
        footer={null}
      >
        <Form form={addRuleForm} onFinish={handleAddRule} layout="vertical">
          <Form.Item
            name="ip_address"
            label="IP地址/CIDR"
            rules={[{ required: true, message: '请输入IP地址' }]}
          >
            <Input placeholder="例如：192.168.1.100 或 10.0.0.0/24" />
          </Form.Item>
          
          <Form.Item
            name="action"
            label="操作"
            rules={[{ required: true, message: '请选择操作' }]}
          >
            <Select placeholder="选择操作">
              <Select.Option value="allow">允许</Select.Option>
              <Select.Option value="deny">拒绝</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="port"
            label="端口"
            initialValue={22}
          >
            <Input type="number" placeholder="默认22" />
          </Form.Item>
          
          <Form.Item
            name="protocol"
            label="协议"
            initialValue="tcp"
          >
            <Select>
              <Select.Option value="tcp">TCP</Select.Option>
              <Select.Option value="udp">UDP</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item
            name="comment"
            label="备注"
          >
            <Input placeholder="规则备注（可选）" />
          </Form.Item>
          
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              添加规则
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      
      <Modal
        title="批量添加IP规则"
        open={bulkAddModalVisible}
        onCancel={() => setBulkAddModalVisible(false)}
        footer={null}
      >
        <Form form={bulkAddForm} onFinish={handleBulkAdd} layout="vertical">
          <Form.Item
            name="ip_addresses"
            label="IP地址列表"
            rules={[{ required: true, message: '请输入IP地址' }]}
          >
            <Input.TextArea 
              rows={6}
              placeholder="每行一个IP地址，例如：&#10;192.168.1.100&#10;10.0.0.0/24&#10;172.16.0.1"
            />
          </Form.Item>
          
          <Form.Item
            name="action"
            label="操作"
            rules={[{ required: true, message: '请选择操作' }]}
          >
            <Select placeholder="选择操作">
              <Select.Option value="allow">允许</Select.Option>
              <Select.Option value="deny">拒绝</Select.Option>
            </Select>
          </Form.Item>
          
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              批量添加
            </Button>
          </Form.Item>
        </Form>
      </Modal>
      
      <Modal
        title="配置白名单模式"
        open={whitelistOnlyModalVisible}
        onCancel={() => setWhitelistOnlyModalVisible(false)}
        footer={null}
      >
        <Alert
          message="警告"
          description="此操作将阻止所有IP访问SSH，仅允许白名单中的IP。请确保您的当前IP在白名单中！"
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
        
        <Form form={whitelistForm} onFinish={handleWhitelistOnly} layout="vertical">
          <Form.Item
            name="whitelist_ips"
            label="白名单IP列表"
            rules={[{ required: true, message: '请输入白名单IP' }]}
          >
            <Input.TextArea 
              rows={6}
              placeholder="每行一个IP地址，例如：&#10;192.168.1.100&#10;10.0.0.0/24&#10;172.16.0.1&#10;请确保包含您当前的IP地址！"
            />
          </Form.Item>
          
          <Form.Item>
            <Button type="primary" danger htmlType="submit" block>
              启用白名单模式
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default IPManagement