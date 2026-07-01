module.exports = {
  apps: [
    {
      // ===================== 基础标识配置 =====================

      /**
       * 进程名称：自定义名称，用于 PM2 命令管理（如 pm2 start/stop/restart zhi-duo-duo）
       * 建议与项目名称一致，便于多应用区分
       */
      name: "zhi-duo-duo",

      /**
       * 应用入口文件：项目根目录的启动文件
       * 路径说明：相对路径基于 cwd（项目根目录）
       */
      script: "./app.js",

      /**
       * 运行目录（cwd）：指定 PM2 启动应用时的工作目录
       * 作用：确保所有相对路径（如 .env、./config）都基于项目根目录解析
       * 配置说明：替换为你的项目实际部署路径（必须是绝对路径）
       */
      cwd: "/var/www/zhi-duo-duo/plant-exspress",

      // ===================== 性能优化配置 =====================

      /**
       * 执行模式：fork 模式（Express 应用推荐）
       * 说明：Express 单进程即可处理并发，Cluster 模式在本项目中收益不大
       * 如需多实例可改为 "cluster"
       */
      exec_mode: "fork",

      /**
       * 实例数：单实例运行
       * 说明：Express 应用单进程已足够；如需 Cluster 模式改为 "max" 自动适配 CPU 核心数
       */
      instances: 1,

      // ===================== 环境变量配置 =====================

      /**
       * 基础环境变量：默认启动时加载（开发环境）
       */
      env: {
        NODE_ENV: "development",
        PLANT_PORT: 3001,           // 后端 API 端口
        DB_HOST: "localhost",       // 数据库地址
        DB_PORT: 3308,              // 数据库端口（开发环境）
        DB_USER: "root",            // 数据库用户名
        DB_PASSWORD: "123456",      // 数据库密码（开发环境默认值）
        DB_NAME: "gms",             // 数据库名称
      },

      /**
       * 生产环境变量：使用 pm2 start ecosystem.config.cjs --env production 启动时加载
       * 会覆盖基础 env 中的同名变量
       */
      env_production: {
        NODE_ENV: "production",
        PLANT_PORT: 3001,                    // 后端 API 端口
        DB_HOST: "localhost",                // 数据库地址（服务器本地）
        DB_PORT: 3306,                       // 数据库端口（生产环境 MySQL 默认 3306）
        DB_USER: "plant_user",               // 数据库用户名（生产环境专用用户）
        DB_PASSWORD: "YOUR_DB_PASSWORD",     // 数据库密码（⚠️ 请替换为实际密码）
        DB_NAME: "gms",                      // 数据库名称

        // 第三方 API 密钥（⚠️ 请替换为实际密钥）
        DEEPSEEK_API_KEY: "YOUR_DEEPSEEK_API_KEY",
        BAIDU_API_KEY: "YOUR_BAIDU_API_KEY",
        BAIDU_SECRET_KEY: "YOUR_BAIDU_SECRET_KEY",
        PLANT_ID_API_KEY: "YOUR_PLANT_ID_API_KEY",
      },

      // ===================== 日志配置 =====================

      /**
       * 错误日志路径：记录应用崩溃、异常等错误信息
       * 路径说明：项目根目录下的 logs 文件夹，PM2 会自动创建
       */
      error_file: "./logs/zhi-duo-duo-error.log",

      /**
       * 输出日志路径：记录应用正常运行日志（如接口请求、业务日志）
       */
      out_file: "./logs/zhi-duo-duo-out.log",

      /**
       * 日志合并：多实例日志合并到同一个文件（Cluster 模式下有用）
       */
      merge_logs: true,

      /**
       * 日志时间格式：统一日志时间戳格式
       */
      log_date_format: "YYYY-MM-DD HH:mm:ss",

      /**
       * 日志轮转配置：避免单个日志文件过大（需要 pm2-logrotate 模块支持）
       * 安装：pm2 install pm2-logrotate
       */
      // log_rotate: {
      //   size: "10M",
      //   max: 30,
      //   compress: true,
      //   interval: "1d",
      // },

      // ===================== 稳定性配置 =====================

      /**
       * 自动重启：进程异常退出时自动重启（生产环境必需）
       */
      autorestart: true,

      /**
       * 重启延迟：异常退出后，延迟 5 秒重启（避免频繁重启）
       */
      restart_delay: 5000,

      /**
       * 监听文件变化：生产环境禁用（避免代码更新误触发重启）
       */
      watch: false,

      /**
       * 内存限制：进程占用内存超过阈值时自动重启（防止 OOM 崩溃）
       * 说明：本项目较轻量，512MB 足够；可根据实际情况调整
       */
      max_memory_restart: "512M",

      // ===================== 高级配置 =====================

      /**
       * 启动超时时间：超过 15 秒未启动成功则视为启动失败
       */
      timeout: 15000,

      /**
       * 最小运行时间：进程存活超过此时间才被认为是正常启动（防止反复重启）
       */
      min_uptime: "10s",

      /**
       * 最大重启次数：短时间内连续重启超过此次数则停止重启（0 表示不限制）
       */
      max_restarts: 10,

      /**
       * 进程优雅退出超时：发送 SIGINT 后等待此时间，超时后强制 SIGKILL
       */
      kill_timeout: 5000,
    },
  ],
};
