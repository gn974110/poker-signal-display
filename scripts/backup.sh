#!/bin/bash
# 扑克信号显示系统备份脚本
# Poker Signal Display System Backup Script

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
BACKUP_BASE_DIR="${PROJECT_DIR}/backups"
LOG_FILE="${PROJECT_DIR}/backup.log"
CONFIG_FILE="${PROJECT_DIR}/.env"

# 默认配置
RETENTION_DAYS=30
COMPRESS_BACKUPS=true
BACKUP_TYPE="full"
BACKUP_NAME=""
AUTO_CLEANUP=true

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
扑克信号显示系统备份脚本
Poker Signal Display System Backup Script

使用方法 | Usage:
    $0 [选项]

选项 | Options:
    -h, --help              显示此帮助信息 | Show this help message
    -t, --type TYPE         备份类型 (full|db|config|logs) | Backup type (full|db|config|logs)
    -n, --name NAME         备份名称 | Backup name
    -r, --retention DAYS    保留天数 (默认: 30) | Retention days (default: 30)
    -c, --no-compress       不压缩备份 | Don't compress backups
    -s, --no-cleanup        不自动清理旧备份 | Don't auto cleanup old backups
    -l, --list              列出现有备份 | List existing backups
    -R, --restore NAME      恢复指定备份 | Restore specified backup

备份类型 | Backup Types:
    full                    完整备份 (默认) | Full backup (default)
    db                      仅数据库备份 | Database only backup
    config                  仅配置备份 | Configuration only backup
    logs                    仅日志备份 | Logs only backup

示例 | Examples:
    $0                      # 完整备份
    $0 -t db                # 仅备份数据库
    $0 -n manual_backup     # 手动命名备份
    $0 -l                   # 列出备份
    $0 -R backup_20231201   # 恢复备份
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

# 创建备份目录
create_backup_dir() {
    local timestamp=$(date +%Y%m%d_%H%M%S)
    local backup_name=${BACKUP_NAME:-"backup_${timestamp}"}
    BACKUP_DIR="${BACKUP_BASE_DIR}/${backup_name}"

    info "创建备份目录: $BACKUP_DIR | Creating backup directory: $BACKUP_DIR"
    mkdir -p "$BACKUP_DIR"

    echo "$backup_name"
}

# 备份数据库
backup_database() {
    log "备份数据库... | Backing up database..."

    # 检查数据库容器是否运行
    if ! docker-compose ps database | grep -q "Up"; then
        warn "数据库容器未运行，跳过数据库备份 | Database container not running, skipping database backup"
        return
    fi

    # 获取数据库配置
    local db_root_password="${DB_ROOT_PASSWORD:-poker_admin_2024}"
    local db_name="${DB_NAME:-poker_scanner}"

    # 备份所有数据库
    log "导出所有数据库... | Exporting all databases..."
    docker-compose exec -T database mysqldump \
        -u root -p"$db_root_password" \
        --all-databases \
        --routines \
        --triggers \
        --single-transaction \
        --lock-tables=false \
        --add-drop-database > "${BACKUP_DIR}/all_databases.sql"

    # 备份特定数据库
    log "导出应用数据库: $db_name | Exporting application database: $db_name"
    docker-compose exec -T database mysqldump \
        -u root -p"$db_root_password" \
        --databases "$db_name" \
        --routines \
        --triggers \
        --single-transaction \
        --lock-tables=false > "${BACKUP_DIR}/app_database.sql"

    # 备份数据库架构
    log "导出数据库架构... | Exporting database schema..."
    docker-compose exec -T database mysqldump \
        -u root -p"$db_root_password" \
        --no-data \
        --routines \
        --triggers \
        "$db_name" > "${BACKUP_DIR}/database_schema.sql"

    # 创建数据库信息文件
    cat > "${BACKUP_DIR}/database_info.txt" << EOF
备份时间 | Backup Time: $(date)
数据库名称 | Database Name: $db_name
备份类型 | Backup Type: Full Database Backup
文件说明 | File Description:
- all_databases.sql: 所有数据库完整备份 | Complete backup of all databases
- app_database.sql: 应用数据库备份 | Application database backup
- database_schema.sql: 数据库架构备份 | Database schema backup
EOF

    log "数据库备份完成 | Database backup completed"
}

