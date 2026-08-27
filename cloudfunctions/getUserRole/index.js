const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const openId = cloud.getWXContext().OPENID
  try {
    const res = await db.collection('admins').where({ _openId: openId }).get()
    if (res.data && res.data.length > 0) {
      return { role: res.data[0].role || '普通用户' }
    }
    return { role: '普通用户' }
  } catch (err) {
    console.error('查询admins失败', err)
    return { role: '普通用户' }
  }
}