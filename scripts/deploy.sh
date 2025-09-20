#!/bin/bash
# 扑克信号显示系统部署脚本
# Poker Signal Display System Deployment Script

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
ENV_FILE="${PROJECT_DIR}/.env"
BACKUP_DIR="${PROJECT_DIR}/backups"
LOG_FILE="${PROJECT_DIR}/deploy.log"

# 默认值
ENVIRONMENT="production"
SKIP_BACKUP=false
SKIP_TESTS=false
FORCE_REBUILD=false

# 函数定义
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}" | tee -a "$LOG_FILE"
}

warn() {
    echo -e "${YELLOW}[$(date +'%Y-%m-%d %H:%M:%S')] WARNING: $1${NC}" | tee -a "$LOG_FILE"
}

error() {
    echo -e "${RED}[$(date +'%Y-%m-%d %H:%M:%S')] ERROR: $1${NC}" | tee -a "$LOG_FILE"
    exit 1
}

info() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')] INFO: $1${NC}" | tee -a "$LOG_FILE"
}

# 显示帮助信息
show_help() {
    cat << EOF
扑克信号显示系统部署脚本
Poker Signal Display System Deployment Script

使用方法 | Usage:
    $0 [选项] [环境]

选项 | Options:
    -h, --help          显示此帮助信息 | Show this help message
    -e, --env ENV       指定环境 (dev|prod) | Specify environment (dev|prod)
    -s, --skip-backup   跳过备份 | Skip backup
    -t, --skip-tests    跳过测试 | Skip tests
    -f, --force-rebuild 强制重新构建镜像 | Force rebuild images
    -c, --check         检查系统状态 | Check system status

环境 | Environments:
    dev                 开发环境 | Development environment
    prod                生产环境 | Production environment (default)

示例 | Examples:
    $0                  # 部署到生产环境
    $0 -e dev           # 部署到开发环境
    $0 -f -e prod       # 强制重新构建并部署到生产环境
    $0 -c               # 检查系统状态
EOF
}

# 检查依赖
check_dependencies() {
    log "检查系统依赖... | Checking system dependencies..."

    local deps=("docker" "docker-compose")
    for dep in "${deps[@]}"; do
        if ! command -v "$dep" &> /dev/null; then
            error "未找到 $dep，请先安装 | $dep not found, please install first"
        fi
    done

    # 检查 Docker 是否运行
    if ! docker info &> /dev/null; then
        error "Docker 未运行，请启动 Docker | Docker is not running, please start Docker"
    fi

    log "系统依赖检查完成 | System dependencies check completed"
}

# 验证环境配置
validate_environment() {
    log "验证环境配置... | Validating environment configuration..."

    if [[ ! -f "$ENV_FILE" ]]; then
        warn "未找到 .env 文件，使用默认配置 | .env file not found, using default configuration"
    fi

    # 检查必要的目录
    local dirs=("$BACKUP_DIR")
    for dir in "${dirs[@]}"; do
        if [[ ! -d "$dir" ]]; then
            info "创建目录: $dir | Creating directory: $dir"
            mkdir -p "$dir"
        fi
    done

    log "环境配置验证完成 | Environment configuration validation completed"
}

# 创建备份
create_backup() {
    if [[ "$SKIP_BACKUP" == true ]]; then
        warn "跳过备份 | Skipping backup"
        return
    fi

    log "创建系统备份... | Creating system backup..."

    local backup_timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_path="${BACKUP_DIR}/backup_${backup_timestamp}"

    mkdir -p "$backup_path"

    # 备份数据库
    if docker-compose ps database | grep -q "Up"; then
        log "备份数据库... | Backing up database..."
        docker-compose exec -T database mysqldump \
            -u root -p"${DB_ROOT_PASSWORD:-poker_admin_2024}" \
            --all-databases --routines --triggers > "${backup_path}/database.sql"
    fi

    # 备份日志
    if [[ -d "${PROJECT_DIR}/logs" ]]; then
        log "备份日志... | Backing up logs..."
        cp -r "${PROJECT_DIR}/logs" "${backup_path}/"
    fi

    # 备份配置
    log "备份配置文件... | Backing up configuration files..."
    cp -r "${PROJECT_DIR}/config" "${backup_path}/" 2>/dev/null || true
    cp "$ENV_FILE" "${backup_path}/" 2>/dev/null || true

    log "备份完成: $backup_path | Backup completed: $backup_path"
}

# 运行测试
run_tests() {
    if [[ "$SKIP_TESTS" == true ]]; then
        warn "跳过测试 | Skipping tests"
        return
    fi

    log "运行测试... | Running tests..."

    # 后端测试
    if [[ -f "${PROJECT_DIR}/backend/package.json" ]]; then
        log "运行后端测试... | Running backend tests..."
        cd "${PROJECT_DIR}/backend"
        npm test || error "后端测试失败 | Backend tests failed"
        cd "$PROJECT_DIR"
    fi

    # 前端测试 (如果存在)
    if [[ -f "${PROJECT_DIR}/frontend/package.json" ]]; then
        local frontend_package="${PROJECT_DIR}/frontend/package.json"
        if grep -q '"test"' "$frontend_package"; then
            log "运行前端测试... | Running frontend tests..."
            cd "${PROJECT_DIR}/frontend"
            npm test || error "前端测试失败 | Frontend tests failed"
            cd "$PROJECT_DIR"
        fi
    fi

    log "测试完成 | Tests completed"
}

