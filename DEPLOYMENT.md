# 部署依赖清单

## 系统要求

### 操作系统
- Linux (推荐 Ubuntu 20.04+)
- Windows Server 2016+
- macOS 10.15+

### 硬件要求
- CPU: 1核心+
- 内存: 512MB+
- 磁盘: 1GB+

---

## 一、运行时环境

### Python 环境
```
Python 3.8+
pip (Python包管理器)
```

**安装方式：**

Ubuntu/Debian:
```bash
sudo apt update
sudo apt install python3 python3-pip python3-venv -y
```

CentOS/RHEL:
```bash
sudo yum install python3 python3-pip -y
```

macOS:
```bash
brew install python@3.9
```

Windows:
- 下载安装：https://www.python.org/downloads/
- 勾选 "Add Python to PATH"

### Node.js 环境
```
Node.js 16.0+
npm 8.0+ 或 yarn 1.22+
```

**安装方式：**

Ubuntu/Debian:
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs
```

CentOS/RHEL:
```bash
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

macOS:
```bash
brew install node
```

Windows:
- 下载安装：https://nodejs.org/en/download/

---

## 二、后端Python依赖

### 核心依赖列表

```txt
fastapi==0.104.1
uvicorn[standard]==0.24.0
sqlalchemy==2.0.23
pydantic==2.5.0
python-multipart==0.0.6
paramiko==3.3.1
passlib[bcrypt]==1.7.4
cryptography==41.0.7
websockets==12.0
python-dotenv==1.0.0
itsdangerous==2.1.2
aiofiles==23.2.1
```

### 依赖说明

| 包名 | 版本 | 用途 |
|------|------|------|
| fastapi | 0.104.1 | Web框架 |
| uvicorn[standard] | 0.24.0 | ASGI服务器 |
| sqlalchemy | 2.0.23 | ORM框架 |
| pydantic | 2.5.0 | 数据验证 |
| python-multipart | 0.0.6 | 表单数据处理 |
| paramiko | 3.3.1 | SSH连接库 |
| passlib[bcrypt] | 1.7.4 | 密码哈希 |
| cryptography | 41.0.7 | 加密库 |
| websockets | 12.0 | WebSocket支持 |
| python-dotenv | 1.0.0 | 环境变量管理 |
| itsdangerous | 2.1.2 | Session签名 |
| aiofiles | 23.2.1 | 异步文件操作 |

### 系统级依赖（Linux）

Ubuntu/Debian:
```bash
sudo apt install -y \
    build-essential \
    libssl-dev \
    libffi-dev \
    python3-dev \
    libpq-dev
```

CentOS/RHEL:
```bash
sudo yum groupinstall -y "Development Tools"
sudo yum install -y \
    openssl-devel \
    libffi-devel \
    python3-devel \
    postgresql-devel
```

---

## 三、前端Node.js依赖

### 核心依赖列表

```json
{
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.2",
    "xterm": "^5.3.0",
    "xterm-addon-fit": "^0.8.0",
    "xterm-addon-web-links": "^0.9.0",
    "antd": "^5.11.5",
    "@ant-design/icons": "^5.2.6"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0"
  }
}
```

### 依赖说明

| 包名 | 版本 | 用途 |
|------|------|------|
| react | ^18.2.0 | React框架 |
| react-dom | ^18.2.0 | React DOM渲染 |
| react-router-dom | ^6.20.0 | 路由管理 |
| axios | ^1.6.2 | HTTP客户端 |
| xterm | ^5.3.0 | 终端模拟器 |
| xterm-addon-fit | ^0.8.0 | 终端自适应大小 |
| xterm-addon-web-links | ^0.9.0 | 终端链接支持 |
| antd | ^5.11.5 | UI组件库 |
| @ant-design/icons | ^5.2.6 | 图标库 |
| vite | ^5.0.0 | 构建工具 |
| @vitejs/plugin-react | ^4.2.0 | Vite React插件 |

---

## 四、生产环境部署依赖

### Web服务器（推荐）

**Nginx** (反向代理 + SSL)

Ubuntu/Debian:
```bash
sudo apt install nginx -y
```

CentOS/RHEL:
```bash
sudo yum install nginx -y
```

