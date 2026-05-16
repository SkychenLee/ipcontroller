import React, { useState, useEffect } from 'react'
import {
  Card,
  Table,
  Checkbox,
  Button,
  Space,
  Modal,
  Form,
  Input,
  message,
  Alert,
  Tag,
  Statistic,
  Row,
  Col,
  Divider,
  Tooltip,
  Badge,
  Progress
} from 'antd'
import {
  PlusOutlined,
  DeleteOutlined,
  SafetyOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  ReloadOutlined,
  LockOutlined
} from '@ant-design/icons'
import {
  getAllServersWhitelistStatus,
  batchAddWhitelist,
  batchRemoveWhitelist,
  enableWhitelistModeForServers
} from '../services/api'

function WhitelistManagement() {
  const [serversStatus, setServersStatus] = useState([])
  const [selectedServers, setSelectedServers] = useState([])
  const [loading, setLoading] = useState(false)
  const [addModalVisible, setAddModalVisible] = useState(false)
  const [removeModalVisible, setRemoveModalVisible] = useState(false)
  const [whitelistModeModalVisible, setWhitelistModeModalVisible] = useState(false)
  const [resultModalVisible, setResultModalVisible] = useState(false)
  const [operationResult, setOperationResult] = useState(null)
  const [addForm] = Form.useForm()
  const [removeForm] = Form.useForm()
  const [whitelistModeForm] = Form.useForm()

  useEffect(() => {
    fetchServersStatus()
  }, [])

  const fetchServersStatus = async () => {
    setLoading(true)
    try {
      const status = await getAllServersWhitelistStatus()
      setServersStatus(status)
      message.success('服务器状态已更新')
    } catch (error) {
      message.error(error.response?.data?.detail || '获取服务器状态失败')
    } finally {
      setLoading(false)
    }
  }

  const handleSelectAll = () => {
    setSelectedServers(serversStatus.map(s => s.connection_id))
  }

  const handleClearSelection = () => {
    setSelectedServers([])
  }

  const handleBatchAdd = async (values) => {
    if (selectedServers.length === 0) {
      message.warning('请先选择要应用的服务器')
      return
    }

    const ipList = values.ip_addresses.split('\n').filter(ip => ip.trim())
    
    try {
      const result = await batchAddWhitelist({
        connection_ids: selectedServers,
        ip_addresses: ipList,
        comment: values.comment
      })
      
      setOperationResult(result)
      setResultModalVisible(true)
      
      if (result.failed_servers === 0) {
        message.success(`批量添加成功！应用到 ${result.successful_servers} 个服务器`)
      } else {
        message.warning(`部分成功：${result.successful_servers} 个服务器成功，${result.failed_servers} 个失败`)
      }
      
      setAddModalVisible(false)
      addForm.resetFields()
      fetchServersStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '批量添加失败')
    }
  }

  const handleBatchRemove = async (values) => {
    if (selectedServers.length === 0) {
      message.warning('请先选择要应用的服务器')
      return
    }

    const ipList = values.ip_addresses.split('\n').filter(ip => ip.trim())
    
    try {
      const result = await batchRemoveWhitelist({
        connection_ids: selectedServers,
        ip_addresses: ipList
      })
      
      setOperationResult(result)
      setResultModalVisible(true)
      
      if (result.failed_servers === 0) {
        message.success(`批量移除成功！应用到 ${result.successful_servers} 个服务器`)
      } else {
        message.warning(`部分成功：${result.successful_servers} 个服务器成功，${result.failed_servers} 个失败`)
      }
      
      setRemoveModalVisible(false)
      removeForm.resetFields()
      fetchServersStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '批量移除失败')
    }
  }

  const handleEnableWhitelistMode = async (values) => {
    if (selectedServers.length === 0) {
      message.warning('请先选择要应用的服务器')
      return
    }

    const ipList = values.whitelist_ips.split('\n').filter(ip => ip.trim())
    
    try {
      const result = await enableWhitelistModeForServers(selectedServers, ipList)
      
      setOperationResult({
        total_servers: result.total_servers,
        successful_servers: result.successful_servers,
        failed_servers: result.failed_servers,
        results: result.results
      })
      setResultModalVisible(true)
      
      if (result.failed_servers === 0) {
        message.success(`白名单模式已启用！应用到 ${result.successful_servers} 个服务器`)
      } else {
        message.warning(`部分成功：${result.successful_servers} 个服务器成功，${result.failed_servers} 个失败`)
      }
      
      setWhitelistModeModalVisible(false)
      whitelistModeForm.resetFields()
      fetchServersStatus()
    } catch (error) {
      message.error(error.response?.data?.detail || '启用白名单模式失败')
    }
  }

  const columns = [
    {
      title: '选择',
      width: 60,
      render: (_, record) => (
        <Checkbox
          checked={selectedServers.includes(record.connection_id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedServers([...selectedServers, record.connection_id])
            } else {
              setSelectedServers(selectedServers.filter(id => id !== record.connection_id))
            }
          }}
        />
      ),
    },
    {
      title: '服务器名称',
      dataIndex: 'connection_name',
      key: 'connection_name',
    },
    {
      title: '主机地址',
      dataIndex: 'host',
      key: 'host',
    },
    {
      title: '防火墙类型',
      dataIndex: 'firewall_type',
      key: 'firewall_type',
      render: (type) => (
        <Tag color={type === 'ufw' ? 'blue' : type === 'iptables' ? 'green' : type === 'firewalld' ? 'orange' : 'default'}>
          {type.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'is_active',
      key: 'is_active',
      render: (active) => (
        <Badge status={active ? 'success' : 'error'} text={active ? '启用' : '禁用'} />
      ),
    },
    {
      title: '白名单数量',
      dataIndex: 'whitelist_count',
      key: 'whitelist_count',
      render: (count) => (
        <Tag color={count > 0 ? 'green' : 'red'}>
          {count} 个IP
        </Tag>
      ),
    },
    {
      title: '当前白名单',
      dataIndex: 'whitelist_ips',
      key: 'whitelist_ips',
      render: (ips) => (
        <div style={{ maxHeight: '60px', overflow: 'auto' }}>
          {ips.length > 0 ? (
            ips.slice(0, 5).map(ip => (
              <Tag key={ip} style={{ marginBottom: '4px' }}>{ip}</Tag>
            ))
          ) : (
            <Tag color="red">无白名单</Tag>
          )}
          {ips.length > 5 && (
            <Tooltip title={ips.join('\n')}>
              <Tag color="blue">+{ips.length - 5} 更多</Tag>
            </Tooltip>
          )}
        </div>
      ),
    },
  ]

  return (
    <div>
      <Alert
        message="统一白名单管理"
        description="选择多个服务器，一次性添加或移除SSH访问白名单。所有操作将同时应用到选中的服务器。"
        type="info"
        showIcon
        icon={<SafetyOutlined />}
        style={{ marginBottom: 16 }}
      />

      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="总服务器数"
              value={serversStatus.length}
              suffix="台"
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="已选择"
              value={selectedServers.length}
              suffix="台"
              valueStyle={{ color: selectedServers.length > 0 ? '#3f8600' : '#999' }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="防火墙启用"
              value={serversStatus.filter(s => s.is_active).length}
              suffix="台"
              valueStyle={{ color: '#3f8600' }}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="有白名单"
              value={serversStatus.filter(s => s.whitelist_count > 0).length}
              suffix="台"
              valueStyle={{ color: '#3f8600' }}
            />
          </Col>
        </Row>
      </Card>

      <Card style={{ marginBottom: 16 }}>
        <Space>
          <Button onClick={handleSelectAll}>
            全选
          </Button>
          <Button onClick={handleClearSelection}>
            清空选择
          </Button>
          <Divider type="vertical" />
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => setAddModalVisible(true)}
            disabled={selectedServers.length === 0}
          >
            批量添加白名单
          </Button>
          <Button 
            danger
            icon={<DeleteOutlined />}
            onClick={() => setRemoveModalVisible(true)}
            disabled={selectedServers.length === 0}
          >
            批量移除白名单
          </Button>
          <Button 
            icon={<LockOutlined />}
            onClick={() => setWhitelistModeModalVisible(true)}
            disabled={selectedServers.length === 0}
          >
            启用白名单模式
          </Button>
          <Divider type="vertical" />
          <Button 
            icon={<ReloadOutlined />}
            onClick={fetchServersStatus}
            loading={loading}
          >
            刷新状态
          </Button>
        </Space>
      </Card>

      {selectedServers.length > 0 && (
        <Alert
          message={`已选择 ${selectedServers.length} 台服务器`}
          description="以下操作将同时应用到所有选中的服务器"
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}

      <Table
        columns={columns}
        dataSource={serversStatus}
        rowKey="connection_id"
        loading={loading}
        pagination={false}
      />

      <Modal
        title="批量添加SSH白名单"
        open={addModalVisible}
        onCancel={() => setAddModalVisible(false)}
        footer={null}
        width={600}
      >
        <Alert
          message={`将应用到 ${selectedServers.length} 台服务器`}
          description="每个IP将添加到所有选中服务器的SSH白名单（端口22）"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Form form={addForm} onFinish={handleBatchAdd} layout="vertical">
          <Form.Item
            name="ip_addresses"
            label="白名单IP地址"
            rules={[{ required: true, message: '请输入IP地址' }]}
          >
            <Input.TextArea
              rows={8}
              placeholder="每行一个IP地址，支持CIDR格式：&#10;192.168.1.100&#10;10.0.0.0/24&#10;172.16.0.1"
            />
          </Form.Item>

          <Form.Item
            name="comment"
            label="备注说明"
          >
            <Input placeholder="例如：公司内网、合作伙伴IP等" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" block size="large">
              批量添加到 {selectedServers.length} 台服务器
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="批量移除SSH白名单"
        open={removeModalVisible}
        onCancel={() => setRemoveModalVisible(false)}
        footer={null}
        width={600}
      >
        <Alert
          message={`将从 ${selectedServers.length} 台服务器移除`}
          description="指定的IP将从所有选中服务器的SSH白名单中移除"
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Form form={removeForm} onFinish={handleBatchRemove} layout="vertical">
          <Form.Item
            name="ip_addresses"
            label="要移除的IP地址"
            rules={[{ required: true, message: '请输入IP地址' }]}
          >
            <Input.TextArea
              rows={8}
              placeholder="每行一个IP地址：&#10;192.168.1.100&#10;10.0.0.0/24&#10;172.16.0.1"
            />
          </Form.Item>

          <Form.Item>
            <Button danger htmlType="submit" block size="large">
              从 {selectedServers.length} 台服务器移除
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="启用白名单模式（仅允许白名单访问SSH）"
        open={whitelistModeModalVisible}
        onCancel={() => setWhitelistModeModalVisible(false)}
        footer={null}
        width={600}
      >
        <Alert
          message="警告：此操作将阻止所有非白名单IP访问SSH"
          description={`应用到 ${selectedServers.length} 台服务器。请确保您的当前IP在白名单中！`}
          type="error"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 16 }}
        />

        <Form form={whitelistModeForm} onFinish={handleEnableWhitelistMode} layout="vertical">
          <Form.Item
            name="whitelist_ips"
            label="允许访问SSH的白名单IP"
            rules={[{ required: true, message: '请输入白名单IP' }]}
          >
            <Input.TextArea
              rows={8}
              placeholder="每行一个IP地址，请务必包含您当前访问的IP：&#10;192.168.1.100&#10;10.0.0.0/24&#10;172.16.0.1"
            />
          </Form.Item>

          <Form.Item>
            <Button type="primary" danger htmlType="submit" block size="large">
              启用白名单模式（应用到 {selectedServers.length} 台服务器）
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="操作结果"
        open={resultModalVisible}
        onCancel={() => setResultModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setResultModalVisible(false)}>
            关闭
          </Button>,
          <Button key="refresh" type="primary" onClick={() => {
            setResultModalVisible(false)
            fetchServersStatus()
          }}>
            刷新状态
          </Button>
        ]}
        width={800}
      >
        {operationResult && (
          <div>
            <Row gutter={16} style={{ marginBottom: 16 }}>
              <Col span={8}>
                <Statistic
                  title="总服务器"
                  value={operationResult.total_servers}
                  suffix="台"
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="成功"
                  value={operationResult.successful_servers}
                  suffix="台"
                  valueStyle={{ color: '#3f8600' }}
                />
              </Col>
              <Col span={8}>
                <Statistic
                  title="失败"
                  value={operationResult.failed_servers}
                  suffix="台"
                  valueStyle={{ color: '#cf1322' }}
                />
              </Col>
            </Row>

            {operationResult.results && (
              <Table
                dataSource={operationResult.results}
                rowKey="connection_id"
                pagination={false}
                columns={[
                  {
                    title: '服务器',
                    dataIndex: 'connection_name',
                    key: 'connection_name',
                  },
                  {
                    title: '主机',
                    dataIndex: 'host',
                    key: 'host',
                  },
                  {
                    title: '状态',
                    dataIndex: 'success',
                    key: 'success',
                    render: (success) => (
                      <Tag color={success ? 'green' : 'red'}>
                        {success ? '成功' : '失败'}
                      </Tag>
                    ),
                  },
                  {
                    title: '成功IP',
                    dataIndex: 'successful_ips',
                    key: 'successful_ips',
                    render: (count) => count || '-',
                  },
                  {
                    title: '失败IP',
                    dataIndex: 'failed_ips',
                    key: 'failed_ips',
                    render: (count) => count || '-',
                  },
                  {
                    title: '错误信息',
                    dataIndex: 'errors',
                    key: 'errors',
                    render: (errors) => (
                      errors && errors.length > 0 ? (
                        <div style={{ maxHeight: '60px', overflow: 'auto' }}>
                          {errors.map((err, idx) => (
                            <div key={idx} style={{ color: '#cf1322', fontSize: '12px' }}>
                              {err}
                            </div>
                          ))}
                        </div>
                      ) : '-'
                    ),
                  },
                ]}
              />
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}

export default WhitelistManagement