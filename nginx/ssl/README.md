# SSL 证书目录
# SSL Certificates Directory

此目录用于存放 SSL/TLS 证书文件。
This directory is for SSL/TLS certificate files.

## 文件说明 | File Description

- `server.crt` - SSL 证书文件 | SSL certificate file
- `server.key` - 私钥文件 | Private key file
- `ca.crt` - CA 证书文件 (可选) | CA certificate file (optional)

## 生成自签名证书 | Generate Self-Signed Certificate

```bash
# 生成私钥
openssl genrsa -out server.key 2048

# 生成证书签名请求
openssl req -new -key server.key -out server.csr

# 生成自签名证书
openssl x509 -req -days 365 -in server.csr -signkey server.key -out server.crt
```

## 生产环境证书 | Production Certificate

生产环境建议使用 Let's Encrypt 或其他受信任的 CA 颁发的证书。
For production, use certificates from Let's Encrypt or other trusted CAs.

## 权限设置 | Permissions

```bash
chmod 600 server.key
chmod 644 server.crt
```

## 安全注意事项 | Security Notes

- 私钥文件 (server.key) 不应包含在版本控制中
- Private key files (server.key) should not be included in version control
- 定期更新证书以确保安全性
- Regularly update certificates to ensure security