// pages/api/recognize.js
const { Buffer } = require('buffer');

// 替换成你的百度 API Key 和 Secret Key
const BAIDU_API_KEY = '你的API Key';
const BAIDU_SECRET_KEY = '你的Secret Key';

async function getAccessToken() {
  const url = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${BAIDU_API_KEY}&client_secret=${BAIDU_SECRET_KEY}`;
  const res = await fetch(url);
  const data = await res.json();
  return data.access_token;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { image_url } = req.body;
  if (!image_url) {
    return res.status(400).json({ error: '缺少 image_url' });
  }

  try {
    // 1. 下载图片并转为 base64
    const imgRes = await fetch(image_url);
    const arrayBuffer = await imgRes.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');

    // 2. 获取 access_token
    const accessToken = await getAccessToken();

    // 3. 调用百度菜品识别 API
    const apiRes = await fetch(
      `https://aip.baidubce.com/rest/2.0/image-classify/v2/dish?access_token=${accessToken}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `image=${encodeURIComponent(base64)}&top_num=5`
      }
    );

    const result = await apiRes.json();

    // 4. 提取高置信度（> 0.7）的中文菜名
    const dishes = (result.result || [])
      .filter(item => item.probability > 0.7)
      .map(item => item.name);

    res.status(200).json({ dishes });
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
}