# 构建镜像
build_images() {
    log "构建 Docker 镜像... | Building Docker images..."

    local build_args=""
    if [[ "$FORCE_REBUILD" == true ]]; then
        build_args="--no-cache"
        log "强制重新构建镜像 | Force rebuilding images"
    fi

    case "$ENVIRONMENT" in
        "dev")
            docker-compose -f docker-compose.yml -f docker-compose.dev.yml build $build_args
            ;;
        "prod")
            docker-compose -f docker-compose.yml -f docker-compose.prod.yml build $build_args
            ;;
        *)
            error "未知环境: $ENVIRONMENT | Unknown environment: $ENVIRONMENT"
            ;;
    esac

    log "镜像构建完成 | Image build completed"
}

# 部署服务
deploy_services() {
    log "部署服务... | Deploying services..."

    # 停止现有服务
    log "停止现有服务... | Stopping existing services..."
    docker-compose down --remove-orphans

    # 启动新服务
    log "启动新服务... | Starting new services..."
    case "$ENVIRONMENT" in
        "dev")
            docker-compose -f docker-compose.yml -f docker-compose.dev.yml up -d
            ;;
        "prod")
            docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
            ;;
    esac

    log "服务部署完成 | Service deployment completed"
}

# 健康检查
health_check() {
    log "执行健康检查... | Performing health check..."

    local max_attempts=30
    local attempt=0

    while [[ $attempt -lt $max_attempts ]]; do
        if docker-compose ps | grep -q "Up (healthy)"; then
            log "服务健康检查通过 | Service health check passed"
            return 0
        fi

        attempt=$((attempt + 1))
        info "等待服务启动... ($attempt/$max_attempts) | Waiting for services to start... ($attempt/$max_attempts)"
        sleep 5
    done

    error "服务健康检查失败 | Service health check failed"
}

# 显示部署状态
show_status() {
    log "显示部署状态... | Showing deployment status..."

    echo
    echo "=== 服务状态 | Service Status ==="
    docker-compose ps

    echo
    echo "=== 资源使用 | Resource Usage ==="
    docker stats --no-stream --format "table {{.Container}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.NetIO}}\t{{.BlockIO}}"

    echo
    echo "=== 访问地址 | Access URLs ==="
    case "$ENVIRONMENT" in
        "dev")
            echo "前端 | Frontend: http://localhost:5173"
            echo "后端 API | Backend API: http://localhost:3000/api"
            ;;
        "prod")
            echo "Web 界面 | Web Interface: http://localhost:8080"
            echo "HTTPS 界面 | HTTPS Interface: https://localhost:8443"
            echo "API 接口 | API Endpoint: http://localhost:8080/api"
            ;;
    esac
}

# 清理资源
cleanup() {
    log "清理未使用的资源... | Cleaning up unused resources..."
    docker system prune -f
    docker volume prune -f
    log "资源清理完成 | Resource cleanup completed"
}

# 主部署流程
main_deployment() {
    log "开始部署到 $ENVIRONMENT 环境... | Starting deployment to $ENVIRONMENT environment..."

    check_dependencies
    validate_environment
    create_backup
    run_tests
    build_images
    deploy_services
    health_check
    show_status
    cleanup

    log "部署完成! | Deployment completed!"
}

# 检查系统状态
check_system() {
    log "检查系统状态... | Checking system status..."

    echo "=== Docker 信息 | Docker Information ==="
    docker info | head -10

    echo
    echo "=== 容器状态 | Container Status ==="
    docker-compose ps

    echo
    echo "=== 网络状态 | Network Status ==="
    docker network ls | grep poker

    echo
    echo "=== 数据卷状态 | Volume Status ==="
    docker volume ls | grep poker

    echo
    echo "=== 镜像状态 | Image Status ==="
    docker images | grep poker

    log "系统状态检查完成 | System status check completed"
}

# 解析命令行参数
parse_arguments() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -e|--env)
                ENVIRONMENT="$2"
                shift 2
                ;;
            -s|--skip-backup)
                SKIP_BACKUP=true
                shift
                ;;
            -t|--skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            -f|--force-rebuild)
                FORCE_REBUILD=true
                shift
                ;;
            -c|--check)
                check_system
                exit 0
                ;;
            dev|prod)
                ENVIRONMENT="$1"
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
    # 初始化日志文件
    echo "=== 扑克信号显示系统部署日志 | Poker Signal Display System Deployment Log ===" > "$LOG_FILE"
    echo "部署时间 | Deployment Time: $(date)" >> "$LOG_FILE"

    # 解析参数
    parse_arguments "$@"

    # 验证环境参数
    if [[ "$ENVIRONMENT" != "dev" && "$ENVIRONMENT" != "prod" ]]; then
        error "无效环境: $ENVIRONMENT。支持的环境: dev, prod | Invalid environment: $ENVIRONMENT. Supported environments: dev, prod"
    fi

    # 切换到项目目录
    cd "$PROJECT_DIR"

    # 执行主部署流程
    main_deployment

    log "部署脚本执行完成 | Deployment script execution completed"
}

# 捕获错误和退出信号
trap 'error "部署脚本被中断 | Deployment script interrupted"' INT TERM

# 执行主函数
main "$@"