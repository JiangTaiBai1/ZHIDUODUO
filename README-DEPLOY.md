# 植多多项目部署说明

## 本地开发 vs 服务器部署

### 本地开发环境（你的电脑）
**用途：** 代码编写、调试、测试
**启动命令：** `npm run dev`
**访问地址：**
- 前端：`http://localhost:5173`
- 后端：`http://localhost:3001`

**特点：**
- 热重载：修改代码自动刷新
- 调试方便：可以直接查看控制台输出
- 仅限本地访问：其他人无法通过网络访问

### 服务器生产环境（腾讯云轻量服务器）
**用途：** 正式运行，对外提供服务
**启动命令：** `npm run start`（通过PM2管理）
**访问地址：**
- 前端：`http://你的服务器IP` 或 `https://你的域名`
- 后端API：`http://你的服务器IP/api/...`

**特点：**
- 稳定运行：使用PM2进程管理，自动重启
- 公网访问：任何人都可以通过IP或域名访问
- 性能优化：Nginx反向代理、静态资源缓存

## 部署流程总结

### 第一步：服务器环境安装（在服务器上执行）
```bash
# 连接服务器
ssh root@你的服务器IP

# 安装Node.js
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc
nvm install 20

# 安装MySQL
sudo apt update
sudo apt install mysql-server
sudo systemctl start mysql

# 安装Nginx
sudo apt install nginx
sudo systemctl start nginx

# 安装PM2
npm install -g pm2
```

### 第二步：上传项目（从本地到服务器）
```bash
# 方法1：使用SCP（在本地电脑执行）
scp -r d:\CompetitionCode\ZhiDuoDuo root@你的服务器IP:/var/www/zhi-duo-duo

# 方法2：使用Git（在服务器执行）
cd /var/www
git clone https://你的仓库地址.git zhi-duo-duo
```

### 第三步：项目配置（在服务器上执行）
```bash
# 进入项目目录
cd /var/www/zhi-duo-duo

# 安装依赖
npm install

# 配置数据库
mysql -u root -p
CREATE DATABASE gms;
CREATE USER 'plant_user'@'localhost' IDENTIFIED BY '密码';
GRANT ALL PRIVILEGES ON gms.* TO 'plant_user'@'localhost';
EXIT;

# 导入数据库表
mysql -u plant_user -p gms < database-init.sql

# 创建环境变量文件
cp plant-exspress/.env.example plant-exspress/.env
# 编辑.env文件，配置数据库密码和API密钥
```

### 第四步：构建和启动（在服务器上执行）
```bash
# 构建前端
npm run build

# 启动后端服务
pm2 start ecosystem.config.js
pm2 save
pm2 startup

# 配置Nginx
sudo nano /etc/nginx/sites-available/zhi-duo-duo
# 复制Nginx配置内容

# 启用Nginx配置
sudo ln -s /etc/nginx/sites-available/zhi-duo-duo /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 关键区别对比

| 项目 | 本地开发 | 服务器部署 |
|------|----------|------------|
| **安装位置** | 你的电脑 | 腾讯云服务器 |
| **启动命令** | `npm run dev` | `npm run start` + PM2 |
| **访问地址** | localhost:5173 | 公网IP或域名 |
| **数据库** | 本地MySQL | 服务器MySQL |
| **进程管理** | 直接运行 | PM2管理 |
| **Web服务器** | Vite开发服务器 | Nginx |
| **SSL证书** | 无 | 可配置 |
| **访问权限** | 仅本地 | 公网可访问 |

## 常见问题

### Q1: 需要在本地安装MySQL吗？
**A:** 本地开发时，如果后端需要连接数据库，则需要在本地安装MySQL。服务器部署时，需要在服务器上安装MySQL。

### Q2: 前端构建在哪里执行？
**A:** 前端构建（`npm run build`）需要在服务器上执行，生成静态文件供Nginx服务。

### Q3: 环境变量文件在哪里配置？
**A:** 环境变量文件（`.env`）需要在服务器上创建和配置，包含数据库连接信息和第三方API密钥。

### Q4: 如何更新部署？
**A:** 更新部署时，需要：
1. 在本地修改代码并测试
2. 将代码上传到服务器
3. 在服务器上重新构建前端
4. 重启后端服务

## 部署检查清单

### 服务器环境检查
- [ ] Node.js 20 已安装
- [ ] MySQL 8.0 已安装并运行
- [ ] Nginx 已安装并运行
- [ ] PM2 已安装

### 项目配置检查
- [ ] 项目代码已上传到 `/var/www/zhi-duo-duo`
- [ ] 项目依赖已安装 (`npm install`)
- [ ] 数据库 `gms` 已创建
- [ ] 数据库用户 `plant_user` 已创建
- [ ] 数据库表已导入 (`database-init.sql`)
- [ ] 环境变量文件已配置 (`.env`)

### 服务启动检查
- [ ] 前端已构建 (`npm run build`)
- [ ] 后端服务已启动 (`pm2 start`)
- [ ] PM2已配置开机自启 (`pm2 startup`)
- [ ] Nginx配置已启用
- [ ] 防火墙已配置（开放80、443端口）

### 访问测试检查
- [ ] 前端页面可访问 (`http://服务器IP`)
- [ ] 后端API可访问 (`http://服务器IP/api/categories/main`)
- [ ] 数据库连接正常
- [ ] 第三方API配置正确

## 故障排除

### 数据库连接失败
```bash
# 检查MySQL状态
sudo systemctl status mysql

# 检查用户权限
mysql -u plant_user -p -e "SHOW DATABASES;"

# 检查防火墙
sudo ufw status
```

### Nginx配置错误
```bash
# 测试配置
sudo nginx -t

# 查看错误日志
sudo tail -f /var/log/nginx/error.log
```

### Node.js应用崩溃
```bash
# 查看PM2日志
pm2 logs plant-express

# 重启应用
pm2 restart plant-express
```

### 端口冲突
```bash
# 检查端口占用
sudo lsof -i :3001
sudo lsof -i :80

# 杀死占用进程
sudo kill -9 <PID>
```

## 联系支持

如果遇到问题，请提供：
1. 错误日志
2. 服务器配置信息
3. 操作步骤
4. 预期结果

---

**最后更新：2024年1月**