const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext();
  const openid = wxContext.OPENID;
  try {
    const res = await db.collection('admins').where({ openid: openid }).get();
    return { isAdmin: res.data.length > 0 };
  } catch (err) {
    console.error(err);
    return { isAdmin: false };
  }
};