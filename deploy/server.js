const express = require('express');
const cors = require('cors');
const { OpenAI } = require('openai');
const dotenv = require('dotenv');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();
const { open } = require('sqlite');

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5002;

// 中间件配置
app.use(cors());
app.use(express.json());

// 数据库连接
let db;

// 初始化数据库
async function initializeDatabase() {
  try {
    // 打开数据库连接
    db = await open({
      filename: path.join(__dirname, 'emotion_dict.db'),
      driver: sqlite3.Database
    });
    
    // 创建情绪词典表
    await db.exec(`
      CREATE TABLE IF NOT EXISTS emotion_entries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        scene TEXT NOT NULL,
        selectedProvider TEXT NOT NULL,
        selectedWord TEXT NOT NULL,
        selectedPinyin TEXT NOT NULL,
        valence TEXT,
        intensity TEXT,
        complexity TEXT,
        granularity TEXT,
        wordFrequency TEXT,
        createdAt TEXT NOT NULL,
        explain TEXT
      )
    `);
    
    console.log('✅ 数据库初始化成功');
  } catch (error) {
    console.error('❌ 数据库初始化失败:', error);
  }
}

// 系统提示词模板
const prompt = `
1.情绪分析量化（1-5级）
倾向：整体极性（1=极消极，5=极积极）
强度：最强情绪词等级,示例：麻木（1）、难过（2）、悲伤（3）、痛苦（4）、撕心裂肺（5）
复杂度：统计积极、消极词汇出现频率，矛盾情感词对数（每对+1，max5）
粒度：情绪描述的精细程度，细粒度词数（每个+1，max5），示例：不开心（细粒度词数=1）、悲怆（细粒度词数=5）
2.概括用户情绪，找出所有贴切的中文情绪描述词汇或诗句，要求：
含诗句、用'、'连接
3.创造3个能描述该情绪的新词，每个词要求：
声韵和谐、常用字组合、2到3个字
4.分别为这3个新词提供解释，要求：
30字以内
必须返回合法的JSON格式对象，必须包含以下key：
"倾向" (情绪倾向数字), "强度" (强度数字), "复杂度" (复杂度数字), "粒度" (粒度数字), "现有词汇" (现有词汇和诗句)
"生成的词汇": 一个包含3个对象的数组，每个对象有 "新词" 和 "解释" 两个key。
`;

// API路由（必须放在静态文件中间件之前）
app.post('/api/generate-emotion', async (req, res) => {
  try {
    const { text } = req.body;
    console.log(`收到请求，文本：${text}`);

    const result = await callZhipuAPI(text);
    res.json({ result });
  } catch (error) {
    console.error('处理请求时出错:', error);
    res.status(500).json({ 
      error: '服务器错误',
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// 保存情绪词汇到数据库的API
app.post('/api/save-emotion', async (req, res) => {
  try {
    const {
      scene,
      selectedProvider,
      selectedWord,
      selectedPinyin,
      valence,
      intensity,
      complexity,
      granularity,
      wordFrequency,
      createdAt,
      explain
    } = req.body;
    
    // 插入数据
    const result = await db.run(
      `INSERT INTO emotion_entries (
        scene, selectedProvider, selectedWord, selectedPinyin,
        valence, intensity, complexity, granularity,
        wordFrequency, createdAt, explain
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        scene, selectedProvider, selectedWord, selectedPinyin,
        valence, intensity, complexity, granularity,
        wordFrequency, createdAt, explain
      ]
    );
    
    res.json({
      success: true,
      id: result.lastID,
      message: '情绪词汇保存成功'
    });
  } catch (error) {
    console.error('保存情绪词汇失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 获取所有情绪词汇的API
app.get('/api/emotions', async (req, res) => {
  try {
    console.log('收到获取情绪词汇请求');
    const emotions = await db.all('SELECT * FROM emotion_entries ORDER BY createdAt DESC');
    console.log(`查询到 ${emotions.length} 条情绪词汇记录`);
    
    // 记录第一条数据的结构（如果有）
    if (emotions.length > 0) {
      console.log('第一条数据示例:', JSON.stringify(emotions[0], null, 2));
    }
    
    res.json(emotions);
  } catch (error) {
    console.error('获取情绪词汇失败:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// 使用 OpenAI SDK 调用智谱 API（兼容 OpenAI 接口）
async function callZhipuAPI(text) {
  const openai = new OpenAI({
    apiKey: process.env.ZHIPU_API_KEY,
    baseURL: 'https://open.bigmodel.cn/api/paas/v4',
  });

  let content = '{}';
  try {
    const completion = await openai.chat.completions.create({
      model: 'glm-4.7-flash',
      messages: [
        { role: 'system', content: prompt },
        { role: 'user', content: text }
      ],
      temperature: 0.7
    });
    content = completion.choices[0]?.message?.content || '{}';
  } catch (apiError) {
    console.error("Zhipu API Call Error:", apiError);
    const errStr = "情绪倾向: 1，1，1，1\n现有词汇和诗句: 暂无\n生成词汇：错误\n解释：大模型API调用失败，可能是限流或参数不支持";
    return [errStr, errStr, errStr];
  }

  try {
     // 提取第一层 {} 内的内容，防止存在 ```json markdown等干扰
     const match = content.match(/\{[\s\S]*\}/);
     let jsonStr = match ? match[0] : '{}';
     const parsed = JSON.parse(jsonStr.replace(/[*#]/g, ''));
     const baseInfo = `情绪倾向: ${parsed["倾向"] || 1}，${parsed["强度"] || 1}，${parsed["复杂度"] || 1}，${parsed["粒度"] || 1}\n现有词汇和诗句: ${parsed["现有词汇"] || "无"}`;
     
     let results = [];
     if (parsed["生成的词汇"] && Array.isArray(parsed["生成的词汇"])) {
         results = parsed["生成的词汇"].map(item => `${baseInfo}\n生成词汇：${item["新词"]}\n解释：${item["解释"]}`);
     }
     
     while (results.length < 3) {
         results.push(`${baseInfo}\n生成词汇：暂无\n解释：解析失败`);
     }
     return results.slice(0, 3);
  } catch (e) {
     console.error("JSON parse error:", e);
     console.error("Original content:", content);
     const errStr = "情绪倾向: 1，1，1，1\n现有词汇和诗句: 暂无\n生成词汇：错误\n解释：生成或解析格式失败";
     return [errStr, errStr, errStr];
  }
}

// 静态文件服务（必须放在API路由之后）
app.use(express.static(path.join(__dirname, 'build')));

// 通配路由处理（必须最后定义）
app.get(/(.*)/, (req, res) => {
  res.sendFile(path.join(__dirname, 'build', 'index.html'));
});

// 初始化数据库并启动服务器
initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`✅ 服务器已启动，运行在 http://localhost:${PORT}`);
    console.log('📁 静态文件服务目录:', path.join(__dirname, 'build'));
    console.log('💾 数据库文件路径:', path.join(__dirname, 'emotion_dict.db'));
  });
});