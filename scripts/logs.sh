#!/bin/bash
# 扑克信号显示系统日志管理脚本
# Poker Signal Display System Log Management Script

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
LOG_DIR="${PROJECT_DIR}/logs"

# 默认配置
FOLLOW_MODE=false
TAIL_LINES=100
LOG_LEVEL=""
SERVICE=""
EXPORT_FORMAT="txt"
EXPORT_PATH=""
TIME_FILTER=""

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
扑克信号显示系统日志管理脚本
Poker Signal Display System Log Management Script

使用方法 | Usage:
    $0 [选项] [服务名称]

选项 | Options:
    -h, --help              显示此帮助信息 | Show this help message
    -f, --follow            跟踪日志输出 | Follow log output
    -n, --lines NUM         显示行数 (默认: 100) | Number of lines (default: 100)
    -l, --level LEVEL       过滤日志级别 (debug|info|warn|error) | Filter log level
    -s, --service SERVICE   指定服务 (database|backend|frontend|nginx) | Specify service
    -t, --time TIME         时间过滤 (1h|1d|1w) | Time filter
    -e, --export FORMAT     导出格式 (txt|json|csv) | Export format
    -o, --output PATH       导出路径 | Export path
    -c, --clear             清理日志文件 | Clear log files
    -a, --archive           归档旧日志 | Archive old logs
    -r, --rotate            轮转日志 | Rotate logs
    -z, --analyze           分析日志 | Analyze logs
    -w, --watch             实时监控模式 | Real-time monitoring mode

服务 | Services:
    database                数据库服务日志 | Database service logs
    backend                 后端 API 日志 | Backend API logs
    frontend                前端服务日志 | Frontend service logs
    nginx                   Nginx 代理日志 | Nginx proxy logs
    all                     所有服务日志 | All service logs

示例 | Examples:
    $0                      # 显示所有服务最近100行日志
    $0 -f backend           # 跟踪后端服务日志
    $0 -n 500 -s database   # 显示数据库最近500行日志
    $0 -l error             # 显示所有错误级别日志
    $0 -t 1h -s backend     # 显示后端最近1小时日志
    $0 -e json -o logs.json # 导出所有日志为JSON格式
    $0 -w                   # 实时监控模式
    $0 -z                   # 分析日志
EOF
}

# 检查依赖
check_dependencies() {
    local deps=("docker" "docker-compose")
    for dep in "${deps[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            error "未找到 $dep，请先安装 | $dep not found, please install first"
        fi
    done

    if ! docker info &> /dev/null; then
        error "Docker 未运行，请启动 Docker | Docker is not running, please start Docker"
    fi
}

# 获取运行中的服务
get_running_services() {
    docker-compose ps --services --filter "status=running" 2>/dev/null || echo ""
}

# 获取服务日志
get_service_logs() {
    local service="$1"
    local lines="$2"
    local follow="$3"

    local docker_args=""

    if [[ "$follow" == true ]]; then
        docker_args="--follow"
    fi

    if [[ "$lines" != "all" ]]; then
        docker_args="$docker_args --tail $lines"
    fi

    # 添加时间戳
    docker_args="$docker_args --timestamps"

    if [[ "$service" == "all" ]]; then
        info "获取所有服务日志... | Getting all service logs..."
        docker-compose logs $docker_args
    else
        # 检查服务是否存在
        if ! docker-compose ps --services | grep -q "^${service}$"; then
            error "服务不存在: $service | Service does not exist: $service"
        fi

        info "获取 $service 服务日志... | Getting $service service logs..."
        docker-compose logs $docker_args "$service"
    fi
}

# 过滤日志级别
filter_log_level() {
    local level="$1"

    case "$level" in
        "debug"|"DEBUG")
            grep -i "debug\|trace" || true
            ;;
        "info"|"INFO")
            grep -i "info" || true
            ;;
        "warn"|"WARNING"|"WARN")
            grep -i "warn\|warning" || true
            ;;
        "error"|"ERROR")
            grep -i "error\|err\|exception\|fail" || true
            ;;
        *)
            cat
            ;;
    esac
}

