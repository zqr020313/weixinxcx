const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { id, collection = 'form_data' } = event
  const openId = cloud.getWXContext().OPENID
  const record = await db.collection(collection).doc(id).get()
  if (!record.data) return { success: false, message: '记录不存在' }
  const admin = await db.collection('admins').where({ _openId: openId }).get()
  const role = admin.data[0]?.role || '普通用户'
  const isOwner = record.data._openid === openId
  if (!isOwner && role !== '库管' && role !== '开发者') {
    return { success: false, message: '无权限删除' }
  }
  await db.collection(collection).doc(id).remove()
  return { success: true, message: '删除成功' }
}