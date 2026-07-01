-- 植多多数据库初始化脚本
-- 使用方法：mysql -u plant_user -p gms < database-init.sql

-- 主分类表
CREATE TABLE IF NOT EXISTS main_category (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 子分类表
CREATE TABLE IF NOT EXISTS sub_category (
    id INT PRIMARY KEY AUTO_INCREMENT,
    parent_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES main_category(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 三级分类表
CREATE TABLE IF NOT EXISTS third_category (
    id INT PRIMARY KEY AUTO_INCREMENT,
    parent_id INT NOT NULL,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES sub_category(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 植物表
CREATE TABLE IF NOT EXISTS plant (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(200) NOT NULL,
    scientific_name VARCHAR(300),
    family VARCHAR(100),
    genus VARCHAR(100),
    description TEXT,
    habitat TEXT,
    distribution TEXT,
    usage_info TEXT,
    conservation_status VARCHAR(100),
    image_url VARCHAR(500),
    model_url VARCHAR(500),
    main_category_id INT,
    sub_category_id INT,
    third_category_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (main_category_id) REFERENCES main_category(id) ON DELETE SET NULL,
    FOREIGN KEY (sub_category_id) REFERENCES sub_category(id) ON DELETE SET NULL,
    FOREIGN KEY (third_category_id) REFERENCES third_category(id) ON DELETE SET NULL,
    INDEX idx_main_category (main_category_id),
    INDEX idx_sub_category (sub_category_id),
    INDEX idx_third_category (third_category_id),
    FULLTEXT INDEX ft_plant_search (name, scientific_name, description, distribution)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 新闻/公告表
CREATE TABLE IF NOT EXISTS notice (
    id INT PRIMARY KEY AUTO_INCREMENT,
    title VARCHAR(500) NOT NULL,
    url VARCHAR(1000),
    publish_time DATETIME,
    type VARCHAR(50) DEFAULT '新闻',
    content TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_url (url(255))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 插入示例数据（可选）
INSERT INTO main_category (name, description, sort_order) VALUES
('被子植物', '开花植物，是植物界最大的类群', 1),
('裸子植物', '种子裸露的植物，如松柏类', 2),
('蕨类植物', '具有维管束的孢子植物', 3),
('苔藓植物', '小型非维管植物', 4);

INSERT INTO sub_category (parent_id, name, description, sort_order) VALUES
(1, '双子叶植物', '种子有两片子叶的植物', 1),
(1, '单子叶植物', '种子有一片子叶的植物', 2),
(2, '松柏类', '常绿乔木或灌木', 1),
(2, '银杏类', '落叶乔木', 2);

INSERT INTO third_category (parent_id, name, description, sort_order) VALUES
(1, '蔷薇科', '包括玫瑰、苹果、梨等', 1),
(1, '豆科', '包括大豆、花生等', 2),
(2, '禾本科', '包括水稻、小麦、竹子等', 1),
(2, '兰科', '兰花家族', 2);

-- 插入示例植物数据
INSERT INTO plant (name, scientific_name, family, genus, description, habitat, distribution, main_category_id, sub_category_id, third_category_id) VALUES
('月季', 'Rosa chinensis', '蔷薇科', '蔷薇属', '常绿或半常绿灌木，花期长，花色丰富', '温带至热带地区', '中国原产，现世界各地广泛栽培', 1, 1, 1),
('大豆', 'Glycine max', '豆科', '大豆属', '一年生草本植物，重要油料作物', '温带地区', '原产中国，现世界各地种植', 1, 1, 2),
('水稻', 'Oryza sativa', '禾本科', '稻属', '一年生草本植物，主要粮食作物', '热带和亚热带地区', '原产亚洲热带，现全球种植', 1, 2, 3),
('兰花', 'Orchidaceae', '兰科', '兰属', '多年生草本植物，观赏花卉', '热带和亚热带地区', '全球分布，以热带地区种类最多', 1, 2, 4);

-- 插入示例新闻数据
INSERT INTO notice (title, url, publish_time, type) VALUES
('植物保护新发现：某些植物具有自我修复能力', 'https://example.com/news1', '2024-01-15 10:00:00', '新闻'),
('春季植物养护指南', 'https://example.com/news2', '2024-01-16 14:30:00', '新闻'),
('稀有植物保护行动启动', 'https://example.com/news3', '2024-01-17 09:15:00', '新闻');

-- 创建索引以提高查询性能
CREATE INDEX idx_plant_name ON plant(name);
CREATE INDEX idx_plant_scientific_name ON plant(scientific_name);
CREATE INDEX idx_notice_publish_time ON notice(publish_time);
CREATE INDEX idx_notice_type ON notice(type);

-- 显示创建结果
SELECT '数据库初始化完成' AS status;
SHOW TABLES;