# 时间过滤
filter_time() {
    local time_filter="$1"

    case "$time_filter" in
        "1h")
            local since=$(date -d "1 hour ago" '+%Y-%m-%d %H:%M:%S' 2>/dev/null || date -v-1H '+%Y-%m-%d %H:%M:%S')
            grep -E "$(date -d "$since" '+%Y-%m-%d' || date -j -v-1H '+%Y-%m-%d')" || true
            ;;
        "1d")
            local since=$(date -d "1 day ago" '+%Y-%m-%d' 2>/dev/null || date -v-1d '+%Y-%m-%d')
            grep -E "$since" || true
            ;;
        "1w")
            local since=$(date -d "1 week ago" '+%Y-%m-%d' 2>/dev/null || date -v-1w '+%Y-%m-%d')
            grep -E "$since" || true
            ;;
        *)
            cat
            ;;
    esac
}

# 导出日志
export_logs() {
    local format="$1"
    local output_path="$2"
    local service="${SERVICE:-all}"

    info "导出 $service 服务日志为 $format 格式... | Exporting $service service logs as $format format..."

    local logs_content
    logs_content=$(get_service_logs "$service" "all" false 2>/dev/null)

    if [[ -n "$LOG_LEVEL" ]]; then
        logs_content=$(echo "$logs_content" | filter_log_level "$LOG_LEVEL")
    fi

    if [[ -n "$TIME_FILTER" ]]; then
        logs_content=$(echo "$logs_content" | filter_time "$TIME_FILTER")
    fi

    case "$format" in
        "txt")
            echo "$logs_content" > "$output_path"
            ;;
        "json")
            # 将日志转换为JSON格式
            echo "$logs_content" | awk '
            BEGIN { print "[" }
            {
                gsub(/\"/, "\\\"", $0)
                if (NR > 1) print ","
                print "  {\"timestamp\": \"" $1 "\", \"message\": \"" substr($0, index($0, $3)) "\"}"
            }
            END { print "]" }
            ' > "$output_path"
            ;;
        "csv")
            # 将日志转换为CSV格式
            echo "timestamp,service,message" > "$output_path"
            echo "$logs_content" | awk -F'|' '
            {
                gsub(/\"/, "\"\"", $0)
                service = "unknown"
                if (match($0, /[a-zA-Z0-9_-]+_[0-9]+/)) {
                    service = substr($0, RSTART, RLENGTH)
                    gsub(/_[0-9]+$/, "", service)
                }
                print "\"" $1 "\",\"" service "\",\"" substr($0, index($0, $3)) "\""
            }
            ' >> "$output_path"
            ;;
        *)
            error "不支持的导出格式: $format | Unsupported export format: $format"
            ;;
    esac

    log "日志已导出到: $output_path | Logs exported to: $output_path"
}

