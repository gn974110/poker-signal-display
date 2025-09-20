#!/bin/bash
# 扑克信号显示系统健康检查脚本
# Poker Signal Display System Health Check Script

set -euo pipefail

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置变量
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
LOG_FILE="${PROJECT_DIR}/health-check.log"
CONFIG_FILE="${PROJECT_DIR}/.env"

# 默认配置
CHECK_INTERVAL=30
MAX_FAILURES=3
NOTIFICATION_ENABLED=false
WEBHOOK_URL=""
EMAIL_RECIPIENT=""

# 健康状态
OVERALL_HEALTH="HEALTHY"
FAILED_CHECKS=()

# 函数定义
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}" | tee -a "$LOG_FILE"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}" | tee -a "$LOG_FILE"
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}" | tee -a "$LOG_FILE"
}

# 显示帮助信息
show_help() {
    cat << EOF
扑克信号显示系统健康检查脚本
Poker Signal Display System Health Check Script

使用方法 | Usage:
    $0 [选项]

选项 | Options:
    -h, --help              显示此帮助信息 | Show this help message
    -i, --interval SECONDS  检查间隔 (默认: 30) | Check interval (default: 30)
    -f, --max-failures NUM  最大失败次数 (默认: 3) | Max failures (default: 3)
    -w, --webhook URL       Webhook 通知地址 | Webhook notification URL
    -e, --email EMAIL       邮件通知地址 | Email notification address
    -m, --monitor           持续监控模式 | Continuous monitoring mode
    -r, --report            生成健康报告 | Generate health report
    -v, --verbose           详细输出 | Verbose output

示例 | Examples:
    $0                      # 单次健康检查
    $0 -m                   # 持续监控
    $0 -i 60 -m             # 60秒间隔持续监控
    $0 -r                   # 生成健康报告
    $0 -v                   # 详细健康检查
EOF
}

# 加载配置
load_config() {
    if [[ -f "$CONFIG_FILE" ]]; then
        source "$CONFIG_FILE"
    fi
}

# 检查 Docker 服务
check_docker() {
    local service_name="Docker"
    info "检查 $service_name 服务... | Checking $service_name service..."

    if ! docker info &> /dev/null; then
        error "$service_name 服务未运行 | $service_name service not running"
        FAILED_CHECKS+=("docker")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "$service_name 服务正常 | $service_name service healthy"
    return 0
}

