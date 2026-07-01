# 植多多项目部署指南

## 环境说明

**本地开发环境（你的电脑）：**
- 代码编写和测试
- 使用 `npm run dev` 启动开发服务器
- 前端：`http://localhost:5173`
- 后端：`http://localhost:3001`

**服务器生产环境（腾讯云轻量服务器）：**
- 安装所有运行环境：Node.js、MySQL、Nginx、PM2
- 部署项目代码
- 运行生产版本
- 通过公网IP或域名访问

**部署流程：**
1. 在服务器上安装环境（Node.js、MySQL、Nginx、PM2）
2. 将本地项目代码上传到服务器
3. 在服务器上安装项目依赖、构建前端、配置数据库
4. 在服务器上启动服务

## 快速部署（推荐）

### 1. 服务器准备
- 购买腾讯云轻量服务器（推荐2核4GB内存）
- 选择Ubuntu 22.04 LTS系统
- 配置安全组：开放80、443、22端口

### 2. 上传项目
```bash
# 方法1：使用Git克隆
cd /var/www
sudo git clone https://你的仓库地址.git zhi-duo-duo
sudo chown -R $USER:$USER /var/www/zhi-duo-duo

# 方法2：使用SCP上传
scp -r d:\CompetitionCode\ZhiDuoDuo root@你的服务器IP:/var/www/zhi-duo-duo
```

### 3. 运行部署脚本
```bash
cd /var/www/zhi-duo-duo
chmod +x deploy.sh
sudo ./deploy.sh
```

### 4. 修改配置
部署脚本会自动创建配置文件，但需要手动修改以下内容：

**修改数据库密码：**
```bash
sudo mysql -u root -p
ALTER USER 'plant_user'@'localhost' IDENTIFIED BY '新密码';
FLUSH PRIVILEGES;
EXIT;
```

**修改环境变量：**
```bash
nano /var/www/zhi-duo-duo/plant-exspress/.env
```

修改以下配置：
```env
# 数据库密码
DB_PASSWORD=新密码

# 第三方API密钥
DEEPSEEK_API_KEY=你的DeepSeek API密钥
BAIDU_API_KEY=你的百度API密钥
BAIDU_SECRET_KEY=你的百度Secret密钥
```

### 5. 重启服务
```bash
pm2 restart all
sudo systemctl reload nginx
```

## 手动部署

如果自动部署脚本不适合你的环境，可以按照以下步骤手动部署：

### 1. 安装依赖
```bash
# 安装Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# 安装MySQL
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql
sudo systemctl enable mysql

# 安装Nginx
sudo apt install nginx
sudo systemctl start nginx
sudo systemctl enable nginx

# 安装PM2
npm install -g pm2
```

### 2. 配置数据库
```bash
sudo mysql -u root -p
```

在MySQL命令行中执行：
```sql
CREATE DATABASE gms CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'plant_user'@'localhost' IDENTIFIED BY '你的密码';
GRANT ALL PRIVILEGES ON gms.* TO 'plant_user'@'localhost';
FLUSH PRIVILEGES;
EXIT;
```

导入数据库表结构：
```bash
mysql -u plant_user -p gms < /var/www/zhi-duo-duo/database-init.sql
```

### 3. 配置项目
```bash
cd /var/www/zhi-duo-duo

# 安装依赖
npm install

# 构建前端
npm run build

# 创建环境变量文件
cp plant-exspress/.env.example plant-exspress/.env
# 编辑.env文件，配置数据库和API密钥
```

### 4. 配置Nginx
创建Nginx配置文件：
```bash
sudo nano /etc/nginx/sites-available/zhi-duo-duo
```

添加以下内容：
```nginx
server {
    listen 80;
    server_name _;
    
    location / {
        root /var/www/zhi-duo-duo/plant-vue/dist;
        try_files $uri $uri/ /index.html;
        index index.html;
    }
    
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        root /var/www/zhi-duo-duo/plant-vue/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

启用配置：
```bash
sudo ln -s /etc/nginx/sites-available/zhi-duo-duo /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. 启动后端服务
```bash
cd /var/www/zhi-duo-duo

# 使用PM2启动
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 部署后验证

### 检查服务状态
```bash
# 检查PM2状态
pm2 status

