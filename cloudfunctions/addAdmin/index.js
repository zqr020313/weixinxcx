const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const { openid } = event;
  if (!openid) return { success: false, message: 'openid不能为空' };

  try {
    const wxContext = cloud.getWXContext();
    const operatorOpenid = wxContext.OPENID;
    const adminRes = await db.collection('admins').where({ openid: operatorOpenid }).get();
    if (adminRes.data.length === 0) {
      return { success: false, message: '无权限操作' };
    }

    const existRes = await db.collection('admins').where({ openid: openid }).get();
    if (existRes.data.length > 0) {
      return { success: false, message: '该用户已是库管' };
    }

    await db.collection('admins').add({
      data: {
        openid: openid,
        createTime: new Date()
      }
    });
    return { success: true, message: '添加成功' };
  } catch (err) {
    console.error(err);
    return { success: false, message: err.message };
  }
};