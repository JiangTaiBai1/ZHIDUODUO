const express = require('express');
const router = express.Router();

let pool;

function initPlantsRouter(dbPool) {
    pool = dbPool;
    return router;
}

// 参数验证中间件
function validateCategoryId(req, res, next) {
    const id = parseInt(req.params.mainCategoryId || req.params.subCategoryId);
    if (isNaN(id) || id <= 0) {
        return res.status(400).json({ error: '无效的分类ID' });
    }
    next();
}

// 获取主分类列表
router.get('/categories/main', async (req, res) => {
    try {
        const [rows] = await pool.query(
            'SELECT id, name, description, sort_order FROM main_category ORDER BY sort_order ASC, id ASC'
        );
        res.json(rows);
    } catch (err) {
        console.error('获取主分类失败:', err);
        res.status(500).json({
            error: '获取主分类失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// 根据主分类ID获取子分类列表
router.get('/categories/sub/:mainCategoryId', validateCategoryId, async (req, res) => {
    try {
        const { mainCategoryId } = req.params;
        const [rows] = await pool.query(
            'SELECT id, name, description, sort_order FROM sub_category WHERE parent_id = ? ORDER BY sort_order ASC, id ASC',
            [mainCategoryId]
        );
        res.json(rows);
    } catch (err) {
        console.error('获取子分类失败:', err);
        res.status(500).json({
            error: '获取子分类失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// 获取主分类下所有二级分类的植被数量统计
router.get('/plants/count-by-subcategory/:mainCategoryId', async (req, res) => {
    try {
        const { mainCategoryId } = req.params;
        
        // 验证参数有效性
        if (isNaN(parseInt(mainCategoryId))) {
            return res.status(400).json({ error: '无效的主分类ID' });
        }

        // 查询每个二级分类的植被数量
        const query = `
            SELECT 
                sc.id as sub_category_id,
                sc.name as sub_category_name,
                COUNT(p.id) as plant_count
            FROM sub_category sc
            LEFT JOIN plant p ON sc.id = p.sub_category_id
            WHERE sc.parent_id = ?
            GROUP BY sc.id, sc.name
            ORDER BY sc.sort_order ASC, sc.id ASC
        `;

        const [rows] = await pool.query(query, [mainCategoryId]);
        
        res.json(rows);
    } catch (err) {
        console.error('获取二级分类植被数量失败:', err);
        res.status(500).json({
            error: '获取二级分类植被数量失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// 根据子分类ID获取三级分类列表
router.get('/categories/third/:subCategoryId', validateCategoryId, async (req, res) => {
    try {
        const { subCategoryId } = req.params;
        const [rows] = await pool.query(
            'SELECT id, name, description, sort_order FROM third_category WHERE parent_id = ? ORDER BY sort_order ASC, id ASC',
            [subCategoryId]
        );
        console.log('获取三级分类:', rows);
        res.json(rows);
    } catch (err) {
        console.error('获取三级分类失败:', err);
        res.status(500).json({
            error: '获取三级分类失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// 搜索植物 - 支持分页
router.get('/plants/search', async (req, res) => {
    try {
        console.log('=== 搜索请求开始 ===');
        console.log('请求参数:', req.query);
        
        const { q, page = 1, limit = 20 } = req.query;

        // 验证搜索关键词
        if (!q || q.trim() === '') {
            console.log('搜索关键词为空，返回错误');
            return res.status(400).json({
                error: '必须提供搜索关键词',
                data: [],
                pagination: {
                    page: 1,
                    limit: parseInt(limit),
                    total: 0,
                    pages: 0
                }
            });
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);
        const searchPattern = `%${q.trim()}%`;
        
        console.log('搜索模式:', searchPattern);
        
        // 检查搜索词是否为数字
        const isNumeric = !isNaN(q.trim()) && !isNaN(parseFloat(q.trim()));
        const numericValue = isNumeric ? parseInt(q.trim()) : null;
        
        console.log('是否为数字:', isNumeric, '数字值:', numericValue);

        // 构建基础查询
        let whereConditions = [];
        let queryParams = [];

        // 文本字段的模糊搜索条件
        const textConditions = [
            'p.name LIKE ?',
            'p.distribution LIKE ?',
            'p.description LIKE ?',
            'mc.name LIKE ?',
            'sc.name LIKE ?',
            'tc.name LIKE ?'
        ];
        
        whereConditions = whereConditions.concat(textConditions);
        queryParams = queryParams.concat(
            searchPattern, searchPattern, searchPattern,
            searchPattern, searchPattern, searchPattern
        );

        console.log('文本搜索条件:', textConditions);
        console.log('当前查询参数:', queryParams);

        // 如果是数字，添加数字字段的精确匹配条件
        if (isNumeric) {
            const numericConditions = [
                'p.id = ?',
                'p.main_category_id = ?',
                'p.sub_category_id = ?',
                'p.third_category_id = ?'
            ];
            
            whereConditions = whereConditions.concat(numericConditions);
            queryParams = queryParams.concat(
                numericValue, numericValue, numericValue, numericValue
            );
            
            console.log('数字搜索条件:', numericConditions);
            console.log('添加数字条件后的查询参数:', queryParams);
        }

        // 构建完整查询 - 按名称分组，确保每个植物名称只出现一次
        const baseQuery = `
            SELECT 
                MIN(p.id) as id,
                p.name,
                MAX(p.distribution) as distribution,
                MAX(p.description) as description,
                MAX(p.endangered_level) as endangered_level,
                MAX(p.ar_model_url) as ar_model_url,
                MAX(p.main_category_id) as main_category_id,
                MAX(p.sub_category_id) as sub_category_id,
                MAX(p.third_category_id) as third_category_id,
                MAX(p.created_at) as created_at,
                MAX(p.updated_at) as updated_at,
                MAX(mc.name) AS main_category_name,
                MAX(sc.name) AS sub_category_name,
                MAX(tc.name) AS third_category_name
            FROM plant p
            LEFT JOIN main_category mc ON p.main_category_id = mc.id
            LEFT JOIN sub_category sc ON p.sub_category_id = sc.id
            LEFT JOIN third_category tc ON p.third_category_id = tc.id
        `;

        const whereClause = whereConditions.length > 0 ? 
            `WHERE ${whereConditions.join(' OR ')}` : '';

        // 使用 GROUP BY 确保每个植物名称只出现一次
        const query = `
            ${baseQuery}
            ${whereClause}
            GROUP BY p.name
            ORDER BY 
                CASE 
                    WHEN p.name LIKE ? THEN 1
                    ELSE 2
                END,
                p.name ASC
            LIMIT ? OFFSET ?
        `;

        // 添加排序和分页参数
        queryParams.push(searchPattern, parseInt(limit), offset);

        console.log('最终SQL查询:', query);
        console.log('最终查询参数:', queryParams);

        // 执行查询
        console.log('执行数据库查询...');
        const [rows] = await pool.query(query, queryParams);
        console.log('查询结果数量:', rows.length);
        console.log('查询结果样例:', rows.length > 0 ? rows[0] : '无结果');

        // 修复计数查询 - 使用 DISTINCT 计数
        const countQuery = `
            SELECT COUNT(DISTINCT p.name) as total
            FROM plant p
            LEFT JOIN main_category mc ON p.main_category_id = mc.id
            LEFT JOIN sub_category sc ON p.sub_category_id = sc.id
            LEFT JOIN third_category tc ON p.third_category_id = tc.id
            ${whereClause}
        `;
        
        // 移除排序和分页参数，只保留WHERE条件参数
        const countParams = queryParams.slice(0, -3);
        console.log('计数查询参数:', countParams);
        
        const [countRows] = await pool.query(countQuery, countParams);
        const totalCount = countRows[0].total;
        console.log('总记录数:', totalCount);

        // 如果没有图片，使用占位图
        const placeholderImages = [
            'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1476231682828-37e571bc172f?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1444464666168-49d633062867?auto=format&fit=crop&w=300&q=80'
        ];

        rows.forEach((plant, idx) => {
            if (!plant.ar_model_url || plant.ar_model_url.trim() === '') {
                plant.ar_model_url = placeholderImages[idx % placeholderImages.length];
            }
            
            // 确保所有必要字段都有值
            if (!plant.main_category_name) plant.main_category_name = '未分类';
            if (!plant.sub_category_name) plant.sub_category_name = '未分类';
            if (!plant.third_category_name) plant.third_category_name = '未分类';
        });

        console.log('=== 搜索请求完成 ===');
        res.json({
            data: rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: totalCount,
                pages: Math.ceil(totalCount / parseInt(limit))
            }
        });

    } catch (err) {
        console.error('搜索植物失败:', err);
        console.error('错误代码:', err.code);
        console.error('错误消息:', err.sqlMessage);
        console.error('错误堆栈:', err.stack);
        
        res.status(500).json({
            error: '搜索植物失败',
            data: [],
            pagination: {
                page: 1,
                limit: parseInt(req.query.limit) || 20,
                total: 0,
                pages: 0
            },
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});

// 根据分类ID获取植物列表
router.get('/plants', async (req, res) => {
    try {
        const { mainCategoryId, subCategoryId, page = 1, limit = 200000 } = req.query;

        // 调试输出当前分类ID
        console.log('【植物列表API调试】主分类ID:', mainCategoryId, '二级分类ID:', subCategoryId);

        // 验证必须参数
        if (!mainCategoryId || !subCategoryId) {
            return res.status(400).json({ error: '必须提供主分类ID和子分类ID' });
        }

        // 验证参数有效性
        if (isNaN(parseInt(mainCategoryId)) || isNaN(parseInt(subCategoryId))) {
            return res.status(400).json({ error: '无效的分类ID' });
        }

        const offset = (parseInt(page) - 1) * parseInt(limit);

        // 占位图片数组
        const placeholderImages = [
            'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1476231682828-37e571bc172f?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1425913397330-cf8af2ff40a1?auto=format&fit=crop&w=300&q=80',
            'https://images.unsplash.com/photo-1444464666168-49d633062867?auto=format&fit=crop&w=300&q=80'
        ];

        // 查询数据 - 获取指定主分类和二级分类下的所有植物
        const query = `
            SELECT p.id, p.name, p.distribution, p.description, p.endangered_level,
                   IFNULL(p.ar_model_url, '') as ar_model_url,
                   p.main_category_id, p.sub_category_id, p.third_category_id,
                   m.name as main_category_name,
                   s.name as sub_category_name,
                   t.name as third_category_name
            FROM plant p
            JOIN main_category m ON m.id = p.main_category_id
            JOIN sub_category s ON s.id = p.sub_category_id
            LEFT JOIN third_category t ON t.id = p.third_category_id
            WHERE p.main_category_id = ? AND p.sub_category_id = ?
            ORDER BY p.id ASC
            LIMIT ? OFFSET ?
        `;

        // 查询总数
        const countQuery = `
            SELECT COUNT(*) as total
            FROM plant p
            WHERE p.main_category_id = ? AND p.sub_category_id = ?
        `;

        // 执行查询
        const [rows] = await pool.query(query, [mainCategoryId, subCategoryId, parseInt(limit), offset]);
        const [countResult] = await pool.query(countQuery, [mainCategoryId, subCategoryId]);

        // 给没有图片的植物分配占位图片
        rows.forEach((plant, idx) => {
            if (!plant.ar_model_url || plant.ar_model_url.trim() === '') {
                plant.ar_model_url = placeholderImages[idx % placeholderImages.length];
            }
        });

        // 调试输出获取到的植物数据
        console.log('【植物列表API调试】获取到的植物数据:', rows);

        res.json({
            data: rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total: countResult[0].total,
                pages: Math.ceil(countResult[0].total / parseInt(limit))
            }
        });
    } catch (err) {
        console.error('获取植物列表失败:', err);
        res.status(500).json({
            error: '获取植物列表失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});


// 获取单个植物的详细信息
router.get('/plants/:id', async (req, res) => {
    try {
        const { id } = req.params;
        if (isNaN(parseInt(id)) || parseInt(id) <= 0) {
            return res.status(400).json({ error: '无效的植物ID' });
        }
        const [rows] = await pool.query(
            `SELECT p.*, 
                    mc.name as main_category_name, 
                    sc.name as sub_category_name, 
                    tc.name as third_category_name
             FROM plant p
             LEFT JOIN main_category mc ON p.main_category_id = mc.id
             LEFT JOIN sub_category sc ON p.sub_category_id = sc.id
             LEFT JOIN third_category tc ON p.third_category_id = tc.id
             WHERE p.id = ?`,
            [id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: '植物不存在' });
        }

        // 如果图片为空，设置占位图片
        if (!rows[0].ar_model_url || rows[0].ar_model_url.trim() === '') {
            rows[0].ar_model_url = 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=300&q=80';
        }

        res.json(rows[0]);
    } catch (err) {
        console.error('获取植物详情失败:', err);
        res.status(500).json({
            error: '获取植物详情失败',
            details: process.env.NODE_ENV === 'development' ? err.message : undefined
        });
    }
});


// 确保导出的是初始化函数
module.exports = function (pool) {
    // 重新绑定数据库连接池
    return initPlantsRouter(pool);
};