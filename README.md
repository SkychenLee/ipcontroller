# SSH Controller

基于Web的SSH连接管理系统，支持实时终端交互、IP防火墙管理和会话日志审计。

## 功能特性

### SSH客户端管理
- ✅ **用户认证系统**: 用户注册、登录、Session管理
- ✅ **SSH连接管理**: 创建、编辑、删除、测试SSH连接配置
- ✅ **多种认证方式**: 支持密码认证、私钥文件认证、临时输入
- ✅ **凭据加密存储**: 使用AES-256加密存储SSH密码和私钥
- ✅ **Web终端**: 实时SSH终端交互（xterm.js）
- ✅ **会话日志**: 记录所有SSH会话，支持审计和回溯

### IP防火墙管理
- ✅ **防火墙状态监控**: 自动检测并显示服务器防火墙类型（UFW/iptables/firewalld）
- ✅ **IP白名单/黑名单**: 允许或拒绝特定IP访问SSH服务
- ✅ **批量IP管理**: 支持批量添加IP规则
- ✅ **SSH登录监控**: 实时查看SSH登录成功和失败记录
- ✅ **白名单模式**: 一键配置仅允许白名单IP访问SSH
- ✅ **多防火墙支持**: 支持UFW（Ubuntu）、iptables（通用）、firewalld（CentOS）

### 统一白名单管理（新增）
- ✅ **多服务器统一管理**: 一个界面管理所有服务器的SSH白名单
- ✅ **批量操作**: 选择多个服务器，一次性添加或移除白名单
- ✅ **实时状态监控**: 显示所有服务器的防火墙状态和当前白名单
- ✅ **一键应用到所有**: 同时将白名单规则应用到多个服务器
- ✅ **批量启用白名单模式**: 同时为多个服务器启用白名单保护
- ✅ **操作结果详情**: 显示每个服务器的操作成功/失败详情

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
│   │   │   ├── ip_management.py # IP防火墙管理
│   │   ├── services/            # 业务逻辑
│   │   │   ├── auth_service.py
│   │   │   ├── ssh_service.py
│   │   │   ├── crypto_service.py
│   │   │   ├── log_service.py
│   │   │   ├── firewall_service.py # 防火墙管理服务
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

### IP防火墙管理（新增）

**前提条件**：
- SSH连接必须具有root权限或sudo权限
- 服务器需要安装防火墙工具（UFW/iptables/firewalld）

**功能说明**：

1. **查看防火墙状态**：
   - 选择要管理的SSH服务器
   - 查看防火墙类型（UFW/iptables/firewalld）
   - 查看当前SSH相关规则

2. **添加IP规则**：
   - 点击"添加规则"按钮
   - 输入IP地址（支持CIDR格式，如192.168.1.0/24）
   - 选择操作类型：允许（allow）或拒绝（deny）
   - 指定端口（默认22）和协议（默认tcp）

3. **批量添加IP**：
   - 点击"批量添加"按钮
   - 输入多个IP地址（每行一个）
   - 选择统一操作类型（允许或拒绝）

4. **配置白名单模式**：
   - 点击"白名单模式"按钮
   - 输入允许访问SSH的IP列表
   - 系统将添加白名单规则并阻止其他所有IP访问SSH
   - **警告**：请确保您的当前IP在白名单中！

5. **查看SSH登录日志**：
   - 在"SSH登录日志"标签页查看历史登录记录
   - 包括成功和失败的登录尝试
   - 显示登录IP、用户名和时间

**使用场景示例**：

```bash
# 场景1：只允许公司内网IP访问SSH
白名单IP：
192.168.1.100
192.168.1.101
10.0.0.0/24

# 场景2：拒绝可疑IP访问SSH
拒绝IP：
123.45.67.89
45.33.32.156

# 场景3：允许特定合作伙伴IP
允许IP：
203.0.113.50
198.51.100.0/24
```

### 统一白名单管理（新增）

**功能概述**：
统一的白名单管理页面，可以一次性管理多个SSH服务器的白名单配置。

**使用步骤**：

1. **查看所有服务器状态**：
   - 点击左侧菜单"统一白名单管理"
   - 查看所有SSH服务器的防火墙状态
   - 查看每个服务器当前的白名单IP列表

2. **选择服务器**：
   - 通过复选框选择要管理的服务器
   - 点击"全选"选择所有服务器
   - 点击"清空选择"取消选择

3. **批量添加白名单**：
   - 点击"批量添加白名单"按钮
   - 输入白名单IP地址（每行一个，支持CIDR格式）
   - 点击"批量添加"，应用到所有选中的服务器
   - 查看操作结果详情

4. **批量移除白名单**：
   - 点击"批量移除白名单"按钮
   - 输入要移除的IP地址列表
   - 点击"批量移除"，从所有选中的服务器删除

5. **启用白名单模式**：
   - 点击"启用白名单模式"按钮
   - 输入允许访问SSH的IP白名单
   - 系统将为所有选中的服务器配置白名单保护
   - **警告**：确保您的当前IP在白名单中！

**使用场景**：

```bash
# 场景1：公司统一安全策略
选择所有生产服务器
添加公司内网白名单：
192.168.0.0/16
10.0.0.0/8
172.16.0.0/12

一次性应用到所有服务器

# 场景2：新增合作伙伴访问
选择相关服务器（生产组）
添加合作伙伴IP：
203.0.113.50
198.51.100.0/24

一键应用到多台服务器

# 场景3：统一清理过期白名单
选择所有服务器
移除过期IP：
192.168.100.50（已离职员工）
10.20.30.40（项目已结束）

批量清理所有服务器
```

**优势**：
- 节省时间：一次操作，应用到多台服务器
- 统一管理：避免各服务器配置不一致
- 批量生效：快速实施安全策略
- 结果可视：查看每台服务器的操作详情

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

### IP防火墙管理
- 自动检测服务器防火墙类型（UFW/iptables/firewalld）
- 通过SSH远程执行防火墙命令
- 支持IP白名单和黑名单配置
- 实时监控SSH登录尝试
- 一键配置白名单模式保护SSH服务
- 需要SSH用户具有root或sudo权限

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