# 备份配置文件
backup_config() {
    log "备份配置文件... | Backing up configuration files..."

    local config_backup_dir="${BACKUP_DIR}/config"
    mkdir -p "$config_backup_dir"

    # 备份主配置文件
    if [[ -f "$CONFIG_FILE" ]]; then
        cp "$CONFIG_FILE" "$config_backup_dir/"
        log "已备份: .env | Backed up: .env"
    fi

    # 备份 Docker 配置
    local docker_files=(
        "docker-compose.yml"
        "docker-compose.dev.yml"
        "docker-compose.prod.yml"
        "Dockerfile.backend"
        "Dockerfile.frontend"
    )

    for file in "${docker_files[@]}"; do
        if [[ -f "${PROJECT_DIR}/$file" ]]; then
            cp "${PROJECT_DIR}/$file" "$config_backup_dir/"
            log "已备份: $file | Backed up: $file"
        fi
    done

    # 备份 Nginx 配置
    if [[ -d "${PROJECT_DIR}/nginx" ]]; then
        cp -r "${PROJECT_DIR}/nginx" "$config_backup_dir/"
        log "已备份: nginx 配置 | Backed up: nginx configuration"
    fi

    # 备份其他配置目录
    local config_dirs=("config" "secrets")
    for dir in "${config_dirs[@]}"; do
        if [[ -d "${PROJECT_DIR}/$dir" ]]; then
            cp -r "${PROJECT_DIR}/$dir" "$config_backup_dir/"
            log "已备份: $dir | Backed up: $dir"
        fi
    done

    log "配置文件备份完成 | Configuration backup completed"
}

# 备份日志
backup_logs() {
    log "备份日志文件... | Backing up log files..."

    local logs_backup_dir="${BACKUP_DIR}/logs"
    mkdir -p "$logs_backup_dir"

    # 备份应用日志
    if [[ -d "${PROJECT_DIR}/logs" ]]; then
        cp -r "${PROJECT_DIR}/logs" "$logs_backup_dir/app_logs"
        log "已备份: 应用日志 | Backed up: application logs"
    fi

    # 备份 Docker 日志
    log "导出 Docker 容器日志... | Exporting Docker container logs..."
    local containers=$(docker-compose ps --services)
    for container in $containers; do
        if docker-compose ps "$container" | grep -q "Up"; then
            docker-compose logs "$container" > "${logs_backup_dir}/${container}_docker.log" 2>&1
            log "已备份: $container 容器日志 | Backed up: $container container logs"
        fi
    done

    # 备份部署和备份日志
    local log_files=("deploy.log" "backup.log" "health-check.log")
    for log_file in "${log_files[@]}"; do
        if [[ -f "${PROJECT_DIR}/$log_file" ]]; then
            cp "${PROJECT_DIR}/$log_file" "$logs_backup_dir/"
            log "已备份: $log_file | Backed up: $log_file"
        fi
    done

    log "日志备份完成 | Logs backup completed"
}

# 备份数据卷
backup_volumes() {
    log "备份 Docker 数据卷... | Backing up Docker volumes..."

    local volumes_backup_dir="${BACKUP_DIR}/volumes"
    mkdir -p "$volumes_backup_dir"

    # 获取项目相关的数据卷
    local volumes=$(docker volume ls --format "{{.Name}}" | grep poker || true)

    if [[ -z "$volumes" ]]; then
        warn "未找到项目相关的数据卷 | No project-related volumes found"
        return
    fi

    for volume in $volumes; do
        log "备份数据卷: $volume | Backing up volume: $volume"

        # 创建临时容器来备份数据卷
        docker run --rm \
            -v "$volume":/volume \
            -v "$volumes_backup_dir":/backup \
            alpine tar -czf "/backup/${volume}.tar.gz" -C /volume .

        log "已备份数据卷: $volume | Backed up volume: $volume"
    done

    log "数据卷备份完成 | Volumes backup completed"
}

