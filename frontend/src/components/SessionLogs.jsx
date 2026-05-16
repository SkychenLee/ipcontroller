import React, { useState, useEffect } from 'react'
import { Table, Modal, Descriptions, Tag, Button, message } from 'antd'
import { EyeOutlined } from '@ant-design/icons'
import { getSessionLogs, getSessionLogDetail } from '../services/api'

function SessionLogs() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(false)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [selectedLog, setSelectedLog] = useState(null)

  useEffect(() => {
    fetchLogs()
  }, [])

  const fetchLogs = async () => {
    setLoading(true)
    try {
      const data = await getSessionLogs()
      setLogs(data)
    } catch (error) {
      message.error('获取日志失败')
    } finally {
      setLoading(false)
    }
  }

  const handleViewDetail = async (id) => {
    try {
      const data = await getSessionLogDetail(id)
      setSelectedLog(data)
      setDetailModalVisible(true)
    } catch (error) {
      message.error('获取日志详情失败')
    }
  }

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: 80,
    },
    {
      title: '连接ID',
      dataIndex: 'connection_id',
      key: 'connection_id',
      width: 100,
    },
    {
      title: '开始时间',
      dataIndex: 'session_start',
      key: 'session_start',
      render: (time) => new Date(time).toLocaleString(),
    },
    {
      title: '结束时间',
      dataIndex: 'session_end',
      key: 'session_end',
      render: (time) => time ? new Date(time).toLocaleString() : '-',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status) => {
        const statusMap = {
          active: { color: 'processing', text: '活跃' },
          closed: { color: 'success', text: '已关闭' },
          error: { color: 'error', text: '错误' },
        }
        const { color, text } = statusMap[status] || { color: 'default', text: status }
        return <Tag color={color}>{text}</Tag>
      },
    },
    {
      title: '操作',
      key: 'action',
      render: (_, record) => (
        <Button
          type="link"
          icon={<EyeOutlined />}
          onClick={() => handleViewDetail(record.id)}
        >
          查看详情
        </Button>
      ),
    },
  ]

  return (
    <div>
      <Table
        columns={columns}
        dataSource={logs}
        rowKey="id"
        loading={loading}
      />

      <Modal
        title="会话日志详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        {selectedLog && (
          <Descriptions bordered column={1}>
            <Descriptions.Item label="会话ID">
              {selectedLog.id}
            </Descriptions.Item>
            <Descriptions.Item label="连接ID">
              {selectedLog.connection_id}
            </Descriptions.Item>
            <Descriptions.Item label="开始时间">
              {new Date(selectedLog.session_start).toLocaleString()}
            </Descriptions.Item>
            <Descriptions.Item label="结束时间">
              {selectedLog.session_end ? new Date(selectedLog.session_end).toLocaleString() : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={selectedLog.status === 'active' ? 'processing' : 'success'}>
                {selectedLog.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="执行的命令">
              {selectedLog.commands_executed ? (
                <pre style={{ 
                  backgroundColor: '#f5f5f5', 
                  padding: '8px', 
                  borderRadius: '4px',
                  maxHeight: '200px',
                  overflow: 'auto'
                }}>
                  {JSON.stringify(JSON.parse(selectedLog.commands_executed), null, 2)}
                </pre>
              ) : '无'}
            </Descriptions.Item>
            <Descriptions.Item label="输出日志">
              {selectedLog.output_log ? (
                <pre style={{ 
                  backgroundColor: '#f5f5f5', 
                  padding: '8px', 
                  borderRadius: '4px',
                  maxHeight: '400px',
                  overflow: 'auto',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all'
                }}>
                  {selectedLog.output_log}
                </pre>
              ) : '无'}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  )
}

export default SessionLogs