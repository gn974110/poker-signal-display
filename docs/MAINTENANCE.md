# 扑克信号显示系统维护指南
# Poker Signal Display System Maintenance Guide

## 目录 | Table of Contents

- [维护概述](#维护概述--maintenance-overview)
- [日常维护](#日常维护--daily-maintenance)
- [系统监控](#系统监控--system-monitoring)
- [备份与恢复](#备份与恢复--backup-and-recovery)
- [性能优化](#性能优化--performance-optimization)
- [安全维护](#安全维护--security-maintenance)
- [故障处理](#故障处理--incident-handling)
- [系统更新](#系统更新--system-updates)

## 维护概述 | Maintenance Overview

### 维护目标 | Maintenance Objectives

系统维护的主要目标 | Primary objectives of system maintenance:

1. **确保系统稳定运行 | Ensure System Stability**
   - 保持 99.9% 以上的可用性 | Maintain 99.9%+ availability
   - 预防系统故障 | Prevent system failures
   - 快速响应问题 | Rapid issue response

2. **优化系统性能 | Optimize System Performance**
   - 监控系统资源使用 | Monitor system resource usage
   - 优化数据库性能 | Optimize database performance
   - 提升用户体验 | Improve user experience

3. **保障数据安全 | Ensure Data Security**
   - 定期备份数据 | Regular data backups
   - 监控安全威胁 | Monitor security threats
   - 更新安全补丁 | Update security patches

### 维护时间表 | Maintenance Schedule

| 频率 | Frequency | 维护任务 | Maintenance Tasks | 预计时间 | Estimated Time |
|------|-----------|----------|-------------------|----------|----------------|
| 每日 | Daily | 系统监控、日志检查 | System monitoring, log review | 30分钟 | 30 min |
| 每周 | Weekly | 备份验证、性能检查 | Backup verification, performance check | 1小时 | 1 hour |
| 每月 | Monthly | 安全更新、清理维护 | Security updates, cleanup maintenance | 2小时 | 2 hours |
| 每季度 | Quarterly | 全面体检、容量规划 | Comprehensive health check, capacity planning | 4小时 | 4 hours |

## 日常维护 | Daily Maintenance

### 系统状态检查 | System Status Check

每日系统状态检查清单 | Daily system status checklist:

```bash
#!/bin/bash
# 每日维护脚本 | Daily maintenance script

echo "=== $(date) 每日维护检查 | Daily Maintenance Check ==="

# 1. 检查服务状态 | Check service status
echo "检查服务状态... | Checking service status..."
./scripts/health-check.sh

# 2. 检查系统资源 | Check system resources
echo "检查系统资源... | Checking system resources..."
df -h
free -h
docker stats --no-stream

# 3. 检查错误日志 | Check error logs
echo "检查错误日志... | Checking error logs..."
./scripts/logs.sh -l error -t 1d

# 4. 检查数据库状态 | Check database status
echo "检查数据库状态... | Checking database status..."
docker-compose exec database mysqladmin status

# 5. 验证备份 | Verify backups
echo "验证最新备份... | Verifying latest backup..."
ls -la backups/ | tail -5

echo "每日维护检查完成 | Daily maintenance check completed"
```

### 资源使用监控 | Resource Usage Monitoring

#### CPU 使用监控 | CPU Usage Monitoring

```bash
# 检查 CPU 使用率
echo "=== CPU 使用情况 | CPU Usage ==="
top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1

# Docker 容器 CPU 使用
docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}"

# 如果 CPU 使用率超过 80%，发送警报
cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
if (( $(echo "$cpu_usage > 80" | bc -l) )); then
    echo "警告: CPU 使用率过高 ($cpu_usage%) | WARNING: High CPU usage ($cpu_usage%)"
    # 发送通知
    curl -X POST "$WEBHOOK_URL" -d "{\"text\":\"高CPU使用率警报: $cpu_usage%\"}"
fi
```

#### 内存使用监控 | Memory Usage Monitoring

```bash
# 检查内存使用
echo "=== 内存使用情况 | Memory Usage ==="
free -h

# 检查 Docker 容器内存使用
docker stats --no-stream --format "table {{.Container}}\t{{.MemUsage}}\t{{.MemPerc}}"

# 检查内存使用率
mem_usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
if [ "$mem_usage" -gt 85 ]; then
    echo "警告: 内存使用率过高 ($mem_usage%) | WARNING: High memory usage ($mem_usage%)"
    # 清理系统缓存
    sync && echo 1 > /proc/sys/vm/drop_caches
fi
```

#### 磁盘空间监控 | Disk Space Monitoring

```bash
# 检查磁盘空间
echo "=== 磁盘使用情况 | Disk Usage ==="
df -h

# 检查特定目录
du -sh logs/ backups/ nginx/

# 磁盘空间警报
disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
if [ "$disk_usage" -gt 85 ]; then
    echo "警告: 磁盘空间不足 ($disk_usage%) | WARNING: Low disk space ($disk_usage%)"

    # 清理旧日志
    find logs/ -name "*.log" -mtime +7 -delete

    # 清理 Docker 无用资源
    docker system prune -f
fi
```

### 日志管理 | Log Management

#### 日志检查脚本 | Log Check Script

```bash
#!/bin/bash
# 每日日志检查 | Daily log check

LOG_DATE=$(date +%Y-%m-%d)
ERROR_COUNT=0

echo "=== $LOG_DATE 日志分析 | Log Analysis ==="

# 检查错误日志
echo "检查错误日志... | Checking error logs..."
ERROR_COUNT=$(./scripts/logs.sh -l error -t 1d | wc -l)

if [ "$ERROR_COUNT" -gt 10 ]; then
    echo "警告: 发现 $ERROR_COUNT 个错误 | WARNING: Found $ERROR_COUNT errors"
    ./scripts/logs.sh -l error -t 1d | head -10
fi

# 检查访问日志异常
echo "检查访问模式... | Checking access patterns..."
SUSPICIOUS_IPS=$(./scripts/logs.sh -t 1d | grep -E "40[0-9]|50[0-9]" | awk '{print $1}' | sort | uniq -c | sort -nr | head -5)

if [ -n "$SUSPICIOUS_IPS" ]; then
    echo "可疑 IP 访问: | Suspicious IP access:"
    echo "$SUSPICIOUS_IPS"
fi

# 检查数据库慢查询
echo "检查数据库性能... | Checking database performance..."
SLOW_QUERIES=$(docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "SELECT COUNT(*) as slow_queries FROM mysql.slow_log WHERE start_time >= DATE_SUB(NOW(), INTERVAL 1 DAY);" 2>/dev/null)

echo "慢查询数量: $SLOW_QUERIES | Slow queries: $SLOW_QUERIES"
```

## 系统监控 | System Monitoring

### 实时监控仪表板 | Real-time Monitoring Dashboard

#### 系统状态监控 | System Status Monitoring

```bash
#!/bin/bash
# 实时系统监控 | Real-time system monitoring

while true; do
    clear
    echo "=== 扑克信号显示系统监控 | Poker Signal Display System Monitor ==="
    echo "更新时间 | Updated: $(date)"
    echo

    # 服务状态
    echo "=== 服务状态 | Service Status ==="
    docker-compose ps
    echo

    # 系统资源
    echo "=== 系统资源 | System Resources ==="
    echo "CPU: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}')"
    echo "内存 | Memory: $(free -h | awk 'NR==2{printf "%s/%s (%.1f%%)", $3,$2,$3*100/$2}')"
    echo "磁盘 | Disk: $(df -h / | awk 'NR==2{printf "%s/%s (%s)", $3,$2,$5}')"
    echo

    # 网络状态
    echo "=== 网络状态 | Network Status ==="
    netstat -i | head -3
    echo

    # 最近错误
    echo "=== 最近错误 | Recent Errors ==="
    ./scripts/logs.sh -l error -n 5 | tail -5
    echo

    sleep 30
done
```

### 性能指标收集 | Performance Metrics Collection

#### 自定义指标收集器 | Custom Metrics Collector

```bash
#!/bin/bash
# 性能指标收集 | Performance metrics collection

METRICS_FILE="/tmp/poker_metrics_$(date +%Y%m%d_%H%M%S).json"

cat > "$METRICS_FILE" << EOF
{
    "timestamp": "$(date -Iseconds)",
    "system": {
        "cpu_usage": $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1),
        "memory_usage": $(free | awk 'NR==2{printf "%.1f", $3*100/$2}'),
        "disk_usage": $(df / | awk 'NR==2 {print $5}' | sed 's/%//'),
        "load_average": "$(uptime | awk -F'load average:' '{print $2}')",
        "uptime": "$(uptime -p)"
    },
    "services": {
EOF

# 收集容器指标
FIRST=true
docker stats --no-stream --format "{{.Container}},{{.CPUPerc}},{{.MemPerc}}" | while IFS=',' read container cpu mem; do
    if [ "$FIRST" = true ]; then
        FIRST=false
    else
        echo "," >> "$METRICS_FILE"
    fi

    cat >> "$METRICS_FILE" << EOF
        "$container": {
            "cpu_percent": "${cpu%\%}",
            "memory_percent": "${mem%\%}"
        }
EOF
done

cat >> "$METRICS_FILE" << EOF
    },
    "database": {
        "connections": $(docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "SHOW STATUS LIKE 'Threads_connected';" | awk 'NR==2 {print $2}' 2>/dev/null || echo "0"),
        "queries_per_second": $(docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "SHOW STATUS LIKE 'Queries';" | awk 'NR==2 {print $2}' 2>/dev/null || echo "0")
    }
}
EOF

echo "指标已保存到: $METRICS_FILE | Metrics saved to: $METRICS_FILE"
```

### 警报系统 | Alert System

#### 智能警报脚本 | Smart Alert Script

```bash
#!/bin/bash
# 智能警报系统 | Smart alert system

ALERT_CONFIG="config/alerts.conf"
ALERT_LOG="logs/alerts.log"

# 创建警报配置文件
cat > "$ALERT_CONFIG" << EOF
# 警报阈值配置 | Alert thresholds configuration
CPU_THRESHOLD=80
MEMORY_THRESHOLD=85
DISK_THRESHOLD=90
ERROR_THRESHOLD=10
RESPONSE_TIME_THRESHOLD=5000
EOF

source "$ALERT_CONFIG"

check_and_alert() {
    local metric="$1"
    local value="$2"
    local threshold="$3"
    local message="$4"

    if (( $(echo "$value > $threshold" | bc -l) )); then
        echo "[$(date)] ALERT: $message (值: $value, 阈值: $threshold)" | tee -a "$ALERT_LOG"

        # 发送 Webhook 通知
        if [ -n "$WEBHOOK_URL" ]; then
            curl -s -X POST "$WEBHOOK_URL" \
                -H "Content-Type: application/json" \
                -d "{\"text\":\"🚨 $message\",\"value\":\"$value\",\"threshold\":\"$threshold\"}"
        fi

        # 发送邮件通知
        if [ -n "$EMAIL_RECIPIENT" ]; then
            echo "$message" | mail -s "系统警报 | System Alert" "$EMAIL_RECIPIENT"
        fi

        return 0
    fi
    return 1
}

# 执行检查
echo "=== $(date) 系统警报检查 | System Alert Check ==="

# CPU 检查
cpu_usage=$(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)
check_and_alert "CPU" "$cpu_usage" "$CPU_THRESHOLD" "CPU 使用率过高: ${cpu_usage}%"

# 内存检查
memory_usage=$(free | awk 'NR==2{printf "%.1f", $3*100/$2}')
check_and_alert "Memory" "$memory_usage" "$MEMORY_THRESHOLD" "内存使用率过高: ${memory_usage}%"

# 磁盘检查
disk_usage=$(df / | awk 'NR==2 {print $5}' | sed 's/%//')
check_and_alert "Disk" "$disk_usage" "$DISK_THRESHOLD" "磁盘空间不足: ${disk_usage}%"

# 错误日志检查
error_count=$(./scripts/logs.sh -l error -t 1h | wc -l)
check_and_alert "Errors" "$error_count" "$ERROR_THRESHOLD" "小时内错误数量过多: $error_count"

echo "警报检查完成 | Alert check completed"
```

## 备份与恢复 | Backup and Recovery

### 自动备份策略 | Automated Backup Strategy

#### 备份配置 | Backup Configuration

```bash
# 创建备份配置文件
cat > config/backup.conf << EOF
# 备份配置 | Backup Configuration

# 备份类型 | Backup Types
FULL_BACKUP_INTERVAL=7  # 天 | days
INCREMENTAL_BACKUP_INTERVAL=1  # 天 | days

# 保留策略 | Retention Policy
DAILY_RETENTION=30     # 保留30天的日备份 | Keep 30 days of daily backups
WEEKLY_RETENTION=12    # 保留12周的周备份 | Keep 12 weeks of weekly backups
MONTHLY_RETENTION=12   # 保留12个月的月备份 | Keep 12 months of monthly backups

# 备份存储 | Backup Storage
BACKUP_LOCAL_DIR="/opt/backups"
BACKUP_REMOTE_HOST=""
BACKUP_REMOTE_PATH=""
BACKUP_ENCRYPTION_KEY=""

# 通知设置 | Notification Settings
BACKUP_NOTIFICATION=true
BACKUP_SUCCESS_WEBHOOK=""
BACKUP_FAILURE_WEBHOOK=""
EOF
```

#### 智能备份脚本 | Smart Backup Script

```bash
#!/bin/bash
# 智能备份脚本 | Smart backup script

source config/backup.conf

BACKUP_DATE=$(date +%Y%m%d)
BACKUP_TIME=$(date +%H%M%S)
BACKUP_TIMESTAMP="${BACKUP_DATE}_${BACKUP_TIME}"

# 确定备份类型
determine_backup_type() {
    local day_of_week=$(date +%u)  # 1=Monday, 7=Sunday
    local day_of_month=$(date +%d)

    if [ "$day_of_month" = "01" ]; then
        echo "monthly"
    elif [ "$day_of_week" = "7" ]; then
        echo "weekly"
    else
        echo "daily"
    fi
}

# 执行备份
perform_backup() {
    local backup_type="$1"
    local backup_name="backup_${backup_type}_${BACKUP_TIMESTAMP}"

    echo "开始 $backup_type 备份: $backup_name | Starting $backup_type backup: $backup_name"

    # 使用备份脚本
    if ./scripts/backup.sh -n "$backup_name" -t full; then
        echo "备份成功 | Backup successful"

        # 发送成功通知
        if [ "$BACKUP_NOTIFICATION" = true ] && [ -n "$BACKUP_SUCCESS_WEBHOOK" ]; then
            curl -s -X POST "$BACKUP_SUCCESS_WEBHOOK" \
                -d "{\"text\":\"✅ 备份成功: $backup_name\"}"
        fi

        # 清理旧备份
        cleanup_old_backups "$backup_type"

        return 0
    else
        echo "备份失败 | Backup failed"

        # 发送失败通知
        if [ "$BACKUP_NOTIFICATION" = true ] && [ -n "$BACKUP_FAILURE_WEBHOOK" ]; then
            curl -s -X POST "$BACKUP_FAILURE_WEBHOOK" \
                -d "{\"text\":\"❌ 备份失败: $backup_name\"}"
        fi

        return 1
    fi
}

# 清理旧备份
cleanup_old_backups() {
    local backup_type="$1"
    local retention_days

    case "$backup_type" in
        "daily")
            retention_days="$DAILY_RETENTION"
            ;;
        "weekly")
            retention_days="$((WEEKLY_RETENTION * 7))"
            ;;
        "monthly")
            retention_days="$((MONTHLY_RETENTION * 30))"
            ;;
        *)
            retention_days="30"
            ;;
    esac

    echo "清理 $retention_days 天前的 $backup_type 备份 | Cleaning $backup_type backups older than $retention_days days"

    find backups/ -name "backup_${backup_type}_*.tar.gz" -mtime +$retention_days -delete
}

# 验证备份完整性
verify_backup() {
    local backup_file="$1"

    echo "验证备份完整性: $backup_file | Verifying backup integrity: $backup_file"

    # 检查文件是否存在
    if [ ! -f "$backup_file" ]; then
        echo "错误: 备份文件不存在 | Error: Backup file does not exist"
        return 1
    fi

    # 检查文件大小
    local file_size=$(stat -c%s "$backup_file")
    if [ "$file_size" -lt 1000000 ]; then  # 小于1MB
        echo "警告: 备份文件可能损坏 (大小: $file_size bytes) | Warning: Backup file may be corrupted (size: $file_size bytes)"
        return 1
    fi

    # 检查压缩文件完整性
    if ! tar -tzf "$backup_file" > /dev/null 2>&1; then
        echo "错误: 备份文件损坏 | Error: Backup file is corrupted"
        return 1
    fi

    echo "备份文件验证通过 | Backup file verification passed"
    return 0
}

# 主备份流程
main() {
    local backup_type=$(determine_backup_type)

    echo "=== $(date) 自动备份开始 | Automated Backup Started ==="
    echo "备份类型: $backup_type | Backup type: $backup_type"

    if perform_backup "$backup_type"; then
        echo "自动备份完成 | Automated backup completed"
    else
        echo "自动备份失败 | Automated backup failed"
        exit 1
    fi
}

# 执行主函数
main "$@"
```

### 灾难恢复计划 | Disaster Recovery Plan

#### 恢复优先级 | Recovery Priority

1. **关键服务恢复 | Critical Service Recovery** (RTO: 15分钟)
   - 数据库服务 | Database service
   - 核心 API | Core API

2. **主要功能恢复 | Primary Function Recovery** (RTO: 30分钟)
   - 前端界面 | Frontend interface
   - 用户认证 | User authentication

3. **辅助功能恢复 | Auxiliary Function Recovery** (RTO: 1小时)
   - 监控系统 | Monitoring system
   - 日志服务 | Logging service

#### 恢复脚本 | Recovery Script

```bash
#!/bin/bash
# 灾难恢复脚本 | Disaster recovery script

RECOVERY_MODE="$1"  # fast|full
BACKUP_NAME="$2"

fast_recovery() {
    echo "=== 快速恢复模式 | Fast Recovery Mode ==="

    # 1. 停止所有服务
    echo "停止服务... | Stopping services..."
    docker-compose down

    # 2. 恢复关键数据
    echo "恢复数据库... | Restoring database..."
    ./scripts/backup.sh -R "$BACKUP_NAME"

    # 3. 启动核心服务
    echo "启动核心服务... | Starting core services..."
    docker-compose up -d database backend

    # 4. 等待服务就绪
    echo "等待服务就绪... | Waiting for services to be ready..."
    sleep 30

    # 5. 健康检查
    ./scripts/health-check.sh

    echo "快速恢复完成 | Fast recovery completed"
}

full_recovery() {
    echo "=== 完整恢复模式 | Full Recovery Mode ==="

    # 1. 完整系统恢复
    ./scripts/backup.sh -R "$BACKUP_NAME"

    # 2. 重新部署
    ./scripts/deploy.sh -e prod

    # 3. 验证系统
    ./scripts/health-check.sh -r

    echo "完整恢复完成 | Full recovery completed"
}

case "$RECOVERY_MODE" in
    "fast")
        fast_recovery
        ;;
    "full")
        full_recovery
        ;;
    *)
        echo "用法: $0 {fast|full} [backup_name]"
        echo "Usage: $0 {fast|full} [backup_name]"
        exit 1
        ;;
esac
```

## 性能优化 | Performance Optimization

### 数据库优化 | Database Optimization

#### MySQL 性能优化 | MySQL Performance Optimization

```bash
#!/bin/bash
# MySQL 性能优化脚本 | MySQL performance optimization script

echo "=== MySQL 性能分析 | MySQL Performance Analysis ==="

# 检查数据库状态
check_mysql_status() {
    echo "检查 MySQL 状态... | Checking MySQL status..."

    docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "
    SELECT
        VARIABLE_NAME,
        VARIABLE_VALUE
    FROM information_schema.GLOBAL_STATUS
    WHERE VARIABLE_NAME IN (
        'Connections',
        'Max_used_connections',
        'Slow_queries',
        'Queries',
        'Questions',
        'Uptime'
    );"
}

# 分析慢查询
analyze_slow_queries() {
    echo "分析慢查询... | Analyzing slow queries..."

    # 启用慢查询日志
    docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "
    SET GLOBAL slow_query_log = 'ON';
    SET GLOBAL long_query_time = 2;
    SET GLOBAL log_queries_not_using_indexes = 'ON';
    "

    # 显示最近的慢查询
    docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" -e "
    SELECT
        start_time,
        query_time,
        lock_time,
        rows_sent,
        rows_examined,
        sql_text
    FROM mysql.slow_log
    ORDER BY start_time DESC
    LIMIT 10;"
}

# 优化数据库配置
optimize_mysql_config() {
    echo "优化 MySQL 配置... | Optimizing MySQL configuration..."

    # 创建优化配置文件
    cat > mysql-optimization.cnf << EOF
[mysqld]
# 基础优化 | Basic optimization
innodb_buffer_pool_size = 1G
innodb_log_file_size = 256M
innodb_log_buffer_size = 64M
innodb_flush_log_at_trx_commit = 2

# 连接优化 | Connection optimization
max_connections = 200
max_connect_errors = 10000
connect_timeout = 10
wait_timeout = 300

# 查询优化 | Query optimization
query_cache_type = 1
query_cache_size = 128M
query_cache_limit = 2M

# 表优化 | Table optimization
table_open_cache = 2000
table_definition_cache = 1000

# 日志优化 | Log optimization
slow_query_log = 1
long_query_time = 2
log_queries_not_using_indexes = 1
EOF

    echo "MySQL 配置优化完成 | MySQL configuration optimization completed"
}

# 执行索引分析
analyze_indexes() {
    echo "分析数据库索引... | Analyzing database indexes..."

    docker-compose exec database mysql -u root -p"$DB_ROOT_PASSWORD" "$DB_NAME" -e "
    SELECT
        TABLE_NAME,
        INDEX_NAME,
        COLUMN_NAME,
        CARDINALITY
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = '$DB_NAME'
    ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX;"
}

# 主函数
main() {
    check_mysql_status
    analyze_slow_queries
    analyze_indexes
    optimize_mysql_config
}

main "$@"
```

### 应用性能优化 | Application Performance Optimization

#### Node.js 后端优化 | Node.js Backend Optimization

```bash
#!/bin/bash
# Node.js 性能优化脚本 | Node.js performance optimization script

echo "=== Node.js 性能分析 | Node.js Performance Analysis ==="

# 内存使用分析
analyze_memory_usage() {
    echo "分析内存使用... | Analyzing memory usage..."

    docker-compose exec backend node -e "
    const used = process.memoryUsage();
    for (let key in used) {
        console.log(\`\${key}: \${Math.round(used[key] / 1024 / 1024 * 100) / 100} MB\`);
    }
    "
}

# CPU 使用分析
analyze_cpu_usage() {
    echo "分析 CPU 使用... | Analyzing CPU usage..."

    # 检查事件循环延迟
    docker-compose exec backend node -e "
    const { performance, PerformanceObserver } = require('perf_hooks');

    const obs = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        entries.forEach((entry) => {
            console.log(\`Event Loop Lag: \${entry.duration}ms\`);
        });
    });

    obs.observe({ entryTypes: ['measure'] });

    setInterval(() => {
        const start = performance.now();
        setImmediate(() => {
            const lag = performance.now() - start;
            performance.mark('lag');
            performance.measure('Event Loop Lag', 'lag');
        });
    }, 1000);

    setTimeout(() => process.exit(), 10000);
    "
}

# 优化建议
performance_recommendations() {
    echo "=== 性能优化建议 | Performance Optimization Recommendations ==="

    cat << EOF
1. 内存优化 | Memory Optimization:
   - 启用 gzip 压缩 | Enable gzip compression
   - 实现对象池 | Implement object pooling
   - 优化数据结构 | Optimize data structures

2. CPU 优化 | CPU Optimization:
   - 使用 Worker Threads | Use Worker Threads
   - 实现缓存策略 | Implement caching strategy
   - 减少同步操作 | Reduce synchronous operations

3. 网络优化 | Network Optimization:
   - 启用 HTTP/2 | Enable HTTP/2
   - 使用 CDN | Use CDN
   - 优化 API 响应 | Optimize API responses

4. 数据库优化 | Database Optimization:
   - 连接池配置 | Connection pool configuration
   - 查询优化 | Query optimization
   - 索引优化 | Index optimization
EOF
}

main() {
    analyze_memory_usage
    analyze_cpu_usage
    performance_recommendations
}

main "$@"
```

### 前端性能优化 | Frontend Performance Optimization

#### Vue.js 前端优化 | Vue.js Frontend Optimization

```bash
#!/bin/bash
# 前端性能优化分析 | Frontend performance optimization analysis

echo "=== 前端性能分析 | Frontend Performance Analysis ==="

# 构建分析
analyze_build() {
    echo "分析构建产物... | Analyzing build artifacts..."

    cd frontend

    # 生成构建分析
    npm run build -- --report

    # 分析包大小
    echo "=== 包大小分析 | Bundle Size Analysis ==="
    find dist/ -name "*.js" -exec ls -lh {} \; | awk '{print $5, $9}'
    find dist/ -name "*.css" -exec ls -lh {} \; | awk '{print $5, $9}'

    cd ..
}

# 性能测试
performance_test() {
    echo "执行性能测试... | Running performance test..."

    # 使用 lighthouse 进行测试 (如果已安装)
    if command -v lighthouse &> /dev/null; then
        lighthouse http://localhost:8080 \
            --output json \
            --output-path ./performance-report.json \
            --chrome-flags="--headless"

        echo "性能报告已生成: performance-report.json | Performance report generated: performance-report.json"
    else
        echo "请安装 lighthouse 进行详细性能测试 | Please install lighthouse for detailed performance testing"
        echo "npm install -g lighthouse"
    fi
}

# 优化建议
frontend_optimization_recommendations() {
    echo "=== 前端优化建议 | Frontend Optimization Recommendations ==="

    cat << EOF
1. 代码分割 | Code Splitting:
   - 路由级别分割 | Route-level splitting
   - 组件懒加载 | Component lazy loading
   - 第三方库分离 | Third-party library separation

2. 资源优化 | Resource Optimization:
   - 图片压缩 | Image compression
   - 字体优化 | Font optimization
   - CSS/JS 压缩 | CSS/JS minification

3. 缓存策略 | Caching Strategy:
   - 浏览器缓存 | Browser caching
   - CDN 缓存 | CDN caching
   - 服务工作线程 | Service workers

4. 渲染优化 | Rendering Optimization:
   - 虚拟滚动 | Virtual scrolling
   - 防抖节流 | Debounce and throttle
   - DOM 优化 | DOM optimization
EOF
}

main() {
    analyze_build
    performance_test
    frontend_optimization_recommendations
}

main "$@"
```

## 安全维护 | Security Maintenance

### 安全检查清单 | Security Checklist

#### 每日安全检查 | Daily Security Check

```bash
#!/bin/bash
# 每日安全检查脚本 | Daily security check script

echo "=== $(date) 安全检查 | Security Check ==="

# 检查登录尝试
check_login_attempts() {
    echo "检查异常登录尝试... | Checking unusual login attempts..."

    # 检查最近的登录日志
    ./scripts/logs.sh -t 1d | grep -i "auth\|login\|401\|403" | head -10

    # 统计失败登录
    failed_logins=$(./scripts/logs.sh -t 1d | grep -c "401\|403")
    if [ "$failed_logins" -gt 50 ]; then
        echo "警告: 检测到 $failed_logins 次失败登录尝试 | WARNING: Detected $failed_logins failed login attempts"
    fi
}

# 检查可疑IP
check_suspicious_ips() {
    echo "检查可疑IP访问... | Checking suspicious IP access..."

    # 分析访问日志中的IP
    suspicious_ips=$(./scripts/logs.sh -t 1d | awk '{print $1}' | sort | uniq -c | sort -nr | head -5)
    echo "高频访问IP | High frequency IPs:"
    echo "$suspicious_ips"
}

# 检查系统漏洞
check_vulnerabilities() {
    echo "检查系统漏洞... | Checking system vulnerabilities..."

    # 检查 Docker 镜像漏洞 (如果安装了 trivy)
    if command -v trivy &> /dev/null; then
        trivy image $(docker images --format "{{.Repository}}:{{.Tag}}" | grep poker)
    else
        echo "建议安装 trivy 进行漏洞扫描 | Recommend installing trivy for vulnerability scanning"
    fi
}

# 检查SSL证书
check_ssl_certificate() {
    echo "检查SSL证书状态... | Checking SSL certificate status..."

    if [ -f "nginx/ssl/server.crt" ]; then
        # 检查证书有效期
        cert_end_date=$(openssl x509 -enddate -noout -in nginx/ssl/server.crt | cut -d= -f2)
        cert_end_epoch=$(date -d "$cert_end_date" +%s)
        current_epoch=$(date +%s)
        days_left=$(( (cert_end_epoch - current_epoch) / 86400 ))

        echo "SSL证书剩余天数 | SSL certificate days remaining: $days_left"

        if [ "$days_left" -lt 30 ]; then
            echo "警告: SSL证书即将过期 | WARNING: SSL certificate will expire soon"
        fi
    fi
}

# 检查权限设置
check_permissions() {
    echo "检查文件权限... | Checking file permissions..."

    # 检查敏感文件权限
    sensitive_files=(".env" "secrets/" "nginx/ssl/")
    for file in "${sensitive_files[@]}"; do
        if [ -e "$file" ]; then
            perms=$(stat -c "%a %n" "$file")
            echo "权限 | Permissions: $perms"
        fi
    done
}

# 主函数
main() {
    check_login_attempts
    check_suspicious_ips
    check_vulnerabilities
    check_ssl_certificate
    check_permissions

    echo "安全检查完成 | Security check completed"
}

main "$@"
```

### 安全加固 | Security Hardening

#### 系统安全加固脚本 | System Security Hardening Script

```bash
#!/bin/bash
# 系统安全加固脚本 | System security hardening script

echo "=== 系统安全加固 | System Security Hardening ==="

# Docker 安全配置
harden_docker() {
    echo "加固 Docker 安全... | Hardening Docker security..."

    # 创建 Docker daemon 配置
    sudo mkdir -p /etc/docker
    sudo cat > /etc/docker/daemon.json << EOF
{
    "live-restore": true,
    "userland-proxy": false,
    "no-new-privileges": true,
    "selinux-enabled": false,
    "userns-remap": "default",
    "log-driver": "json-file",
    "log-opts": {
        "max-size": "10m",
        "max-file": "3"
    }
}
EOF

    # 重启 Docker 服务
    sudo systemctl restart docker
}

# 防火墙配置
configure_firewall() {
    echo "配置防火墙... | Configuring firewall..."

    # 启用 UFW (Ubuntu 防火墙)
    if command -v ufw &> /dev/null; then
        sudo ufw --force reset
        sudo ufw default deny incoming
        sudo ufw default allow outgoing

        # 允许必要端口
        sudo ufw allow 22     # SSH
        sudo ufw allow 80     # HTTP
        sudo ufw allow 443    # HTTPS
        sudo ufw allow 8080   # Application

        # 启用防火墙
        sudo ufw --force enable
        sudo ufw status
    fi
}

# 系统更新
update_system() {
    echo "更新系统包... | Updating system packages..."

    if command -v apt &> /dev/null; then
        sudo apt update && sudo apt upgrade -y
    elif command -v yum &> /dev/null; then
        sudo yum update -y
    fi
}

# 安全审计
security_audit() {
    echo "执行安全审计... | Performing security audit..."

    # 检查开放端口
    echo "开放端口 | Open ports:"
    netstat -tuln

    # 检查运行进程
    echo "运行进程 | Running processes:"
    ps aux | grep -E "(docker|nginx|mysql|node)"

    # 检查登录用户
    echo "当前用户 | Current users:"
    who
}

# 主函数
main() {
    harden_docker
    configure_firewall
    update_system
    security_audit

    echo "安全加固完成 | Security hardening completed"
}

main "$@"
```

## 故障处理 | Incident Handling

### 故障响应流程 | Incident Response Process

#### 故障检测和响应 | Incident Detection and Response

```bash
#!/bin/bash
# 故障检测和响应脚本 | Incident detection and response script

INCIDENT_LOG="logs/incidents.log"
INCIDENT_SEVERITY="$1"  # critical|high|medium|low
INCIDENT_DESCRIPTION="$2"

log_incident() {
    local severity="$1"
    local description="$2"
    local timestamp=$(date -Iseconds)

    echo "[$timestamp] [$severity] $description" >> "$INCIDENT_LOG"
}

# 关键故障响应
critical_incident_response() {
    echo "=== 关键故障响应 | Critical Incident Response ==="

    log_incident "CRITICAL" "Critical incident detected: $INCIDENT_DESCRIPTION"

    # 1. 立即通知
    if [ -n "$WEBHOOK_URL" ]; then
        curl -X POST "$WEBHOOK_URL" -d "{\"text\":\"🚨 CRITICAL: $INCIDENT_DESCRIPTION\"}"
    fi

    # 2. 创建紧急备份
    echo "创建紧急备份... | Creating emergency backup..."
    ./scripts/backup.sh -n "emergency_$(date +%Y%m%d_%H%M%S)"

    # 3. 收集故障信息
    echo "收集故障信息... | Collecting incident information..."
    ./scripts/health-check.sh -r > "incident_report_$(date +%Y%m%d_%H%M%S).txt"

    # 4. 尝试自动修复
    echo "尝试自动修复... | Attempting automatic recovery..."
    docker-compose restart
    sleep 30

    # 5. 验证恢复
    if ./scripts/health-check.sh; then
        echo "自动恢复成功 | Automatic recovery successful"
        log_incident "INFO" "Automatic recovery successful"
    else
        echo "自动恢复失败，需要人工干预 | Automatic recovery failed, manual intervention required"
        log_incident "ERROR" "Automatic recovery failed"
    fi
}

# 高优先级故障响应
high_incident_response() {
    echo "=== 高优先级故障响应 | High Priority Incident Response ==="

    log_incident "HIGH" "High priority incident: $INCIDENT_DESCRIPTION"

    # 1. 通知相关人员
    if [ -n "$WEBHOOK_URL" ]; then
        curl -X POST "$WEBHOOK_URL" -d "{\"text\":\"⚠️ HIGH: $INCIDENT_DESCRIPTION\"}"
    fi

    # 2. 重启受影响的服务
    echo "重启服务... | Restarting services..."
    docker-compose restart

    # 3. 监控恢复状态
    echo "监控恢复状态... | Monitoring recovery status..."
    for i in {1..10}; do
        if ./scripts/health-check.sh; then
            echo "服务恢复正常 | Services recovered"
            log_incident "INFO" "Services recovered after restart"
            break
        fi
        echo "等待服务恢复... ($i/10) | Waiting for services to recover... ($i/10)"
        sleep 30
    done
}

# 故障后分析
post_incident_analysis() {
    local incident_id="$1"
    local analysis_file="incident_analysis_${incident_id}.md"

    cat > "$analysis_file" << EOF
# 故障后分析报告 | Post-Incident Analysis Report

## 故障信息 | Incident Information
- 故障ID | Incident ID: $incident_id
- 发生时间 | Occurrence Time: $(date)
- 严重程度 | Severity: $INCIDENT_SEVERITY
- 描述 | Description: $INCIDENT_DESCRIPTION

## 时间线 | Timeline
$(grep "$incident_id" "$INCIDENT_LOG")

## 根本原因 | Root Cause
[待填写 | To be filled]

## 影响评估 | Impact Assessment
[待填写 | To be filled]

## 应对措施 | Response Actions
[待填写 | To be filled]

## 预防措施 | Prevention Measures
[待填写 | To be filled]

## 经验教训 | Lessons Learned
[待填写 | To be filled]
EOF

    echo "故障分析报告已创建: $analysis_file | Post-incident analysis report created: $analysis_file"
}

# 主函数
main() {
    if [ -z "$INCIDENT_SEVERITY" ] || [ -z "$INCIDENT_DESCRIPTION" ]; then
        echo "用法: $0 <severity> <description>"
        echo "Usage: $0 <severity> <description>"
        echo "Severity: critical|high|medium|low"
        exit 1
    fi

    local incident_id="INC_$(date +%Y%m%d_%H%M%S)"

    case "$INCIDENT_SEVERITY" in
        "critical")
            critical_incident_response
            ;;
        "high")
            high_incident_response
            ;;
        "medium"|"low")
            log_incident "$INCIDENT_SEVERITY" "$INCIDENT_DESCRIPTION"
            echo "故障已记录，将在下次维护窗口处理 | Incident logged, will be addressed in next maintenance window"
            ;;
        *)
            echo "无效的严重程度: $INCIDENT_SEVERITY | Invalid severity: $INCIDENT_SEVERITY"
            exit 1
            ;;
    esac

    # 创建故障后分析模板
    post_incident_analysis "$incident_id"
}

main "$@"
```

## 系统更新 | System Updates

### 更新策略 | Update Strategy

#### 更新管理脚本 | Update Management Script

```bash
#!/bin/bash
# 系统更新管理脚本 | System update management script

UPDATE_TYPE="$1"  # security|minor|major
UPDATE_MODE="$2"  # auto|manual

echo "=== 系统更新管理 | System Update Management ==="

# 检查可用更新
check_updates() {
    echo "检查可用更新... | Checking available updates..."

    # Docker 镜像更新
    echo "Docker 镜像更新 | Docker image updates:"
    docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}"

    # 系统包更新
    if command -v apt &> /dev/null; then
        echo "系统包更新 | System package updates:"
        apt list --upgradable
    fi

    # Node.js 依赖更新
    echo "Node.js 依赖更新 | Node.js dependency updates:"
    cd backend && npm outdated && cd ..
    cd frontend && npm outdated && cd ..
}

# 安全更新
security_update() {
    echo "执行安全更新... | Performing security update..."

    # 创建更新前备份
    ./scripts/backup.sh -n "pre_security_update_$(date +%Y%m%d_%H%M%S)"

    # 更新系统包
    if command -v apt &> /dev/null; then
        sudo apt update && sudo apt upgrade -y
    fi

    # 更新 Docker 镜像
    docker-compose pull
    docker-compose up -d

    # 验证更新
    ./scripts/health-check.sh
}

# 版本更新
version_update() {
    local update_type="$1"

    echo "执行 $update_type 版本更新... | Performing $update_type version update..."

    # 创建更新前备份
    ./scripts/backup.sh -n "pre_${update_type}_update_$(date +%Y%m%d_%H%M%S)"

    # 停止服务
    docker-compose down

    # 更新代码
    git pull origin main

    # 重新构建镜像
    docker-compose build --no-cache

    # 启动服务
    docker-compose up -d

    # 验证更新
    ./scripts/health-check.sh
}

# 回滚更新
rollback_update() {
    local backup_name="$1"

    echo "回滚更新... | Rolling back update..."

    if [ -z "$backup_name" ]; then
        echo "错误: 请指定备份名称 | Error: Please specify backup name"
        return 1
    fi

    # 恢复备份
    ./scripts/backup.sh -R "$backup_name"

    echo "更新回滚完成 | Update rollback completed"
}

# 主函数
main() {
    case "$UPDATE_TYPE" in
        "check")
            check_updates
            ;;
        "security")
            security_update
            ;;
        "minor")
            version_update "minor"
            ;;
        "major")
            version_update "major"
            ;;
        "rollback")
            rollback_update "$UPDATE_MODE"
            ;;
        *)
            echo "用法: $0 {check|security|minor|major|rollback} [backup_name]"
            echo "Usage: $0 {check|security|minor|major|rollback} [backup_name]"
            exit 1
            ;;
    esac
}

main "$@"
```

### 自动化维护 | Automated Maintenance

#### Crontab 配置 | Crontab Configuration

```bash
#!/bin/bash
# 自动化维护任务配置 | Automated maintenance task configuration

create_maintenance_crontab() {
    cat > /tmp/poker_maintenance_cron << EOF
# 扑克信号显示系统自动化维护任务
# Poker Signal Display System Automated Maintenance Tasks

# 每日凌晨2点执行健康检查 | Daily health check at 2 AM
0 2 * * * /opt/poker-signal-display/scripts/health-check.sh

# 每日凌晨3点执行备份 | Daily backup at 3 AM
0 3 * * * /opt/poker-signal-display/scripts/backup.sh

# 每周日凌晨4点清理日志 | Weekly log cleanup on Sunday at 4 AM
0 4 * * 0 /opt/poker-signal-display/scripts/logs.sh --cleanup

# 每月1号凌晨5点执行安全检查 | Monthly security check on 1st at 5 AM
0 5 1 * * /opt/poker-signal-display/scripts/security-check.sh

# 每小时检查系统资源 | Hourly system resource check
0 * * * * /opt/poker-signal-display/scripts/resource-monitor.sh

# 每15分钟检查服务状态 | Service status check every 15 minutes
*/15 * * * * /opt/poker-signal-display/scripts/health-check.sh --quick
EOF

    # 安装 crontab
    crontab /tmp/poker_maintenance_cron
    rm /tmp/poker_maintenance_cron

    echo "自动化维护任务已配置 | Automated maintenance tasks configured"
    crontab -l
}

create_maintenance_crontab
```

---

## 总结 | Summary

本维护指南提供了扑克信号显示系统的全面维护方案，包括：
This maintenance guide provides a comprehensive maintenance solution for the Poker Signal Display System, including:

1. **日常维护流程** | Daily maintenance procedures
2. **监控和警报系统** | Monitoring and alert systems
3. **备份和恢复策略** | Backup and recovery strategies
4. **性能优化技术** | Performance optimization techniques
5. **安全维护措施** | Security maintenance measures
6. **故障处理流程** | Incident handling procedures
7. **系统更新管理** | System update management

遵循本指南可以确保系统的稳定运行和最佳性能。
Following this guide ensures stable system operation and optimal performance.

如有任何问题，请联系技术支持团队。
For any questions, please contact the technical support team.