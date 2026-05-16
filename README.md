# SSH Controller

基于Web的SSH连接管理系统，支持实时终端交互和会话日志审计。

## 功能特性

- ✅ **用户认证系统**: 用户注册、登录、Session管理
- ✅ **SSH连接管理**: 创建、编辑、删除、测试SSH连接配置
- ✅ **多种认证方式**: 支持密码认证、私钥文件认证、临时输入
- ✅ **凭据加密存储**: 使用AES-256加密存储SSH密码和私钥
- ✅ **Web终端**: 实时SSH终端交互（xterm.js）
- ✅ **会话日志**: 记录所有SSH会话，支持审计和回溯

## 技术架构

### 后端
- **框架**: FastAPI (Python)
- **数据库**: SQLite + SQLAlchemy ORM
- **SSH库**: paramiko
- **加密**: cryptography (AES-256)
- **认证**: Session Cookie + bcrypt

### 前端
- **框架**: React 18
- **构建工具**: Vite
- **UI组件**: Ant Design
- **终端**: xterm.js + xterm-addon-fit
- **路由**: react-router-dom

## 项目结构

```
ipcontroller/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI应用入口
│   │   ├── config.py            # 配置管理
│   │   ├── database.py          # 数据库连接
│   │   ├── models/              # ORM模型
│   │   │   ├── user.py
│   │   │   ├── ssh_connection.py
│   │   │   └── session_log.py
│   │   ├── schemas/             # Pydantic验证模型
│   │   ├── api/                 # API路由
│   │   │   ├── auth.py          # 用户认证
│   │   │   ├── connections.py   # SSH连接管理
│   │   │   ├── terminal.py      # WebSocket终端
│   │   │   ├── logs.py          # 日志查询
│   │   ├── services/            # 业务逻辑
│   │   │   ├── auth_service.py
│   │   │   ├── ssh_service.py
│   │   │   ├── crypto_service.py
│   │   │   ├── log_service.py
│   │   └── utils/
│   ├── requirements.txt
│   └── .env                     # 环境变量配置
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Login.jsx        # 登录页面
│   │   │   ├── Dashboard.jsx    # 主页面布局
│   │   │   ├── ConnectionList.jsx # 连接管理
│   │   │   ├── Terminal.jsx     # Web终端
│   │   │   └── SessionLogs.jsx  # 日志查看
│   │   ├── services/
│   │   │   ├── api.js           # API调用
│   │   │   ├── websocket.js     # WebSocket服务
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
│   └── index.html
└── README.md
```

## 快速开始

### 1. 环境准备

确保已安装：
- Python 3.8+
- Node.js 16+
- npm 或 yarn

### 2. 后端安装和启动

```bash
cd backend

# 安装Python依赖
pip install -r requirements.txt

# 配置环境变量（编辑 .env 文件）
# 修改 SECRET_KEY, ENCRYPTION_KEY, SESSION_SECRET 为安全密钥

# 启动后端服务
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

后端服务将在 http://localhost:8000 启动

### 3. 前端安装和启动

```bash
cd frontend

# 安装前端依赖
npm install

# 启动开发服务器
npm run dev
```

前端服务将在 http://localhost:5173 启动

### 4. 访问系统

打开浏览器访问：http://localhost:5173

- 第一次使用需要注册用户账号
- 登录后即可创建SSH连接配置
- 点击"连接"按钮打开Web终端

## 使用说明

### 创建SSH连接

1. 点击"新建连接"按钮
2. 填写连接信息：
   - **连接名称**: 自定义名称（如：生产服务器）
   - **主机地址**: SSH服务器IP或域名
   - **SSH端口**: 默认22
   - **用户名**: SSH登录用户名
   - **认证方式**: 选择以下之一：
     - **密码认证**: 输入SSH密码
     - **私钥文件认证**: 粘贴私钥内容（可包含私钥密码）
     - **临时输入**: 不保存凭据，连接时手动输入
3. 点击"创建"保存

### 测试连接

点击"测试"按钮验证SSH连接配置是否正确。

### 打开终端

点击"连接"按钮打开Web终端，即可实时执行SSH命令。

### 查看会话日志

在左侧菜单点击"会话日志"，查看所有历史SSH会话记录。

## API文档

启动后端后，访问以下地址查看API文档：
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## 安全建议

### 生产环境部署

1. **修改密钥**: 在 `.env` 文件中设置强密钥
   ```env
   SECRET_KEY=<随机32字符以上字符串>
   ENCRYPTION_KEY=<随机32字符字符串>
   SESSION_SECRET=<随机32字符以上字符串>
   ```

2. **启用HTTPS**: 使用Nginx或Traefik配置SSL证书

3. **数据库备份**: 定期备份 `ssh_controller.db` 文件

4. **访问控制**: 配置防火墙规则，限制访问IP

5. **日志审计**: 定期检查会话日志，监控异常操作

### 密钥生成方法

```python
# Python生成随机密钥
import secrets
print(secrets.token_urlsafe(32))
```

## 功能说明

### 用户认证
- 密码使用bcrypt哈希存储
- Session使用itsdangerous签名防篡改
- Cookie设置HttpOnly和Secure标志

### SSH凭据加密
- 所有密码和私钥使用AES-256加密
- 加密密钥从ENCRYPTION_KEY派生
- 数据库中不存储明文凭据

### WebSocket终端
- 使用WebSocket实现实时双向通信
- paramiko建立SSH连接和伪终端
- xterm.js渲染终端界面
- 支持终端大小自适应

### 会话日志
- 记录所有SSH会话的开始和结束时间
- 记录执行的命令列表
- 记录完整终端输出
- 支持日志查询和详情查看

## 开发说明

### 添加新功能

1. 后端：
   - 在 `models/` 添加新的数据库模型
   - 在 `schemas/` 添加Pydantic验证模型
   - 在 `services/` 实现业务逻辑
   - 在 `api/` 添加新的路由

2. 前端：
   - 在 `components/` 创建新组件
   - 在 `services/api.js` 添加API调用函数
   - 在 `App.jsx` 添加路由

### 测试

```bash
# 后端测试（需要添加pytest）
cd backend
pytest

# 前端测试（需要添加测试框架）
cd frontend
npm test
```

## 常见问题

### Q: SSH连接失败？
A: 检查以下问题：
- 目标服务器SSH服务是否启动
- 主机地址和端口是否正确
- 用户名和密码/私钥是否正确
- 网络是否可达（防火墙规则）

### Q: WebSocket连接断开？
A: 可能原因：
- Session过期，重新登录
- SSH连接超时
- 网络中断

### Q: 如何修改加密密钥？
A: 
- 修改 `.env` 中的 `ENCRYPTION_KEY`
- 注意：修改后之前加密的凭据无法解密，需要重新输入

### Q: 支持哪些SSH认证？
A: 
- 密码认证
- RSA私钥认证（支持私钥密码）
- 临时输入（不保存凭据）

## 许可证

MIT License

## 联系方式

如有问题或建议，请提交Issue。