# 创建备份清单
create_manifest() {
    log "创建备份清单... | Creating backup manifest..."

    local manifest_file="${BACKUP_DIR}/MANIFEST.txt"

    cat > "$manifest_file" << EOF
扑克信号显示系统备份清单
Poker Signal Display System Backup Manifest

备份信息 | Backup Information:
=====================================
备份时间 | Backup Time: $(date)
备份类型 | Backup Type: $BACKUP_TYPE
备份名称 | Backup Name: $(basename "$BACKUP_DIR")
系统版本 | System Version: $(cat "${PROJECT_DIR}/package.json" 2>/dev/null | grep version || echo "Unknown")

文件列表 | File List:
=====================================
EOF

    # 添加文件列表
    find "$BACKUP_DIR" -type f -printf '%P\t%s bytes\t%TY-%Tm-%Td %TH:%TM\n' | sort >> "$manifest_file"

    # 添加校验和
    echo "" >> "$manifest_file"
    echo "文件校验和 | File Checksums:" >> "$manifest_file"
    echo "=====================================" >> "$manifest_file"
    find "$BACKUP_DIR" -type f ! -name "MANIFEST.txt" -exec sha256sum {} \; | sed "s|$BACKUP_DIR/||" >> "$manifest_file"

    log "备份清单创建完成 | Backup manifest created"
}

# 压缩备份
compress_backup() {
    if [[ "$COMPRESS_BACKUPS" != true ]]; then
        log "跳过备份压缩 | Skipping backup compression"
        return
    fi

    log "压缩备份文件... | Compressing backup files..."

    local backup_name=$(basename "$BACKUP_DIR")
    local compressed_file="${BACKUP_BASE_DIR}/${backup_name}.tar.gz"

    cd "$BACKUP_BASE_DIR"
    tar -czf "$compressed_file" "$backup_name"

    # 验证压缩文件
    if tar -tzf "$compressed_file" > /dev/null 2>&1; then
        log "备份压缩成功: $compressed_file | Backup compressed successfully: $compressed_file"

        # 删除未压缩的目录
        rm -rf "$BACKUP_DIR"
        log "已删除未压缩目录 | Removed uncompressed directory"
    else
        error "备份压缩失败 | Backup compression failed"
    fi
}

# 执行完整备份
full_backup() {
    log "执行完整备份... | Performing full backup..."

    backup_database
    backup_config
    backup_logs
    backup_volumes
    create_manifest

    log "完整备份完成 | Full backup completed"
}

# 清理旧备份
cleanup_old_backups() {
    if [[ "$AUTO_CLEANUP" != true ]]; then
        log "跳过自动清理 | Skipping auto cleanup"
        return
    fi

    log "清理 $RETENTION_DAYS 天前的备份... | Cleaning up backups older than $RETENTION_DAYS days..."

    local deleted_count=0

    # 清理压缩备份
    while IFS= read -r -d '' file; do
        rm "$file"
        deleted_count=$((deleted_count + 1))
        log "已删除旧备份: $(basename "$file") | Deleted old backup: $(basename "$file")"
    done < <(find "$BACKUP_BASE_DIR" -name "backup_*.tar.gz" -mtime +$RETENTION_DAYS -print0 2>/dev/null)

    # 清理未压缩备份目录
    while IFS= read -r -d '' dir; do
        rm -rf "$dir"
        deleted_count=$((deleted_count + 1))
        log "已删除旧备份目录: $(basename "$dir") | Deleted old backup directory: $(basename "$dir")"
    done < <(find "$BACKUP_BASE_DIR" -type d -name "backup_*" -mtime +$RETENTION_DAYS -print0 2>/dev/null)

    if [[ $deleted_count -eq 0 ]]; then
        log "没有需要清理的旧备份 | No old backups to clean up"
    else
        log "清理完成，删除了 $deleted_count 个旧备份 | Cleanup completed, deleted $deleted_count old backups"
    fi
}

