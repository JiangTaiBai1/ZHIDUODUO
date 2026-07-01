# 部署检查清单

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

## 部署前准备
- [ ] 购买腾讯云轻量服务器（推荐2核4GB内存，Ubuntu 22.04）
- [ ] 配置安全组：开放80、443、22端口
- [ ] 准备域名（可选）
- [ ] 获取第三方API密钥（DeepSeek、百度识别等）

## 服务器环境
- [ ] 安装Node.js 20 LTS
- [ ] 安装MySQL 8.0
- [ ] 安装Nginx
- [ ] 安装PM2

## 项目部署
- [ ] 上传项目到 `/var/www/zhi-duo-duo`
- [ ] 运行 `npm install` 安装依赖
- [ ] 创建数据库 `gms`
- [ ] 创建数据库用户 `plant_user`
- [ ] 导入数据库表结构（`database-init.sql`）
- [ ] 创建环境变量文件 `plant-exspress/.env`
- [ ] 修改数据库密码
- [ ] 配置第三方API密钥

## 前端构建
- [ ] 运行 `npm run build` 构建前端
- [ ] 检查 `plant-vue/dist` 目录生成

## 后端配置
- [ ] 配置PM2（`ecosystem.config.js`）
- [ ] 启动后端服务 `pm2 start ecosystem.config.js`
- [ ] 保存PM2配置 `pm2 save`
- [ ] 设置PM2开机自启 `pm2 startup`

## Nginx配置
- [ ] 创建Nginx配置文件 `/etc/nginx/sites-available/zhi-duo-duo`
- [ ] 启用配置 `ln -s /etc/nginx/sites-available/zhi-duo-duo /etc/nginx/sites-enabled/`
- [ ] 测试Nginx配置 `nginx -t`
- [ ] 重载Nginx `systemctl reload nginx`

## 防火墙配置
- [ ] 配置UFW防火墙
- [ ] 开放22端口（SSH）
- [ ] 开放80端口（HTTP）
- [ ] 开放443端口（HTTPS）
- [ ] 开放3001端口（可选，用于直接访问API）

## 部署后验证
- [ ] 检查PM2状态 `pm2 status`
- [ ] 检查Nginx状态 `systemctl status nginx`
- [ ] 检查MySQL状态 `systemctl status mysql`
- [ ] 测试前端访问 `curl http://服务器IP`
- [ ] 测试API访问 `curl http://服务器IP/api/categories/main`
- [ ] 测试后端直接访问 `curl http://localhost:3001/api/categories/main`

## 域名和SSL（可选）
- [ ] 配置域名解析（A记录指向服务器IP）
- [ ] 修改Nginx配置中的`server_name`
- [ ] 安装Certbot
- [ ] 获取SSL证书 `certbot --nginx -d 你的域名`
- [ ] 测试SSL证书续期 `certbot renew --dry-run`

## 监控和维护
- [ ] 设置日志轮转
- [ ] 创建数据库备份脚本
- [ ] 配置定时备份任务
- [ ] 监控服务器资源使用情况

## 安全加固
- [ ] 修改SSH默认端口（可选）
- [ ] 禁用root登录
- [ ] 配置SSH密钥登录
- [ ] 定期更新系统和软件包
- [ ] 定期检查安全日志

## 性能优化
- [ ] 启用Nginx Gzip压缩
- [ ] 配置静态资源缓存
- [ ] 优化MySQL配置
- [ ] 配置PM2集群模式（可选）

## 文档和备份
- [ ] 记录服务器配置信息
- [ ] 备份配置文件
- [ ] 创建部署文档
- [ ] 创建故障排除指南

---

## 快速部署命令

### 使用部署脚本（推荐）
```bash
cd /var/www/zhi-duo-duo
chmod +x deploy.sh
sudo ./deploy.sh
```

### 手动部署步骤
```bash
# 1. 安装依赖
npm install

# 2. 构建前端
npm run build

# 3. 配置环境变量
cp plant-exspress/.env.example plant-exspress/.env
# 编辑.env文件

# 4. 配置数据库
mysql -u root -p
CREATE DATABASE gms;
CREATE USER 'plant_user'@'localhost' IDENTIFIED BY '密码';
GRANT ALL PRIVILEGES ON gms.* TO 'plant_user'@'localhost';
EXIT;

# 5. 导入数据库
mysql -u plant_user -p gms < database-init.sql

# 6. 配置Nginx
sudo nano /etc/nginx/sites-available/zhi-duo-duo
# 复制Nginx配置

# 7. 启用Nginx配置
sudo ln -s /etc/nginx/sites-available/zhi-duo-duo /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# 8. 启动后端
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# 9. 配置防火墙
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

## 常用命令

### 服务管理
```bash
# PM2命令
pm2 status                    # 查看状态
pm2 logs                      # 查看日志
pm2 restart all               # 重启所有服务
pm2 stop all                  # 停止所有服务

# Nginx命令
sudo systemctl status nginx   # 查看状态
sudo systemctl reload nginx   # 重载配置
sudo systemctl restart nginx  # 重启服务
sudo nginx -t                 # 测试配置

# MySQL命令
sudo systemctl status mysql   # 查看状态
sudo systemctl restart mysql  # 重启服务
mysql -u plant_user -p gms    # 连接数据库
```

### 日志查看
```bash
# PM2日志
pm2 logs plant-express
pm2 logs news-mock

# Nginx日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# 系统日志
sudo journalctl -f
sudo tail -f /var/log/syslog
```

### 数据库操作
```bash
# 备份数据库
mysqldump -u plant_user -p gms > backup_$(date +%Y%m%d).sql

# 恢复数据库
mysql -u plant_user -p gms < backup.sql

# 优化数据库
mysql -u plant_user -p -e "OPTIMIZE TABLE plant, notice, main_category, sub_category, third_category;"
```

### 更新部署
```bash
cd /var/www/zhi-duo-duo
git pull origin main
npm install
npm run build
pm2 restart all
sudo systemctl reload nginx
```

## 故障排除

### 常见问题
1. **数据库连接失败**：检查MySQL服务状态、用户权限、防火墙设置
2. **Nginx配置错误**：使用`nginx -t`测试配置，查看错误日志
3. **Node.js应用崩溃**：查看PM2日志，检查内存使用情况
4. **端口冲突**：使用`netstat -tlnp`检查端口占用
5. **权限问题**：检查文件权限和目录所有权

### 检查服务状态
```bash
# 检查所有服务
sudo systemctl status mysql nginx
pm2 status

# 检查端口监听
sudo netstat -tlnp | grep -E ':(80|3001|3306)'

# 检查进程
ps aux | grep -E 'node|nginx|mysql'
```

### 性能监控
```bash
# 查看系统资源
htop
top
df -h
free -h

# 查看网络连接
netstat -an
ss -tuln

# 查看磁盘IO
iostat
```

---

**部署完成后，请访问 http://你的服务器IP 查看项目**