# 清理日志文件
clear_logs() {
    warn "警告: 此操作将清理所有日志文件! | WARNING: This operation will clear all log files!"
    read -p "确认继续? (y/N) | Confirm to continue? (y/N): " -n 1 -r
    echo

    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        info "操作已取消 | Operation cancelled"
        return
    fi

    info "清理容器日志... | Clearing container logs..."

    # 停止服务以确保日志文件可以被清理
    docker-compose down

    # 清理 Docker 日志
    local containers=$(docker ps -a --format "{{.Names}}" | grep poker || true)
    for container in $containers; do
        if [[ -n "$container" ]]; then
            local log_path=$(docker inspect --format='{{.LogPath}}' "$container" 2>/dev/null || echo "")
            if [[ -n "$log_path" && -f "$log_path" ]]; then
                echo "" > "$log_path"
                log "已清理容器 $container 的日志 | Cleared logs for container $container"
            fi
        fi
    done

    # 清理应用日志目录
    if [[ -d "$LOG_DIR" ]]; then
        rm -rf "${LOG_DIR:?}"/*
        log "已清理应用日志目录 | Cleared application log directory"
    fi

    # 清理系统日志文件
    local system_logs=("deploy.log" "backup.log" "health-check.log")
    for log_file in "${system_logs[@]}"; do
        local log_path="${PROJECT_DIR}/$log_file"
        if [[ -f "$log_path" ]]; then
            echo "" > "$log_path"
            log "已清理: $log_file | Cleared: $log_file"
        fi
    done

    # 重新启动服务
    docker-compose up -d

    log "日志清理完成 | Log cleanup completed"
}

# 归档旧日志
archive_logs() {
    info "归档旧日志... | Archiving old logs..."

    local archive_dir="${PROJECT_DIR}/logs/archive"
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local archive_path="${archive_dir}/logs_archive_${timestamp}.tar.gz"

    mkdir -p "$archive_dir"

    # 查找超过7天的日志文件
    local old_logs=$(find "$LOG_DIR" -name "*.log" -mtime +7 2>/dev/null || true)

    if [[ -z "$old_logs" ]]; then
        info "没有需要归档的旧日志 | No old logs to archive"
        return
    fi

    # 创建归档
    tar -czf "$archive_path" $old_logs

    if [[ -f "$archive_path" ]]; then
        # 删除已归档的日志文件
        echo "$old_logs" | xargs rm -f

        log "旧日志已归档到: $archive_path | Old logs archived to: $archive_path"
    else
        error "日志归档失败 | Log archiving failed"
    fi
}

# 轮转日志
rotate_logs() {
    info "执行日志轮转... | Performing log rotation..."

    # 检查是否有日志轮转配置
    if command -v logrotate &> /dev/null; then
        # 创建临时logrotate配置
        local logrotate_conf="/tmp/poker_logrotate.conf"
        cat > "$logrotate_conf" << EOF
${LOG_DIR}/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 644 poker poker
    postrotate
        docker-compose restart backend frontend
    endscript
}
EOF

        logrotate -f "$logrotate_conf"
        rm "$logrotate_conf"

        log "日志轮转完成 | Log rotation completed"
    else
        warn "logrotate 未安装，执行简单轮转 | logrotate not installed, performing simple rotation"

        # 简单的日志轮转
        find "$LOG_DIR" -name "*.log" -size +100M | while read -r log_file; do
            if [[ -f "$log_file" ]]; then
                mv "$log_file" "${log_file}.$(date +%Y%m%d_%H%M%S)"
                touch "$log_file"
                log "轮转日志文件: $(basename "$log_file") | Rotated log file: $(basename "$log_file")"
            fi
        done
    fi
}

# 分析日志
analyze_logs() {
    info "分析系统日志... | Analyzing system logs..."

    local analysis_file="${PROJECT_DIR}/log_analysis_$(date +%Y%m%d_%H%M%S).txt"

    cat > "$analysis_file" << EOF
扑克信号显示系统日志分析报告
Poker Signal Display System Log Analysis Report

分析时间 | Analysis Time: $(date)

=== 日志统计 | Log Statistics ===
EOF

    # 获取所有日志
    local all_logs
    all_logs=$(get_service_logs "all" "all" false 2>/dev/null)

    if [[ -z "$all_logs" ]]; then
        echo "没有找到日志数据 | No log data found" >> "$analysis_file"
        log "日志分析完成: $analysis_file | Log analysis completed: $analysis_file"
        return
    fi

    # 统计总行数
    local total_lines=$(echo "$all_logs" | wc -l)
    echo "总日志条数 | Total log entries: $total_lines" >> "$analysis_file"

    # 按级别统计
    echo "" >> "$analysis_file"
    echo "按级别统计 | Count by level:" >> "$analysis_file"
    echo "INFO: $(echo "$all_logs" | grep -i "info" | wc -l)" >> "$analysis_file"
    echo "WARN: $(echo "$all_logs" | grep -i "warn\|warning" | wc -l)" >> "$analysis_file"
    echo "ERROR: $(echo "$all_logs" | grep -i "error\|err" | wc -l)" >> "$analysis_file"
    echo "DEBUG: $(echo "$all_logs" | grep -i "debug\|trace" | wc -l)" >> "$analysis_file"

    # 按服务统计
    echo "" >> "$analysis_file"
    echo "按服务统计 | Count by service:" >> "$analysis_file"
    local services=$(get_running_services)
    for service in $services; do
        local count=$(echo "$all_logs" | grep -c "$service" || echo "0")
        echo "$service: $count" >> "$analysis_file"
    done

    # 错误分析
    echo "" >> "$analysis_file"
    echo "=== 错误分析 | Error Analysis ===" >> "$analysis_file"
    local errors=$(echo "$all_logs" | grep -i "error\|err\|exception\|fail" | head -20)
    if [[ -n "$errors" ]]; then
        echo "$errors" >> "$analysis_file"
    else
        echo "未发现错误 | No errors found" >> "$analysis_file"
    fi

    # 最近活动
    echo "" >> "$analysis_file"
    echo "=== 最近活动 | Recent Activity ===" >> "$analysis_file"
    echo "$all_logs" | tail -50 >> "$analysis_file"

    log "日志分析完成: $analysis_file | Log analysis completed: $analysis_file"
}

# 实时监控模式
watch_logs() {
    info "启动实时监控模式... | Starting real-time monitoring mode..."

    # 创建监控窗口
    local service="${SERVICE:-all}"

    if command -v tmux &> /dev/null; then
        # 使用tmux创建分屏监控
        tmux new-session -d -s poker_logs

        # 为每个服务创建窗口
        local services=$(get_running_services)
        local window_id=0

        for service in $services; do
            if [[ $window_id -eq 0 ]]; then
                tmux rename-window -t poker_logs:0 "$service"
                tmux send-keys -t poker_logs:0 "docker-compose logs -f --tail 100 $service" Enter
            else
                tmux new-window -t poker_logs -n "$service"
                tmux send-keys -t poker_logs:$window_id "docker-compose logs -f --tail 100 $service" Enter
            fi
            window_id=$((window_id + 1))
        done

        # 创建总览窗口
        tmux new-window -t poker_logs -n "all"
        tmux send-keys -t poker_logs:$window_id "docker-compose logs -f --tail 100" Enter

        tmux attach-session -t poker_logs
    else
        # 简单模式
        warn "tmux 未安装，使用简单监控模式 | tmux not installed, using simple monitoring mode"
        get_service_logs "$service" "100" true
    fi
}

# 显示日志统计
show_log_stats() {
    info "显示日志统计... | Showing log statistics..."

    echo
    echo "=== 日志文件统计 | Log File Statistics ==="

    # 应用日志文件
    if [[ -d "$LOG_DIR" ]]; then
        echo "应用日志文件 | Application log files:"
        find "$LOG_DIR" -name "*.log" -exec ls -lh {} \; 2>/dev/null | awk '{print $9, $5, $6, $7, $8}' || echo "无日志文件 | No log files"
    fi

    echo
    echo "=== Docker 容器日志大小 | Docker Container Log Sizes ==="
    local containers=$(docker ps --format "{{.Names}}" | grep poker || true)
    for container in $containers; do
        if [[ -n "$container" ]]; then
            local log_path=$(docker inspect --format='{{.LogPath}}' "$container" 2>/dev/null || echo "")
            if [[ -n "$log_path" && -f "$log_path" ]]; then
                local size=$(du -h "$log_path" | cut -f1)
                echo "$container: $size"
            fi
        fi
    done

    echo
    echo "=== 服务状态 | Service Status ==="
    docker-compose ps
}

# 解析命令行参数
parse_arguments() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -f|--follow)
                FOLLOW_MODE=true
                shift
                ;;
            -n|--lines)
                TAIL_LINES="$2"
                shift 2
                ;;
            -l|--level)
                LOG_LEVEL="$2"
                shift 2
                ;;
            -s|--service)
                SERVICE="$2"
                shift 2
                ;;
            -t|--time)
                TIME_FILTER="$2"
                shift 2
                ;;
            -e|--export)
                EXPORT_FORMAT="$2"
                shift 2
                ;;
            -o|--output)
                EXPORT_PATH="$2"
                shift 2
                ;;
            -c|--clear)
                clear_logs
                exit 0
                ;;
            -a|--archive)
                archive_logs
                exit 0
                ;;
            -r|--rotate)
                rotate_logs
                exit 0
                ;;
            -z|--analyze)
                analyze_logs
                exit 0
                ;;
            -w|--watch)
                watch_logs
                exit 0
                ;;
            --stats)
                show_log_stats
                exit 0
                ;;
            database|backend|frontend|nginx|all)
                SERVICE="$1"
                shift
                ;;
            *)
                error "未知参数: $1 | Unknown argument: $1"
                ;;
        esac
    done
}

# 主函数
main() {
    # 检查依赖
    check_dependencies

    # 切换到项目目录
    cd "$PROJECT_DIR"

    # 创建日志目录
    mkdir -p "$LOG_DIR"

    # 解析参数
    parse_arguments "$@"

    # 如果指定了导出路径，执行导出
    if [[ -n "$EXPORT_PATH" ]]; then
        export_logs "$EXPORT_FORMAT" "$EXPORT_PATH"
        exit 0
    fi

    # 默认操作：显示日志
    local service="${SERVICE:-all}"
    local logs_output

    logs_output=$(get_service_logs "$service" "$TAIL_LINES" "$FOLLOW_MODE")

    # 应用过滤器
    if [[ -n "$LOG_LEVEL" ]]; then
        logs_output=$(echo "$logs_output" | filter_log_level "$LOG_LEVEL")
    fi

    if [[ -n "$TIME_FILTER" ]]; then
        logs_output=$(echo "$logs_output" | filter_time "$TIME_FILTER")
    fi

    # 输出日志
    echo "$logs_output"
}

# 捕获错误和退出信号
trap 'error "日志管理脚本被中断 | Log management script interrupted"' INT TERM

# 执行主函数
main "$@"