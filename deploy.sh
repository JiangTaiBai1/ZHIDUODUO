#!/bin/bash

# 植多多项目部署脚本
# 使用方法：chmod +x deploy.sh && ./deploy.sh

set -e  # 遇到错误立即退出

echo "=== 植多多项目部署开始 ==="

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 检查是否为root用户
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}请使用sudo或root用户运行此脚本${NC}"
    exit 1
fi

# 配置变量
PROJECT_DIR="/www/wwwroot/zhi-duo-duo"
DB_NAME="gms"
DB_USER="plant_user"
DB_PASSWORD="your_password_here"  # 请修改为实际密码
NODE_VERSION="20"

# 函数：打印步骤
print_step() {
    echo -e "\n${GREEN}[步骤] $1${NC}"
}

# 函数：打印警告
print_warning() {
    echo -e "${YELLOW}[警告] $1${NC}"
}

# 函数：打印错误
print_error() {
    echo -e "${RED}[错误] $1${NC}"
}

# 检查并安装Node.js
install_node() {
    print_step "检查并安装Node.js"
    
    if command -v node &> /dev/null; then
        NODE_CURRENT=$(node -v)
        echo "Node.js已安装: $NODE_CURRENT"
    else
        echo "安装Node.js $NODE_VERSION..."
        curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
        source ~/.bashrc
        nvm install $NODE_VERSION
        nvm use $NODE_VERSION
        nvm alias default $NODE_VERSION
        echo "Node.js安装完成: $(node -v)"
    fi
}

# 检查并安装MySQL
install_mysql() {
    print_step "检查并安装MySQL"
    
    if command -v mysql &> /dev/null; then
        echo "MySQL已安装"
    else
        echo "安装MySQL..."
        yum install -y mysql-server
        systemctl start mysqld
        systemctl enable mysqld
        
        echo "MySQL安装完成"
    fi
}

# 检查并安装Nginx
install_nginx() {
    print_step "检查并安装Nginx"
    
    if command -v nginx &> /dev/null; then
        echo "Nginx已安装"
    else
        echo "安装Nginx..."
        yum install -y nginx
        systemctl start nginx
        systemctl enable nginx
        echo "Nginx安装完成"
    fi
}

# 检查并安装PM2
install_pm2() {
    print_step "检查并安装PM2"
    
    if command -v pm2 &> /dev/null; then
        echo "PM2已安装"
    else
        echo "安装PM2..."
        npm install -g pm2
        echo "PM2安装完成"
    fi
}

# 创建数据库和用户
setup_database() {
    print_step "设置数据库"
    
    echo "创建数据库和用户..."
    mysql -u root -p <<EOF
CREATE DATABASE IF NOT EXISTS $DB_NAME CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASSWORD';
GRANT ALL PRIVILEGES ON $DB_NAME.* TO '$DB_USER'@'localhost';
FLUSH PRIVILEGES;
EOF
    
    echo "数据库创建完成"
}

# 导入数据库表结构
import_database() {
    print_step "导入数据库表结构"
    
    if [ -f "$PROJECT_DIR/database-init.sql" ]; then
        echo "导入数据库表结构..."
        mysql -u $DB_USER -p$DB_PASSWORD $DB_NAME < $PROJECT_DIR/database-init.sql
        echo "数据库表结构导入完成"
    else
        print_warning "未找到database-init.sql文件，请手动创建数据库表"
    fi
}

# 部署项目
deploy_project() {
    print_step "部署项目"
    
    # 创建项目目录
    mkdir -p $PROJECT_DIR
    
    # 如果项目目录为空，则克隆项目
    if [ -z "$(ls -A $PROJECT_DIR)" ]; then
        echo "请将项目文件上传到 $PROJECT_DIR 目录"
        echo "然后重新运行此脚本"
        exit 1
    fi
    
    # 进入项目目录
    cd $PROJECT_DIR
    
    # 安装依赖
    echo "安装项目依赖..."
    npm install
    
    # 构建前端
    echo "构建前端..."
    npm run build
    
    # 创建环境变量文件
    if [ ! -f "plant-exspress/.env" ]; then
        echo "创建环境变量文件..."
        cp plant-exspress/.env.example plant-exspress/.env

        # 替换数据库配置为实际值
        sed -i "s|^DB_USER=.*|DB_USER=$DB_USER|" plant-exspress/.env
        sed -i "s|^DB_PASSWORD=.*|DB_PASSWORD=$DB_PASSWORD|" plant-exspress/.env
        sed -i "s|^DB_NAME=.*|DB_NAME=$DB_NAME|" plant-exspress/.env
        sed -i "s|^DB_PORT=.*|DB_PORT=3306|" plant-exspress/.env

        print_warning "请修改 plant-exspress/.env 文件中的API密钥（DeepSeek、百度、新闻采集等）"
    fi
    
    echo "项目部署完成"
}

