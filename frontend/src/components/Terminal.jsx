import React, { useEffect, useRef } from 'react'
import { useParams, useNavigate, message } from 'react-router-dom'
import { Button, Alert } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { Terminal } from 'xterm'
import { FitAddon } from 'xterm-addon-fit'
import { WebLinksAddon } from 'xterm-addon-web-links'
import WebSocketService from '../services/websocket'
import 'xterm/css/xterm.css'

function TerminalComponent() {
  const { id } = useParams()
  const navigate = useNavigate()
  const terminalRef = useRef(null)
  const terminalInstance = useRef(null)
  const wsService = useRef(null)
  const fitAddon = useRef(null)

  useEffect(() => {
    if (!terminalRef.current) return

    const terminal = new Terminal({
      theme: {
        background: '#1e1e1e',
        foreground: '#ffffff',
        cursor: '#ffffff',
        selection: 'rgba(255, 255, 255, 0.3)',
        black: '#000000',
        red: '#e06060',
        green: '#60e060',
        yellow: '#e0e060',
        blue: '#6060e0',
        magenta: '#e060e0',
        cyan: '#60e0e0',
        white: '#e0e0e0',
        brightBlack: '#000000',
        brightRed: '#e06060',
        brightGreen: '#60e060',
        brightYellow: '#e0e0e0',
        brightBlue: '#6060e0',
        brightMagenta: '#e060e0',
        brightCyan: '#60e0e0',
        brightWhite: '#ffffff',
      },
      fontFamily: 'Monaco, Menlo, "Courier New", monospace',
      fontSize: 14,
      cursorBlink: true,
      cursorStyle: 'block',
      scrollback: 10000,
    })

    fitAddon.current = new FitAddon()
    terminal.loadAddon(fitAddon.current)

    const webLinksAddon = new WebLinksAddon()
    terminal.loadAddon(webLinksAddon)

    terminal.open(terminalRef.current)
    fitAddon.current.fit()

    terminalInstance.current = terminal

    wsService.current = new WebSocketService()

    wsService.current.connect(id)
      .then(() => {
        message.success('SSH连接已建立')
      })
      .catch((error) => {
        message.error('连接失败: ' + error.message)
        setTimeout(() => navigate('/connections'), 2000)
      })

    wsService.current.on('output', (data) => {
      terminal.write(data.data)
    })

    wsService.current.on('connected', () => {
      terminal.write('\x1b[32mConnected to SSH server\x1b[0m\r\n')
    })

    wsService.current.on('error', (data) => {
      terminal.write('\x1b[31mError: ' + data.message + '\x1b[0m\r\n')
    })

    wsService.current.on('close', (data) => {
      terminal.write('\r\n\x1b[33mConnection closed: ' + data.reason + '\x1b[0m\r\n')
    })

    terminal.onData((data) => {
      wsService.current.sendInput(data)
    })

    terminal.onResize(({ cols, rows }) => {
      wsService.current.resize(rows, cols)
    })

    const resizeObserver = new ResizeObserver(() => {
      if (fitAddon.current) {
        fitAddon.current.fit()
        const dims = fitAddon.current.proposeDimensions()
        if (dims && wsService.current.isConnected()) {
          wsService.current.resize(dims.rows, dims.cols)
        }
      }
    })

    resizeObserver.observe(terminalRef.current)

    return () => {
      resizeObserver.disconnect()
      if (wsService.current) {
        wsService.current.disconnect()
      }
      if (terminalInstance.current) {
        terminalInstance.current.dispose()
      }
    }
  }, [id, navigate])

  const handleBack = () => {
    navigate('/connections')
  }

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button icon={<ArrowLeftOutlined />} onClick={handleBack}>
          返回连接列表
        </Button>
      </div>
      
      <Alert
        message="提示"
        description="此终端窗口为实时SSH连接，所有操作将直接在远程服务器执行。请谨慎操作。"
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
      />

      <div 
        ref={terminalRef}
        className="terminal-container"
        style={{
          width: '100%',
          height: 'calc(100vh - 200px)',
          backgroundColor: '#1e1e1e',
          padding: '10px',
          borderRadius: '4px',
          overflow: 'hidden'
        }}
      />
    </div>
  )
}

export default TerminalComponent