# 检查Nginx状态
sudo systemctl status nginx

# 检查MySQL状态
sudo systemctl status mysql

# 检查端口监听
sudo netstat -tlnp | grep -E ':(80|3001|3306)'
```

### 测试访问
```bash
# 测试前端
curl http://你的服务器IP

# 测试API
curl http://你的服务器IP/api/categories/main

# 测试后端直接访问
curl http://localhost:3001/api/categories/main
```

## 常见问题

### 1. 数据库连接失败
```bash
# 检查MySQL状态
sudo systemctl status mysql

# 检查用户权限
mysql -u plant_user -p -e "SHOW DATABASES;"

# 检查防火墙
sudo ufw status
```

### 2. Nginx配置错误
```bash
# 测试Nginx配置
sudo nginx -t

# 查看错误日志
sudo tail -f /var/log/nginx/error.log
```

### 3. Node.js应用崩溃
```bash
# 查看PM2日志
pm2 logs plant-express

# 重启应用
pm2 restart plant-express
```

### 4. 端口冲突
```bash
# 检查端口占用
sudo lsof -i :3001
sudo lsof -i :80

# 杀死占用进程
sudo kill -9 <PID>
```

## 域名和SSL配置

### 配置域名
1. 在域名服务商处添加A记录，指向服务器IP
2. 修改Nginx配置中的`server_name`为你的域名
3. 重载Nginx配置

### 配置SSL证书
```bash
# 安装Certbot
sudo apt install certbot python3-certbot-nginx

# 获取SSL证书
sudo certbot --nginx -d 你的域名

# 测试自动续期
sudo certbot renew --dry-run
```

## 监控和维护

### 查看日志
```bash
# PM2日志
pm2 logs

# Nginx访问日志
sudo tail -f /var/log/nginx/access.log

# Nginx错误日志
sudo tail -f /var/log/nginx/error.log

# 系统日志
sudo journalctl -f
```

### 备份数据库
```bash
# 创建备份脚本
cat > /var/www/zhi-duo-duo/backup.sh <<EOF
#!/bin/bash
DATE=\$(date +%Y%m%d_%H%M%S)
mysqldump -u plant_user -p gms > /var/www/zhi-duo-duo/backups/gms_\$DATE.sql
EOF

chmod +x /var/www/zhi-duo-duo/backup.sh

# 添加定时任务
crontab -e
# 添加：0 2 * * * /var/www/zhi-duo-duo/backup.sh
```

### 更新项目
```bash
cd /var/www/zhi-duo-duo

# 拉取最新代码
git pull origin main

# 安装依赖
npm install

# 构建前端
npm run build

# 重启服务
pm2 restart all
sudo systemctl reload nginx
```

## 性能优化

### 1. 启用Gzip压缩
在Nginx配置中添加：
```gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
```

### 2. 配置缓存
```bash
# 清除Nginx缓存
sudo systemctl reload nginx

# 清除浏览器缓存
# 在浏览器中按Ctrl+F5强制刷新
```

### 3. 数据库优化
```sql
-- 优化表
OPTIMIZE TABLE plant, notice, main_category, sub_category, third_category;

-- 分析表
ANALYZE TABLE plant, notice, main_category, sub_category, third_category;
```

## 安全建议

1. **定期更新系统**
   ```bash
   sudo apt update && sudo apt upgrade -y
   ```

2. **配置防火墙**
   ```bash
   sudo ufw enable
   sudo ufw default deny incoming
   sudo ufw default allow outgoing
   sudo ufw allow ssh
   sudo ufw allow http
   sudo ufw allow https
   ```

3. **使用强密码**
   - 数据库密码
   - API密钥
   - SSH密钥

4. **定期备份**
   - 数据库备份
   - 项目文件备份
   - 配置文件备份

5. **监控日志**
   - 定期检查访问日志
   - 监控错误日志
   - 设置日志轮转

## 联系支持

如果遇到问题，请提供以下信息：
1. 错误日志
2. 服务器配置
3. 操作步骤
4. 预期结果

---

**最后更新：2024年1月**
**版本：1.0.0**