# 配置Nginx
configure_nginx() {
    print_step "配置Nginx"
    
    # 创建Nginx配置文件
    cat > /etc/nginx/conf.d/zhi-duo-duo.conf <<EOF
server {
    listen 80;
    server_name _;
    
    # 前端静态文件
    location / {
        root $PROJECT_DIR/plant-vue/dist;
        try_files \$uri \$uri/ /index.html;
        index index.html;
    }
    
    # API代理到后端
    location /api/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
    
    # 静态资源缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        root $PROJECT_DIR/plant-vue/dist;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF
    
    # 启用配置
    # 宝塔面板使用 conf.d 目录，无需手动链接
    
    # 测试Nginx配置
    nginx -t
    
    # 重载Nginx
    systemctl reload nginx
    
    echo "Nginx配置完成"
}

# 配置PM2
configure_pm2() {
    print_step "配置PM2"

    # 确保日志目录存在
    mkdir -p $PROJECT_DIR/plant-exspress/logs

    # 使用项目已有的 ecosystem.config.cjs，以生产环境配置启动
    cd $PROJECT_DIR
    pm2 start plant-exspress/ecosystem.config.cjs --env production
    pm2 save
    pm2 startup

    echo "PM2配置完成"
}

# 配置防火墙
configure_firewall() {
    print_step "配置防火墙"
    
    if command -v firewall-cmd &> /dev/null; then
        echo "配置firewalld防火墙..."
        firewall-cmd --permanent --add-service=http
        firewall-cmd --permanent --add-service=https
        firewall-cmd --permanent --add-port=3001/tcp
        firewall-cmd --reload
        echo "防火墙配置完成"
    elif command -v ufw &> /dev/null; then
        echo "配置UFW防火墙..."
        ufw allow 22/tcp
        ufw allow 80/tcp
        ufw allow 443/tcp
        ufw allow 3001/tcp
        ufw --force enable
        echo "防火墙配置完成"
    else
        print_warning "未找到防火墙工具，请手动配置安全组"
    fi
}

# 主函数
main() {
    echo "开始部署植多多项目..."
    
    # 检测操作系统
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        echo "检测到系统: $PRETTY_NAME"
    else
        print_warning "未检测到系统信息，某些步骤可能需要手动调整"
    fi
    
    # 执行部署步骤
    install_node
    install_mysql
    install_nginx
    install_pm2
    setup_database
    import_database
    deploy_project
    configure_nginx
    configure_pm2
    configure_firewall
    
    echo -e "\n${GREEN}=== 部署完成 ===${NC}"
    echo "项目已部署到: $PROJECT_DIR"
    echo "前端访问地址: http://$(hostname -I | awk '{print $1}')"
    echo "后端API地址: http://$(hostname -I | awk '{print $1}'):3001"
    echo ""
    echo "常用命令:"
    echo "  查看PM2状态: pm2 status"
    echo "  查看PM2日志: pm2 logs"
    echo "  重启服务: pm2 restart all"
    echo "  查看Nginx状态: systemctl status nginx"
  echo "  查看Nginx配置: nginx -t"
    echo "  查看Nginx日志: tail -f /var/log/nginx/access.log"
    echo ""
    echo "注意事项:"
    echo "1. 请修改 plant-exspress/.env 文件中的API密钥"
    echo "2. 请修改数据库密码（当前密码: $DB_PASSWORD）"
    echo "3. 请配置域名和SSL证书（可选）"
    echo "4. 请定期备份数据库"
}

# 执行主函数
main