# 检查容器状态
check_containers() {
    local service_name="Containers"
    info "检查 $service_name 状态... | Checking $service_name status..."

    local containers=$(docker-compose ps --services 2>/dev/null || echo "")
    if [[ -z "$containers" ]]; then
        warn "未找到容器配置 | No container configuration found"
        return 0
    fi

    local failed_containers=()
    for container in $containers; do
        local status=$(docker-compose ps "$container" 2>/dev/null | grep "$container" | awk '{print $4}' || echo "Not Found")

        case "$status" in
            "Up"|"Up (healthy)")
                log "容器 $container: 正常 | Container $container: healthy"
                ;;
            "Up (unhealthy)")
                warn "容器 $container: 不健康 | Container $container: unhealthy"
                failed_containers+=("$container")
                ;;
            "Exit"*)
                error "容器 $container: 已退出 | Container $container: exited"
                failed_containers+=("$container")
                ;;
            *)
                error "容器 $container: 未运行 | Container $container: not running"
                failed_containers+=("$container")
                ;;
        esac
    done

    if [[ ${#failed_containers[@]} -gt 0 ]]; then
        FAILED_CHECKS+=("containers:${failed_containers[*]}")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "所有容器状态正常 | All containers healthy"
    return 0
}

# 检查数据库连接
check_database() {
    local service_name="Database"
    info "检查 $service_name 连接... | Checking $service_name connection..."

    # 检查数据库容器是否运行
    if ! docker-compose ps database | grep -q "Up"; then
        error "$service_name 容器未运行 | $service_name container not running"
        FAILED_CHECKS+=("database-container")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    # 检查数据库连接
    local db_check=$(docker-compose exec -T database mysqladmin ping -h localhost --silent 2>/dev/null && echo "OK" || echo "FAIL")

    if [[ "$db_check" != "OK" ]]; then
        error "$service_name 连接失败 | $service_name connection failed"
        FAILED_CHECKS+=("database-connection")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "$service_name 连接正常 | $service_name connection healthy"
    return 0
}

# 检查后端 API
check_backend_api() {
    local service_name="Backend API"
    info "检查 $service_name... | Checking $service_name..."

    # 检查后端容器是否运行
    if ! docker-compose ps backend | grep -q "Up"; then
        error "$service_name 容器未运行 | $service_name container not running"
        FAILED_CHECKS+=("backend-container")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    # 获取后端端口
    local backend_port=$(docker-compose port backend 3000 2>/dev/null | cut -d: -f2 || echo "3000")
    local api_url="http://localhost:${backend_port}/api/health"

    # 检查 API 健康端点
    local response=$(curl -s -w "%{http_code}" -o /dev/null --max-time 10 "$api_url" 2>/dev/null || echo "000")

    if [[ "$response" != "200" ]]; then
        error "$service_name 健康检查失败 (HTTP: $response) | $service_name health check failed (HTTP: $response)"
        FAILED_CHECKS+=("backend-api")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "$service_name 健康检查通过 | $service_name health check passed"
    return 0
}

# 检查前端服务
check_frontend() {
    local service_name="Frontend"
    info "检查 $service_name 服务... | Checking $service_name service..."

    # 检查前端容器是否运行
    if ! docker-compose ps frontend | grep -q "Up"; then
        error "$service_name 容器未运行 | $service_name container not running"
        FAILED_CHECKS+=("frontend-container")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    # 获取前端端口
    local frontend_port=$(docker-compose port frontend 80 2>/dev/null | cut -d: -f2 || echo "80")
    local frontend_url="http://localhost:${frontend_port}"

    # 检查前端页面
    local response=$(curl -s -w "%{http_code}" -o /dev/null --max-time 10 "$frontend_url" 2>/dev/null || echo "000")

    if [[ "$response" != "200" ]]; then
        error "$service_name 访问失败 (HTTP: $response) | $service_name access failed (HTTP: $response)"
        FAILED_CHECKS+=("frontend")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "$service_name 访问正常 | $service_name access healthy"
    return 0
}

# 检查 Nginx 反向代理
check_nginx() {
    local service_name="Nginx Proxy"

    # 检查 Nginx 容器是否存在并运行
    if ! docker-compose ps 2>/dev/null | grep -q nginx; then
        info "$service_name 未配置，跳过检查 | $service_name not configured, skipping check"
        return 0
    fi

    info "检查 $service_name... | Checking $service_name..."

    if ! docker-compose ps nginx | grep -q "Up"; then
        error "$service_name 容器未运行 | $service_name container not running"
        FAILED_CHECKS+=("nginx-container")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    # 获取 Nginx 端口
    local nginx_port=$(docker-compose port nginx 80 2>/dev/null | cut -d: -f2 || echo "8080")
    local nginx_url="http://localhost:${nginx_port}/health"

    # 检查 Nginx 健康端点
    local response=$(curl -s -w "%{http_code}" -o /dev/null --max-time 10 "$nginx_url" 2>/dev/null || echo "000")

    if [[ "$response" != "200" ]]; then
        error "$service_name 健康检查失败 (HTTP: $response) | $service_name health check failed (HTTP: $response)"
        FAILED_CHECKS+=("nginx")
        OVERALL_HEALTH="UNHEALTHY"
        return 1
    fi

    log "$service_name 健康检查通过 | $service_name health check passed"
    return 0
}

# 检查系统资源
check_system_resources() {
    local service_name="System Resources"
    info "检查 $service_name... | Checking $service_name..."

    # 检查磁盘空间
    local disk_usage=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
    if [[ $disk_usage -gt 90 ]]; then
        warn "磁盘空间不足: ${disk_usage}% | Disk space low: ${disk_usage}%"
        FAILED_CHECKS+=("disk-space")
    fi

    # 检查内存使用
    local memory_usage=$(free | awk 'NR==2{printf "%.0f", $3*100/$2}')
    if [[ $memory_usage -gt 90 ]]; then
        warn "内存使用过高: ${memory_usage}% | Memory usage high: ${memory_usage}%"
        FAILED_CHECKS+=("memory")
    fi

    # 检查 Docker 资源
    local docker_containers=$(docker ps --format "{{.Names}}\t{{.Status}}" | grep poker || true)
    if [[ -n "$docker_containers" ]]; then
        info "Docker 容器资源使用情况: | Docker container resource usage:"
        docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}" | grep poker || true
    fi

    log "$service_name 检查完成 | $service_name check completed"
    return 0
}

# 检查网络连接
check_network() {
    local service_name="Network"
    info "检查 $service_name 连接... | Checking $service_name connectivity..."

    # 检查 Docker 网络
    local poker_network=$(docker network ls | grep poker || true)
    if [[ -z "$poker_network" ]]; then
        warn "未找到 Poker 网络 | Poker network not found"
        return 0
    fi

    # 检查容器间网络连接
    if docker-compose ps backend | grep -q "Up" && docker-compose ps database | grep -q "Up"; then
        local network_test=$(docker-compose exec -T backend ping -c 1 database 2>/dev/null && echo "OK" || echo "FAIL")
        if [[ "$network_test" != "OK" ]]; then
            error "容器间网络连接失败 | Inter-container network connection failed"
            FAILED_CHECKS+=("network-connectivity")
            OVERALL_HEALTH="UNHEALTHY"
            return 1
        fi
    fi

    log "$service_name 连接正常 | $service_name connectivity healthy"
    return 0
}

# 发送通知
send_notification() {
    if [[ "$NOTIFICATION_ENABLED" != true ]]; then
        return 0
    fi

    local status="$1"
    local message="$2"

    # Webhook 通知
    if [[ -n "$WEBHOOK_URL" ]]; then
        local payload=$(cat <<EOF
{
    "text": "扑克信号显示系统健康检查 | Poker Signal Display System Health Check",
    "attachments": [
        {
            "color": "$([[ "$status" == "HEALTHY" ]] && echo "good" || echo "danger")",
            "fields": [
                {
                    "title": "状态 | Status",
                    "value": "$status",
                    "short": true
                },
                {
                    "title": "时间 | Time",
                    "value": "$(date)",
                    "short": true
                },
                {
                    "title": "详情 | Details",
                    "value": "$message",
                    "short": false
                }
            ]
        }
    ]
}
EOF
        )

        curl -s -X POST -H "Content-Type: application/json" \
            -d "$payload" "$WEBHOOK_URL" > /dev/null 2>&1 || true
    fi

    # 邮件通知 (需要配置 sendmail 或类似工具)
    if [[ -n "$EMAIL_RECIPIENT" ]] && command -v sendmail &> /dev/null; then
        local subject="扑克信号显示系统健康检查 - $status"
        echo -e "To: $EMAIL_RECIPIENT\nSubject: $subject\n\n$message" | sendmail "$EMAIL_RECIPIENT"
    fi
}

# 生成健康报告
generate_health_report() {
    local report_file="${PROJECT_DIR}/health-report-$(date +%Y%m%d_%H%M%S).txt"

    cat > "$report_file" << EOF
扑克信号显示系统健康报告
Poker Signal Display System Health Report

生成时间 | Generated: $(date)
整体状态 | Overall Status: $OVERALL_HEALTH

=== 系统信息 | System Information ===
主机名 | Hostname: $(hostname)
操作系统 | OS: $(uname -s) $(uname -r)
架构 | Architecture: $(uname -m)
Docker 版本 | Docker Version: $(docker --version 2>/dev/null || echo "N/A")

=== 容器状态 | Container Status ===
$(docker-compose ps 2>/dev/null || echo "无容器运行 | No containers running")

=== 资源使用 | Resource Usage ===
CPU 使用率 | CPU Usage: $(top -bn1 | grep "Cpu(s)" | awk '{print $2}' | cut -d'%' -f1)%
内存使用 | Memory Usage: $(free -h | awk 'NR==2{printf "%s/%s (%.0f%%)", $3,$2,$3*100/$2}')
磁盘使用 | Disk Usage: $(df -h / | awk 'NR==2{printf "%s/%s (%s)", $3,$2,$5}')

=== 网络信息 | Network Information ===
$(docker network ls | grep poker || echo "无 Poker 网络 | No Poker networks")

=== 数据卷信息 | Volume Information ===
$(docker volume ls | grep poker || echo "无 Poker 数据卷 | No Poker volumes")

=== 最近日志 | Recent Logs ===
$(tail -20 "$LOG_FILE" 2>/dev/null || echo "无日志文件 | No log file")

=== 失败检查 | Failed Checks ===
$(if [[ ${#FAILED_CHECKS[@]} -eq 0 ]]; then echo "无失败检查 | No failed checks"; else printf '%s\n' "${FAILED_CHECKS[@]}"; fi)

EOF

    log "健康报告已生成: $report_file | Health report generated: $report_file"
    echo "$report_file"
}

# 执行单次健康检查
perform_health_check() {
    log "开始健康检查... | Starting health check..."

    FAILED_CHECKS=()
    OVERALL_HEALTH="HEALTHY"

    # 执行各项检查
    check_docker
    check_containers
    check_database
    check_backend_api
    check_frontend
    check_nginx
    check_system_resources
    check_network

    # 总结检查结果
    echo
    echo "=== 健康检查结果 | Health Check Results ==="
    echo "整体状态 | Overall Status: $OVERALL_HEALTH"
    echo "检查时间 | Check Time: $(date)"

    if [[ ${#FAILED_CHECKS[@]} -gt 0 ]]; then
        echo "失败检查 | Failed Checks:"
        for check in "${FAILED_CHECKS[@]}"; do
            echo "  - $check"
        done
    else
        echo "所有检查通过 | All checks passed"
    fi

    # 发送通知
    local notification_message="健康检查完成 | Health check completed"
    if [[ ${#FAILED_CHECKS[@]} -gt 0 ]]; then
        notification_message="$notification_message\n失败检查 | Failed checks: ${FAILED_CHECKS[*]}"
    fi
    send_notification "$OVERALL_HEALTH" "$notification_message"

    log "健康检查完成 | Health check completed"
}

# 持续监控模式
continuous_monitoring() {
    log "启动持续监控模式... | Starting continuous monitoring mode..."

    local failure_count=0

    while true; do
        perform_health_check

        if [[ "$OVERALL_HEALTH" != "HEALTHY" ]]; then
            failure_count=$((failure_count + 1))
            warn "连续失败次数: $failure_count/$MAX_FAILURES | Consecutive failures: $failure_count/$MAX_FAILURES"

            if [[ $failure_count -ge $MAX_FAILURES ]]; then
                error "达到最大失败次数，发送警报 | Maximum failures reached, sending alert"
                send_notification "CRITICAL" "系统连续 $MAX_FAILURES 次健康检查失败 | System failed $MAX_FAILURES consecutive health checks"
                failure_count=0  # 重置计数器，避免重复发送警报
            fi
        else
            failure_count=0
        fi

        info "等待 $CHECK_INTERVAL 秒后进行下次检查... | Waiting $CHECK_INTERVAL seconds for next check..."
        sleep "$CHECK_INTERVAL"
    done
}

# 解析命令行参数
parse_arguments() {
    local monitoring_mode=false
    local generate_report=false
    local verbose_mode=false

    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -i|--interval)
                CHECK_INTERVAL="$2"
                shift 2
                ;;
            -f|--max-failures)
                MAX_FAILURES="$2"
                shift 2
                ;;
            -w|--webhook)
                WEBHOOK_URL="$2"
                NOTIFICATION_ENABLED=true
                shift 2
                ;;
            -e|--email)
                EMAIL_RECIPIENT="$2"
                NOTIFICATION_ENABLED=true
                shift 2
                ;;
            -m|--monitor)
                monitoring_mode=true
                shift
                ;;
            -r|--report)
                generate_report=true
                shift
                ;;
            -v|--verbose)
                verbose_mode=true
                shift
                ;;
            *)
                error "未知参数: $1 | Unknown argument: $1"
                ;;
        esac
    done

    # 根据参数执行相应操作
    if [[ "$generate_report" == true ]]; then
        perform_health_check
        generate_health_report
        exit 0
    elif [[ "$monitoring_mode" == true ]]; then
        continuous_monitoring
    else
        perform_health_check
    fi
}

# 主函数
main() {
    # 初始化日志文件
    echo "=== 扑克信号显示系统健康检查日志 | Poker Signal Display System Health Check Log ===" > "$LOG_FILE"
    echo "检查时间 | Check Time: $(date)" >> "$LOG_FILE"

    # 加载配置
    load_config

    # 切换到项目目录
    cd "$PROJECT_DIR"

    # 解析参数并执行
    parse_arguments "$@"
}

# 捕获错误和退出信号
trap 'error "健康检查脚本被中断 | Health check script interrupted"' INT TERM

# 执行主函数
main "$@"