# 列出现有备份
list_backups() {
    log "列出现有备份... | Listing existing backups..."

    echo
    echo "=== 现有备份 | Existing Backups ==="
    echo

    if [[ ! -d "$BACKUP_BASE_DIR" ]]; then
        warn "备份目录不存在 | Backup directory does not exist"
        return
    fi

    # 列出压缩备份
    local compressed_backups=$(find "$BACKUP_BASE_DIR" -name "backup_*.tar.gz" 2>/dev/null | sort -r)
    if [[ -n "$compressed_backups" ]]; then
        echo "压缩备份 | Compressed Backups:"
        echo "================================"
        while IFS= read -r backup; do
            local name=$(basename "$backup" .tar.gz)
            local size=$(du -h "$backup" | cut -f1)
            local date=$(stat -c %y "$backup" | cut -d' ' -f1)
            printf "%-25s %8s %12s\n" "$name" "$size" "$date"
        done <<< "$compressed_backups"
        echo
    fi

    # 列出未压缩备份
    local uncompressed_backups=$(find "$BACKUP_BASE_DIR" -type d -name "backup_*" 2>/dev/null | sort -r)
    if [[ -n "$uncompressed_backups" ]]; then
        echo "未压缩备份 | Uncompressed Backups:"
        echo "===================================="
        while IFS= read -r backup; do
            local name=$(basename "$backup")
            local size=$(du -sh "$backup" | cut -f1)
            local date=$(stat -c %y "$backup" | cut -d' ' -f1)
            printf "%-25s %8s %12s\n" "$name" "$size" "$date"
        done <<< "$uncompressed_backups"
    fi

    if [[ -z "$compressed_backups" && -z "$uncompressed_backups" ]]; then
        warn "未找到任何备份 | No backups found"
    fi
}

