# 扑克信号显示系统部署指南
# Poker Signal Display System Deployment Guide

## 目录 | Table of Contents

- [系统要求](#系统要求--system-requirements)
- [快速开始](#快速开始--quick-start)
- [详细部署步骤](#详细部署步骤--detailed-deployment-steps)
- [环境配置](#环境配置--environment-configuration)
- [SSL证书配置](#ssl证书配置--ssl-certificate-configuration)
- [监控和健康检查](#监控和健康检查--monitoring-and-health-checks)
- [故障排除](#故障排除--troubleshooting)

## 系统要求 | System Requirements

### 硬件要求 | Hardware Requirements

**最低配置 | Minimum Requirements:**
- CPU: 2 核心 | 2 cores
- 内存: 4GB RAM
- 存储: 20GB 可用空间 | 20GB available storage
- 网络: 稳定的互联网连接 | Stable internet connection

**推荐配置 | Recommended Requirements:**
- CPU: 4 核心或更多 | 4+ cores
- 内存: 8GB+ RAM
- 存储: 50GB+ SSD
- 网络: 千兆网络连接 | Gigabit network connection

### 软件要求 | Software Requirements

- **操作系统 | Operating System:**
  - Ubuntu 20.04 LTS+ / CentOS 8+ / RHEL 8+
  - macOS 10.15+ (开发环境 | for development)
  - Windows 10+ with WSL2 (开发环境 | for development)

- **必需软件 | Required Software:**
  - Docker 20.10+
  - Docker Compose 2.0+
  - Git 2.30+

- **可选软件 | Optional Software:**
  - tmux (用于日志监控 | for log monitoring)
  - htop (系统监控 | for system monitoring)

## 快速开始 | Quick Start

### 1. 克隆项目 | Clone Project

```bash
git clone <repository-url>
cd epic-poker-signal-display
```

### 2. 环境配置 | Environment Setup

```bash
# 复制环境配置模板
cp .env.example .env

# 编辑配置文件 (根据需要修改)
nano .env
```

### 3. 启动开发环境 | Start Development Environment

```bash
# 开发环境快速启动
./scripts/deploy.sh -e dev
```

### 4. 启动生产环境 | Start Production Environment

```bash
# 生产环境部署
./scripts/deploy.sh -e prod
```

### 5. 验证部署 | Verify Deployment

```bash
# 检查服务状态
./scripts/health-check.sh

# 查看日志
./scripts/logs.sh
```

## 详细部署步骤 | Detailed Deployment Steps

### 步骤 1: 环境准备 | Step 1: Environment Preparation

#### 1.1 安装 Docker

**Ubuntu/Debian:**
```bash
# 更新包索引
sudo apt update

# 安装必要包
sudo apt install apt-transport-https ca-certificates curl gnupg lsb-release

# 添加 Docker 官方 GPG 密钥
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg

# 添加 Docker 仓库
echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null

# 安装 Docker
sudo apt update
sudo apt install docker-ce docker-ce-cli containerd.io

# 安装 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

**CentOS/RHEL:**
```bash
# 安装 yum-utils
sudo yum install -y yum-utils

# 添加 Docker 仓库
sudo yum-config-manager --add-repo https://download.docker.com/linux/centos/docker-ce.repo

# 安装 Docker
sudo yum install docker-ce docker-ce-cli containerd.io

# 启动 Docker
sudo systemctl start docker
sudo systemctl enable docker

# 安装 Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose
```

#### 1.2 配置 Docker 用户组

```bash
# 将当前用户添加到 docker 组
sudo usermod -aG docker $USER

# 重新登录或运行以下命令
newgrp docker

# 验证 Docker 安装
docker --version
docker-compose --version
```

### 步骤 2: 项目配置 | Step 2: Project Configuration

#### 2.1 创建项目目录

```bash
# 创建项目目录
sudo mkdir -p /opt/poker-signal-display
cd /opt/poker-signal-display

# 设置目录权限
sudo chown -R $USER:$USER /opt/poker-signal-display
```

#### 2.2 下载项目代码

```bash
# 克隆项目
git clone <repository-url> .

# 检查项目结构
ls -la
```

#### 2.3 配置环境变量

```bash
# 复制环境配置模板
cp .env.example .env

# 编辑配置文件
nano .env
```

**重要配置项说明 | Important Configuration Items:**

```bash
# 数据库配置 | Database Configuration
DB_NAME=poker_scanner
DB_USER=poker_user
DB_PASSWORD=强密码_请修改          # 请修改为强密码
DB_ROOT_PASSWORD=根密码_请修改      # 请修改为强密码

# 安全配置 | Security Configuration
JWT_SECRET=请生成随机密钥           # 使用 openssl rand -base64 64 生成
SESSION_SECRET=请生成会话密钥        # 使用 openssl rand -base64 32 生成

# 域名配置 | Domain Configuration
DOMAIN=your-domain.com            # 替换为您的域名
VITE_API_BASE_URL=https://your-domain.com/api
```

### 步骤 3: SSL 证书配置 | Step 3: SSL Certificate Configuration

#### 3.1 生成自签名证书 (开发环境)

```bash
# 创建 SSL 目录
mkdir -p nginx/ssl

# 生成私钥
openssl genrsa -out nginx/ssl/server.key 2048

# 生成证书签名请求
openssl req -new -key nginx/ssl/server.key -out nginx/ssl/server.csr

# 生成自签名证书
openssl x509 -req -days 365 -in nginx/ssl/server.csr -signkey nginx/ssl/server.key -out nginx/ssl/server.crt

# 设置权限
chmod 600 nginx/ssl/server.key
chmod 644 nginx/ssl/server.crt
```

#### 3.2 使用 Let's Encrypt (生产环境推荐)

```bash
# 安装 Certbot
sudo apt install certbot  # Ubuntu/Debian
# 或者
sudo yum install certbot   # CentOS/RHEL

# 生成证书 (确保域名已正确解析)
sudo certbot certonly --standalone -d your-domain.com

# 复制证书到项目目录
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem nginx/ssl/server.crt
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem nginx/ssl/server.key

# 设置权限
sudo chown $USER:$USER nginx/ssl/server.*
chmod 600 nginx/ssl/server.key
chmod 644 nginx/ssl/server.crt
```

### 步骤 4: 生产环境密钥配置 | Step 4: Production Secrets Configuration

```bash
# 创建密钥目录
mkdir -p secrets

# 生成数据库密钥
echo "$(openssl rand -base64 32)" > secrets/db_root_password.txt
echo "$(openssl rand -base64 32)" > secrets/db_password.txt

# 生成应用密钥
echo "$(openssl rand -base64 64)" > secrets/jwt_secret.txt
echo "$(openssl rand -base64 32)" > secrets/session_secret.txt

# 设置权限
chmod 600 secrets/*.txt
```

### 步骤 5: 部署应用 | Step 5: Deploy Application

#### 5.1 开发环境部署

```bash
# 启动开发环境
./scripts/deploy.sh -e dev

# 查看服务状态
docker-compose -f docker-compose.yml -f docker-compose.dev.yml ps

# 访问应用
# 前端: http://localhost:5173
# 后端 API: http://localhost:3000/api
```

#### 5.2 生产环境部署

```bash
# 执行完整部署 (包括测试、备份、构建)
./scripts/deploy.sh -e prod

# 或者跳过测试和备份的快速部署
./scripts/deploy.sh -e prod -s -t

# 查看服务状态
docker-compose -f docker-compose.yml -f docker-compose.prod.yml ps

# 访问应用
# Web 界面: http://localhost:8080 或 https://localhost:8443
# API 接口: http://localhost:8080/api
```

### 步骤 6: 验证部署 | Step 6: Verify Deployment

#### 6.1 健康检查

```bash
# 执行健康检查
./scripts/health-check.sh

# 生成健康报告
./scripts/health-check.sh -r

# 持续监控 (Ctrl+C 退出)
./scripts/health-check.sh -m
```

#### 6.2 查看日志

```bash
# 查看所有服务日志
./scripts/logs.sh

# 查看特定服务日志
./scripts/logs.sh -s backend
./scripts/logs.sh -s frontend
./scripts/logs.sh -s database

# 跟踪日志输出
./scripts/logs.sh -f
```

#### 6.3 功能测试

```bash
# 测试数据库连接
curl -f http://localhost:3000/api/health

# 测试前端页面
curl -f http://localhost:8080

# 测试 API 端点
curl -f http://localhost:8080/api/health
```

## 环境配置 | Environment Configuration

### 开发环境 | Development Environment

开发环境特点 | Development Environment Features:
- 热重载支持 | Hot reload support
- 详细日志输出 | Verbose logging
- 调试模式启用 | Debug mode enabled
- 较宽松的安全设置 | Relaxed security settings

```bash
# 启动开发环境
./scripts/deploy.sh -e dev

# 查看开发环境日志
./scripts/logs.sh -v

# 进入容器调试
docker-compose exec backend bash
docker-compose exec frontend bash
```

### 生产环境 | Production Environment

生产环境特点 | Production Environment Features:
- 优化的性能配置 | Optimized performance configuration
- 安全强化设置 | Security hardening
- 自动重启策略 | Auto-restart policies
- 监控和警报 | Monitoring and alerting

```bash
# 启动生产环境
./scripts/deploy.sh -e prod

# 查看生产环境状态
./scripts/health-check.sh

# 创建系统备份
./scripts/backup.sh
```

### 环境切换 | Environment Switching

```bash
# 从开发环境切换到生产环境
docker-compose -f docker-compose.yml -f docker-compose.dev.yml down
./scripts/deploy.sh -e prod

# 从生产环境切换到开发环境
docker-compose -f docker-compose.yml -f docker-compose.prod.yml down
./scripts/deploy.sh -e dev
```

## SSL证书配置 | SSL Certificate Configuration

### 自签名证书 | Self-Signed Certificates

适用于开发和测试环境 | Suitable for development and testing environments:

```bash
# 生成自签名证书
cd nginx/ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout server.key \
    -out server.crt \
    -subj "/C=CN/ST=Beijing/L=Beijing/O=Poker Signal/CN=localhost"
```

### Let's Encrypt 证书 | Let's Encrypt Certificates

适用于生产环境 | Suitable for production environments:

```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取证书
sudo certbot certonly --standalone \
    -d your-domain.com \
    -d www.your-domain.com

# 设置自动续期
sudo crontab -e
# 添加以下行:
# 0 12 * * * /usr/bin/certbot renew --quiet
```

### 证书部署 | Certificate Deployment

```bash
# 复制证书到项目目录
sudo cp /etc/letsencrypt/live/your-domain.com/fullchain.pem nginx/ssl/server.crt
sudo cp /etc/letsencrypt/live/your-domain.com/privkey.pem nginx/ssl/server.key

# 设置权限
sudo chown -R $USER:docker nginx/ssl/
chmod 600 nginx/ssl/server.key
chmod 644 nginx/ssl/server.crt

# 重启服务以应用新证书
docker-compose restart nginx
```

## 监控和健康检查 | Monitoring and Health Checks

### 内置健康检查 | Built-in Health Checks

```bash
# 单次健康检查
./scripts/health-check.sh

# 持续监控模式
./scripts/health-check.sh -m -i 60

# 生成健康报告
./scripts/health-check.sh -r
```

### 监控指标 | Monitoring Metrics

系统监控的关键指标 | Key metrics for system monitoring:

1. **服务状态 | Service Status**
   - 容器运行状态 | Container running status
   - 健康检查状态 | Health check status
   - 服务响应时间 | Service response time

2. **资源使用 | Resource Usage**
   - CPU 使用率 | CPU utilization
   - 内存使用量 | Memory usage
   - 磁盘空间 | Disk space
   - 网络流量 | Network traffic

3. **应用指标 | Application Metrics**
   - API 响应时间 | API response time
   - 数据库连接数 | Database connections
   - 错误率 | Error rate
   - 请求量 | Request volume

### 外部监控工具 | External Monitoring Tools

#### Prometheus + Grafana (可选)

```bash
# 启用监控栈
docker-compose --profile monitoring up -d

# 访问 Prometheus: http://localhost:9090
# 访问 Grafana: http://localhost:3001 (admin/admin)
```

#### 第三方监控服务

推荐的第三方监控服务 | Recommended third-party monitoring services:
- DataDog
- New Relic
- Prometheus Cloud
- Grafana Cloud

## 故障排除 | Troubleshooting

### 常见问题 | Common Issues

#### 1. 容器启动失败 | Container Startup Failure

```bash
# 查看容器状态
docker-compose ps

# 查看容器日志
docker-compose logs <service-name>

# 检查配置文件
docker-compose config

# 重新构建镜像
docker-compose build --no-cache
```

#### 2. 数据库连接问题 | Database Connection Issues

```bash
# 检查数据库容器状态
docker-compose ps database

# 查看数据库日志
docker-compose logs database

# 测试数据库连接
docker-compose exec database mysql -u root -p

# 检查网络连接
docker-compose exec backend ping database
```

#### 3. 端口冲突 | Port Conflicts

```bash
# 检查端口占用
sudo netstat -tulpn | grep :3000
sudo netstat -tulpn | grep :8080

# 修改端口配置
nano .env
# 修改 BACKEND_PORT 和 HTTP_PORT

# 重新启动服务
docker-compose down
docker-compose up -d
```

#### 4. SSL 证书问题 | SSL Certificate Issues

```bash
# 检查证书文件
ls -la nginx/ssl/

# 验证证书
openssl x509 -in nginx/ssl/server.crt -text -noout

# 检查私钥
openssl rsa -in nginx/ssl/server.key -check

# 验证证书和私钥匹配
openssl x509 -noout -modulus -in nginx/ssl/server.crt | openssl md5
openssl rsa -noout -modulus -in nginx/ssl/server.key | openssl md5
```

#### 5. 性能问题 | Performance Issues

```bash
# 查看资源使用情况
docker stats

# 检查系统负载
htop
iostat -x 1

# 分析应用日志
./scripts/logs.sh -z

# 优化数据库
docker-compose exec database mysqltuner
```

### 调试技巧 | Debugging Tips

#### 1. 进入容器调试 | Enter Container for Debugging

```bash
# 进入后端容器
docker-compose exec backend bash

# 进入数据库容器
docker-compose exec database bash

# 进入前端容器
docker-compose exec frontend sh
```

#### 2. 查看详细日志 | View Detailed Logs

```bash
# 查看实时日志
./scripts/logs.sh -f

# 查看错误日志
./scripts/logs.sh -l error

# 查看特定时间段日志
./scripts/logs.sh -t 1h
```

#### 3. 网络诊断 | Network Diagnostics

```bash
# 检查 Docker 网络
docker network ls
docker network inspect epic-poker-signal-display_poker-network

# 测试容器间连接
docker-compose exec backend ping database
docker-compose exec frontend ping backend
```

### 恢复操作 | Recovery Operations

#### 1. 服务恢复 | Service Recovery

```bash
# 重启所有服务
docker-compose restart

# 重启特定服务
docker-compose restart backend

# 完全重新部署
./scripts/deploy.sh -f -e prod
```

#### 2. 数据恢复 | Data Recovery

```bash
# 列出可用备份
./scripts/backup.sh -l

# 恢复特定备份
./scripts/backup.sh -R backup_20231201_120000

# 手动数据库恢复
docker-compose exec -T database mysql -u root -p < backup.sql
```

#### 3. 配置恢复 | Configuration Recovery

```bash
# 恢复默认配置
cp .env.example .env

# 从备份恢复配置
cp backups/latest/config/.env .env

# 验证配置
docker-compose config
```

## 维护建议 | Maintenance Recommendations

### 定期维护任务 | Regular Maintenance Tasks

1. **每日 | Daily**
   - 检查服务状态 | Check service status
   - 查看错误日志 | Review error logs
   - 监控资源使用 | Monitor resource usage

2. **每周 | Weekly**
   - 创建系统备份 | Create system backup
   - 更新系统补丁 | Update system patches
   - 清理旧日志文件 | Clean old log files

3. **每月 | Monthly**
   - 更新 Docker 镜像 | Update Docker images
   - 检查 SSL 证书有效期 | Check SSL certificate validity
   - 性能优化评估 | Performance optimization assessment

4. **每季度 | Quarterly**
   - 安全审计 | Security audit
   - 灾难恢复演练 | Disaster recovery drill
   - 容量规划评估 | Capacity planning assessment

### 安全最佳实践 | Security Best Practices

1. **密码管理 | Password Management**
   - 使用强密码 | Use strong passwords
   - 定期轮换密钥 | Regular key rotation
   - 避免默认密码 | Avoid default passwords

2. **网络安全 | Network Security**
   - 使用 HTTPS | Use HTTPS
   - 配置防火墙 | Configure firewall
   - 限制访问权限 | Restrict access permissions

3. **更新管理 | Update Management**
   - 及时安装安全补丁 | Install security patches promptly
   - 监控安全漏洞 | Monitor security vulnerabilities
   - 测试更新影响 | Test update impacts

## 联系支持 | Contact Support

如果您在部署过程中遇到问题，请通过以下方式联系技术支持：
If you encounter issues during deployment, please contact technical support:

- 📧 邮箱 | Email: support@poker-signal.com
- 📱 电话 | Phone: +86-xxx-xxxx-xxxx
- 💬 在线聊天 | Live Chat: https://poker-signal.com/support
- 📖 文档 | Documentation: https://docs.poker-signal.com

---

*本文档会持续更新，请定期查看最新版本。*
*This document is continuously updated. Please check for the latest version regularly.*