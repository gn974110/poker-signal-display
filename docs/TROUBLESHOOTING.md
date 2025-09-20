# 扑克信号显示系统故障排除指南
# Poker Signal Display System Troubleshooting Guide

## 目录 | Table of Contents

- [常见问题](#常见问题--common-issues)
- [服务启动问题](#服务启动问题--service-startup-issues)
- [数据库连接问题](#数据库连接问题--database-connection-issues)
- [网络和端口问题](#网络和端口问题--network-and-port-issues)
- [性能问题](#性能问题--performance-issues)
- [安全问题](#安全问题--security-issues)
- [日志分析](#日志分析--log-analysis)
- [紧急恢复](#紧急恢复--emergency-recovery)

## 常见问题 | Common Issues

### 问题1: 容器无法启动 | Issue 1: Container Won't Start

**症状 | Symptoms:**
```
Error: Cannot start service backend: driver failed programming external connectivity
```

**可能原因 | Possible Causes:**
- 端口被占用 | Port already in use
- Docker 服务未运行 | Docker service not running
- 权限不足 | Insufficient permissions

**解决方案 | Solution:**

```bash
# 1. 检查端口占用
sudo netstat -tulpn | grep :3000
sudo netstat -tulpn | grep :8080

# 2. 停止占用端口的进程
sudo kill -9 <PID>

# 3. 检查 Docker 状态
sudo systemctl status docker
sudo systemctl start docker

# 4. 重新启动服务
docker-compose down
docker-compose up -d
```

### 问题2: 前端页面无法访问 | Issue 2: Frontend Page Inaccessible

**症状 | Symptoms:**
```
ERR_CONNECTION_REFUSED
或者空白页面 | or blank page
```

**诊断步骤 | Diagnostic Steps:**

```bash
# 1. 检查容器状态
docker-compose ps

# 2. 检查前端容器日志
docker-compose logs frontend

# 3. 测试端口连接
curl -I http://localhost:8080

# 4. 检查 Nginx 配置
docker-compose exec nginx nginx -t
```

**解决方案 | Solution:**

```bash
# 1. 重启前端服务
docker-compose restart frontend

# 2. 重新构建前端镜像
docker-compose build --no-cache frontend

# 3. 检查环境变量配置
cat .env | grep FRONTEND

# 4. 验证 Nginx 配置
docker-compose exec nginx cat /etc/nginx/conf.d/default.conf
```

### 问题3: API 接口返回 500 错误 | Issue 3: API Returns 500 Error

**症状 | Symptoms:**
```json
{
  "error": "Internal Server Error",
  "status": 500
}
```

**诊断步骤 | Diagnostic Steps:**

```bash
# 1. 查看后端日志
docker-compose logs backend

# 2. 检查数据库连接
docker-compose exec backend npm run db:test

# 3. 检查环境变量
docker-compose exec backend env | grep DB_

# 4. 测试 API 健康检查
curl http://localhost:3000/api/health
```

**解决方案 | Solution:**

```bash
# 1. 重启后端服务
docker-compose restart backend

# 2. 检查数据库连接配置
nano .env
# 确认 DB_HOST, DB_USER, DB_PASSWORD 正确

# 3. 重新初始化数据库
docker-compose exec database mysql -u root -p
# 运行必要的 SQL 脚本

# 4. 清除缓存并重启
docker-compose down
docker volume prune -f
docker-compose up -d
```

## 服务启动问题 | Service Startup Issues

### Docker Compose 启动失败 | Docker Compose Startup Failure

#### 问题诊断流程 | Problem Diagnosis Process

```bash
#!/bin/bash
# 服务启动诊断脚本 | Service startup diagnosis script

echo "=== 服务启动诊断 | Service Startup Diagnosis ==="

# 1. 检查 Docker 服务
check_docker_service() {
    echo "检查 Docker 服务... | Checking Docker service..."

    if ! docker info &> /dev/null; then
        echo "❌ Docker 服务未运行 | Docker service not running"
        echo "解决方案: sudo systemctl start docker | Solution: sudo systemctl start docker"
        return 1
    else
        echo "✅ Docker 服务正常 | Docker service running"
        return 0
    fi
}

# 2. 检查配置文件
check_configuration() {
    echo "检查配置文件... | Checking configuration files..."

    # 检查 docker-compose.yml
    if ! docker-compose config &> /dev/null; then
        echo "❌ Docker Compose 配置文件有误 | Docker Compose configuration error"
        docker-compose config
        return 1
    else
        echo "✅ Docker Compose 配置正常 | Docker Compose configuration valid"
    fi

    # 检查环境变量文件
    if [ ! -f ".env" ]; then
        echo "⚠️  .env 文件不存在 | .env file not found"
        echo "解决方案: cp .env.example .env | Solution: cp .env.example .env"
    else
        echo "✅ .env 文件存在 | .env file found"
    fi

    return 0
}

# 3. 检查端口占用
check_port_conflicts() {
    echo "检查端口占用... | Checking port conflicts..."

    local ports=(3000 8080 3306 80 443)
    local conflicts=()

    for port in "${ports[@]}"; do
        if netstat -tuln | grep -q ":$port "; then
            local process=$(sudo netstat -tulpn | grep ":$port " | awk '{print $7}')
            echo "⚠️  端口 $port 被占用: $process | Port $port in use: $process"
            conflicts+=("$port")
        else
            echo "✅ 端口 $port 可用 | Port $port available"
        fi
    done

    if [ ${#conflicts[@]} -gt 0 ]; then
        echo "解决方案 | Solutions:"
        echo "1. 停止占用端口的进程 | Stop processes using ports"
        echo "2. 修改 .env 中的端口配置 | Modify port configuration in .env"
        return 1
    fi

    return 0
}

# 4. 检查磁盘空间
check_disk_space() {
    echo "检查磁盘空间... | Checking disk space..."

    local disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')

    if [ "$disk_usage" -gt 90 ]; then
        echo "❌ 磁盘空间不足: ${disk_usage}% | Insufficient disk space: ${disk_usage}%"
        echo "解决方案: 清理磁盘空间 | Solution: Clean up disk space"
        return 1
    else
        echo "✅ 磁盘空间充足: ${disk_usage}% | Sufficient disk space: ${disk_usage}%"
    fi

    return 0
}

# 5. 检查网络连接
check_network() {
    echo "检查网络连接... | Checking network connectivity..."

    if ! docker network ls | grep -q poker-network; then
        echo "⚠️  Docker 网络不存在 | Docker network not found"
        echo "解决方案: docker-compose up 会自动创建 | Solution: docker-compose up will create automatically"
    else
        echo "✅ Docker 网络存在 | Docker network exists"
    fi

    return 0
}

# 主诊断函数
main() {
    local issues=0

    check_docker_service || ((issues++))
    check_configuration || ((issues++))
    check_port_conflicts || ((issues++))
    check_disk_space || ((issues++))
    check_network || ((issues++))

    echo
    if [ $issues -eq 0 ]; then
        echo "✅ 所有检查通过，可以尝试启动服务 | All checks passed, try starting services"
        echo "运行: docker-compose up -d | Run: docker-compose up -d"
    else
        echo "❌ 发现 $issues 个问题，请解决后重试 | Found $issues issues, please resolve and retry"
    fi
}

main "$@"
```

### 容器健康检查失败 | Container Health Check Failure

#### 健康检查诊断 | Health Check Diagnosis

```bash
#!/bin/bash
# 容器健康检查诊断 | Container health check diagnosis

diagnose_container_health() {
    local service="$1"

    echo "=== 诊断 $service 服务健康状况 | Diagnosing $service Service Health ==="

    # 1. 检查容器状态
    echo "1. 容器状态 | Container Status:"
    docker-compose ps "$service"

    # 2. 查看容器日志
    echo "2. 容器日志 (最近20行) | Container Logs (Last 20 lines):"
    docker-compose logs --tail 20 "$service"

    # 3. 检查容器资源使用
    echo "3. 资源使用 | Resource Usage:"
    docker stats --no-stream "$service" 2>/dev/null || echo "容器未运行 | Container not running"

    # 4. 检查网络连接
    echo "4. 网络连接 | Network Connectivity:"
    docker-compose exec "$service" ping -c 2 google.com 2>/dev/null || echo "网络连接失败 | Network connection failed"

    # 5. 服务特定检查
    case "$service" in
        "backend")
            echo "5. 后端特定检查 | Backend-specific checks:"
            # 检查 Node.js 进程
            docker-compose exec "$service" ps aux | grep node || echo "Node.js 进程未运行 | Node.js process not running"
            # 检查端口监听
            docker-compose exec "$service" netstat -tuln | grep :3000 || echo "端口3000未监听 | Port 3000 not listening"
            ;;
        "frontend")
            echo "5. 前端特定检查 | Frontend-specific checks:"
            # 检查 Nginx 进程
            docker-compose exec "$service" ps aux | grep nginx || echo "Nginx 进程未运行 | Nginx process not running"
            # 检查端口监听
            docker-compose exec "$service" netstat -tuln | grep :80 || echo "端口80未监听 | Port 80 not listening"
            ;;
        "database")
            echo "5. 数据库特定检查 | Database-specific checks:"
            # 检查 MySQL 进程
            docker-compose exec "$service" ps aux | grep mysql || echo "MySQL 进程未运行 | MySQL process not running"
            # 检查数据库连接
            docker-compose exec "$service" mysqladmin ping -h localhost || echo "数据库连接失败 | Database connection failed"
            ;;
    esac

    # 6. 重启建议
    echo "6. 重启建议 | Restart Recommendations:"
    echo "   轻度重启 | Light restart: docker-compose restart $service"
    echo "   完全重建 | Full rebuild: docker-compose up -d --force-recreate $service"
    echo "   清除重建 | Clean rebuild: docker-compose build --no-cache $service && docker-compose up -d $service"
}

# 批量诊断所有服务
diagnose_all_services() {
    echo "=== 批量服务健康诊断 | Batch Service Health Diagnosis ==="

    local services=$(docker-compose ps --services)

    for service in $services; do
        diagnose_container_health "$service"
        echo
    done
}

# 主函数
main() {
    local service="$1"

    if [ -z "$service" ]; then
        diagnose_all_services
    else
        diagnose_container_health "$service"
    fi
}

main "$@"
```

## 数据库连接问题 | Database Connection Issues

### MySQL 连接故障排除 | MySQL Connection Troubleshooting

#### 数据库连接诊断 | Database Connection Diagnosis

```bash
#!/bin/bash
# 数据库连接诊断脚本 | Database connection diagnosis script

echo "=== 数据库连接诊断 | Database Connection Diagnosis ==="

# 1. 检查数据库容器状态
check_database_container() {
    echo "1. 检查数据库容器状态 | Checking database container status..."

    if docker-compose ps database | grep -q "Up"; then
        echo "✅ 数据库容器正在运行 | Database container is running"

        # 检查健康状态
        local health=$(docker-compose ps database | grep database | awk '{print $5}')
        echo "   健康状态: $health | Health status: $health"

        return 0
    else
        echo "❌ 数据库容器未运行 | Database container not running"

        # 查看容器日志
        echo "   数据库容器日志 | Database container logs:"
        docker-compose logs --tail 10 database

        return 1
    fi
}

# 2. 测试数据库连接
test_database_connection() {
    echo "2. 测试数据库连接 | Testing database connection..."

    # 从容器内部测试
    if docker-compose exec -T database mysqladmin ping -h localhost --silent; then
        echo "✅ 数据库内部连接正常 | Database internal connection OK"
    else
        echo "❌ 数据库内部连接失败 | Database internal connection failed"
        return 1
    fi

    # 从后端容器测试
    if docker-compose ps backend | grep -q "Up"; then
        if docker-compose exec -T backend nc -z database 3306; then
            echo "✅ 后端到数据库网络连接正常 | Backend to database network connection OK"
        else
            echo "❌ 后端到数据库网络连接失败 | Backend to database network connection failed"
            return 1
        fi
    else
        echo "⚠️  后端容器未运行，无法测试网络连接 | Backend container not running, cannot test network connection"
    fi

    return 0
}

# 3. 验证数据库配置
verify_database_config() {
    echo "3. 验证数据库配置 | Verifying database configuration..."

    # 检查环境变量
    echo "   环境变量检查 | Environment variables check:"
    local db_vars=("DB_HOST" "DB_PORT" "DB_NAME" "DB_USER" "DB_PASSWORD")

    for var in "${db_vars[@]}"; do
        local value=$(grep "^$var=" .env 2>/dev/null | cut -d'=' -f2)
        if [ -n "$value" ]; then
            if [ "$var" = "DB_PASSWORD" ]; then
                echo "   ✅ $var=****** (已设置) | (set)"
            else
                echo "   ✅ $var=$value"
            fi
        else
            echo "   ❌ $var 未设置 | not set"
        fi
    done

    # 检查数据库用户权限
    echo "   数据库用户权限检查 | Database user permissions check:"
    local db_user=$(grep "^DB_USER=" .env 2>/dev/null | cut -d'=' -f2)
    local db_name=$(grep "^DB_NAME=" .env 2>/dev/null | cut -d'=' -f2)

    if [ -n "$db_user" ] && [ -n "$db_name" ]; then
        docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "
        SELECT User, Host, Select_priv, Insert_priv, Update_priv, Delete_priv
        FROM mysql.user
        WHERE User='$db_user';" 2>/dev/null || echo "   无法查询用户权限 | Cannot query user permissions"
    fi
}

# 4. 检查数据库初始化
check_database_initialization() {
    echo "4. 检查数据库初始化 | Checking database initialization..."

    local db_name=$(grep "^DB_NAME=" .env 2>/dev/null | cut -d'=' -f2)

    if [ -n "$db_name" ]; then
        # 检查数据库是否存在
        if docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "USE $db_name;" 2>/dev/null; then
            echo "✅ 数据库 '$db_name' 存在 | Database '$db_name' exists"

            # 检查表结构
            local tables=$(docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "SHOW TABLES;" "$db_name" 2>/dev/null | tail -n +2)
            if [ -n "$tables" ]; then
                echo "   数据库表 | Database tables:"
                echo "$tables" | while read table; do
                    echo "   - $table"
                done
            else
                echo "   ⚠️  数据库为空 | Database is empty"
            fi
        else
            echo "❌ 数据库 '$db_name' 不存在 | Database '$db_name' does not exist"

            # 提供创建数据库的建议
            echo "   解决方案 | Solution:"
            echo "   docker-compose exec database mysql -u root -p"
            echo "   CREATE DATABASE $db_name;"
            echo "   CREATE USER '$db_user'@'%' IDENTIFIED BY 'password';"
            echo "   GRANT ALL PRIVILEGES ON $db_name.* TO '$db_user'@'%';"
            echo "   FLUSH PRIVILEGES;"
        fi
    fi
}

# 5. 数据库性能检查
check_database_performance() {
    echo "5. 数据库性能检查 | Database performance check..."

    # 检查连接数
    local connections=$(docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "SHOW STATUS LIKE 'Threads_connected';" 2>/dev/null | tail -n 1 | awk '{print $2}')
    local max_connections=$(docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "SHOW VARIABLES LIKE 'max_connections';" 2>/dev/null | tail -n 1 | awk '{print $2}')

    if [ -n "$connections" ] && [ -n "$max_connections" ]; then
        echo "   当前连接数: $connections/$max_connections | Current connections: $connections/$max_connections"

        local usage_percent=$((connections * 100 / max_connections))
        if [ $usage_percent -gt 80 ]; then
            echo "   ⚠️  连接数使用率过高: ${usage_percent}% | High connection usage: ${usage_percent}%"
        else
            echo "   ✅ 连接数正常: ${usage_percent}% | Connection usage normal: ${usage_percent}%"
        fi
    fi

    # 检查慢查询
    local slow_queries=$(docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "SHOW STATUS LIKE 'Slow_queries';" 2>/dev/null | tail -n 1 | awk '{print $2}')
    if [ -n "$slow_queries" ]; then
        echo "   慢查询数: $slow_queries | Slow queries: $slow_queries"
    fi
}

# 6. 修复建议
provide_fix_suggestions() {
    echo "6. 修复建议 | Fix Suggestions:"

    cat << EOF
常见修复方法 | Common Fix Methods:

1. 重启数据库容器 | Restart database container:
   docker-compose restart database

2. 重新创建数据库容器 | Recreate database container:
   docker-compose up -d --force-recreate database

3. 检查数据库日志 | Check database logs:
   docker-compose logs -f database

4. 手动连接数据库 | Manual database connection:
   docker-compose exec database mysql -u root -p

5. 重置数据库密码 | Reset database password:
   docker-compose exec database mysql -u root -p
   ALTER USER 'root'@'localhost' IDENTIFIED BY 'new_password';
   FLUSH PRIVILEGES;

6. 完全重建数据库 | Complete database rebuild:
   docker-compose down
   docker volume rm \$(docker volume ls -q | grep database)
   docker-compose up -d

7. 检查网络连接 | Check network connectivity:
   docker-compose exec backend ping database
   docker-compose exec backend nc -z database 3306
EOF
}

# 主函数
main() {
    local issues=0

    check_database_container || ((issues++))
    test_database_connection || ((issues++))
    verify_database_config || ((issues++))
    check_database_initialization || ((issues++))
    check_database_performance || ((issues++))

    echo
    if [ $issues -eq 0 ]; then
        echo "✅ 数据库连接检查通过 | Database connection check passed"
    else
        echo "❌ 发现 $issues 个数据库问题 | Found $issues database issues"
        provide_fix_suggestions
    fi
}

main "$@"
```

### 数据库性能问题 | Database Performance Issues

#### 慢查询分析 | Slow Query Analysis

```bash
#!/bin/bash
# 慢查询分析脚本 | Slow query analysis script

analyze_slow_queries() {
    echo "=== 慢查询分析 | Slow Query Analysis ==="

    # 1. 启用慢查询日志
    echo "1. 启用慢查询日志 | Enabling slow query log..."
    docker-compose exec database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "
    SET GLOBAL slow_query_log = 'ON';
    SET GLOBAL long_query_time = 1;
    SET GLOBAL log_queries_not_using_indexes = 'ON';
    SHOW VARIABLES LIKE 'slow%';
    SHOW VARIABLES LIKE 'long_query_time';
    "

    # 2. 分析现有慢查询
    echo "2. 分析现有慢查询 | Analyzing existing slow queries..."
    docker-compose exec database mysql -u root -p"${DB_ROOT_PASSWORD}" -e "
    SELECT
        start_time,
        query_time,
        lock_time,
        rows_sent,
        rows_examined,
        SUBSTRING(sql_text, 1, 100) as query_preview
    FROM mysql.slow_log
    ORDER BY query_time DESC
    LIMIT 10;
    " 2>/dev/null || echo "慢查询表为空或不存在 | Slow query table empty or not exists"

    # 3. 检查索引使用情况
    echo "3. 检查索引使用情况 | Checking index usage..."
    local db_name=$(grep "^DB_NAME=" .env 2>/dev/null | cut -d'=' -f2)

    if [ -n "$db_name" ]; then
        docker-compose exec database mysql -u root -p"${DB_ROOT_PASSWORD}" "$db_name" -e "
        SELECT
            TABLE_NAME,
            INDEX_NAME,
            COLUMN_NAME,
            CARDINALITY
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = '$db_name'
        ORDER BY TABLE_NAME, INDEX_NAME;
        " 2>/dev/null || echo "无法查询索引信息 | Cannot query index information"
    fi

    # 4. 性能优化建议
    echo "4. 性能优化建议 | Performance optimization suggestions:"
    cat << EOF

数据库性能优化建议 | Database Performance Optimization Suggestions:

1. 索引优化 | Index Optimization:
   - 为常用查询字段添加索引 | Add indexes for frequently queried fields
   - 删除未使用的索引 | Remove unused indexes
   - 使用复合索引 | Use composite indexes

2. 查询优化 | Query Optimization:
   - 避免 SELECT * | Avoid SELECT *
   - 使用 LIMIT 限制结果集 | Use LIMIT to restrict result sets
   - 优化 WHERE 条件 | Optimize WHERE conditions

3. 配置优化 | Configuration Optimization:
   - 调整 innodb_buffer_pool_size | Adjust innodb_buffer_pool_size
   - 优化连接池设置 | Optimize connection pool settings
   - 调整查询缓存 | Adjust query cache

4. 监控工具 | Monitoring Tools:
   - 使用 EXPLAIN 分析查询 | Use EXPLAIN to analyze queries
   - 监控慢查询日志 | Monitor slow query logs
   - 使用性能分析工具 | Use performance analysis tools
EOF
}

analyze_slow_queries
```

## 网络和端口问题 | Network and Port Issues

### 端口冲突解决 | Port Conflict Resolution

#### 端口冲突诊断 | Port Conflict Diagnosis

```bash
#!/bin/bash
# 端口冲突诊断和解决脚本 | Port conflict diagnosis and resolution script

echo "=== 端口冲突诊断 | Port Conflict Diagnosis ==="

# 默认端口配置
DEFAULT_PORTS=(
    "3000:backend"
    "8080:nginx-http"
    "8443:nginx-https"
    "3306:database"
    "80:frontend"
    "443:ssl"
)

# 1. 检查端口占用情况
check_port_usage() {
    echo "1. 检查端口占用情况 | Checking port usage..."

    for port_info in "${DEFAULT_PORTS[@]}"; do
        local port=$(echo "$port_info" | cut -d':' -f1)
        local service=$(echo "$port_info" | cut -d':' -f2)

        echo "   检查端口 $port ($service) | Checking port $port ($service):"

        # 检查端口是否被占用
        if netstat -tuln | grep -q ":$port "; then
            local process_info=$(sudo netstat -tulpn | grep ":$port " | head -1)
            local pid=$(echo "$process_info" | awk '{print $7}' | cut -d'/' -f1)
            local process_name=$(echo "$process_info" | awk '{print $7}' | cut -d'/' -f2)

            echo "     ❌ 端口被占用 | Port in use: PID $pid ($process_name)"

            # 获取更多进程信息
            if [ -n "$pid" ] && [ "$pid" != "-" ]; then
                local cmd=$(ps -p "$pid" -o cmd --no-headers 2>/dev/null || echo "Unknown")
                echo "     进程命令 | Process command: $cmd"
            fi
        else
            echo "     ✅ 端口可用 | Port available"
        fi
    done
}

# 2. 自动解决端口冲突
resolve_port_conflicts() {
    echo "2. 端口冲突解决方案 | Port conflict resolution..."

    local conflicts_found=false

    for port_info in "${DEFAULT_PORTS[@]}"; do
        local port=$(echo "$port_info" | cut -d':' -f1)
        local service=$(echo "$port_info" | cut -d':' -f2)

        if netstat -tuln | grep -q ":$port "; then
            conflicts_found=true
            local process_info=$(sudo netstat -tulpn | grep ":$port " | head -1)
            local pid=$(echo "$process_info" | awk '{print $7}' | cut -d'/' -f1)
            local process_name=$(echo "$process_info" | awk '{print $7}' | cut -d'/' -f2)

            echo "   处理端口 $port 冲突 | Handling port $port conflict:"
            echo "     当前占用进程: PID $pid ($process_name) | Current process: PID $pid ($process_name)"

            # 提供解决选项
            echo "     解决选项 | Resolution options:"
            echo "     1. 停止占用进程 | Stop conflicting process:"
            echo "        sudo kill $pid"
            echo "     2. 强制停止进程 | Force kill process:"
            echo "        sudo kill -9 $pid"
            echo "     3. 修改服务端口 | Change service port:"

            case "$service" in
                "backend")
                    echo "        在 .env 中修改 BACKEND_PORT | Modify BACKEND_PORT in .env"
                    ;;
                "nginx-http")
                    echo "        在 .env 中修改 HTTP_PORT | Modify HTTP_PORT in .env"
                    ;;
                "nginx-https")
                    echo "        在 .env 中修改 HTTPS_PORT | Modify HTTPS_PORT in .env"
                    ;;
                "database")
                    echo "        在 .env 中修改 DB_PORT | Modify DB_PORT in .env"
                    ;;
                "frontend")
                    echo "        在 .env 中修改 FRONTEND_PORT | Modify FRONTEND_PORT in .env"
                    ;;
            esac
            echo
        fi
    done

    if [ "$conflicts_found" = false ]; then
        echo "   ✅ 未发现端口冲突 | No port conflicts found"
    fi
}

# 3. 生成替代端口配置
generate_alternative_ports() {
    echo "3. 生成替代端口配置 | Generating alternative port configuration..."

    cat > port-alternatives.env << EOF
# 替代端口配置 | Alternative port configuration
# 复制到 .env 文件以避免端口冲突 | Copy to .env file to avoid port conflicts

# 后端端口 | Backend port
BACKEND_PORT=3001

# HTTP 端口 | HTTP port
HTTP_PORT=8081

# HTTPS 端口 | HTTPS port
HTTPS_PORT=8444

# 数据库端口 | Database port
DB_PORT=3307

# 前端端口 | Frontend port
FRONTEND_PORT=8082
EOF

    echo "   替代端口配置已生成: port-alternatives.env | Alternative port configuration generated: port-alternatives.env"
    echo "   使用方法 | Usage: cat port-alternatives.env >> .env"
}

# 4. 测试端口连通性
test_port_connectivity() {
    echo "4. 测试端口连通性 | Testing port connectivity..."

    local test_ports=(3000 8080 3306)

    for port in "${test_ports[@]}"; do
        echo "   测试端口 $port | Testing port $port:"

        if nc -z localhost "$port" 2>/dev/null; then
            echo "     ✅ 端口 $port 可连接 | Port $port connectable"
        else
            echo "     ❌ 端口 $port 不可连接 | Port $port not connectable"
        fi
    done
}

# 5. 防火墙检查
check_firewall() {
    echo "5. 防火墙检查 | Firewall check..."

    # 检查 UFW 状态
    if command -v ufw &> /dev/null; then
        echo "   UFW 状态 | UFW status:"
        sudo ufw status | head -10

        # 检查必要端口是否开放
        local required_ports=(22 80 443 8080)
        for port in "${required_ports[@]}"; do
            if sudo ufw status | grep -q "$port"; then
                echo "     ✅ 端口 $port 已开放 | Port $port open"
            else
                echo "     ⚠️  端口 $port 未明确开放 | Port $port not explicitly open"
                echo "       开放命令 | Open command: sudo ufw allow $port"
            fi
        done
    fi

    # 检查 iptables
    if command -v iptables &> /dev/null; then
        echo "   iptables 规则数量 | iptables rules count: $(sudo iptables -L | wc -l)"
    fi
}

# 主函数
main() {
    check_port_usage
    echo
    resolve_port_conflicts
    echo
    generate_alternative_ports
    echo
    test_port_connectivity
    echo
    check_firewall

    echo
    echo "=== 总结和建议 | Summary and Recommendations ==="
    echo "1. 检查上述端口冲突报告 | Check port conflict report above"
    echo "2. 根据需要停止冲突进程或修改端口 | Stop conflicting processes or modify ports as needed"
    echo "3. 使用生成的替代端口配置 | Use generated alternative port configuration"
    echo "4. 确保防火墙允许必要端口 | Ensure firewall allows necessary ports"
    echo "5. 重新启动服务 | Restart services: docker-compose up -d"
}

main "$@"
```

### Docker 网络问题 | Docker Network Issues

#### Docker 网络诊断 | Docker Network Diagnosis

```bash
#!/bin/bash
# Docker 网络诊断脚本 | Docker network diagnosis script

echo "=== Docker 网络诊断 | Docker Network Diagnosis ==="

# 1. 检查 Docker 网络状态
check_docker_networks() {
    echo "1. Docker 网络列表 | Docker network list:"
    docker network ls
    echo

    # 检查项目网络
    local project_network=$(docker network ls | grep poker)
    if [ -n "$project_network" ]; then
        echo "   ✅ 项目网络存在 | Project network exists:"
        echo "$project_network"
    else
        echo "   ⚠️  项目网络不存在 | Project network does not exist"
        echo "   解决方案: docker-compose up -d | Solution: docker-compose up -d"
    fi
}

# 2. 检查容器网络连接
check_container_connectivity() {
    echo "2. 容器网络连接检查 | Container network connectivity check:"

    # 获取运行中的容器
    local containers=$(docker-compose ps --services 2>/dev/null)

    if [ -z "$containers" ]; then
        echo "   ⚠️  没有运行中的容器 | No running containers"
        return
    fi

    # 测试容器间连接
    for container in $containers; do
        echo "   测试 $container 网络连接 | Testing $container network connectivity:"

        if docker-compose ps "$container" | grep -q "Up"; then
            # 测试 DNS 解析
            for target in $containers; do
                if [ "$container" != "$target" ]; then
                    if docker-compose exec -T "$container" nslookup "$target" >/dev/null 2>&1; then
                        echo "     ✅ $container -> $target DNS 解析正常 | DNS resolution OK"
                    else
                        echo "     ❌ $container -> $target DNS 解析失败 | DNS resolution failed"
                    fi

                    # 测试网络连通性
                    if docker-compose exec -T "$container" ping -c 1 "$target" >/dev/null 2>&1; then
                        echo "     ✅ $container -> $target 网络连通 | Network connectivity OK"
                    else
                        echo "     ❌ $container -> $target 网络不通 | Network connectivity failed"
                    fi
                fi
            done
        else
            echo "     ⚠️  $container 容器未运行 | Container not running"
        fi
        echo
    done
}

# 3. 检查端口映射
check_port_mappings() {
    echo "3. 端口映射检查 | Port mapping check:"

    local containers=$(docker ps --format "{{.Names}}" | grep poker)

    for container in $containers; do
        echo "   容器 $container 端口映射 | Container $container port mappings:"
        docker port "$container" 2>/dev/null || echo "     无端口映射 | No port mappings"
        echo
    done
}

# 4. 网络详细信息
show_network_details() {
    echo "4. 网络详细信息 | Network detailed information:"

    local network_name=$(docker network ls --format "{{.Name}}" | grep poker | head -1)

    if [ -n "$network_name" ]; then
        echo "   网络名称: $network_name | Network name: $network_name"
        docker network inspect "$network_name" | jq -r '
        .[0] | {
            Name: .Name,
            Driver: .Driver,
            Subnet: .IPAM.Config[0].Subnet,
            Gateway: .IPAM.Config[0].Gateway,
            Containers: .Containers | keys
        }' 2>/dev/null || docker network inspect "$network_name"
    else
        echo "   ⚠️  未找到项目网络 | Project network not found"
    fi
}

# 5. 网络故障修复
network_troubleshooting() {
    echo "5. 网络故障修复建议 | Network troubleshooting suggestions:"

    cat << EOF

网络问题解决方法 | Network Issue Resolution Methods:

1. 重建网络 | Rebuild network:
   docker-compose down
   docker network prune -f
   docker-compose up -d

2. 清理所有网络 | Clean all networks:
   docker network prune -f

3. 检查 Docker daemon | Check Docker daemon:
   sudo systemctl status docker
   sudo systemctl restart docker

4. 重置 Docker 网络 | Reset Docker networking:
   sudo systemctl stop docker
   sudo rm -rf /var/lib/docker/network
   sudo systemctl start docker

5. 检查 iptables 规则 | Check iptables rules:
   sudo iptables -L -n
   sudo iptables -t nat -L -n

6. 手动创建网络 | Manually create network:
   docker network create poker-network

7. 检查网络驱动 | Check network driver:
   docker info | grep -i network

8. 检查容器日志 | Check container logs:
   docker-compose logs <service-name>
EOF
}

# 6. 网络性能测试
test_network_performance() {
    echo "6. 网络性能测试 | Network performance test:"

    # 检查容器是否运行
    if docker-compose ps backend | grep -q "Up" && docker-compose ps database | grep -q "Up"; then
        echo "   测试 backend -> database 连接性能 | Testing backend -> database connection performance:"

        # 测试连接时间
        local start_time=$(date +%s%N)
        if docker-compose exec -T backend nc -z database 3306; then
            local end_time=$(date +%s%N)
            local duration=$((($end_time - $start_time) / 1000000))
            echo "     连接时间: ${duration}ms | Connection time: ${duration}ms"

            if [ $duration -lt 100 ]; then
                echo "     ✅ 网络性能良好 | Network performance good"
            elif [ $duration -lt 500 ]; then
                echo "     ⚠️  网络性能一般 | Network performance average"
            else
                echo "     ❌ 网络性能较差 | Network performance poor"
            fi
        else
            echo "     ❌ 网络连接失败 | Network connection failed"
        fi
    else
        echo "   ⚠️  服务未完全启动，无法测试性能 | Services not fully started, cannot test performance"
    fi
}

# 主函数
main() {
    check_docker_networks
    echo
    check_container_connectivity
    echo
    check_port_mappings
    echo
    show_network_details
    echo
    test_network_performance
    echo
    network_troubleshooting
}

main "$@"
```

## 性能问题 | Performance Issues

### 系统性能诊断 | System Performance Diagnosis

#### 综合性能分析 | Comprehensive Performance Analysis

```bash
#!/bin/bash
# 综合性能分析脚本 | Comprehensive performance analysis script

echo "=== 系统性能分析 | System Performance Analysis ==="

# 1. CPU 性能分析
analyze_cpu_performance() {
    echo "1. CPU 性能分析 | CPU Performance Analysis:"

    # CPU 使用率
    local cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
    echo "   当前 CPU 使用率: ${cpu_usage}% | Current CPU usage: ${cpu_usage}%"

    # CPU 负载
    local load_avg=$(uptime | awk -F'load average:' '{print $2}')
    echo "   系统负载: $load_avg | System load: $load_avg"

    # CPU 核心数
    local cpu_cores=$(nproc)
    echo "   CPU 核心数: $cpu_cores | CPU cores: $cpu_cores"

    # 容器 CPU 使用
    echo "   容器 CPU 使用情况 | Container CPU usage:"
    docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}" | grep poker

    # CPU 性能评估
    if (( $(echo "$cpu_usage > 80" | bc -l) )); then
        echo "   ❌ CPU 使用率过高 | High CPU usage"
        echo "   建议: 检查高 CPU 进程 | Suggestion: Check high CPU processes"
        ps aux --sort=-%cpu | head -10
    else
        echo "   ✅ CPU 使用率正常 | CPU usage normal"
    fi
}

# 2. 内存性能分析
analyze_memory_performance() {
    echo "2. 内存性能分析 | Memory Performance Analysis:"

    # 系统内存
    echo "   系统内存使用 | System memory usage:"
    free -h

    # 内存使用率
    local mem_usage=$(free | awk 'NR==2{printf "%.1f", $3*100/$2}')
    echo "   内存使用率: ${mem_usage}% | Memory usage: ${mem_usage}%"

    # 容器内存使用
    echo "   容器内存使用情况 | Container memory usage:"
    docker stats --no-stream --format "table {{.Container}}\t{{.MemUsage}}\t{{.MemPerc}}" | grep poker

    # 检查内存泄漏
    echo "   进程内存排序 | Process memory ranking:"
    ps aux --sort=-%mem | head -10

    # 内存性能评估
    if (( $(echo "$mem_usage > 85" | bc -l) )); then
        echo "   ❌ 内存使用率过高 | High memory usage"
        echo "   建议: 检查内存泄漏和优化应用 | Suggestion: Check memory leaks and optimize applications"
    else
        echo "   ✅ 内存使用率正常 | Memory usage normal"
    fi
}

# 3. 磁盘 I/O 性能分析
analyze_disk_performance() {
    echo "3. 磁盘 I/O 性能分析 | Disk I/O Performance Analysis:"

    # 磁盘使用情况
    echo "   磁盘使用情况 | Disk usage:"
    df -h

    # 磁盘 I/O 统计
    if command -v iostat &> /dev/null; then
        echo "   磁盘 I/O 统计 | Disk I/O statistics:"
        iostat -x 1 2 | tail -n +4
    else
        echo "   ⚠️  iostat 未安装，无法获取详细 I/O 统计 | iostat not installed, cannot get detailed I/O statistics"
        echo "   安装命令 | Install command: sudo apt install sysstat"
    fi

    # 检查大文件
    echo "   大文件检查 | Large files check:"
    find . -type f -size +100M -exec ls -lh {} \; 2>/dev/null | head -5

    # Docker 卷使用情况
    echo "   Docker 卷使用情况 | Docker volume usage:"
    docker system df
}

# 4. 网络性能分析
analyze_network_performance() {
    echo "4. 网络性能分析 | Network Performance Analysis:"

    # 网络接口统计
    echo "   网络接口统计 | Network interface statistics:"
    cat /proc/net/dev | column -t

    # 测试外部连接
    echo "   外部连接测试 | External connectivity test:"
    if ping -c 3 8.8.8.8 >/dev/null 2>&1; then
        echo "   ✅ 外部网络连接正常 | External network connectivity OK"
    else
        echo "   ❌ 外部网络连接失败 | External network connectivity failed"
    fi

    # 测试容器间网络
    if docker-compose ps backend | grep -q "Up" && docker-compose ps database | grep -q "Up"; then
        echo "   容器间网络测试 | Inter-container network test:"
        local start_time=$(date +%s%N)
        if docker-compose exec -T backend ping -c 1 database >/dev/null 2>&1; then
            local end_time=$(date +%s%N)
            local ping_time=$((($end_time - $start_time) / 1000000))
            echo "   ✅ 容器间连接正常，延迟: ${ping_time}ms | Inter-container connectivity OK, latency: ${ping_time}ms"
        else
            echo "   ❌ 容器间连接失败 | Inter-container connectivity failed"
        fi
    fi
}

# 5. 应用性能分析
analyze_application_performance() {
    echo "5. 应用性能分析 | Application Performance Analysis:"

    # 测试 API 响应时间
    echo "   API 响应时间测试 | API response time test:"
    if curl -f http://localhost:3000/api/health >/dev/null 2>&1; then
        local response_time=$(curl -o /dev/null -s -w "%{time_total}" http://localhost:3000/api/health)
        local response_ms=$(echo "$response_time * 1000" | bc -l | cut -d'.' -f1)
        echo "   API 响应时间: ${response_ms}ms | API response time: ${response_ms}ms"

        if [ "$response_ms" -lt 500 ]; then
            echo "   ✅ API 响应速度快 | API response fast"
        elif [ "$response_ms" -lt 2000 ]; then
            echo "   ⚠️  API 响应速度一般 | API response average"
        else
            echo "   ❌ API 响应速度慢 | API response slow"
        fi
    else
        echo "   ❌ API 无法访问 | API not accessible"
    fi

    # 数据库连接性能
    echo "   数据库连接性能 | Database connection performance:"
    if docker-compose ps database | grep -q "Up"; then
        local db_start_time=$(date +%s%N)
        if docker-compose exec -T database mysqladmin ping -h localhost --silent; then
            local db_end_time=$(date +%s%N)
            local db_response_time=$((($db_end_time - $db_start_time) / 1000000))
            echo "   数据库响应时间: ${db_response_time}ms | Database response time: ${db_response_time}ms"

            if [ "$db_response_time" -lt 100 ]; then
                echo "   ✅ 数据库响应快 | Database response fast"
            elif [ "$db_response_time" -lt 500 ]; then
                echo "   ⚠️  数据库响应一般 | Database response average"
            else
                echo "   ❌ 数据库响应慢 | Database response slow"
            fi
        else
            echo "   ❌ 数据库连接失败 | Database connection failed"
        fi
    fi
}

# 6. 性能优化建议
provide_performance_recommendations() {
    echo "6. 性能优化建议 | Performance Optimization Recommendations:"

    cat << EOF

系统性能优化建议 | System Performance Optimization Suggestions:

🔧 CPU 优化 | CPU Optimization:
   - 使用多进程/多线程 | Use multi-process/multi-threading
   - 启用 gzip 压缩 | Enable gzip compression
   - 优化算法复杂度 | Optimize algorithm complexity
   - 使用缓存减少计算 | Use caching to reduce computation

💾 内存优化 | Memory Optimization:
   - 实现对象池 | Implement object pooling
   - 定期清理内存 | Regular memory cleanup
   - 优化数据结构 | Optimize data structures
   - 调整 Docker 内存限制 | Adjust Docker memory limits

💿 磁盘优化 | Disk Optimization:
   - 使用 SSD 存储 | Use SSD storage
   - 定期清理日志文件 | Regular log file cleanup
   - 优化数据库索引 | Optimize database indexes
   - 启用磁盘缓存 | Enable disk caching

🌐 网络优化 | Network Optimization:
   - 使用 CDN | Use CDN
   - 启用 HTTP/2 | Enable HTTP/2
   - 优化数据传输格式 | Optimize data transfer format
   - 减少网络请求数量 | Reduce network request count

📊 应用优化 | Application Optimization:
   - 数据库查询优化 | Database query optimization
   - 异步处理优化 | Asynchronous processing optimization
   - 连接池配置 | Connection pool configuration
   - 负载均衡 | Load balancing

🔍 监控建议 | Monitoring Recommendations:
   - 设置性能指标监控 | Set up performance metrics monitoring
   - 配置告警阈值 | Configure alert thresholds
   - 定期性能测试 | Regular performance testing
   - 生成性能报告 | Generate performance reports
EOF
}

# 7. 生成性能报告
generate_performance_report() {
    local report_file="performance_report_$(date +%Y%m%d_%H%M%S).txt"

    echo "7. 生成性能报告 | Generating performance report..."

    {
        echo "扑克信号显示系统性能报告 | Poker Signal Display System Performance Report"
        echo "========================================================================"
        echo "生成时间 | Generated: $(date)"
        echo

        # 系统信息
        echo "系统信息 | System Information:"
        echo "- 操作系统: $(uname -s -r) | OS: $(uname -s -r)"
        echo "- CPU 核心: $(nproc) | CPU cores: $(nproc)"
        echo "- 总内存: $(free -h | awk 'NR==2{print $2}') | Total memory: $(free -h | awk 'NR==2{print $2}')"
        echo "- 磁盘空间: $(df -h / | awk 'NR==2{print $2}') | Disk space: $(df -h / | awk 'NR==2{print $2}')"
        echo

        # 当前性能指标
        echo "当前性能指标 | Current Performance Metrics:"
        echo "- CPU 使用率: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}') | CPU usage: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}')"
        echo "- 内存使用率: $(free | awk 'NR==2{printf "%.1f%%", $3*100/$2}') | Memory usage: $(free | awk 'NR==2{printf "%.1f%%", $3*100/$2}')"
        echo "- 磁盘使用率: $(df / | awk 'NR==2 {print $5}') | Disk usage: $(df / | awk 'NR==2 {print $5}')"
        echo

        # 容器状态
        echo "容器状态 | Container Status:"
        docker-compose ps
        echo

        # 资源使用详情
        echo "资源使用详情 | Resource Usage Details:"
        docker stats --no-stream

    } > "$report_file"

    echo "   性能报告已生成: $report_file | Performance report generated: $report_file"
}

# 主函数
main() {
    analyze_cpu_performance
    echo
    analyze_memory_performance
    echo
    analyze_disk_performance
    echo
    analyze_network_performance
    echo
    analyze_application_performance
    echo
    provide_performance_recommendations
    echo
    generate_performance_report
}

main "$@"
```

## 安全问题 | Security Issues

### 安全漏洞检测 | Security Vulnerability Detection

#### 安全审计脚本 | Security Audit Script

```bash
#!/bin/bash
# 安全审计脚本 | Security audit script

echo "=== 系统安全审计 | System Security Audit ==="

# 1. 容器安全检查
check_container_security() {
    echo "1. 容器安全检查 | Container Security Check:"

    # 检查容器特权模式
    echo "   检查特权容器 | Checking privileged containers:"
    local privileged_containers=$(docker ps --format "{{.Names}}" --filter "label=privileged=true")
    if [ -z "$privileged_containers" ]; then
        echo "   ✅ 未发现特权容器 | No privileged containers found"
    else
        echo "   ⚠️  发现特权容器: $privileged_containers | Found privileged containers: $privileged_containers"
    fi

    # 检查容器用户
    echo "   检查容器运行用户 | Checking container users:"
    docker-compose ps --services | while read service; do
        if docker-compose ps "$service" | grep -q "Up"; then
            local user=$(docker-compose exec -T "$service" whoami 2>/dev/null || echo "unknown")
            if [ "$user" = "root" ]; then
                echo "   ⚠️  $service 以 root 用户运行 | $service running as root"
            else
                echo "   ✅ $service 以非 root 用户运行: $user | $service running as non-root: $user"
            fi
        fi
    done

    # 检查容器网络模式
    echo "   检查网络安全配置 | Checking network security configuration:"
    docker network ls --format "{{.Name}}" | grep poker | while read network; do
        local driver=$(docker network inspect "$network" --format "{{.Driver}}")
        echo "   网络 $network 驱动: $driver | Network $network driver: $driver"
    done
}

# 2. 镜像安全检查
check_image_security() {
    echo "2. 镜像安全检查 | Image Security Check:"

    # 检查镜像来源
    echo "   检查镜像来源 | Checking image sources:"
    docker images --format "{{.Repository}}:{{.Tag}}" | grep -E "(poker|local)" | while read image; do
        echo "   镜像: $image | Image: $image"

        # 检查镜像历史
        local layers=$(docker history "$image" --format "{{.CreatedBy}}" 2>/dev/null | wc -l)
        echo "     层数: $layers | Layers: $layers"
    done

    # 漏洞扫描 (如果有 trivy)
    if command -v trivy &> /dev/null; then
        echo "   执行漏洞扫描 | Running vulnerability scan:"
        docker images --format "{{.Repository}}:{{.Tag}}" | grep poker | head -3 | while read image; do
            echo "   扫描镜像: $image | Scanning image: $image"
            trivy image --severity HIGH,CRITICAL "$image" | head -20
        done
    else
        echo "   ⚠️  未安装 trivy，跳过漏洞扫描 | trivy not installed, skipping vulnerability scan"
        echo "   安装命令 | Install command: curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh -s -- -b /usr/local/bin"
    fi
}

# 3. 配置安全检查
check_configuration_security() {
    echo "3. 配置安全检查 | Configuration Security Check:"

    # 检查敏感文件权限
    echo "   检查敏感文件权限 | Checking sensitive file permissions:"
    local sensitive_files=(".env" "secrets/" "nginx/ssl/")

    for file in "${sensitive_files[@]}"; do
        if [ -e "$file" ]; then
            local perms=$(stat -c "%a" "$file" 2>/dev/null)
            local owner=$(stat -c "%U:%G" "$file" 2>/dev/null)
            echo "   $file: 权限 $perms, 所有者 $owner | permissions $perms, owner $owner"

            # 检查权限是否过于宽松
            if [ "$file" = ".env" ] && [ "$perms" != "600" ] && [ "$perms" != "644" ]; then
                echo "     ⚠️  .env 文件权限过于宽松 | .env file permissions too permissive"
            fi

            if [[ "$file" == *"ssl"* ]] && [ "$perms" = "777" ]; then
                echo "     ❌ SSL 文件权限不安全 | SSL file permissions insecure"
            fi
        else
            echo "   $file: 文件不存在 | file not found"
        fi
    done

    # 检查环境变量
    echo "   检查环境变量安全性 | Checking environment variable security:"
    local insecure_patterns=("password.*=.*123" "secret.*=.*test" "key.*=.*default")

    for pattern in "${insecure_patterns[@]}"; do
        if grep -qi "$pattern" .env 2>/dev/null; then
            echo "   ⚠️  发现不安全的配置模式: $pattern | Found insecure configuration pattern: $pattern"
        fi
    done

    # 检查默认密码
    local default_passwords=("admin" "password" "123456" "root")
    for password in "${default_passwords[@]}"; do
        if grep -q "$password" .env 2>/dev/null; then
            echo "   ❌ 发现默认密码: $password | Found default password: $password"
        fi
    done
}

# 4. 网络安全检查
check_network_security() {
    echo "4. 网络安全检查 | Network Security Check:"

    # 检查开放端口
    echo "   检查开放端口 | Checking open ports:"
    netstat -tuln | grep LISTEN | while read line; do
        local port=$(echo "$line" | awk '{print $4}' | cut -d':' -f2)
        local service=$(echo "$line" | awk '{print $1}')
        echo "   开放端口: $port ($service) | Open port: $port ($service)"
    done

    # 检查防火墙状态
    echo "   检查防火墙状态 | Checking firewall status:"
    if command -v ufw &> /dev/null; then
        local ufw_status=$(sudo ufw status | head -1)
        echo "   UFW: $ufw_status"

        if echo "$ufw_status" | grep -q "inactive"; then
            echo "   ⚠️  防火墙未启用 | Firewall not enabled"
        fi
    else
        echo "   ⚠️  UFW 未安装 | UFW not installed"
    fi

    # 检查 SSL/TLS 配置
    echo "   检查 SSL/TLS 配置 | Checking SSL/TLS configuration:"
    if [ -f "nginx/ssl/server.crt" ]; then
        local cert_info=$(openssl x509 -in nginx/ssl/server.crt -text -noout 2>/dev/null)
        local expiry_date=$(echo "$cert_info" | grep "Not After" | cut -d':' -f2-)
        echo "   SSL 证书到期时间: $expiry_date | SSL certificate expiry: $expiry_date"

        # 检查证书有效性
        if openssl x509 -checkend 2592000 -noout -in nginx/ssl/server.crt 2>/dev/null; then
            echo "   ✅ SSL 证书在30天内有效 | SSL certificate valid for 30 days"
        else
            echo "   ⚠️  SSL 证书将在30天内过期 | SSL certificate expires within 30 days"
        fi
    else
        echo "   ⚠️  未找到 SSL 证书 | SSL certificate not found"
    fi
}

# 5. 访问日志安全分析
analyze_access_logs() {
    echo "5. 访问日志安全分析 | Access Log Security Analysis:"

    # 分析可疑访问模式
    echo "   分析可疑访问模式 | Analyzing suspicious access patterns:"

    # 检查高频IP
    echo "   高频访问IP | High frequency IPs:"
    ./scripts/logs.sh -t 1d 2>/dev/null | awk '{print $1}' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | sort | uniq -c | sort -nr | head -5

    # 检查错误请求
    echo "   错误请求统计 | Error request statistics:"
    local error_4xx=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -c " 4[0-9][0-9] " || echo "0")
    local error_5xx=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -c " 5[0-9][0-9] " || echo "0")
    echo "   4xx 错误: $error_4xx | 4xx errors: $error_4xx"
    echo "   5xx 错误: $error_5xx | 5xx errors: $error_5xx"

    # 检查可疑用户代理
    echo "   可疑用户代理 | Suspicious user agents:"
    ./scripts/logs.sh -t 1d 2>/dev/null | grep -i -E "(bot|crawler|scanner|wget|curl)" | head -5

    # 检查攻击模式
    echo "   攻击模式检测 | Attack pattern detection:"
    local attack_patterns=("\.\./" "script>" "SELECT.*FROM" "UNION.*SELECT")
    for pattern in "${attack_patterns[@]}"; do
        local count=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -c "$pattern" || echo "0")
        if [ "$count" -gt 0 ]; then
            echo "   ⚠️  检测到攻击模式 '$pattern': $count 次 | Detected attack pattern '$pattern': $count times"
        fi
    done
}

# 6. 安全加固建议
provide_security_recommendations() {
    echo "6. 安全加固建议 | Security Hardening Recommendations:"

    cat << EOF

🔒 安全加固建议 | Security Hardening Recommendations:

容器安全 | Container Security:
- 使用非 root 用户运行容器 | Run containers as non-root user
- 限制容器资源使用 | Limit container resource usage
- 定期更新基础镜像 | Regularly update base images
- 使用多阶段构建减少攻击面 | Use multi-stage builds to reduce attack surface

网络安全 | Network Security:
- 启用防火墙并配置最小权限 | Enable firewall with minimal permissions
- 使用强 SSL/TLS 配置 | Use strong SSL/TLS configuration
- 定期更新 SSL 证书 | Regularly update SSL certificates
- 实施网络分段 | Implement network segmentation

访问控制 | Access Control:
- 使用强密码策略 | Use strong password policies
- 启用双因素认证 | Enable two-factor authentication
- 定期轮换密钥和密码 | Regularly rotate keys and passwords
- 实施最小权限原则 | Implement principle of least privilege

监控和审计 | Monitoring and Auditing:
- 启用访问日志记录 | Enable access logging
- 配置安全监控告警 | Configure security monitoring alerts
- 定期安全审计 | Regular security audits
- 实施入侵检测系统 | Implement intrusion detection system

数据保护 | Data Protection:
- 加密敏感数据 | Encrypt sensitive data
- 定期备份数据 | Regular data backups
- 实施数据脱敏 | Implement data anonymization
- 配置数据访问控制 | Configure data access controls
EOF
}

# 7. 生成安全报告
generate_security_report() {
    local report_file="security_audit_$(date +%Y%m%d_%H%M%S).txt"

    echo "7. 生成安全审计报告 | Generating security audit report..."

    {
        echo "扑克信号显示系统安全审计报告 | Poker Signal Display System Security Audit Report"
        echo "============================================================================="
        echo "审计时间 | Audit Time: $(date)"
        echo

        echo "审计范围 | Audit Scope:"
        echo "- 容器安全配置 | Container security configuration"
        echo "- 镜像安全扫描 | Image security scanning"
        echo "- 网络安全检查 | Network security check"
        echo "- 访问控制审计 | Access control audit"
        echo "- 日志安全分析 | Log security analysis"
        echo

        # 重新运行检查并记录结果
        echo "详细检查结果 | Detailed Check Results:"
        echo "======================================="

        # 这里可以重新调用各个检查函数，或者保存之前的输出
        echo "注意: 详细结果请查看终端输出 | Note: See terminal output for detailed results"

    } > "$report_file"

    echo "   安全审计报告已生成: $report_file | Security audit report generated: $report_file"
}

# 主函数
main() {
    check_container_security
    echo
    check_image_security
    echo
    check_configuration_security
    echo
    check_network_security
    echo
    analyze_access_logs
    echo
    provide_security_recommendations
    echo
    generate_security_report
}

main "$@"
```

## 日志分析 | Log Analysis

### 日志故障排除 | Log Troubleshooting

#### 智能日志分析器 | Intelligent Log Analyzer

```bash
#!/bin/bash
# 智能日志分析器 | Intelligent log analyzer

echo "=== 智能日志分析 | Intelligent Log Analysis ==="

# 1. 错误模式检测
detect_error_patterns() {
    echo "1. 错误模式检测 | Error Pattern Detection:"

    # 定义错误模式
    local error_patterns=(
        "Error:|ERROR:"
        "Exception:|exception:"
        "Failed:|FAILED:"
        "Timeout:|timeout:"
        "Connection refused"
        "Cannot connect"
        "Access denied"
        "Permission denied"
        "Out of memory"
        "Disk full"
        "No space left"
    )

    echo "   扫描最近24小时的错误 | Scanning errors in last 24 hours:"

    for pattern in "${error_patterns[@]}"; do
        local count=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "$pattern" || echo "0")
        if [ "$count" -gt 0 ]; then
            echo "   ⚠️  '$pattern': $count 次 | times"

            # 显示最近的几个错误示例
            echo "   最近示例 | Recent examples:"
            ./scripts/logs.sh -t 1d 2>/dev/null | grep -i "$pattern" | tail -3 | sed 's/^/     /'
        fi
    done
}

# 2. 性能问题检测
detect_performance_issues() {
    echo "2. 性能问题检测 | Performance Issue Detection:"

    # 检测慢请求
    echo "   检测慢请求 | Detecting slow requests:"
    local slow_requests=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -E "([0-9]+\.[0-9]+s|[5-9][0-9][0-9][0-9]ms)" | wc -l)
    echo "   慢请求数量: $slow_requests | Slow requests: $slow_requests"

    if [ "$slow_requests" -gt 10 ]; then
        echo "   ⚠️  发现较多慢请求 | Many slow requests detected"
        echo "   慢请求示例 | Slow request examples:"
        ./scripts/logs.sh -t 1d 2>/dev/null | grep -E "([0-9]+\.[0-9]+s|[5-9][0-9][0-9][0-9]ms)" | head -5 | sed 's/^/     /'
    fi

    # 检测高频错误
    echo "   检测高频错误 | Detecting frequent errors:"
    local error_frequency=$(./scripts/logs.sh -l error -t 1h 2>/dev/null | wc -l)
    echo "   最近1小时错误数: $error_frequency | Errors in last hour: $error_frequency"

    if [ "$error_frequency" -gt 50 ]; then
        echo "   ❌ 错误频率过高 | Error frequency too high"
    elif [ "$error_frequency" -gt 10 ]; then
        echo "   ⚠️  错误频率较高 | Error frequency high"
    else
        echo "   ✅ 错误频率正常 | Error frequency normal"
    fi
}

# 3. 安全事件检测
detect_security_events() {
    echo "3. 安全事件检测 | Security Event Detection:"

    # 检测可疑活动模式
    local security_patterns=(
        "401.*Unauthorized"
        "403.*Forbidden"
        "429.*Too Many Requests"
        "SQL.*injection"
        "XSS.*attack"
        "Brute.*force"
        "Invalid.*login"
    )

    echo "   扫描安全事件 | Scanning security events:"

    for pattern in "${security_patterns[@]}"; do
        local count=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "$pattern" || echo "0")
        if [ "$count" -gt 0 ]; then
            echo "   ⚠️  安全事件 '$pattern': $count 次 | Security event '$pattern': $count times"
        fi
    done

    # 检测异常 IP 活动
    echo "   异常 IP 活动分析 | Abnormal IP activity analysis:"
    local top_ips=$(./scripts/logs.sh -t 1d 2>/dev/null | awk '{print $1}' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+$' | sort | uniq -c | sort -nr | head -5)

    if [ -n "$top_ips" ]; then
        echo "   高频访问 IP | High frequency IPs:"
        echo "$top_ips" | while read count ip; do
            if [ "$count" -gt 1000 ]; then
                echo "     ⚠️  $ip: $count 次访问 (可能异常) | accesses (possibly abnormal)"
            else
                echo "     ✅ $ip: $count 次访问 (正常) | accesses (normal)"
            fi
        done
    fi
}

# 4. 服务可用性分析
analyze_service_availability() {
    echo "4. 服务可用性分析 | Service Availability Analysis:"

    # 分析服务重启次数
    echo "   服务重启分析 | Service restart analysis:"
    local restart_patterns=("Starting" "Restarting" "Stopped" "Killed")

    for pattern in "${restart_patterns[@]}"; do
        local count=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "$pattern" || echo "0")
        echo "   '$pattern' 事件: $count 次 | events: $count times"
    done

    # 分析连接问题
    echo "   连接问题分析 | Connection issue analysis:"
    local connection_errors=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "connection.*refused\|connection.*timeout\|connection.*failed" || echo "0")
    echo "   连接错误: $connection_errors 次 | Connection errors: $connection_errors times"

    if [ "$connection_errors" -gt 20 ]; then
        echo "   ❌ 连接问题频繁 | Frequent connection issues"
    elif [ "$connection_errors" -gt 5 ]; then
        echo "   ⚠️  存在连接问题 | Some connection issues"
    else
        echo "   ✅ 连接状况良好 | Good connection status"
    fi
}

# 5. 资源使用分析
analyze_resource_usage() {
    echo "5. 资源使用分析 | Resource Usage Analysis:"

    # 分析内存使用警告
    echo "   内存使用警告 | Memory usage warnings:"
    local memory_warnings=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "out of memory\|memory.*full\|oom" || echo "0")
    echo "   内存警告: $memory_warnings 次 | Memory warnings: $memory_warnings times"

    # 分析磁盘空间警告
    echo "   磁盘空间警告 | Disk space warnings:"
    local disk_warnings=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "disk.*full\|no space left\|disk.*usage" || echo "0")
    echo "   磁盘警告: $disk_warnings 次 | Disk warnings: $disk_warnings times"

    # 分析CPU使用警告
    echo "   CPU 使用警告 | CPU usage warnings:"
    local cpu_warnings=$(./scripts/logs.sh -t 1d 2>/dev/null | grep -ci "cpu.*high\|cpu.*usage\|load.*average" || echo "0")
    echo "   CPU 警告: $cpu_warnings 次 | CPU warnings: $cpu_warnings times"
}

# 6. 生成诊断建议
generate_diagnostic_suggestions() {
    echo "6. 诊断建议 | Diagnostic Suggestions:"

    cat << EOF

📊 日志分析诊断建议 | Log Analysis Diagnostic Suggestions:

🔍 常见问题解决 | Common Issue Resolution:

1. 连接错误 | Connection Errors:
   - 检查网络配置 | Check network configuration
   - 验证服务端口 | Verify service ports
   - 检查防火墙设置 | Check firewall settings

2. 性能问题 | Performance Issues:
   - 分析慢查询日志 | Analyze slow query logs
   - 检查资源使用情况 | Check resource usage
   - 优化数据库索引 | Optimize database indexes

3. 安全问题 | Security Issues:
   - 封禁可疑 IP | Block suspicious IPs
   - 加强访问控制 | Strengthen access control
   - 更新安全补丁 | Update security patches

4. 资源不足 | Resource Shortage:
   - 清理磁盘空间 | Clean disk space
   - 增加内存配置 | Increase memory allocation
   - 优化资源使用 | Optimize resource usage

📈 监控改进 | Monitoring Improvements:

1. 日志级别优化 | Log Level Optimization:
   - 生产环境使用 WARN 级别 | Use WARN level for production
   - 开发环境使用 DEBUG 级别 | Use DEBUG level for development

2. 日志轮转配置 | Log Rotation Configuration:
   - 配置合适的日志大小限制 | Configure appropriate log size limits
   - 设置日志保留策略 | Set log retention policies

3. 告警配置 | Alert Configuration:
   - 设置错误率阈值告警 | Set error rate threshold alerts
   - 配置性能指标监控 | Configure performance metric monitoring

🛠️ 故障排除步骤 | Troubleshooting Steps:

1. 立即检查 | Immediate Checks:
   ./scripts/health-check.sh
   ./scripts/logs.sh -l error -t 1h

2. 深入分析 | Deep Analysis:
   ./scripts/logs.sh -z
   docker stats --no-stream

3. 性能测试 | Performance Testing:
   curl -w "@curl-format.txt" -o /dev/null -s http://localhost:3000/api/health
EOF
}

# 7. 智能建议生成
generate_intelligent_recommendations() {
    echo "7. 智能建议 | Intelligent Recommendations:"

    # 基于日志分析结果生成建议
    local error_count=$(./scripts/logs.sh -l error -t 1d 2>/dev/null | wc -l)
    local warning_count=$(./scripts/logs.sh -l warn -t 1d 2>/dev/null | wc -l)

    echo "   基于当前状况的建议 | Recommendations based on current status:"

    if [ "$error_count" -gt 100 ]; then
        echo "   🚨 紧急: 错误数量过多 ($error_count)，需要立即处理 | URGENT: Too many errors ($error_count), immediate action required"
        echo "     1. 检查系统资源是否充足 | Check if system resources are sufficient"
        echo "     2. 验证所有服务是否正常运行 | Verify all services are running normally"
        echo "     3. 检查最近的配置变更 | Check recent configuration changes"
    elif [ "$error_count" -gt 20 ]; then
        echo "   ⚠️  注意: 错误数量较多 ($error_count)，建议调查 | ATTENTION: Many errors ($error_count), investigation recommended"
        echo "     1. 分析错误模式 | Analyze error patterns"
        echo "     2. 检查日志详情 | Check log details"
    else
        echo "   ✅ 错误数量在正常范围 ($error_count) | Error count within normal range ($error_count)"
    fi

    if [ "$warning_count" -gt 500 ]; then
        echo "   ⚠️  警告数量较多 ($warning_count)，可能影响性能 | Many warnings ($warning_count), may affect performance"
        echo "     1. 优化代码减少警告 | Optimize code to reduce warnings"
        echo "     2. 调整日志级别 | Adjust log levels"
    fi
}

# 主函数
main() {
    detect_error_patterns
    echo
    detect_performance_issues
    echo
    detect_security_events
    echo
    analyze_service_availability
    echo
    analyze_resource_usage
    echo
    generate_diagnostic_suggestions
    echo
    generate_intelligent_recommendations

    echo
    echo "=== 分析完成 | Analysis Complete ==="
    echo "建议运行以下命令获取更多信息 | Run the following commands for more information:"
    echo "- ./scripts/logs.sh -l error -t 1d"
    echo "- ./scripts/health-check.sh -r"
    echo "- ./scripts/logs.sh -z"
}

main "$@"
```

## 紧急恢复 | Emergency Recovery

### 系统故障恢复 | System Failure Recovery

#### 紧急恢复脚本 | Emergency Recovery Script

```bash
#!/bin/bash
# 紧急恢复脚本 | Emergency recovery script

set -euo pipefail

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${RED}=== 紧急恢复模式 | Emergency Recovery Mode ===${NC}"

RECOVERY_TYPE="$1"
BACKUP_NAME="${2:-}"

# 函数定义
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}"
}

# 显示帮助信息
show_help() {
    cat << EOF
紧急恢复脚本 | Emergency Recovery Script

使用方法 | Usage:
    $0 <recovery_type> [backup_name]

恢复类型 | Recovery Types:
    quick                   快速恢复 (重启服务) | Quick recovery (restart services)
    service <service_name>  单个服务恢复 | Single service recovery
    database               数据库恢复 | Database recovery
    full [backup_name]     完整恢复 | Full recovery
    network                网络恢复 | Network recovery
    clean                  清理重建 | Clean rebuild
    rollback <backup_name> 回滚到备份 | Rollback to backup

示例 | Examples:
    $0 quick                           # 快速重启所有服务
    $0 service backend                 # 恢复后端服务
    $0 database                        # 恢复数据库
    $0 full backup_20231201_120000     # 完整系统恢复
    $0 rollback backup_20231201_120000 # 回滚到指定备份
    $0 clean                          # 清理并重建系统
EOF
}

# 预检查
pre_check() {
    log "执行预检查... | Performing pre-checks..."

    # 检查权限
    if [ "$EUID" -eq 0 ]; then
        warn "以 root 用户运行可能导致权限问题 | Running as root may cause permission issues"
    fi

    # 检查 Docker
    if ! docker info &> /dev/null; then
        error "Docker 未运行，请启动 Docker | Docker not running, please start Docker"
    fi

    # 检查磁盘空间
    local disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [ "$disk_usage" -gt 95 ]; then
        error "磁盘空间不足 ($disk_usage%)，无法进行恢复操作 | Insufficient disk space ($disk_usage%), cannot perform recovery"
    fi

    log "预检查完成 | Pre-checks completed"
}

# 创建紧急备份
create_emergency_backup() {
    log "创建紧急备份... | Creating emergency backup..."

    local backup_name="emergency_$(date +%Y%m%d_%H%M%S)"

    # 快速备份关键数据
    if docker-compose ps database | grep -q "Up"; then
        log "备份数据库... | Backing up database..."
        docker-compose exec -T database mysqldump \
            -u root -p"${DB_ROOT_PASSWORD:-poker_admin_2024}" \
            --single-transaction \
            --routines \
            --triggers \
            --all-databases > "emergency_db_backup.sql" || warn "数据库备份失败 | Database backup failed"
    fi

    # 备份配置文件
    log "备份配置文件... | Backing up configuration files..."
    tar -czf "emergency_config_backup.tar.gz" .env nginx/ secrets/ config/ 2>/dev/null || warn "配置备份失败 | Configuration backup failed"

    log "紧急备份完成 | Emergency backup completed"
}

# 快速恢复
quick_recovery() {
    log "执行快速恢复... | Performing quick recovery..."

    # 1. 创建紧急备份
    create_emergency_backup

    # 2. 重启所有服务
    log "重启所有服务... | Restarting all services..."
    docker-compose restart

    # 3. 等待服务启动
    log "等待服务启动... | Waiting for services to start..."
    sleep 30

    # 4. 健康检查
    log "执行健康检查... | Performing health check..."
    if ./scripts/health-check.sh; then
        log "快速恢复成功! | Quick recovery successful!"
    else
        warn "快速恢复可能未完全成功，请检查服务状态 | Quick recovery may not be fully successful, check service status"
    fi
}

# 单个服务恢复
service_recovery() {
    local service_name="$1"

    if [ -z "$service_name" ]; then
        error "请指定服务名称 | Please specify service name"
    fi

    log "恢复服务: $service_name | Recovering service: $service_name"

    # 1. 检查服务是否存在
    if ! docker-compose ps --services | grep -q "^${service_name}$"; then
        error "服务 $service_name 不存在 | Service $service_name does not exist"
    fi

    # 2. 停止服务
    log "停止服务... | Stopping service..."
    docker-compose stop "$service_name"

    # 3. 检查服务依赖
    case "$service_name" in
        "backend")
            log "检查数据库依赖... | Checking database dependency..."
            if ! docker-compose ps database | grep -q "Up"; then
                log "启动数据库服务... | Starting database service..."
                docker-compose up -d database
                sleep 20
            fi
            ;;
        "frontend")
            log "检查后端依赖... | Checking backend dependency..."
            if ! docker-compose ps backend | grep -q "Up"; then
                log "启动后端服务... | Starting backend service..."
                docker-compose up -d backend
                sleep 15
            fi
            ;;
    esac

    # 4. 重新创建并启动服务
    log "重新创建并启动服务... | Recreating and starting service..."
    docker-compose up -d --force-recreate "$service_name"

    # 5. 等待服务启动
    log "等待服务启动... | Waiting for service to start..."
    sleep 15

    # 6. 验证服务状态
    if docker-compose ps "$service_name" | grep -q "Up"; then
        log "服务 $service_name 恢复成功! | Service $service_name recovery successful!"
    else
        error "服务 $service_name 恢复失败 | Service $service_name recovery failed"
    fi
}

# 数据库恢复
database_recovery() {
    log "执行数据库恢复... | Performing database recovery..."

    # 1. 创建数据库备份
    create_emergency_backup

    # 2. 停止依赖数据库的服务
    log "停止依赖服务... | Stopping dependent services..."
    docker-compose stop backend frontend

    # 3. 重启数据库
    log "重启数据库服务... | Restarting database service..."
    docker-compose stop database
    docker-compose up -d database

    # 4. 等待数据库启动
    log "等待数据库启动... | Waiting for database to start..."
    local max_attempts=30
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if docker-compose exec -T database mysqladmin ping -h localhost --silent; then
            log "数据库启动成功 | Database started successfully"
            break
        fi

        attempt=$((attempt + 1))
        info "等待数据库启动... ($attempt/$max_attempts) | Waiting for database... ($attempt/$max_attempts)"
        sleep 2
    done

    if [ $attempt -eq $max_attempts ]; then
        error "数据库启动超时 | Database startup timeout"
    fi

    # 5. 验证数据库状态
    log "验证数据库状态... | Verifying database status..."
    docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD:-poker_admin_2024}" -e "SELECT 1;" || error "数据库连接失败 | Database connection failed"

    # 6. 重启其他服务
    log "重启其他服务... | Restarting other services..."
    docker-compose up -d backend frontend

    log "数据库恢复完成! | Database recovery completed!"
}

# 完整恢复
full_recovery() {
    local backup_name="$1"

    log "执行完整系统恢复... | Performing full system recovery..."

    # 1. 验证备份文件
    if [ -n "$backup_name" ]; then
        log "恢复到备份: $backup_name | Restoring to backup: $backup_name"

        if [ ! -f "backups/${backup_name}.tar.gz" ] && [ ! -d "backups/${backup_name}" ]; then
            error "备份 $backup_name 不存在 | Backup $backup_name does not exist"
        fi

        # 恢复备份
        ./scripts/backup.sh -R "$backup_name"
    else
        log "执行完整重建... | Performing complete rebuild..."

        # 2. 停止所有服务
        log "停止所有服务... | Stopping all services..."
        docker-compose down

        # 3. 清理资源
        log "清理 Docker 资源... | Cleaning Docker resources..."
        docker system prune -f

        # 4. 重新构建镜像
        log "重新构建镜像... | Rebuilding images..."
        docker-compose build --no-cache

        # 5. 启动服务
        log "启动服务... | Starting services..."
        docker-compose up -d
    fi

    # 6. 验证恢复
    log "验证系统恢复... | Verifying system recovery..."
    sleep 60

    if ./scripts/health-check.sh; then
        log "完整恢复成功! | Full recovery successful!"
    else
        error "完整恢复失败，请检查日志 | Full recovery failed, check logs"
    fi
}

# 网络恢复
network_recovery() {
    log "执行网络恢复... | Performing network recovery..."

    # 1. 停止服务
    log "停止服务... | Stopping services..."
    docker-compose down

    # 2. 清理网络
    log "清理 Docker 网络... | Cleaning Docker networks..."
    docker network prune -f

    # 3. 重启 Docker
    log "重启 Docker 服务... | Restarting Docker service..."
    sudo systemctl restart docker
    sleep 10

    # 4. 重新创建网络和启动服务
    log "重新启动服务... | Restarting services..."
    docker-compose up -d

    # 5. 验证网络连接
    log "验证网络连接... | Verifying network connectivity..."
    sleep 30

    if docker-compose exec -T backend ping -c 2 database >/dev/null 2>&1; then
        log "网络恢复成功! | Network recovery successful!"
    else
        error "网络恢复失败 | Network recovery failed"
    fi
}

# 清理重建
clean_rebuild() {
    warn "警告: 此操作将删除所有数据和配置! | WARNING: This will delete all data and configuration!"
    read -p "确认继续? (输入 'YES' 确认) | Confirm to continue? (Type 'YES' to confirm): " -r

    if [ "$REPLY" != "YES" ]; then
        error "操作已取消 | Operation cancelled"
    fi

    log "执行清理重建... | Performing clean rebuild..."

    # 1. 创建紧急备份
    create_emergency_backup

    # 2. 停止并删除所有服务
    log "停止并删除所有服务... | Stopping and removing all services..."
    docker-compose down -v --remove-orphans

    # 3. 删除镜像
    log "删除项目镜像... | Removing project images..."
    docker images --format "{{.Repository}}:{{.Tag}}" | grep poker | xargs -r docker rmi -f

    # 4. 清理系统
    log "清理 Docker 系统... | Cleaning Docker system..."
    docker system prune -af --volumes

    # 5. 重新构建
    log "重新构建系统... | Rebuilding system..."
    docker-compose build --no-cache
    docker-compose up -d

    # 6. 等待并验证
    log "等待系统启动... | Waiting for system startup..."
    sleep 120

    if ./scripts/health-check.sh; then
        log "清理重建成功! | Clean rebuild successful!"
    else
        error "清理重建失败 | Clean rebuild failed"
    fi
}

# 回滚操作
rollback_recovery() {
    local backup_name="$1"

    if [ -z "$backup_name" ]; then
        error "请指定备份名称 | Please specify backup name"
    fi

    log "回滚到备份: $backup_name | Rolling back to backup: $backup_name"

    # 使用备份脚本恢复
    ./scripts/backup.sh -R "$backup_name"

    log "回滚完成! | Rollback completed!"
}

# 主函数
main() {
    if [ $# -eq 0 ]; then
        show_help
        exit 1
    fi

    # 预检查
    pre_check

    case "$RECOVERY_TYPE" in
        "quick")
            quick_recovery
            ;;
        "service")
            service_recovery "$BACKUP_NAME"
            ;;
        "database")
            database_recovery
            ;;
        "full")
            full_recovery "$BACKUP_NAME"
            ;;
        "network")
            network_recovery
            ;;
        "clean")
            clean_rebuild
            ;;
        "rollback")
            rollback_recovery "$BACKUP_NAME"
            ;;
        "-h"|"--help")
            show_help
            ;;
        *)
            error "未知恢复类型: $RECOVERY_TYPE | Unknown recovery type: $RECOVERY_TYPE"
            ;;
    esac

    log "恢复操作完成! | Recovery operation completed!"
}

# 捕获错误和退出信号
trap 'error "紧急恢复脚本被中断 | Emergency recovery script interrupted"' INT TERM

# 执行主函数
main "$@"
```

---

## 总结 | Summary

本故障排除指南提供了扑克信号显示系统的全面故障诊断和解决方案，包括：
This troubleshooting guide provides comprehensive fault diagnosis and solutions for the Poker Signal Display System, including:

### 主要功能 | Main Features

1. **常见问题快速解决** | Quick resolution of common issues
2. **系统性诊断工具** | Systematic diagnostic tools
3. **自动化故障检测** | Automated fault detection
4. **智能恢复建议** | Intelligent recovery recommendations
5. **紧急恢复程序** | Emergency recovery procedures

### 使用建议 | Usage Recommendations

1. **预防为主** | Prevention first - 定期执行健康检查和维护
2. **快速响应** | Quick response - 使用自动化脚本快速诊断
3. **详细记录** | Detailed logging - 保存故障处理过程和结果
4. **持续改进** | Continuous improvement - 根据经验更新故障处理流程

### 紧急联系 | Emergency Contact

如遇到无法解决的问题，请联系技术支持：
For issues that cannot be resolved, please contact technical support:

- 📧 紧急邮箱 | Emergency Email: emergency@poker-signal.com
- 📱 紧急电话 | Emergency Phone: +86-xxx-xxxx-xxxx (24/7)
- 💬 在线支持 | Online Support: https://support.poker-signal.com

记住：及时的故障处理是系统稳定运行的关键。
Remember: Timely troubleshooting is key to stable system operation.