# 密钥目录
# Secrets Directory

此目录用于存放生产环境的敏感信息和密钥文件。
This directory is for storing sensitive information and secret files for production environment.

## 安全注意事项 | Security Notes

⚠️ **重要安全提醒 | Important Security Reminder**

- 此目录中的文件包含敏感信息，不应包含在版本控制中
- Files in this directory contain sensitive information and should NOT be included in version control
- 请确保适当的文件权限设置 (600 或 644)
- Ensure proper file permissions are set (600 or 644)
- 定期轮换密钥和密码
- Regularly rotate keys and passwords

## 文件说明 | File Description

### 数据库密钥 | Database Secrets

- `db_root_password.txt` - 数据库根用户密码 | Database root password
- `db_password.txt` - 应用数据库用户密码 | Application database user password

### SSL 证书 | SSL Certificates

- SSL 证书文件应放在 `nginx/ssl/` 目录中
- SSL certificate files should be placed in `nginx/ssl/` directory

### API 密钥 | API Keys

- `jwt_secret.txt` - JWT 签名密钥 | JWT signing secret
- `session_secret.txt` - 会话密钥 | Session secret

### 第三方服务密钥 | Third-party Service Keys

- `webhook_url.txt` - Webhook 通知地址 | Webhook notification URL
- `email_password.txt` - 邮件服务密码 | Email service password

## 创建密钥文件 | Creating Secret Files

### 数据库密钥 | Database Secrets

```bash
# 生成随机密码
echo "$(openssl rand -base64 32)" > db_root_password.txt
echo "$(openssl rand -base64 32)" > db_password.txt
```

### JWT 密钥 | JWT Secret

```bash
# 生成 JWT 密钥
echo "$(openssl rand -base64 64)" > jwt_secret.txt
```

### 会话密钥 | Session Secret

```bash
# 生成会话密钥
echo "$(openssl rand -base64 32)" > session_secret.txt
```

## 权限设置 | Permission Settings

```bash
# 设置适当的文件权限
chmod 600 *.txt
chown root:docker *.txt  # 根据实际用户调整
```

## Docker Secrets 使用 | Docker Secrets Usage

这些文件将被 Docker Compose 作为 secrets 挂载到容器中：
These files will be mounted as secrets into containers by Docker Compose:

```yaml
secrets:
  db_root_password:
    file: ./secrets/db_root_password.txt
  db_password:
    file: ./secrets/db_password.txt
```

## 备份和恢复 | Backup and Recovery

- 确保在备份中包含密钥文件
- Ensure secret files are included in backups
- 使用加密存储备份密钥
- Use encrypted storage for backup secrets
- 建立密钥恢复程序
- Establish key recovery procedures

## 监控和审计 | Monitoring and Auditing

- 监控密钥文件的访问
- Monitor access to secret files
- 记录密钥使用情况
- Log secret usage
- 定期审计密钥权限
- Regularly audit secret permissions

## 示例密钥文件 | Example Secret Files

创建示例密钥文件 (仅用于开发) | Create example secret files (for development only):

```bash
#!/bin/bash
# 仅用于开发环境 | For development only

echo "dev_root_password_123" > db_root_password.txt
echo "dev_user_password_456" > db_password.txt
echo "dev_jwt_secret_$(openssl rand -base64 32)" > jwt_secret.txt
echo "dev_session_secret_$(openssl rand -base64 16)" > session_secret.txt

chmod 600 *.txt
```

## 生产环境部署 | Production Deployment

生产环境部署前必须：
Before production deployment, you must:

1. 生成强密码和密钥 | Generate strong passwords and keys
2. 设置适当的文件权限 | Set appropriate file permissions
3. 配置密钥轮换策略 | Configure key rotation strategy
4. 建立密钥备份程序 | Establish key backup procedures
5. 实施访问控制和审计 | Implement access control and auditing