### 进程管理

**Systemd** (Linux系统自带)
或 **Supervisor**

安装Supervisor:
```bash
# Ubuntu/Debian
sudo apt install supervisor -y

# CentOS/RHEL
sudo yum install supervisor -y
```

### 数据库备份工具

```bash
# SQLite备份（内置）
# 如需定时备份，安装cron
sudo apt install cron -y
```

---

## 五、完整部署安装脚本

### Linux (Ubuntu/Debian) 一键安装

```bash
#!/bin/bash

# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Python和Node.js
sudo apt install -y \
    python3 \
    python3-pip \
    python3-venv \
    build-essential \
    libssl-dev \
    libffi-dev \
    python3-dev

# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt install -y nodejs

# 安装Nginx
sudo apt install -y nginx

# 安装Supervisor
sudo apt install -y supervisor

echo "环境依赖安装完成！"
```

### CentOS/RHEL 一键安装

```bash
#!/bin/bash

# 更新系统
sudo yum update -y

# 安装Python和Node.js
sudo yum install -y \
    python3 \
    python3-pip \
    python3-devel \
    gcc \
    openssl-devel \
    libffi-devel

# 安装Node.js
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs

# 安装Nginx
sudo yum install -y nginx

# 安装Supervisor
sudo yum install -y supervisor

echo "环境依赖安装完成！"
```

---

## 六、依赖版本验证命令

### 后端验证

```bash
# 检查Python版本
python3 --version

# 检查pip版本
pip3 --version

# 安装后端依赖
cd backend
pip3 install -r requirements.txt

# 验证安装
python3 -c "import fastapi; import paramiko; import uvicorn; print('后端依赖安装成功')"
```

### 前端验证

```bash
# 检查Node.js版本
node --version

# 检查npm版本
npm --version

# 安装前端依赖
cd frontend
npm install

# 验证安装
npm list react antd xterm
```

---

## 七、Docker部署（可选）

### Dockerfile依赖

**Docker Engine**: 20.10+  
**Docker Compose**: 2.0+

安装Docker:

```bash
# Ubuntu/Debian
curl -fsSL https://get.docker.com | bash

# 添加当前用户到docker组
sudo usermod -aG docker $USER

# 安装Docker Compose
sudo apt install docker-compose-plugin -y
```

---

## 八、依赖文件清单

```
backend/
├── requirements.txt        # Python依赖清单
└── .env                   # 环境配置

frontend/
├── package.json           # Node.js依赖清单
└── package-lock.json      # 依赖锁定文件（npm install后生成）
```

---

## 九、常见问题

### Q1: pip安装速度慢
```bash
# 使用国内镜像
pip3 install -r requirements.txt -i https://pypi.tuna.tsinghua.edu.cn/simple
```

### Q2: npm安装速度慢
```bash
# 使用国内镜像
npm config set registry https://registry.npmmirror.com
npm install
```

### Q3: Python依赖安装失败
```bash
# 确保系统依赖已安装
sudo apt install build-essential libssl-dev libffi-dev python3-dev

# 使用虚拟环境
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

### Q4: Node.js版本过低
```bash
# 使用nvm管理Node.js版本
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18
```

---

## 十、最小化部署依赖

如果只需运行系统，最小依赖为：

### 后端（必需）
- Python 3.8+
- pip
- requirements.txt中列出的所有Python包

### 前端（构建后）
- Node.js（仅构建时需要）
- nginx或静态文件服务器（运行时）

**注意**: 前端可预先构建，生产环境无需Node.js运行时。

---

## 十一、快速部署检查清单

- [ ] Python 3.8+ 已安装
- [ ] pip 已安装
- [ ] Node.js 16+ 已安装
- [ ] npm/yarn 已安装
- [ ] 后端依赖已安装 (`pip install -r requirements.txt`)
- [ ] 前端依赖已安装 (`npm install`)
- [ ] Nginx 已安装（生产环境推荐）
- [ ] Supervisor 已安装（生产环境推荐）
- [ ] 环境变量已配置（`.env`文件）
- [ ] 数据库目录有写权限

---

**提示**: 所有依赖版本号已锁定，确保部署一致性。如遇依赖冲突，请参考本文档解决。