# 恢复备份
restore_backup() {
    local backup_name="$1"

    log "恢复备份: $backup_name | Restoring backup: $backup_name"

    # 查找备份文件
    local backup_file="${BACKUP_BASE_DIR}/${backup_name}.tar.gz"
    local backup_dir="${BACKUP_BASE_DIR}/${backup_name}"

    if [[ -f "$backup_file" ]]; then
        log "找到压缩备份，解压中... | Found compressed backup, extracting..."
        cd "$BACKUP_BASE_DIR"
        tar -xzf "$backup_file"
        backup_dir="${BACKUP_BASE_DIR}/${backup_name}"
    elif [[ -d "$backup_dir" ]]; then
        log "找到未压缩备份 | Found uncompressed backup"
    else
        error "备份不存在: $backup_name | Backup does not exist: $backup_name"
    fi

    # 确认恢复操作
    warn "警告: 此操作将覆盖现有数据! | WARNING: This operation will overwrite existing data!"
    read -p "确认继续恢复? (y/N) | Confirm to continue restore? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        error "恢复操作已取消 | Restore operation cancelled"
    fi

    # 停止服务
    log "停止服务... | Stopping services..."
    docker-compose down

    # 恢复数据库
    if [[ -f "${backup_dir}/all_databases.sql" ]]; then
        log "恢复数据库... | Restoring database..."

        # 启动数据库服务
        docker-compose up -d database

        # 等待数据库启动
        sleep 30

        # 恢复数据库
        docker-compose exec -T database mysql -u root -p"${DB_ROOT_PASSWORD:-poker_admin_2024}" < "${backup_dir}/all_databases.sql"

        log "数据库恢复完成 | Database restoration completed"
    fi

    # 恢复配置文件
    if [[ -d "${backup_dir}/config" ]]; then
        log "恢复配置文件... | Restoring configuration files..."
        cp -r "${backup_dir}/config/"* "$PROJECT_DIR/"
        log "配置文件恢复完成 | Configuration restoration completed"
    fi

    # 恢复数据卷
    if [[ -d "${backup_dir}/volumes" ]]; then
        log "恢复数据卷... | Restoring volumes..."

        for volume_backup in "${backup_dir}/volumes"/*.tar.gz; do
            if [[ -f "$volume_backup" ]]; then
                local volume_name=$(basename "$volume_backup" .tar.gz)
                log "恢复数据卷: $volume_name | Restoring volume: $volume_name"

                # 创建临时容器恢复数据卷
                docker run --rm \
                    -v "$volume_name":/volume \
                    -v "$volume_backup":/backup.tar.gz \
                    alpine sh -c "cd /volume && tar -xzf /backup.tar.gz"
            fi
        done

        log "数据卷恢复完成 | Volumes restoration completed"
    fi

    # 重新启动服务
    log "重新启动服务... | Restarting services..."
    docker-compose up -d

    log "备份恢复完成! | Backup restoration completed!"
}

# 主备份流程
main_backup() {
    check_dependencies

    # 创建备份目录
    local backup_name=$(create_backup_dir)
    log "开始备份: $backup_name | Starting backup: $backup_name"

    # 根据备份类型执行相应操作
    case "$BACKUP_TYPE" in
        "full")
            full_backup
            ;;
        "db")
            backup_database
            create_manifest
            ;;
        "config")
            backup_config
            create_manifest
            ;;
        "logs")
            backup_logs
            create_manifest
            ;;
        *)
            error "未知备份类型: $BACKUP_TYPE | Unknown backup type: $BACKUP_TYPE"
            ;;
    esac

    # 压缩备份
    compress_backup

    # 清理旧备份
    cleanup_old_backups

    log "备份完成: $backup_name | Backup completed: $backup_name"
}

# 解析命令行参数
parse_arguments() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            -h|--help)
                show_help
                exit 0
                ;;
            -t|--type)
                BACKUP_TYPE="$2"
                shift 2
                ;;
            -n|--name)
                BACKUP_NAME="$2"
                shift 2
                ;;
            -r|--retention)
                RETENTION_DAYS="$2"
                shift 2
                ;;
            -c|--no-compress)
                COMPRESS_BACKUPS=false
                shift
                ;;
            -s|--no-cleanup)
                AUTO_CLEANUP=false
                shift
                ;;
            -l|--list)
                list_backups
                exit 0
                ;;
            -R|--restore)
                restore_backup "$2"
                exit 0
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
    echo "=== 扑克信号显示系统备份日志 | Poker Signal Display System Backup Log ===" > "$LOG_FILE"
    echo "备份时间 | Backup Time: $(date)" >> "$LOG_FILE"

    # 解析参数
    parse_arguments "$@"

    # 验证备份类型
    local valid_types=("full" "db" "config" "logs")
    if [[ ! " ${valid_types[@]} " =~ " $BACKUP_TYPE " ]]; then
        error "无效备份类型: $BACKUP_TYPE。支持的类型: ${valid_types[*]} | Invalid backup type: $BACKUP_TYPE. Supported types: ${valid_types[*]}"
    fi

    # 切换到项目目录
    cd "$PROJECT_DIR"

    # 创建备份基础目录
    mkdir -p "$BACKUP_BASE_DIR"

    # 执行主备份流程
    main_backup

    log "备份脚本执行完成 | Backup script execution completed"
}

# 捕获错误和退出信号
trap 'error "备份脚本被中断 | Backup script interrupted"' INT TERM

# 执行主函数
main "$@"