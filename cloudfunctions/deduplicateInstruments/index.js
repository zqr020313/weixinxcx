const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  try {
    // 获取所有仪器
    const countResult = await db.collection('instruments').count();
    const total = countResult.total;
    if (total === 0) return { message: '无数据' };
    
    const MAX_LIMIT = 100;
    const batchTimes = Math.ceil(total / MAX_LIMIT);
    let all = [];
    for (let i = 0; i < batchTimes; i++) {
      const res = await db.collection('instruments')
        .skip(i * MAX_LIMIT)
        .limit(MAX_LIMIT)
        .get();
      all = all.concat(res.data);
    }
    
    // 按 serialNumber 分组
    const map = {};
    all.forEach(item => {
      const key = item.serialNumber;
      if (!map[key]) map[key] = [];
      map[key].push(item);
    });
    
    // 找出重复的 serialNumber，保留最早的一条（或任意一条），删除其余
    const deletePromises = [];
    for (let key in map) {
      const items = map[key];
      if (items.length > 1) {
        // 保留第一条（根据 _id 排序或任意）
        const keep = items[0];
        const toDelete = items.slice(1);
        toDelete.forEach(item => {
          deletePromises.push(db.collection('instruments').doc(item._id).remove());
        });
      }
    }
    
    if (deletePromises.length === 0) {
      return { message: '没有重复数据' };
    }
    
    await Promise.all(deletePromises);
    return { message: `删除了 ${deletePromises.length} 条重复记录` };
  } catch (err) {
    console.error(err);
    return { error: err.message };
  }
};